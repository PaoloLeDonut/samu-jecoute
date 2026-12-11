const test = require('node:test');
const assert = require('node:assert');
const { GameEngine } = require('../src/shared/engine');
const { demarrerServeur } = require('../src/server/serveur');
const { SessionReseau } = require('../src/main/session');

const attendre = (cond, ms = 3000) => new Promise((ok, ko) => {
  const debut = Date.now();
  const t = setInterval(() => {
    if (cond()) { clearInterval(t); ok(); } else if (Date.now() - debut > ms) { clearInterval(t); ko(new Error('délai dépassé')); }
  }, 20);
});

test('multijoueur : deux opérateurs sur le même moteur', async () => {
  const engine = new GameEngine({ premierAppelMs: 1e12, premiereRotationMs: 1e12 });
  const serveur = await demarrerServeur(engine, { port: 0, intervalleMs: 20 });
  const adresse = `127.0.0.1:${serveur.port}`;
  const arm = await SessionReseau.connecter(adresse, { nom: 'Durand', prenom: 'Léa', fonction: 'ARM' });
  const mr = await SessionReseau.connecter(adresse, { nom: 'Fabre', prenom: 'Paul', fonction: 'MR' });
  try {
    assert.notStrictEqual(arm.operateurId, mr.operateurId);
    assert.ok(arm.referentiel.communes.length > 300);
    // L'ARM décroche un appel et le transfère au médecin.
    engine.genererAppel();
    arm.dispatch({ type: 'APPEL_SUIVANT' });
    await attendre(() => arm.etat.operateurs[arm.operateurId].appelActifId);
    const appelId = arm.etat.operateurs[arm.operateurId].appelActifId;
    arm.dispatch({ type: 'TRANSFERER_RM' });
    // Le médecin voit l'appel en régulation et le prend.
    await attendre(() => mr.etat.appels.some((a) => a.id === appelId && a.statut === 'regulation'));
    mr.dispatch({ type: 'PRENDRE_REGULATION', appelId });
    await attendre(() => mr.etat.operateurs[mr.operateurId].appelActifId === appelId);
    assert.strictEqual(engine.trouverDossier(engine.trouverAppel(appelId).dossierId).regulePar, 'Dr Fabre');
    // Un joueur qui part : son appel retourne en régulation.
    mr.fermer();
    await attendre(() => engine.trouverAppel(appelId).statut === 'regulation');
  } finally {
    arm.fermer();
    await serveur.fermer();
  }
});

test('multijoueur : mot de passe exigé', async () => {
  const engine = new GameEngine({ premierAppelMs: 1e12 });
  const serveur = await demarrerServeur(engine, { port: 0, motDePasse: 'secret' });
  try {
    await assert.rejects(
      SessionReseau.connecter(`127.0.0.1:${serveur.port}`, { nom: 'X', prenom: 'Y', fonction: 'ARM', motDePasse: 'faux' }),
      /Mot de passe/,
    );
    const ok = await SessionReseau.connecter(`127.0.0.1:${serveur.port}`, { nom: 'X', prenom: 'Y', fonction: 'ARM', motDePasse: 'secret' });
    ok.fermer();
  } finally {
    await serveur.fermer();
  }
});

test('multijoueur : page de test dans un navigateur, erreurs compréhensibles', async () => {
  const http = require('http');
  const engine = new GameEngine({ premierAppelMs: 1e12 });
  const serveur = await demarrerServeur(engine, { port: 0 });
  try {
    const page = await new Promise((ok, ko) => {
      http.get(`http://127.0.0.1:${serveur.port}/`, (r) => { let t = ''; r.on('data', (d) => { t += d; }); r.on('end', () => ok(t)); }).on('error', ko);
    });
    assert.match(page, /joignable/);
    // Version différente : refus explicite.
    const ws = new (require('ws'))(`ws://127.0.0.1:${serveur.port}`);
    const refus = await new Promise((ok) => {
      ws.on('open', () => ws.send(JSON.stringify({ t: 'bonjour', version: '0.0.1', nom: 'X', prenom: 'Y', fonction: 'ARM' })));
      ws.on('message', (d) => ok(JSON.parse(d)));
    });
    assert.strictEqual(refus.t, 'refus');
    assert.match(refus.raison, /Versions différentes/);
  } finally {
    await serveur.fermer();
  }
  // Port fermé : « aucune partie hébergée ».
  await assert.rejects(SessionReseau.connecter(`127.0.0.1:${serveur.port}`, { nom: 'X', prenom: 'Y', fonction: 'ARM' }), /aucune partie/);
});

