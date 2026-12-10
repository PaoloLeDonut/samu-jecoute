const test = require('node:test');
const assert = require('node:assert');
const { GameEngine } = require('../src/shared/engine');

// Moteur avec horloge et minuteries manuelles, pour des tests déterministes.
function creer() {
  let t = new Date(2026, 11, 10, 11, 45).getTime();
  const enAttente = [];
  const engine = new GameEngine({
    now: () => t,
    random: () => 0, // → scénario « chute-rue », variante « avc »
    schedule: (fn, ms) => enAttente.push({ fn, at: t + ms }),
    premierAppelMs: 3000,
  });
  const avancer = (ms) => {
    t += ms;
    for (const p of enAttente.splice(0).sort((a, b) => a.at - b.at)) {
      if (p.at <= t) p.fn(); else enAttente.push(p);
    }
    engine.tick();
  };
  return { engine, avancer };
}

const entrants = (e) => e.getState().appels.filter((a) => a.statut === 'entrant');

test('un appel arrive après le délai initial', () => {
  const { engine, avancer } = creer();
  avancer(1000);
  assert.strictEqual(entrants(engine).length, 0);
  avancer(2000);
  assert.strictEqual(entrants(engine).length, 1);
});

test('appel suivant : dialogue ARM puis pitch de l\'appelant, dossier créé', () => {
  const { engine, avancer } = creer();
  avancer(3000);
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  assert.ok(appel);
  assert.strictEqual(appel.statut, 'prise_en_charge');
  assert.deepStrictEqual(appel.dialogue.map((l) => l.texte), ['Le SAMU, j\'écoute.']);
  avancer(1500);
  assert.strictEqual(appel.dialogue[1].qui, 'APPELANT');
  assert.strictEqual(appel.dialogue[1].texte, 'Une personne vient de tomber dans la rue !');
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.strictEqual(dossier.numero, '261210-0001');
  assert.strictEqual(dossier.appelant.telephone, appel.telephone);
  assert.strictEqual(entrants(engine).length, 0);
});

test('pas de second appel tant qu\'un appel est en ligne', () => {
  const { engine } = creer();
  engine.genererAppel();
  engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const premier = engine.appelActif('local');
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  assert.strictEqual(engine.appelActif('local'), premier);
  assert.strictEqual(entrants(engine).length, 1);
});

test('mise en attente, reprise puis raccrocher', () => {
  const { engine } = creer();
  const a = engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  engine.dispatch('local', { type: 'METTRE_EN_ATTENTE' });
  assert.strictEqual(a.statut, 'en_attente');
  assert.strictEqual(engine.appelActif('local'), null);
  engine.dispatch('local', { type: 'REPRENDRE_APPEL', appelId: a.id });
  assert.strictEqual(a.statut, 'prise_en_charge');
  engine.dispatch('local', { type: 'RACCROCHER' });
  assert.strictEqual(a.statut, 'termine');
  assert.strictEqual(engine.appelActif('local'), null);
});

test('l\'appelant ne répond plus si l\'appel a été mis en attente', () => {
  const { engine, avancer } = creer();
  const a = engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  engine.dispatch('local', { type: 'METTRE_EN_ATTENTE' });
  avancer(2000);
  assert.ok(!a.dialogue.some((l) => l.qui === 'APPELANT'));
});

test('questions : réponse du scénario', () => {
  const { engine, avancer } = creer();
  const a = engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'age' });
  avancer(1500);
  assert.strictEqual(a.dialogue.at(-1).texte, 'Je dirais 60, 65 ans.');
  // réponse propre à la variante « avc »
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'visage' });
  avancer(1500);
  assert.match(a.dialogue.at(-1).texte, /tordue/);
  assert.deepStrictEqual(a.questionsPosees, ['age', 'visage']);
});

test('mise à jour du dossier : champs autorisés seulement', () => {
  const { engine } = creer();
  engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const d = engine.trouverDossier(engine.appelActif('local').dossierId);
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: d.id, champ: 'circonstances.adresse', valeur: '12 rue Victor Hugo' });
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: d.id, champ: 'regulation.priorite', valeur: 'P1' });
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: d.id, champ: 'statut', valeur: 'pirate' });
  assert.strictEqual(d.circonstances.adresse, '12 rue Victor Hugo');
  assert.strictEqual(d.regulation.priorite, 'P1');
  assert.strictEqual(d.statut, 'actif');
});

test('l\'état est sérialisable (pour l\'IPC et le futur réseau)', () => {
  const { engine } = creer();
  engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const s = engine.getState();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s);
});

const decrocher = (engine) => {
  engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  return { appel, dossier: engine.trouverDossier(appel.dossierId) };
};

test('raccrocher sans moyen engagé : dossier terminé', () => {
  const { engine } = creer();
  const { appel, dossier } = decrocher(engine);
  assert.strictEqual(dossier.statut, 'actif');
  engine.dispatch('local', { type: 'RACCROCHER' });
  assert.strictEqual(appel.statut, 'termine');
  assert.strictEqual(dossier.statut, 'termine');
  assert.strictEqual(dossier.fin, 'Sans moyen engagé');
});

