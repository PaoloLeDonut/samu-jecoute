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
