const test = require('node:test');
const assert = require('node:assert');
const { GameEngine } = require('../src/shared/engine');

// Moteur avec horloge et minuteries manuelles, pour des tests déterministes.
function creer() {
  let t = new Date(2026, 11, 10, 11, 45).getTime();
  const enAttente = [];
  const engine = new GameEngine({
    now: () => t,
    random: () => 0.5,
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
});

test('mise à jour du dossier : champs autorisés seulement', () => {
  const { engine } = creer();
  engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const d = engine.trouverDossier(engine.appelActif('local').dossierId);
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: d.id, champ: 'intervention.adresse', valeur: '12 rue Victor Hugo' });
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: d.id, champ: 'priorite', valeur: 'P1' });
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: d.id, champ: 'statut', valeur: 'pirate' });
  assert.strictEqual(d.intervention.adresse, '12 rue Victor Hugo');
  assert.strictEqual(d.priorite, 'P1');
  assert.strictEqual(d.statut, 'ouvert');
});

test('l\'état est sérialisable (pour l\'IPC et le futur réseau)', () => {
  const { engine } = creer();
  engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const s = engine.getState();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s);
});