test('raccrocher avec un moyen engagé : le dossier reste actif', () => {
  const { engine, avancer } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'SMUR1' });
  const v = engine.trouverVehicule('SMUR1');
  assert.strictEqual(v.statut, 'engage');
  assert.strictEqual(v.dossierId, dossier.id);
  engine.dispatch('local', { type: 'RACCROCHER' });
  assert.strictEqual(dossier.statut, 'actif');
  // un moyen déjà engagé ne peut pas l'être une seconde fois
  const autre = decrocher(engine).dossier;
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'SMUR1' });
  assert.strictEqual(v.dossierId, dossier.id);
  assert.strictEqual(autre.moyens.length, 0);
  // arrivée sur place après le trajet
  avancer(200000);
  assert.strictEqual(v.statut, 'sur_place');
});

test('clôturer un dossier libère ses moyens', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'AP1' });
  engine.dispatch('local', { type: 'CLOTURER_DOSSIER', dossierId: dossier.id });
  assert.strictEqual(dossier.statut, 'actif', 'refusé tant que l\'appel est en ligne');
  engine.dispatch('local', { type: 'RACCROCHER' });
  engine.dispatch('local', { type: 'CLOTURER_DOSSIER', dossierId: dossier.id });
  assert.strictEqual(dossier.statut, 'termine');
  assert.strictEqual(engine.trouverVehicule('AP1').statut, 'disponible');
  assert.ok(dossier.moyens[0].libereA);
});

test('transfert RM : appel en régulation, dossier en attente RM, ARM libre', () => {
  const { engine } = creer();
  const { appel, dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'TRANSFERER_RM' });
  assert.strictEqual(appel.statut, 'regulation');
  assert.strictEqual(dossier.statut, 'attente_rm');
  assert.strictEqual(engine.appelActif('local'), null);
});

test('chaque scénario répond à toutes les questions, ses variantes sont valides', () => {
  const { QUESTIONS, MOTIFS } = require('../src/shared/catalog');
  const { SCENARIOS } = require('../src/shared/scenarios');
  const ids = new Set(QUESTIONS.map((q) => q.id));
  assert.strictEqual(SCENARIOS.length, 3);
  for (const s of SCENARIOS) {
    assert.strictEqual(s.variantes.length, 5, s.id);
    for (const id of ids) assert.ok(s.reponses[id], `${s.id} : ${id}`);
    for (const v of s.variantes) {
      const cles = [...Object.keys(v.reponses), ...Object.keys(v.apresContreAppel || {})];
      for (const k of cles) assert.ok(ids.has(k), `${s.id}/${v.id} : ${k}`);
      assert.ok(MOTIFS.includes(v.attendu.motif), `${s.id}/${v.id} : motif`);
    }
  }
});

test('les variantes donnent des réponses différentes', () => {
  const sc = require('../src/shared/scenarios');
  // la situation peut évoluer au contre-appel
  assert.notStrictEqual(
    sc.reponse('detresse-respiratoire', 'fausse-route', 'respire'),
    sc.reponse('detresse-respiratoire', 'fausse-route', 'respire', true),
  );
  assert.notStrictEqual(sc.reponse('chute-rue', 'avc', 'visage'), sc.reponse('chute-rue', 'entorse', 'visage'));
  assert.notStrictEqual(sc.pitch('chute-rue', 'avc'), sc.pitch('chute-rue', 'entorse'));
});

test('contre-appel : nouvel appel en ligne rattaché au dossier', () => {
  const { engine, avancer } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'SMUR1' });
  engine.dispatch('local', { type: 'RACCROCHER' });
  engine.dispatch('local', { type: 'CONTRE_APPEL', dossierId: dossier.id });
  const ca = engine.appelActif('local');
  assert.strictEqual(ca.type, 'contre_appel');
  assert.strictEqual(ca.dossierId, dossier.id);
  assert.strictEqual(dossier.appelIds.length, 2);
  avancer(1500);
  assert.strictEqual(ca.dialogue.at(-1).qui, 'APPELANT');
});

test('réouvrir un dossier terminé', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'RACCROCHER' });
  assert.strictEqual(dossier.statut, 'termine');
  engine.dispatch('local', { type: 'CONTRE_APPEL', dossierId: dossier.id });
  assert.strictEqual(engine.appelActif('local'), null, 'pas de contre-appel sur un dossier terminé');
  engine.dispatch('local', { type: 'REOUVRIR_DOSSIER', dossierId: dossier.id });
  assert.strictEqual(dossier.statut, 'actif');
  assert.strictEqual(dossier.fin, null);
});

test('modification groupée du dossier (fenêtre dossier)', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', {
    type: 'MAJ_DOSSIER_MULTI',
    dossierId: dossier.id,
    champs: { 'patient.nom': 'Bernard', 'regulation.motif': "Signes d'AVC", statut: 'pirate' },
  });
  assert.strictEqual(dossier.patient.nom, 'Bernard');
  assert.strictEqual(dossier.regulation.motif, "Signes d'AVC");
  assert.strictEqual(dossier.statut, 'actif');
  assert.match(dossier.journal.at(-1).texte, /2 champs/);
});

test('valeurs pré-remplies du dossier', () => {
  const { engine } = creer();
  const { appel, dossier } = decrocher(engine);
  assert.strictEqual(dossier.appelant.rappel, appel.telephone);
  assert.strictEqual(dossier.appelant.provenance, 'Ligne 15');
  assert.strictEqual(dossier.circonstances.nbVictimes, '1');
});