test('multijoueur : reconnexion automatique sans perdre l\'appel en cours', async () => {
  const engine = new GameEngine({ premierAppelMs: 1e12, premiereRotationMs: 1e12 });
  const serveur = await demarrerServeur(engine, { port: 0, intervalleMs: 20, graceMs: 5000 });
  const arm = await SessionReseau.connecter(`127.0.0.1:${serveur.port}`, { nom: 'Durand', prenom: 'Léa', fonction: 'ARM' }, 15000, { reessaiMs: 50 });
  const reseau = [];
  arm.on('reseau', (r) => reseau.push(r.etat));
  try {
    const id = arm.operateurId;
    engine.genererAppel();
    arm.dispatch({ type: 'APPEL_SUIVANT' });
    await attendre(() => engine.state.operateurs[id].appelActifId);
    const appelId = engine.state.operateurs[id].appelActifId;
    // Coupure brutale du réseau (pas d'« au revoir »).
    arm.ws.terminate();
    await attendre(() => reseau.includes('retabli'));
    assert.deepStrictEqual(reseau.slice(0, 1), ['perdu']);
    assert.strictEqual(arm.operateurId, id, 'même opérateur après reconnexion');
    assert.strictEqual(engine.state.operateurs[id].appelActifId, appelId, 'appel conservé');
    assert.strictEqual(engine.trouverAppel(appelId).statut, 'prise_en_charge');
    assert.strictEqual(Object.keys(engine.state.operateurs).filter((k) => k !== 'local').length, 1);
    // Départ volontaire : l'appel est libéré tout de suite.
    arm.fermer();
    await attendre(() => engine.trouverAppel(appelId).statut !== 'prise_en_charge', 1000);
  } finally {
    arm.fermer();
    await serveur.fermer();
  }
});

test('multijoueur : l\'heure de jeu réglée par l\'hôte arrive chez les joueurs', async () => {
  const engine = new GameEngine({ premierAppelMs: 1e12, premiereRotationMs: 1e12, hoteId: 'local' });
  const serveur = await demarrerServeur(engine, { port: 0, intervalleMs: 20 });
  const arm = await SessionReseau.connecter(`127.0.0.1:${serveur.port}`, { nom: 'Durand', prenom: 'Léa', fonction: 'ARM' });
  try {
    engine.dispatch('local', { type: 'REGLER_SESSION', heureJeu: '23:30' });
    const attendu = engine.state.horloge.decalageMs;
    assert.notStrictEqual(attendu, 0);
    await attendre(() => arm.etat.horloge && arm.etat.horloge.decalageMs === attendu);
    assert.strictEqual(arm.etat.nuit, true);
    // Un joueur ne peut pas changer l'heure.
    arm.dispatch({ type: 'REGLER_SESSION', heureJeu: '10:00' });
    await new Promise((ok) => setTimeout(ok, 200));
    assert.strictEqual(engine.state.horloge.decalageMs, attendu);
  } finally {
    arm.fermer();
    await serveur.fermer();
  }
});

test('interphone : le serveur relaie la mise en relation entre postes, hôte compris', async () => {
  const { SessionLocale } = require('../src/main/session');
  const engine = new GameEngine({ premierAppelMs: 1e12, premiereRotationMs: 1e12 });
  let hote = null;
  const serveur = await demarrerServeur(engine, {
    port: 0, intervalleMs: 20, hoteId: 'local', versHote: (de, d) => hote.emit('signal', de, d),
  });
  hote = new SessionLocale(engine, 'local');
  hote.serveur = serveur;
  engine.dispatch('local', { type: 'CONNEXION', nom: 'Hote', prenom: 'H', fonction: 'MR' });
  const adresse = `127.0.0.1:${serveur.port}`;
  const arm = await SessionReseau.connecter(adresse, { nom: 'Durand', prenom: 'Léa', fonction: 'ARM' });
  const arm2 = await SessionReseau.connecter(adresse, { nom: 'Roux', prenom: 'Max', fonction: 'ARM' });
  try {
    const recus = { arm: [], arm2: [], hote: [] };
    arm.on('signal', (de, d) => recus.arm.push([de, d]));
    arm2.on('signal', (de, d) => recus.arm2.push([de, d]));
    hote.on('signal', (de, d) => recus.hote.push([de, d]));
    // Joueur → joueur.
    arm.signal(arm2.operateurId, { type: 'sonner' });
    await attendre(() => recus.arm2.length === 1);
    assert.deepStrictEqual(recus.arm2[0], [arm.operateurId, { type: 'sonner' }]);
    // Joueur → hôte, et hôte → joueur.
    arm2.signal('local', { type: 'sonner' });
    await attendre(() => recus.hote.length === 1);
    assert.strictEqual(recus.hote[0][0], arm2.operateurId);
    hote.signal(arm2.operateurId, { type: 'decroche' });
    await attendre(() => recus.arm2.length === 2);
    assert.deepStrictEqual(recus.arm2[1], ['local', { type: 'decroche' }]);
    assert.strictEqual(recus.arm.length, 0, 'un tiers ne reçoit rien');
  } finally {
    arm.fermer();
    arm2.fermer();
    await serveur.fermer();
  }
});
