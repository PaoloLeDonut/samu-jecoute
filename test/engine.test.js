const test = require('node:test');
const assert = require('node:assert');
const { GameEngine } = require('../src/shared/engine');
const { distanceKm: geoDistance } = require('../src/shared/geo');
const sc = require('../src/shared/scenarios');

// Moteur avec horloge et minuteries manuelles, pour des tests déterministes.
// Par défaut, tous les VSAV sont disponibles et les moyens ne tournent pas,
// pour que les tests ne dépendent pas du tirage de la flotte.
function creer({ premierAppelMs = 3000, flotteReelle = false, ...options } = {}) {
  let t = new Date(2026, 11, 10, 11, 45).getTime();
  const enAttente = [];
  const engine = new GameEngine({
    now: () => t,
    random: () => 0, // → scénario « chute-rue », variante « avc »
    schedule: (fn, ms) => enAttente.push({ fn, at: t + ms }),
    premierAppelMs,
    premiereRotationMs: flotteReelle ? undefined : 1e12,
    // Pas d'aléa supplémentaire par défaut (testés à part).
    traits: false,
    probaDegradation: 0,
    probaNovi: 0,
    echelleTrajets: 0.5,
    trafic: false,
    aleas: false,
    accords: false,
    ...options,
  });
  if (!flotteReelle) {
    for (const v of engine.state.vehicules) if (v.type === 'VSAV' && v.statut === 'indisponible') v.statut = 'disponible';
  }
  // Avance l'horloge seconde par seconde (minuteries puis tick du moteur).
  const avancer = (ms) => {
    const fin = t + ms;
    while (t < fin) {
      t = Math.min(fin, t + 1000);
      for (const p of enAttente.splice(0).sort((a, b) => a.at - b.at)) {
        if (p.at <= t) p.fn(); else enAttente.push(p);
      }
      engine.tick();
    }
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

test('décrocher un second appel met le premier en attente', () => {
  const { engine } = creer();
  engine.genererAppel();
  engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const premier = engine.appelActif('local');
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const second = engine.appelActif('local');
  assert.notStrictEqual(second, premier);
  assert.strictEqual(premier.statut, 'en_attente');
  assert.strictEqual(entrants(engine).length, 0);
  // Reprendre le premier met le second en attente à son tour.
  engine.dispatch('local', { type: 'REPRENDRE_APPEL', appelId: premier.id });
  assert.strictEqual(engine.appelActif('local'), premier);
  assert.strictEqual(second.statut, 'en_attente');
  // Plus d'appel entrant : la ligne en cours n'est pas lâchée pour rien.
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  assert.strictEqual(engine.appelActif('local'), premier);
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
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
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

/** Décroche un nouvel appel (scénario imposé si précisé). */
const decrocher = (engine, scenarioId, varianteId) => {
  const nouveau = engine.genererAppel();
  if (scenarioId) Object.assign(nouveau, { scenarioId, varianteId });
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  return { appel, dossier: engine.trouverDossier(appel.dossierId) };
};

// Lunel (centre de la commune).
const LUNEL = { commune: 'Lunel', lat: 43.68215, lon: 4.13476, precision: 'commune' };
const localiser = (engine, dossier, lieu = LUNEL) => engine.dispatch('local', { type: 'LOCALISER', dossierId: dossier.id, ...lieu });

test('raccrocher sans moyen engagé : dossier terminé', () => {
  const { engine } = creer();
  const { appel, dossier } = decrocher(engine);
  assert.strictEqual(dossier.statut, 'actif');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(appel.statut, 'termine');
  assert.strictEqual(dossier.statut, 'termine');
  assert.strictEqual(dossier.fin, 'Sans moyen engagé');
});

test('raccrocher avec un moyen engagé : le dossier reste actif', () => {
  const { engine, avancer } = creer();
  const { dossier } = decrocher(engine);
  // pas d'engagement tant que le lieu n'est pas localisé
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  assert.strictEqual(dossier.moyens.length, 0);
  assert.match(engine.state.operateurs.local.message.texte, /localisé/);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  const v = engine.trouverVehicule('VLM_LUNEL');
  assert.strictEqual(v.statut, 'alerte');
  assert.strictEqual(v.dossierId, dossier.id);
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'actif');
  // un moyen déjà engagé ne peut pas l'être une seconde fois
  const autre = decrocher(engine).dossier;
  localiser(engine, autre);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  assert.strictEqual(v.dossierId, dossier.id);
  assert.strictEqual(autre.moyens.length, 0);
  // déclenchement, puis route, puis arrivée sur place
  avancer(60000);
  assert.strictEqual(v.statut, 'en_route');
  avancer(60000);
  assert.strictEqual(v.statut, 'sur_place');
  assert.ok(dossier.secoursA);
});

test('clôturer un dossier libère ses moyens', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  engine.dispatch('local', { type: 'CLOTURER_DOSSIER', dossierId: dossier.id });
  assert.strictEqual(dossier.statut, 'actif', 'refusé tant que l\'appel est en ligne');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.dispatch('local', { type: 'CLOTURER_DOSSIER', dossierId: dossier.id });
  assert.strictEqual(dossier.statut, 'termine');
  // pas encore parti : de nouveau disponible tout de suite
  assert.strictEqual(engine.trouverVehicule('VSAV_200').statut, 'disponible');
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
  assert.ok(SCENARIOS.length >= 100, `${SCENARIOS.length} scénarios`);
  assert.strictEqual(new Set(SCENARIOS.map((s) => s.id)).size, SCENARIOS.length);
  for (const s of SCENARIOS) {
    assert.strictEqual(s.variantes.length, 5, s.id);
    // Une réponse pour chaque question (celle du scénario ou la réponse par défaut).
    for (const q of QUESTIONS) assert.ok(s.reponses[q.id] || (s.bases && s.bases.H[q.id]) || q.defaut, `${s.id} : ${q.id}`);
    for (const v of s.variantes) {
      const etats = v.clinique ? Object.values(v.clinique.etats) : [];
      const cles = [...Object.keys(v.reponses), ...etats.flatMap((e) => Object.keys(e.reponses || {}))];
      for (const k of cles) assert.ok(ids.has(k), `${s.id}/${v.id} : ${k}`);
      assert.ok(MOTIFS.includes(v.attendu.motif), `${s.id}/${v.id} : motif`);
      assert.ok(v.bilan, `${s.id}/${v.id} : bilan`);
      if (v.clinique) {
        // Règles cohérentes : états connus, consignes connues.
        const { CONSIGNES } = require('../src/shared/catalog');
        assert.ok(v.clinique.etats[v.clinique.initial], `${v.id} : état initial`);
        for (const r of v.clinique.regles) {
          assert.ok(v.clinique.etats[r.de], `${v.id} : ${r.de}`);
          if (r.vers) assert.ok(v.clinique.etats[r.vers], `${v.id} : ${r.vers}`);
          for (const i of r.issues || []) assert.ok(v.clinique.etats[i.vers], `${v.id} : issue ${i.vers}`);
          if (r.issues) assert.ok(Math.abs(r.issues.reduce((t, i) => t + i.proba, 0) - 1) < 1e-9, `${v.id} : probabilités des issues`);
          if (r.consigne) assert.ok(CONSIGNES.some((c) => c.id === r.consigne), `${v.id} : ${r.consigne}`);
          assert.ok(r.consigne || r.apresS != null, `${v.id} : règle sans déclencheur`);
        }
      }
    }
  }
});

test('les variantes donnent des réponses différentes', () => {
  // la réponse dépend de l'état du patient
  assert.notStrictEqual(
    sc.reponse('detresse-respiratoire', 'fausse-route', 'respire', 'etouffe'),
    sc.reponse('detresse-respiratoire', 'fausse-route', 'respire', 'desobstrue'),
  );
  assert.notStrictEqual(sc.reponse('chute-rue', 'avc', 'visage'), sc.reponse('chute-rue', 'entorse', 'visage'));
  assert.notStrictEqual(sc.pitch('chute-rue', 'avc'), sc.pitch('chute-rue', 'entorse'));
});

test('contre-appel : nouvel appel en ligne rattaché au dossier', () => {
  const { engine, avancer } = creer();
  const { dossier } = decrocher(engine);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.dispatch('local', { type: 'CONTRE_APPEL', dossierId: dossier.id });
  const ca = engine.appelActif('local');
  assert.strictEqual(ca.type, 'contre_appel');
  assert.strictEqual(ca.dossierId, dossier.id);
  assert.strictEqual(dossier.appelIds.length, 2);
  assert.strictEqual(ca.sonneSortant, true, 'ça sonne : prédécroché');
  avancer(2500);
  assert.strictEqual(ca.sonneSortant, false, 'l\'appelant a décroché');
  avancer(1500);
  assert.strictEqual(ca.dialogue.at(-1).qui, 'APPELANT');
});

test('réouvrir un dossier terminé', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'TRANSFERER_RM' }); // régulé : dossier « terminé », pas « autres »
  engine.dispatch('local', { type: 'CONNEXION', nom: 'X', prenom: 'Y', fonction: 'MR' });
  const appel = engine.state.appels.find((a) => a.dossierId === dossier.id);
  engine.state.operateurs.mr1 = { ...engine.operateur('mr1'), fonction: 'MR' };
  engine.prendreRegulation('mr1', appel.id);
  engine.dispatch('mr1', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine');
  assert.notStrictEqual(dossier.classe, 'autres');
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
    champs: { 'patient.nom': 'Bernard', 'regulation.motif': 'NEUR01 - Signes d\'AVC', statut: 'pirate' },
  });
  assert.strictEqual(dossier.patient.nom, 'Bernard');
  assert.strictEqual(dossier.regulation.motif, 'NEUR01 - Signes d\'AVC');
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

// ---- v0.4 : consignes, évolution du patient, moyens, bilans, orientation ----

test('fausse route : sans désobstruction en 45 s, arrêt respiratoire', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocher(engine, 'detresse-respiratoire', 'fausse-route');
  assert.strictEqual(dossier.clinique.etat, 'etouffe');
  avancer(44000);
  assert.strictEqual(dossier.clinique.etat, 'etouffe');
  avancer(2000);
  assert.strictEqual(dossier.clinique.etat, 'arret_respi');
  // l'appelant le signale immédiatement puisqu'il est en ligne
  assert.match(appel.dialogue.at(-1).texte, /respire plus/);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'respire' });
  avancer(1500);
  assert.match(appel.dialogue.at(-1).texte, /respire plus/);
  // la désobstruction n'est plus possible, la RCP oui
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'desobstruction' });
  avancer(1500);
  assert.strictEqual(dossier.clinique.etat, 'arret_respi');
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'rcp' });
  avancer(1500);
  assert.strictEqual(dossier.clinique.etat, 'rcp');
  assert.deepStrictEqual(appel.consignesDonnees, ['desobstruction', 'rcp']);
});

test('fausse route : la désobstruction à temps sauve le patient', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocher(engine, 'detresse-respiratoire', 'fausse-route');
  avancer(10000);
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'desobstruction' });
  avancer(1500);
  assert.strictEqual(dossier.clinique.etat, 'desobstrue');
  assert.match(appel.dialogue.at(-1).texte, /sorti/);
  avancer(120000);
  assert.strictEqual(dossier.clinique.etat, 'desobstrue', 'plus d\'aggravation');
});

test('aggravation hors ligne : l\'appelant rappelle sur le même dossier', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'detresse-respiratoire', 'fausse-route');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.dispatch('local', { type: 'REOUVRIR_DOSSIER', dossierId: dossier.id });
  avancer(46000);
  const rappel = engine.state.appels.find((a) => a.type === 'rappel');
  assert.ok(rappel, 'rappel entrant');
  assert.strictEqual(rappel.dossierId, dossier.id);
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  assert.strictEqual(engine.appelActif('local'), rappel);
  assert.strictEqual(engine.state.dossiers.length, 1, 'pas de nouveau dossier');
  avancer(1500);
  assert.match(rappel.dialogue.at(-1).texte, /encore moi/);
});

test('l\'arrivée des secours arrête l\'aggravation', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'detresse-respiratoire', 'asthme');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  avancer(150000);
  assert.ok(dossier.secoursA);
  avancer(600000);
  assert.strictEqual(dossier.clinique.etat, 'crise');
});

test('bilan flash puis bilan complet, orientation, retour et clôture automatique', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' }); // CIS Lunel
  const v = engine.trouverVehicule('VSAV_200');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.strictEqual(v.statut, 'sur_place');
  avancer(75000);
  const flash = dossier.bilans.find((b) => b.type === 'flash');
  assert.ok(flash, 'patient grave sans SMUR : bilan flash');
  assert.match(flash.texte, /SMUR/);
  // Tant que la demande de SMUR n'est pas tranchée, pas de bilan complet.
  avancer(200000);
  assert.ok(!dossier.bilans.some((b) => b.type === 'complet'));
  engine.dispatch('local', { type: 'ORIENTER', vehiculeId: v.id, hopitalId: 'CHU_LAP' });
  assert.strictEqual(v.statut, 'sur_place', 'pas d\'orientation avant la décision');
  // Le régulateur refuse le renfort : le VSAV passe son bilan.
  engine.dispatch('local', { type: 'REFUSER_SMUR', dossierId: dossier.id, bilanId: flash.id });
  assert.ok(flash.traite);
  avancer(20000);
  assert.strictEqual(v.statut, 'bilan');
  const complet = dossier.bilans.find((b) => b.type === 'complet');
  // Un VSAV passe un bilan secouriste : pas de diagnostic (ECG).
  assert.match(complet.texte, /BILAN SECOURISTE/);
  assert.doesNotMatch(complet.texte, /sus-décalage/);
  engine.dispatch('local', { type: 'ORIENTER', vehiculeId: v.id, hopitalId: 'CHU_LAP' });
  assert.strictEqual(v.statut, 'transport');
  assert.ok(dossier.bilans.every((b) => b.traite));
  assert.strictEqual(dossier.moyens[0].hopital, 'CHU Lapeyronie');
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.strictEqual(v.statut, 'hopital');
  avancer(100000);
  assert.strictEqual(v.statut, 'retour');
  assert.strictEqual(v.dossierId, null);
  assert.strictEqual(dossier.statut, 'termine');
  assert.match(dossier.fin, /Lapeyronie/);
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.strictEqual(v.statut, 'disponible');
});

test('demande de SMUR : le SMUR engagé, le bilan secouriste disparaît et l\'orientation attend le SMUR', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  avancer(v.mission.arriveeA - engine.now() + 1000);
  avancer(75000);
  const flash = dossier.bilans.find((b) => b.type === 'flash');
  assert.ok(flash && !flash.traite);
  // Décision : envoi d'un SMUR. Le bilan flash disparaît.
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  assert.ok(flash.traite);
  assert.match(flash.suite, /VLM/);
  // Le SMUR est en route : pas d'orientation possible.
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP' });
  assert.notStrictEqual(v.statut, 'transport', 'orientation refusée avant le bilan du SMUR');
  assert.match(engine.state.operateurs.local.message.texte, /bilan de VLM/i);
  avancer(600000);
  // Le VSAV n'a pas passé de bilan complet : c'est le SMUR qui l'a fait.
  assert.ok(!dossier.bilans.some((b) => b.type === 'complet' && b.vehiculeId === 'VSAV_200'));
  const complet = dossier.bilans.find((b) => b.type === 'complet');
  assert.strictEqual(complet.vehiculeId, 'VLM_LUNEL');
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP' });
  assert.strictEqual(v.statut, 'transport');
  // Notifications : arrivée du SMUR et bilan médical.
  const types = engine.state.notifications.map((n) => n.type);
  assert.ok(types.includes('smur') && types.includes('bilan_flash') && types.includes('bilan'));
});

test('pas de bilan flash quand un SMUR est engagé', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  avancer(400000);
  assert.strictEqual(dossier.bilans.length, 1, 'un seul bilan complet');
  assert.strictEqual(dossier.bilans[0].type, 'complet');
  assert.strictEqual(dossier.bilans[0].vehiculeId, 'VLM_LUNEL', 'le VLM passe le bilan');
  assert.strictEqual(engine.trouverVehicule('VSAV_200').statut, 'bilan');
  // orientation du dossier : le VSAV transporte, le VLM l'accompagne
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP' });
  assert.strictEqual(engine.trouverVehicule('VSAV_200').statut, 'transport');
  assert.strictEqual(engine.trouverVehicule('VLM_LUNEL').statut, 'transport');
});

test('VSAV seul sur place : il passe le bilan quand le SMUR est libéré', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'parietale');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  const vsav = engine.trouverVehicule('VSAV_200');
  avancer(vsav.mission.arriveeA - engine.now() + 1000);
  // Le VLM est libéré avant d'arriver : le VSAV ne doit pas attendre indéfiniment.
  engine.dispatch('local', { type: 'LIBERER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  avancer(400000);
  assert.strictEqual(dossier.bilans.length, 1);
  assert.strictEqual(dossier.bilans[0].vehiculeId, 'VSAV_200');
});

test('laisser sur place : le moyen rentre, le dossier se clôt', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'parietale');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(400000);
  const v = engine.trouverVehicule('VSAV_200');
  assert.strictEqual(v.statut, 'bilan');
  assert.strictEqual(dossier.bilans.length, 1, 'pas de flash pour un patient non grave');
  engine.dispatch('local', { type: 'ORIENTER', vehiculeId: v.id, hopitalId: null });
  assert.strictEqual(v.statut, 'retour');
  assert.strictEqual(dossier.statut, 'termine');
  assert.match(dossier.fin, /Laissé sur place/);
  // un moyen qui rentre est engageable, sans délai de déclenchement
  const autre = decrocher(engine).dossier;
  localiser(engine, autre);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  assert.strictEqual(v.statut, 'en_route');
});

test('commune saisie à la main : localisée au centre de la commune', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'circonstances.commune', valeur: 'saint jean de vedas' });
  assert.strictEqual(dossier.localisation.commune, 'Saint-Jean-de-Védas');
  assert.strictEqual(dossier.localisation.precision, 'commune');
  // commune inconnue ou saisie partielle : la localisation ne bouge pas
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'circonstances.commune', valeur: 'Paris' });
  assert.strictEqual(dossier.localisation.commune, 'Saint-Jean-de-Védas');
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'circonstances.commune', valeur: 'Mont' });
  assert.strictEqual(dossier.localisation.commune, 'Saint-Jean-de-Védas');
  // coordonnées hors Hérault refusées
  engine.dispatch('local', { type: 'LOCALISER', dossierId: dossier.id, commune: 'Paris', lat: 48.85, lon: 2.35 });
  assert.strictEqual(dossier.localisation.commune, 'Saint-Jean-de-Védas');
});

test('adresse puis commune : la localisation précise est conservée', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'LOCALISER', dossierId: dossier.id, adresse: '12 Rue Victor Hugo', commune: 'Lunel', lat: 43.676, lon: 4.135, precision: 'adresse' });
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'circonstances.commune', valeur: 'Lunel' });
  assert.strictEqual(dossier.localisation.precision, 'adresse');
  assert.strictEqual(dossier.localisation.lat, 43.676);
});

test('la commune de l\'appel est dans l\'Hérault et utilisée dans les réponses', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel } = decrocher(engine);
  const { commune } = require('../src/shared/geo');
  assert.ok(commune(appel.lieu.commune), appel.lieu.commune);
  assert.ok(appel.lieu.adresse && appel.lieu.lat > 43 && appel.lieu.lat < 44.2);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'commune' });
  avancer(1500);
  assert.strictEqual(appel.dialogue.at(-1).texte, `À ${appel.lieu.commune}.`);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'adresse' });
  avancer(1500);
  assert.ok(appel.dialogue.at(-1).texte.includes(appel.lieu.adresse));
});

test('flotte : moyens de l\'Hérault, ASSU partiellement de garde', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const v = engine.state.vehicules;
  const assu = v.filter((x) => x.type === 'ASSU');
  assert.ok(assu.some((x) => x.statut === 'hors_garde'));
  assert.ok(assu.some((x) => x.statut === 'disponible'));
  for (const s of new Set(assu.map((x) => x.secteur))) {
    assert.ok(assu.some((x) => x.secteur === s && x.statut === 'disponible'), `secteur ${s}`);
  }
  for (const x of v) {
    assert.ok(x.position.lat > 43 && x.position.lat < 44.2 && x.position.lon > 2.5 && x.position.lon < 4.3, x.id);
  }
  // hors garde : pas engageable
  const { dossier } = decrocher(engine);
  localiser(engine, dossier);
  const hg = assu.find((x) => x.statut === 'hors_garde');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: hg.id });
  assert.strictEqual(hg.dossierId, null);
});

test('motifs codifiés uniques et consignes', () => {
  const { MOTIFS, CONSIGNES } = require('../src/shared/catalog');
  const codes = MOTIFS.map((m) => m.split(' - ')[0]);
  assert.strictEqual(new Set(codes).size, codes.length);
  assert.ok(codes.every((c) => /^[A-Z]+\d{2}$/.test(c)));
  assert.ok(MOTIFS.includes('ACR02 - Arrêt cardio-respiratoire enfant'));
  assert.ok(['rcp', 'desobstruction', 'pls'].every((id) => CONSIGNES.some((c) => c.id === id)));
});

test('géocodage : seules les adresses de l\'Hérault sont gardées', async () => {
  const { chercherAdresses } = require('../src/main/geocodage');
  let url = '';
  const faux = async (u) => {
    url = u;
    return {
      ok: true,
      json: async () => ({
        features: [
          { geometry: { coordinates: [4.13, 43.67] }, properties: { label: '12 Avenue Victor Hugo 34400 Lunel', name: '12 Avenue Victor Hugo', city: 'Lunel', postcode: '34400', citycode: '34145', type: 'housenumber' } },
          { geometry: { coordinates: [2.3, 48.8] }, properties: { label: '12 Avenue Victor Hugo 75016 Paris', name: '12 Avenue Victor Hugo', city: 'Paris', postcode: '75016', citycode: '75116', type: 'housenumber' } },
        ],
      }),
    };
  };
  const r = await chercherAdresses('12 avenue victor hugo', faux);
  assert.match(url, /data\.geopf\.fr\/geocodage\/search/);
  assert.match(url, /depcode=34/, 'tout le département');
  await chercherAdresses('12 avenue victor hugo', faux, { commune: 'Lunel' });
  assert.match(url, /citycode=34145/, 'une commune précise');
  assert.doesNotMatch(url, /depcode/);
  assert.strictEqual(r.length, 1);
  assert.deepStrictEqual(
    { adresse: r[0].adresse, commune: r[0].commune, lat: r[0].lat, lon: r[0].lon },
    { adresse: '12 Avenue Victor Hugo', commune: 'Lunel', lat: 43.67, lon: 4.13 },
  );
  assert.deepStrictEqual(await chercherAdresses('ab', faux), [], 'trop court');
  assert.deepStrictEqual(await chercherAdresses('rue de la paix', async () => { throw new Error('hors ligne'); }), []);
});

test('VSAV : une partie indisponible dans chaque caserne, au moins un disponible', () => {
  const { engine } = creer({ premierAppelMs: 1e12, flotteReelle: true });
  const vsav = engine.state.vehicules.filter((v) => v.type === 'VSAV');
  assert.ok(vsav.some((v) => v.statut === 'indisponible'));
  for (const base of new Set(vsav.map((v) => v.base))) {
    assert.ok(vsav.some((v) => v.base === base && v.statut === 'disponible'), base);
  }
});

test('rotation des moyens : ASSU et VSAV changent de disponibilité', () => {
  let t = new Date(2026, 11, 10, 9, 0).getTime(); // de jour : garde ambulancière complète
  let graine = 1;
  const random = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const engine = new GameEngine({ now: () => t, random, schedule: () => {}, premierAppelMs: 1e12 });
  const photo = () => engine.state.vehicules.map((v) => v.statut).join();
  const avant = photo();
  for (let i = 0; i < 40; i++) { t += 300000; engine.tick(); }
  assert.notStrictEqual(photo(), avant);
  assert.ok(engine.state.mainCourante.some((l) => /ASSU/.test(l.texte)));
  assert.ok(engine.state.mainCourante.some((l) => /VSAV|indisponible|disponible/.test(l.texte)));
  // chaque secteur ASSU garde une ambulance de garde, chaque caserne un VSAV
  const v = engine.state.vehicules;
  for (const s of new Set(v.filter((x) => x.type === 'ASSU').map((x) => x.secteur))) {
    assert.ok(v.some((x) => x.type === 'ASSU' && x.secteur === s && x.statut === 'disponible'), s);
  }
  for (const b of new Set(v.filter((x) => x.type === 'VSAV').map((x) => x.base))) {
    assert.ok(v.some((x) => x.type === 'VSAV' && x.base === b && x.statut === 'disponible'), b);
  }
});

test('connexion : nom, prénom et fonction de l\'opérateur', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('local', { type: 'CONNEXION', nom: 'Martin', prenom: 'Julie', fonction: 'ARM' });
  const op = engine.getState().operateurs.local;
  assert.deepStrictEqual([op.nom, op.prenom, op.fonction, op.connecte], ['Martin', 'Julie', 'ARM', true]);
});

test('médecin régulateur : reçoit des appels transférés et choisit lequel prendre', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1000 });
  engine.dispatch('local', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  avancer(1000);
  // pas d'appel entrant : un ARM automatique a déjà pris l'appel et le transfère
  assert.strictEqual(entrants(engine).length, 0);
  const appel = engine.getState().appels.find((a) => a.statut === 'regulation');
  assert.ok(appel);
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.strictEqual(dossier.statut, 'attente_rm');
  assert.ok(dossier.regulation.motif && dossier.regulation.priorite);
  assert.ok(dossier.circonstances.adresse && dossier.localisation);
  // un MR ne prend pas d'appel « normal » ni ne transfère
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  assert.strictEqual(engine.appelActif('local'), null);
  engine.dispatch('local', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  assert.strictEqual(engine.appelActif('local'), appel);
  assert.strictEqual(dossier.statut, 'actif');
  assert.strictEqual(dossier.regulePar, 'Dr House');
  assert.strictEqual(appel.dialogue.at(-1).qui, 'MR');
  engine.dispatch('local', { type: 'TRANSFERER_RM' });
  assert.strictEqual(engine.appelActif('local'), appel);
  // conseil sans moyen : le dossier se termine
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine');
  assert.match(dossier.fin, /Conseil médical/);
});

test('déconnexion : l\'appel en cours retourne en file', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('local', { type: 'CONNEXION', nom: 'A', prenom: 'B', fonction: 'ARM' });
  const a = engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  engine.dispatch('local', { type: 'DECONNEXION' });
  assert.strictEqual(a.statut, 'en_attente');
  assert.strictEqual(engine.appelActif('local'), null);
});

test('toutes les variantes se jouent : questions, consignes, bilans', () => {
  const { QUESTIONS, CONSIGNES } = require('../src/shared/catalog');
  for (const s of sc.SCENARIOS) {
    for (const v of s.variantes) {
      const etats = v.clinique ? Object.keys(v.clinique.etats) : [null];
      for (const e of etats) {
        for (const q of QUESTIONS) assert.ok(sc.reponse(s.id, v.id, q.id, e), `${s.id}/${v.id}/${e}/${q.id}`);
        assert.ok(sc.bilan(s.id, v.id, e, 'complet'), `${s.id}/${v.id}/${e} : bilan`);
        for (const c of CONSIGNES) sc.effetConsigne(s.id, v.id, e, c.id);
      }
    }
  }
});

test('bilans : secouriste court, médical détaillé sans demande de SMUR, infirmier peut en demander', () => {
  const { composerBilan, niveauBilan } = require('../src/shared/scenarios/bilans');
  assert.deepStrictEqual(['VSAV', 'ASSU', 'VLSM', 'VLM', 'AR'].map(niveauBilan),
    ['secouriste', 'secouriste', 'infirmier', 'medical', 'medical']);
  for (const s of sc.SCENARIOS) {
    for (const v of s.variantes) {
      const o = {
        texte: sc.bilan(s.id, v.id, null, 'complet'),
        grave: sc.estGrave(s.id, v.id, null),
        motif: v.attendu.motif,
        hypothese: v.titre,
        reponse: (q) => sc.reponse(s.id, v.id, q, null),
      };
      const secouriste = composerBilan({ ...o, niveau: 'secouriste' });
      const medical = composerBilan({ ...o, niveau: 'medical' });
      assert.ok(secouriste.length < medical.length, `${s.id}/${v.id}`);
      assert.doesNotMatch(medical, /SMUR(?!\))/, `${s.id}/${v.id} : le SMUR ne demande pas de SMUR`);
      assert.match(medical, /Hypothèse diagnostique/);
      assert.doesNotMatch(secouriste, /Hypothèse|ECG/);
    }
  }
});

test('orientation : l\'équipe SMUR peut faire retour base, le VSAV transporte', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(400000);
  const vlm = engine.trouverVehicule('VLM_LUNEL');
  assert.match(dossier.bilans[0].texte, /BILAN MÉDICAL/);
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP', smurTransporte: false });
  assert.strictEqual(engine.trouverVehicule('VSAV_200').statut, 'transport');
  assert.strictEqual(vlm.statut, 'retour');
});

test('transport médicalisé : la VLM roule derrière le VSAV, à sa vitesse', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(400000);
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP', smurTransporte: true });
  const vsav = engine.trouverVehicule('VSAV_200');
  const vlm = engine.trouverVehicule('VLM_LUNEL');
  assert.strictEqual(vsav.statut, 'transport');
  assert.strictEqual(vlm.statut, 'transport');
  assert.strictEqual(vlm.mission.arriveeA, vsav.mission.arriveeA);
  avancer(60000);
  const p1 = engine.positionVehicule(vsav);
  const p2 = engine.positionVehicule(vlm);
  assert.ok(Math.abs(p1.lat - p2.lat) < 1e-9 && Math.abs(p1.lon - p2.lon) < 1e-9);
});

test('clôture automatique quand tous les moyens sont rentrés ou libérés', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  avancer(200000);
  engine.dispatch('local', { type: 'LIBERER_MOYEN', vehiculeId: 'VSAV_200' });
  avancer(2000);
  assert.strictEqual(dossier.statut, 'actif', 'appel encore en ligne');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(2000);
  assert.strictEqual(dossier.statut, 'termine');
});

test('postes : ARM-01, ARM-02, MR-01 dans l\'ordre de connexion', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('a', { type: 'CONNEXION', nom: 'A', prenom: 'A', fonction: 'ARM' });
  engine.dispatch('b', { type: 'CONNEXION', nom: 'B', prenom: 'B', fonction: 'MR' });
  engine.dispatch('c', { type: 'CONNEXION', nom: 'C', prenom: 'C', fonction: 'ARM' });
  const ops = engine.getState().operateurs;
  assert.deepStrictEqual([ops.a.poste, ops.b.poste, ops.c.poste], ['ARM-01', 'MR-01', 'ARM-02']);
});

test('réorienter un patient grave vers les urgences par ses moyens : l\'appelant proteste', () => {
  assert.match(sc.reponseConsigne('douleur-thoracique', 'infarctus', null, 'urgences_moyens'), /Envoy|personne|vous/);
  assert.strictEqual(sc.effetConsigne('douleur-thoracique', 'parietale', null, 'mmg').texte, null);
  assert.doesNotMatch(sc.reponseConsigne('douleur-thoracique', 'parietale', null, 'mmg'), /Envoy/);
});

// ---- v0.6 : situation précise, partenaires, citoyens sauveteurs, session ----

test('situation précise : questions propres à l\'appel, avec leur réponse', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const nouveau = engine.genererAppel();
  Object.assign(nouveau, { scenarioId: 'enfant-avale', varianteId: 'produit-menager' });
  nouveau.precisions = require('../src/shared/scenarios').precisions('enfant-avale', 'produit-menager');
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  avancer(1500); // l'appelant a dit son motif
  assert.ok(appel.precisions.some((p) => p.id === 'p:quantite_avalee'));
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'p:quantite_avalee' });
  avancer(1500);
  assert.match(appel.dialogue.at(-2).texte, /quantité/i);
  assert.match(appel.dialogue.at(-1).texte, /gorgée/);
  assert.ok(appel.questionsPosees.includes('p:quantite_avalee'));
  // Un appel sans situation précise n'en propose pas.
  assert.deepStrictEqual(sc.precisions('palpitations', 'fa'), []);
});

test('prévenir PN/GN et SP : unité selon la commune, accusé de réception', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine);
  localiser(engine, dossier); // Lunel : zone police
  engine.dispatch('local', { type: 'PREVENIR', service: 'FDO' });
  engine.dispatch('local', { type: 'PREVENIR', service: 'SP' });
  assert.match(dossier.prevenus.FDO.unite, /Police/);
  assert.match(dossier.prevenus.SP.unite, /CODIS/);
  avancer(60000);
  assert.ok(dossier.prevenus.FDO.repondu && dossier.prevenus.SP.repondu);
  assert.ok(engine.state.notifications.some((n) => n.type === 'partenaire' && /patrouille/.test(n.texte)));
  // Hors zone police : gendarmerie.
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  const autre = decrocher(engine).dossier;
  engine.dispatch('local', { type: 'LOCALISER', dossierId: autre.id, commune: 'Ganges', lat: 43.934, lon: 3.708, precision: 'commune' });
  engine.dispatch('local', { type: 'PREVENIR', dossierId: autre.id, service: 'FDO' });
  assert.match(autre.prevenus.FDO.unite, /Gendarmerie/);
});

test('un moyen sur place réclame les forces de l\'ordre si personne ne les a prévenues', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'agression', 'coups');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.ok(dossier.demandes.includes('FDO'));
  assert.ok(engine.state.notifications.some((n) => n.type === 'demande' && /forces de l'ordre/.test(n.texte)));
  // Encadré dans les bilans jusqu'à ce que les forces de l'ordre soient prévenues.
  const dem = dossier.demandesPart.find((x) => x.service === 'FDO');
  assert.ok(dem && dem.vehicule === 'VSAV_200' && /sécurité|sécurisation/.test(dem.motif));
  engine.dispatch('local', { type: 'PREVENIR', dossierId: dossier.id, service: 'FDO' });
  assert.ok(dossier.prevenus.FDO);
  engine.dispatch('local', { type: 'IGNORER_DEMANDE', dossierId: dossier.id, demandeId: dem.id });
  assert.ok(dem.ignoree);
});

test('citoyen sauveteur : il arrive et masse une victime en arrêt cardiaque', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'chute-rue', 'acr');
  // (le moteur a créé le dossier pour la variante tirée : on recrée l'état clinique)
  dossier.scenarioId = 'chute-rue';
  dossier.varianteId = 'acr';
  dossier.clinique = { etat: 'acr', depuisA: engine.now(), historique: [] };
  engine.dispatch('local', { type: 'ALERTER_CITOYENS' });
  assert.match(engine.state.operateurs.local.message.texte, /localisé/);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ALERTER_CITOYENS' });
  assert.strictEqual(dossier.citoyens.statut, 'recherche');
  avancer(40000);
  assert.strictEqual(dossier.citoyens.statut, 'en_route', 'Lunel : un citoyen accepte (tirage à 0)');
  avancer(dossier.citoyens.arriveeA - engine.now() + 1000);
  assert.strictEqual(dossier.citoyens.statut, 'sur_place');
  assert.strictEqual(dossier.clinique.etat, 'acr_rcp', 'le citoyen a débuté le massage');
  assert.ok(engine.state.notifications.some((n) => n.type === 'citoyen' && /massage/.test(n.texte)));
});

test('session : seul l\'hôte règle le rythme des appels et la pause', () => {
  let t = 0;
  const engine = new GameEngine({ now: () => t, random: () => 0.5, schedule: () => {}, premierAppelMs: 1000, hoteId: 'local', premiereRotationMs: 1e12 });
  engine.dispatch('J1', { type: 'REGLER_SESSION', rythmeAppels: 4 });
  assert.strictEqual(engine.state.reglages.rythmeAppels, 1, 'un joueur invité ne règle rien');
  engine.dispatch('local', { type: 'REGLER_SESSION', rythmeAppels: 4 });
  assert.strictEqual(engine.state.reglages.rythmeAppels, 4);
  engine.dispatch('local', { type: 'REGLER_SESSION', pause: true });
  t = 10 * 60 * 1000;
  engine.tick();
  assert.strictEqual(engine.state.appels.length, 0, 'aucun appel en pause');
  engine.dispatch('local', { type: 'REGLER_SESSION', pause: false });
  t += 60000;
  engine.tick();
  assert.strictEqual(engine.state.appels.length, 1);
  // Rythme ×4 : le prochain appel arrive 4 fois plus vite (160 s / 4).
  assert.ok(engine.prochainAppelA - t <= 41000);
  assert.strictEqual(engine.getState().reglages.rythmeAppels, 4);  // Changer le rythme avance (ou recule) aussi l'appel déjà programmé.
  const reste = engine.prochainAppelA - t;
  engine.dispatch('local', { type: 'REGLER_SESSION', rythmeAppels: 0.4 });
  assert.ok(Math.abs((engine.prochainAppelA - t) - reste * 10) < 2);
  engine.dispatch('local', { type: 'REGLER_SESSION', rythmeAppels: 4 });
  assert.ok(Math.abs((engine.prochainAppelA - t) - reste) < 2);
});

test('transfert secondaire : l\'appel part d\'un établissement de santé', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const lieu = engine.lieuScenario(sc.trouverScenario('transfert-cardio'));
  const { HOPITAUX } = require('../src/shared/hopitaux');
  assert.ok(HOPITAUX.some((h) => h.nom === lieu.adresse && h.lat === lieu.lat));
  assert.strictEqual(engine.tirerHumeur(sc.trouverScenario('transfert-cardio')), 'calme');
});

test('humeur de l\'appelant : ton paniqué ou agacé, sans changer la réponse', () => {
  const { engine } = creer();
  let i = 0;
  engine.random = () => [0.1, 0.9][i++ % 2]; // préfixe oui, suffixe non
  const t = engine.avecHumeur('panique', 'Oui, il respire.');
  assert.match(t, /Oui, il respire\./);
  assert.notStrictEqual(t, 'Oui, il respire.');
  assert.strictEqual(engine.avecHumeur('normale', 'Oui.'), 'Oui.');
});

// ---- v0.8 : saturation, nuit, conseil médical, NOVI, lignes partenaires, appelants ----

/** Premier scénario / variante qui vérifie `pred`. */
function trouverTirage(pred) {
  for (const scenario of sc.SCENARIOS) {
    for (const variante of scenario.variantes) if (pred(scenario, variante)) return { scenario, variante };
  }
  throw new Error('aucun tirage');
}
const tirageGraveConscient = () => trouverTirage((s, v) => !v.clinique && !s.soignant && !s.ligne && !s.rare
  && v.attendu.priorite === 'P1' && sc.profilVictime(s, v, null).conscience === 'normale'
  && sc.profilVictime(s, v, null).respiration === 'normale');

test('saturation : une urgence raccroche vers 10 min de sonnerie, sans notification, et rappelle énervée', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const appel = engine.genererAppel(tirageGraveConscient());
  avancer(530000);
  assert.strictEqual(appel.statut, 'entrant', 'toujours en train de sonner à 8 min 50');
  avancer(90000);
  assert.strictEqual(appel.statut, 'termine');
  assert.ok(appel.perdu);
  assert.ok(!engine.state.notifications.some((n) => n.type === 'perdu'), 'pas de notification');
  avancer(51000);
  const rappel = engine.state.appels.find((a) => a !== appel);
  assert.ok(rappel, 'l\'appelant rappelle');
  assert.strictEqual(rappel.statut, 'entrant');
  assert.strictEqual(rappel.humeur, 'agace');
  assert.strictEqual(rappel.scenarioId, appel.scenarioId);
  assert.match(rappel.pitch, /attends|sonnait|deuxième/);
});

test('saturation : un appel peu urgent patiente 15 à 25 min, la file du médecin régulateur jamais', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const tirage = trouverTirage((s, v) => v.attendu.priorite === 'P3' && !s.ligne && !s.rare);
  engine.genererAppel(tirage);
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(1500);
  const appel = engine.appelActif('local');
  engine.dispatch('local', { type: 'METTRE_EN_ATTENTE' });
  avancer(14 * 60000);
  assert.ok(!appel.perdu, 'patiente encore à 14 min');
  avancer(2 * 60000);
  assert.ok(appel.perdu);
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.ok(dossier.journal.some((j) => /Appel perdu/.test(j.texte)));
  avancer(51000);
  const rappel = engine.state.appels.find((a) => a !== appel);
  assert.strictEqual(rappel.type, 'rappel');
  assert.strictEqual(rappel.dossierId, dossier.id);
  // En attente du médecin régulateur : l'appelant ne raccroche pas.
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(1500);
  engine.dispatch('local', { type: 'TRANSFERER_RM' });
  avancer(3600000);
  assert.strictEqual(rappel.statut, 'regulation');
  assert.ok(!rappel.perdu);
});

test('aggravation brutale : l\'appelant coupe la conversation, la question en cours reste sans réponse', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.probaDegradation = 1;
  engine.genererAppel(tirageGraveConscient());
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(2000);
  const appel = engine.appelActif('local');
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.ok(dossier.degradation, 'aggravation programmée');
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'douleur' });
  dossier.degradation.a = 0;
  const n = appel.dialogue.length;
  avancer(3000);
  const apres = appel.dialogue.slice(n);
  assert.strictEqual(apres.length, 1, 'seule l\'annonce, pas la réponse à la question');
  assert.ok(apres[0].urgent);
  assert.strictEqual(dossier.clinique.etat, 'gen_acr');
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'conscient' });
  avancer(2000);
  assert.match(appel.dialogue[appel.dialogue.length - 1].texte, /Non/);
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'rcp' });
  avancer(2000);
  assert.strictEqual(dossier.clinique.etat, 'gen_acr_rcp');
});

test('conseil médical : le MR règle sans moyen ; un patient grave rappelle', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  engine.dispatch('arm', { type: 'DECISION_MEDICALE', decision: 'conseil' });
  const appel = engine.genererAppelRegulation(tirageGraveConscient());
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  avancer(2000);
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'conseil' });
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.strictEqual(dossier.decision.type, 'conseil');
  assert.ok(dossier.suivi, 'patient grave : rappel programmé');
  avancer(2000);
  assert.match(appel.dialogue[appel.dialogue.length - 1].texte, /grave/);
  engine.dispatch('mr', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine');
  assert.match(dossier.fin, /Conseil médical/);
  avancer(151000);
  const rappel = engine.state.appels.find((a) => a.dossierId === dossier.id && a !== appel);
  assert.ok(rappel, 'rappel après conseil');
  assert.strictEqual(rappel.statut, 'regulation');
  assert.strictEqual(dossier.statut, 'attente_rm');
  assert.match(rappel.pitch, /plus mal/);
});

test('conseils du MR adaptés au motif et au sexe du patient', () => {
  const conseils = require('../src/shared/conseils');
  assert.match(conseils.conseil('RESP03 - Crise d\'asthme'), /Ventoline/);
  assert.match(conseils.conseil('DOUL05'), /penchée en avant/);
  assert.match(conseils.conseil('TRAU04', true), /Surveillez-la/);
  assert.match(conseils.conseil('TRAU04', false), /Surveillez-le/);
  assert.match(conseils.conseil('NEUR99', false), /parole/, 'repli sur la famille de motifs');
  assert.match(conseils.conseil(''), /paracétamol/, 'conseil générique sans motif');
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  const appel = engine.genererAppelRegulation(trouverTirage((s, v) => /^RESP03/.test(v.attendu.motif) && !s.ligne && !s.soignant));
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  avancer(2000);
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'conseil' });
  assert.ok(appel.dialogue.some((l) => l.qui === 'MR' && /Ventoline/.test(l.texte)));
});

test('procédure mort apparente : pas de RCP, médecin traitant, pompes funèbres ; ⚠ si le patient n\'est pas mort', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  const deces = trouverTirage((s, v) => v.id === 'deces-ancien');
  const appel = engine.genererAppelRegulation(deces);
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  avancer(2000);
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'mort_apparente' });
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.strictEqual(dossier.decision.type, 'mort_apparente');
  const dit = appel.dialogue.filter((l) => l.qui === 'MR').map((l) => l.texte).join(' ');
  assert.match(dit, /ne faut pas masser/);
  assert.match(dit, /médecin traitant/);
  assert.match(dit, /pompes funèbres/);
  assert.match(dit, /police/, 'vivait seul : forces de l\'ordre');
  assert.ok(dossier.mortApparente.justifiee);
  assert.ok(!dossier.suivi);
  assert.match(engine.state.operateurs.mr.message.texte, /forces de l'ordre/);
  engine.dispatch('mr', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine');
  assert.match(dossier.fin, /mort apparente/i);
  // Sur un patient vivant : alerte et rappel.
  const vivant = engine.genererAppelRegulation(tirageGraveConscient());
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: vivant.id });
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'mort_apparente' });
  const d2 = engine.trouverDossier(vivant.dossierId);
  assert.ok(!d2.mortApparente.justifiee);
  assert.ok(d2.journal.some((j) => /⚠ Procédure mort apparente/.test(j.texte)));
  assert.ok(d2.suivi && d2.suivi.grave);
});

test('effecteurs : horaires (médecin de garde le soir), visite de SOS Médecins', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  const tirage = trouverTirage((s, v) => v.attendu.priorite === 'P3' && !s.ligne && !s.rare && !s.soignant && !v.clinique);
  const appel = engine.genererAppelRegulation(tirage);
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  const dossier = engine.trouverDossier(appel.dossierId);
  // Jeudi 11 h 45 : pas de médecin de garde.
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'pdsa' });
  assert.match(engine.state.operateurs.mr.message.texte, /Médecin de garde/);
  assert.ok(!dossier.decision);
  Object.assign(dossier.localisation, { commune: 'Montpellier' });
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'sos' });
  assert.ok(dossier.contactEffecteur, 'le médecin est d\'abord contacté');
  assert.ok(!dossier.effecteur);
  avancer(6000);
  assert.strictEqual(dossier.effecteur.statut, 'en_route');
  engine.dispatch('mr', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'actif', 'visite en cours : dossier ouvert');
  avancer(250000);
  assert.ok(dossier.bilans.some((b) => b.type === 'effecteur'));
  assert.strictEqual(dossier.statut, 'termine');
  assert.match(dossier.fin, /Visite médicale/);
});

test('plan NOVI : premier bilan chiffré, bilans des victimes un par un (plus graves d\'abord), tri et évacuation', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.genererNovi('car');
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  const dossier = engine.trouverDossier(appel.dossierId);
  const n = dossier.novi.victimes.length;
  assert.ok(n > 9, `foule d'impliqués en plus des 9 victimes décrites (${n})`);
  engine.dispatch('local', { type: 'DECLENCHER_NOVI' });
  assert.ok(dossier.novi.declareA);
  assert.ok(dossier.prevenus.SP && dossier.prevenus.FDO);
  assert.ok(engine.prevus.length >= 2, 'd\'autres témoins vont appeler');
  engine.dispatch('local', { type: 'LOCALISER', dossierId: dossier.id, ...appel.lieu, precision: 'adresse' });
  const vsav = engine.state.vehicules.find((v) => v.type === 'VSAV' && v.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vsav.id });
  for (let i = 0; i < 600 && vsav.statut !== 'sur_place'; i++) avancer(10000);
  assert.strictEqual(vsav.statut, 'sur_place');
  const reco = dossier.bilans.find((b) => b.type === 'novi');
  assert.ok(reco, 'bilan de reconnaissance');
  assert.match(reco.texte, /Environ une (dizaine|quinzaine)/, 'nombre approximatif quand il y a beaucoup d\'impliqués');
  assert.match(reco.texte, /3 urgence\(s\) absolue\(s\), 3 urgence\(s\) relative\(s\)/);
  // Aucune victime détaillée tout de suite.
  assert.strictEqual(dossier.novi.victimes.filter((x) => x.connueA).length, 0);
  const [premiere] = dossier.novi.victimes;
  engine.dispatch('local', { type: 'TRIER_VICTIME', dossierId: dossier.id, victimeId: premiere.id, categorie: 'UA' });
  assert.strictEqual(premiere.tri, null, 'pas de tri avant le bilan de la victime');
  // Orientation classique refusée.
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP' });
  assert.strictEqual(vsav.statut, 'sur_place');
  // Les bilans arrivent un par un, les urgences absolues d'abord.
  avancer(30000);
  const connues = () => dossier.novi.victimes.filter((x) => x.connueA).sort((a, b) => a.connueA - b.connueA);
  assert.strictEqual(connues().length, 1);
  assert.strictEqual(connues()[0].categorie, 'UA');
  for (let i = 0; i < 100 && connues().length < n; i++) avancer(10000);
  const ordre = connues().map((x) => x.categorie);
  assert.deepStrictEqual(ordre.slice(0, 3), ['UA', 'UA', 'UA']);
  assert.strictEqual(ordre[ordre.length - 1], 'DCD');
  const [v1] = connues();
  engine.dispatch('local', { type: 'TRIER_VICTIME', dossierId: dossier.id, victimeId: v1.id, categorie: v1.categorie });
  // Évacuer sans hôpital : refusé, la victime n'est pas laissée sur place pour autant.
  engine.dispatch('local', { type: 'EVACUER_VICTIME', dossierId: dossier.id, victimeId: v1.id, vehiculeId: vsav.id, hopitalId: '' });
  assert.strictEqual(v1.statut, 'sur_place');
  engine.dispatch('local', { type: 'EVACUER_VICTIME', dossierId: dossier.id, victimeId: v1.id, vehiculeId: vsav.id, hopitalId: 'CHU_LAP' });
  assert.strictEqual(v1.statut, 'evacuee');
  assert.strictEqual(vsav.statut, 'transport');
  // Les impliqués se laissent sur place d'un coup.
  const imp = dossier.novi.victimes.filter((x) => x.categorie === 'IMP');
  for (const x of imp) engine.dispatch('local', { type: 'TRIER_VICTIME', dossierId: dossier.id, victimeId: x.id, categorie: 'IMP' });
  engine.dispatch('local', { type: 'LAISSER_IMPLIQUES', dossierId: dossier.id });
  assert.ok(imp.every((x) => x.statut === 'laisse'));
  for (const x of dossier.novi.victimes.filter((y) => y.statut === 'sur_place')) {
    engine.dispatch('local', { type: 'TRIER_VICTIME', dossierId: dossier.id, victimeId: x.id, categorie: 'IMP' });
    engine.dispatch('local', { type: 'EVACUER_VICTIME', dossierId: dossier.id, victimeId: x.id, hopitalId: null });
  }
  assert.ok(dossier.novi.termineA);
  assert.ok(dossier.novi.evaluation.bienTriees >= imp.length);
  assert.ok(dossier.journal.some((j) => /Plan NOVI terminé/.test(j.texte)));
});

test('ligne CODIS : le chef d\'agrès dicte son bilan, l\'ARM le transmet, le MR décide', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'Doc', prenom: 'Teur', fonction: 'MR' });
  const s = sc.trouverScenario('codis-renfort');
  const appel = engine.genererAppel({ scenario: s, variante: s.variantes.find((v) => v.id === 'avp-incarcere') });
  assert.strictEqual(appel.ligne, 'CODIS');
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.strictEqual(dossier.localisation.precision, 'adresse');
  const vsav = engine.moyensDuDossier(dossier.id)[0];
  assert.strictEqual(vsav.type, 'VSAV');
  avancer(1000);
  // Bilan complet (pas de flash), masqué tant que l'ARM l'a en ligne.
  assert.strictEqual(dossier.bilans.length, 1);
  const bilan = dossier.bilans[0];
  assert.strictEqual(bilan.type, 'complet');
  assert.ok(bilan.telephone && bilan.masque);
  assert.strictEqual(vsav.statut, 'bilan');
  // Le chef d'agrès dicte rubrique par rubrique.
  avancer(30000);
  const dictees = appel.dialogue.filter((l) => l.bilan);
  assert.ok(dictees.length >= 5, `${dictees.length} rubriques dictées`);
  assert.ok(dictees.some((l) => /^Conscience :/.test(l.texte)));
  assert.match(appel.dialogue.at(-1).texte, /Fin de bilan/);
  // L'ARM remplit la fiche BILAN.
  engine.dispatch('local', { type: 'SAISIR_FICHE', dossierId: dossier.id, victimeId: null, champs: { fc: '120', ta: '95/60', hack: 'x' } });
  assert.deepStrictEqual([dossier.fiches.V1.fc, dossier.fiches.V1.ta, dossier.fiches.V1.hack], ['120', '95/60', undefined]);
  // Un MR est connecté : l'ARM n'oriente pas.
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: null });
  assert.strictEqual(bilan.traite, false);
  assert.strictEqual(vsav.statut, 'bilan');
  assert.match(engine.state.operateurs.local.message.texte, /médecin régulateur/);
  // Transfert : le bilan est transmis, le MR prend et décide.
  engine.dispatch('local', { type: 'TRANSFERER_RM', transmission: 'Bilan VSAV AVP incarcéré' });
  assert.strictEqual(bilan.masque, false);
  avancer(60000);
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  assert.strictEqual(engine.appelActif('mr'), appel);
  assert.strictEqual(bilan.traite, false);
  assert.strictEqual(vsav.statut, 'bilan');
  assert.strictEqual(dossier.statut, 'actif');
  engine.dispatch('mr', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: null });
  assert.strictEqual(bilan.traite, true);
  assert.strictEqual(dossier.orientation, 'Laissé sur place');
});

test('ligne CODIS sans médecin régulateur connecté : l\'ARM décide après la dictée', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const s = sc.trouverScenario('appel-pompiers');
  const appel = engine.genererAppel({ scenario: s, variante: s.variantes[0] });
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const dossier = engine.trouverDossier(appel.dossierId);
  avancer(1000);
  const bilan = dossier.bilans[0];
  assert.ok(bilan.masque);
  avancer(40000);
  assert.strictEqual(bilan.masque, false);
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: null });
  assert.strictEqual(bilan.traite, true);
});

test('nuit : l\'hôte règle l\'heure de jeu, les hélicoptères restent au sol, plus d\'appels de nuit', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.hoteId = 'local';
  engine.dispatch('local', { type: 'REGLER_SESSION', heureDebut: 23 });
  assert.strictEqual(engine.dateJeu().getHours(), 23);
  assert.ok(engine.getState().nuit);
  avancer(1000);
  const heli = engine.state.vehicules.find((v) => v.type === 'HELI');
  assert.strictEqual(heli.statut, 'indisponible');
  assert.match(heli.raison, /Nuit/);
  // Tirage : les appels de nuit sont plus probables la nuit.
  const nuit = sc.SCENARIOS.filter((s) => sc.momentDe(s) === 'nuit').length;
  let n = 0;
  let k = 0;
  const r = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 400; i++) if (sc.momentDe(sc.tirerScenario(r, [], { nuit: true }).scenario) === 'nuit') n += 1;
  assert.ok(n / 400 > nuit / sc.SCENARIOS.length * 1.5, `${n} appels de nuit sur 400`);
  engine.dispatch('local', { type: 'REGLER_SESSION', heureDebut: 12 });
  avancer(1000);
  assert.strictEqual(heli.statut, 'disponible');
  engine.dispatch('local', { type: 'REGLER_SESSION', meteo: 'orage' });
  avancer(1000);
  assert.match(heli.raison, /Météo/);
});

test('appelants particuliers : perdu (à guider), enfant seul, étranger', () => {
  const appelants = require('../src/shared/scenarios/appelants');
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const appel = engine.genererAppel();
  appel.trait = { type: 'perdu', lieu: 'route', connaitCommune: false };
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(1500);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'adresse' });
  avancer(2000);
  assert.match(appel.dialogue[appel.dialogue.length - 1].texte, /sais pas/);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'gps' });
  avancer(2000);
  assert.ok(appel.dialogue[appel.dialogue.length - 1].texte.includes(appel.lieu.adresse));
  // Enfant : répond avec ses mots, selon l'état réel de la victime.
  const profil = { conscience: 'aucune', respiration: 'normale', g: { il: 'elle', Il: 'Elle', e: 'e', le: 'la' } };
  const enfant = { type: 'enfant', prenom: 'Lucas', age: 7, parent: 'ma maman', connaitAdresse: true };
  assert.match(appelants.transformer(enfant, 'conscient', 'Non.', profil, () => 0.9), /répond pas/);
  assert.match(appelants.transformer(enfant, 'nom_appelant', '', profil, () => 0.9), /Lucas.*7 ans/);
  assert.match(appelants.pitchTrait(enfant, '', profil), /ma maman/i);
  assert.match(appelants.simplifier('Il ne respire pas bien, il est tout bleu. Venez vite !'), /^Il respire pas bien…$/);
});

// ---- v0.9 ----

test('VSAV et VLSM engagés : seule la VLSM demande le SMUR', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.genererAppel(tirageGraveConscient());
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  const dossier = engine.trouverDossier(appel.dossierId);
  localiser(engine, dossier);
  const geo = require('../src/shared/geo');
  const proche = (type) => engine.state.vehicules.filter((v) => v.type === type && v.statut === 'disponible')
    .sort((a, b) => geo.distanceKm(a.position, LUNEL) - geo.distanceKm(b.position, LUNEL))[0];
  const vsav = proche('VSAV');
  const vlsm = proche('VLSM');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vsav.id });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vlsm.id });
  for (let i = 0; i < 300 && !(vsav.statut !== 'alerte' && vsav.statut !== 'en_route' && vlsm.statut !== 'alerte' && vlsm.statut !== 'en_route'); i++) avancer(10000);
  avancer(120000);
  const flashs = dossier.bilans.filter((b) => b.type === 'flash');
  assert.strictEqual(flashs.length, 1, 'une seule demande de SMUR');
  assert.strictEqual(flashs[0].vehiculeId, vlsm.id);
});

test('« Je vous laisse raccrocher » : l\'appelant raccroche, ou insiste si personne n\'est envoyé', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  // Patient grave, rien d'engagé : il insiste.
  engine.genererAppel(tirageGraveConscient());
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(1500);
  const appel = engine.appelActif('local');
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'raccrocher' });
  avancer(2000);
  assert.strictEqual(appel.statut, 'prise_en_charge');
  assert.match(appel.dialogue[appel.dialogue.length - 1].texte, /envoyez|quelqu'un/);
  // Un moyen est engagé : il raccroche, l'appel se termine.
  const dossier = engine.trouverDossier(appel.dossierId);
  localiser(engine, dossier);
  const vsav = engine.state.vehicules.find((v) => v.type === 'VSAV' && v.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vsav.id });
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'raccrocher' });
  avancer(2000);
  assert.strictEqual(appel.statut, 'termine');
  assert.ok(appel.dialogue.some((l) => /a raccroché/.test(l.texte)));
  assert.strictEqual(engine.appelActif('local'), null);
  assert.strictEqual(dossier.statut, 'actif', 'le dossier reste ouvert : un moyen est engagé');
});

test('heure de jeu : l\'hôte règle la date et l\'heure exactes', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  engine.hoteId = 'local';
  engine.dispatch('local', { type: 'REGLER_SESSION', dateJeu: '2026-12-13', heureJeu: '03:45' });
  const d = engine.dateJeu();
  assert.deepStrictEqual([d.getDate(), d.getHours(), d.getMinutes()], [13, 3, 45]);
  assert.ok(engine.getState().nuit);
  assert.strictEqual(engine.getState().horloge.decalageMs, engine.state.horloge.decalageMs);
  engine.dispatch('autre', { type: 'REGLER_SESSION', heureJeu: '12:00' });
  assert.strictEqual(engine.dateJeu().getHours(), 3, 'seul l\'hôte règle l\'heure');
});

test('tracé routier : le moyen suit l\'itinéraire reçu (sinon ligne droite)', async () => {
  const ITINERAIRE = require('../src/shared/itineraire');
  let t = new Date(2026, 11, 10, 11, 45).getTime();
  const demandes = [];
  const engine = new GameEngine({
    now: () => t, random: () => 0, schedule: () => {}, premierAppelMs: 1e12, premiereRotationMs: 1e12, traits: false, probaDegradation: 0, probaNovi: 0,
    itineraire: async (a, b) => { demandes.push([a, b]); return [[a.lat, a.lon], [a.lat, b.lon], [b.lat, b.lon]]; },
  });
  const appel = engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const dossier = engine.trouverDossier(appel.dossierId);
  localiser(engine, dossier);
  const v = engine.state.vehicules.find((x) => x.type === 'VSAV' && x.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  await new Promise((ok) => setImmediate(ok));
  assert.strictEqual(demandes.length, 1);
  assert.strictEqual(v.mission.trace.length, 3);
  // À mi-parcours (en distance), le moyen est au coin du tracé en L, pas sur la diagonale.
  const m = v.mission;
  const l1 = ITINERAIRE.km(m.trace[0], m.trace[1]);
  const l2 = ITINERAIRE.km(m.trace[1], m.trace[2]);
  t = m.departA + (m.arriveeA - m.departA) * (l1 / (l1 + l2));
  engine.tick();
  const pos = engine.positionVehicule(v);
  assert.ok(Math.abs(pos.lat - m.trace[1][0]) < 1e-3 && Math.abs(pos.lon - m.trace[1][1]) < 1e-3);
  // Les moyens aériens volent en ligne droite.
  const heli = engine.state.vehicules.find((x) => x.type === 'HELI');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: heli.id });
  await new Promise((ok) => setImmediate(ok));
  assert.strictEqual(demandes.length, 1);
});

test('tracé routier : simplification d\'un long tracé', () => {
  const ITINERAIRE = require('../src/shared/itineraire');
  const points = Array.from({ length: 2000 }, (_, i) => [43.6 + i * 0.0001, 3.8 + Math.sin(i / 50) * 0.01]);
  const s = ITINERAIRE.simplifier(points);
  assert.ok(s.length <= 80 && s.length > 10, `${s.length} points`);
  assert.deepStrictEqual(s[0], [43.6, 3.8]);
});

test('urgence : l\'appelant donne des détails de lui-même', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  let i = 0;
  engine.random = () => [0.9, 0.5, 0.7][i++ % 3];
  const nouveau = engine.genererAppel();
  Object.assign(nouveau, { scenarioId: 'enfant-convulse', varianteId: 'prolongee' });
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  avancer(120000);
  assert.ok((appel.ditSpontanement || []).length >= 1, 'aucun détail spontané');
  // Un détail déjà donné n'est pas répété.
  assert.strictEqual(new Set(appel.ditSpontanement).size, appel.ditSpontanement.length);
});


// ---- v1.0 ----

test('appel raccroché sans secours ni transfert : liste « Autres », motif DIV08, contre-appel possible', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine');
  assert.strictEqual(dossier.classe, 'autres');
  assert.match(dossier.regulation.motif, /^DIV08/);
  engine.dispatch('local', { type: 'CONTRE_APPEL', dossierId: dossier.id });
  const ca = engine.appelActif('local');
  assert.ok(ca && ca.type === 'contre_appel');
  assert.strictEqual(dossier.statut, 'actif');
  assert.strictEqual(dossier.classe, null);
  // Le motif saisi par l'ARM est conservé.
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'regulation.motif', valeur: 'DIV07 - Erreur, appel malveillant' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.classe, 'autres');
  assert.match(dossier.regulation.motif, /^DIV07/);
});

test('dossier « Autres » d\'une victime grave : l\'appelant rappelle sur le même dossier', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, aleas: true });
  const appel = engine.genererAppel();
  Object.assign(appel, { scenarioId: 'douleur-thoracique', varianteId: 'infarctus' });
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const dossier = engine.trouverDossier(engine.appelActif('local').dossierId);
  dossier.scenarioId = 'douleur-thoracique'; dossier.varianteId = 'infarctus';
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.classe, 'autres');
  assert.ok(dossier.suivi && dossier.suivi.grave);
  avancer(330000);
  const rappel = engine.state.appels.find((a) => a.type === 'rappel' && a.dossierId === dossier.id);
  assert.ok(rappel, 'rappel rattaché au dossier');
  assert.strictEqual(dossier.statut, 'actif');
});

test('prendre un appel précis dans la file (ligne police avant les autres)', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const a1 = engine.genererAppel();
  const a2 = engine.genererAppel();
  engine.dispatch('local', { type: 'APPEL_SUIVANT', appelId: a2.id });
  assert.strictEqual(engine.appelActif('local').id, a2.id);
  assert.strictEqual(a1.statut, 'entrant');
});

test('trafic : plus lent aux heures de pointe à Montpellier, plus rapide la nuit', () => {
  const HORAIRES = require('../src/shared/horaires');
  const mtp = { lat: 43.61, lon: 3.87 };
  const loin = { lat: 43.72, lon: 3.32 }; // Lodève
  assert.ok(HORAIRES.facteurTrafic(new Date(2026, 11, 10, 8, 15), mtp, mtp) > 1.4);
  assert.strictEqual(HORAIRES.facteurTrafic(new Date(2026, 11, 10, 8, 15), loin, loin), 1.1);
  assert.ok(HORAIRES.facteurTrafic(new Date(2026, 11, 10, 3, 0), mtp, mtp) < 1);
  assert.strictEqual(HORAIRES.facteurTrafic(new Date(2026, 11, 12, 8, 15), mtp, mtp), 1); // samedi
  const { engine } = creer({ trafic: true, echelleTrajets: 1, hoteId: 'local' });
  const v = engine.state.vehicules.find((x) => x.type === 'VSAV');
  engine.horloge = engine.horloge || {};
  const a = { lat: 43.60, lon: 3.85 }; const b = { lat: 43.63, lon: 3.90 };
  engine.reglerSession('local', { heureJeu: '08:30' });
  const pointe = engine.dureeTrajetMs(v, a, b);
  engine.reglerSession('local', { heureJeu: '03:00' });
  const nuit = engine.dureeTrajetMs(v, a, b);
  assert.ok(pointe > nuit * 1.8, `${pointe} vs ${nuit}`);
});

test('tracé routier : la durée du trajet suit la longueur de la route', () => {
  const { engine } = creer({ echelleTrajets: 1 });
  const v = engine.state.vehicules.find((x) => x.type === 'VSAV');
  const depart = { lat: 43.6, lon: 3.8 }; const arrivee = { lat: 43.6, lon: 3.9 };
  v.statut = 'alerte';
  v.mission = { depart, arrivee, departA: engine.now() + 60000, arriveeA: engine.now() + 60000 + engine.dureeTrajetMs(v, depart, arrivee) };
  const avant = v.mission.arriveeA - v.mission.departA;
  // Détour : la route fait deux fois la distance à vol d'oiseau.
  engine.recalerSurRoute(v, [[43.6, 3.8], [43.65, 3.85], [43.6, 3.9]]);
  assert.ok(v.mission.arriveeA - v.mission.departA > avant * 1.2);
});

test('avis du spécialiste : présentation, question clé, accord et lit ; orientation refusée sans accord', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, accords: true });
  const { dossier } = decrocher(engine);
  Object.assign(dossier, { scenarioId: 'chute-rue', varianteId: 'avc' });
  assert.strictEqual(engine.filiereDossier(dossier), 'UNV');
  // Pas de bilan : on ne peut pas encore appeler.
  engine.dispatch('local', { type: 'APPELER_SERVICE', dossierId: dossier.id, hopitalId: 'CHU_GDC' });
  assert.ok(!dossier.avis);
  dossier.bilans.push({ id: 'B1', a: engine.now(), type: 'complet', texte: 'Femme de 70 ans, hémiplégie droite depuis 40 min.', traite: false, vehicule: 'VLM' });
  const avant = engine.state.lits.CHU_GDC.UNV;
  engine.dispatch('local', { type: 'APPELER_SERVICE', dossierId: dossier.id, hopitalId: 'CHU_GDC' });
  avancer(3000);
  assert.strictEqual(dossier.avis.etape, 'presentation');
  assert.strictEqual(dossier.avis.choix.length, 3);
  engine.dispatch('local', { type: 'REPONDRE_AVIS', dossierId: dossier.id, choixId: 'vague' });
  avancer(3000);
  assert.match(dossier.avis.lignes.at(-1).texte, /court/);
  engine.dispatch('local', { type: 'REPONDRE_AVIS', dossierId: dossier.id, choixId: 'complete' });
  avancer(3000);
  assert.strictEqual(dossier.avis.etape, 'question');
  assert.ok(dossier.avis.choix.some((c) => c.id === 'moins_4h30'));
  engine.dispatch('local', { type: 'REPONDRE_AVIS', dossierId: dossier.id, choixId: 'moins_4h30' });
  avancer(3000);
  assert.strictEqual(dossier.avis.statut, 'accord');
  assert.match(dossier.avis.lignes.at(-1).texte, /thrombolyse/);
  assert.strictEqual(dossier.accord.hopitalId, 'CHU_GDC');
  assert.strictEqual(engine.state.lits.CHU_GDC.UNV, avant - 1);
  // Service plein : refus, avec un autre établissement proposé.
  engine.state.lits.CH_BEZ.UNV = 0;
  engine.dispatch('local', { type: 'APPELER_SERVICE', dossierId: dossier.id, hopitalId: 'CH_BEZ' });
  avancer(3000);
  assert.strictEqual(dossier.avis.statut, 'refus');
  assert.match(dossier.avis.lignes.at(-1).texte, /complets/);
  // Établissement sans UNV : refus immédiat.
  engine.dispatch('local', { type: 'APPELER_SERVICE', dossierId: dossier.id, hopitalId: 'CH_LUN' });
  avancer(3000);
  assert.match(dossier.avis.lignes.at(-1).texte, /pas de service UNV/);
});

test('massage cardiaque : l\'appelant s\'épuise, il faut le relancer ou passer le relais', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocher(engine, 'chute-rue', 'acr');
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'rcp' });
  avancer(3000);
  assert.ok(appel.rcp, 'massage suivi');
  avancer(120000);
  assert.ok(appel.dialogue.some((l) => /n'en peux plus|épuisé|je fatigue/.test(l.texte)));
  assert.ok(appel.rcp.epuiseA);
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'rcp_relance' });
  avancer(3000);
  assert.strictEqual(appel.rcp.epuiseA, null, 'relancé');
  assert.strictEqual(appel.rcp.relances, 1);
  // Plus de relance : il finit par arrêter, le patient n'est plus massé.
  avancer(200000);
  assert.ok(appel.dialogue.some((l) => /j'ai arrêté/.test(l.texte)));
  assert.strictEqual(dossier.clinique.etat, 'acr_prolonge');
});

test('transmission ARM → MR : texte transmis au médecin, sans note', () => {
  const transmission = require('../src/shared/transmission');
  const complet = transmission.evaluer('Homme de 65 ans à Lunel, douleur thoracique depuis 30 min, conscient, respire normalement, antécédents d\'infarctus, il a pris son aspirine.', { motif: 'CARD01 - Douleur thoracique', commune: 'Lunel' });
  const vague = transmission.evaluer('Monsieur pas bien.', { motif: 'CARD01 - Douleur thoracique', commune: 'Lunel' });
  assert.ok(complet.score >= 7, JSON.stringify(complet));
  assert.ok(vague.score <= 2, JSON.stringify(vague));
  const { engine } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'TRANSFERER_RM', transmission: 'Femme de 70 ans, ne bouge plus le bras droit.' });
  assert.ok(dossier.transmission);
  assert.strictEqual(dossier.transmission.texte, 'Femme de 70 ans, ne bouge plus le bras droit.');
  assert.ok(!('score' in dossier.transmission), 'plus d\'évaluation de la transmission');
  assert.ok(dossier.journal.some((j) => /Transmission/.test(j.texte)));
});

test('réalisme : l\'appelant minimise, la vérité sort quand on insiste', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel } = decrocher(engine, 'chute-rue', 'avc');
  const realisme = require('../src/shared/realisme');
  appel.minimise = ['alcool'];
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'alcool' });
  avancer(2000);
  const premiere = appel.dialogue.at(-1).texte;
  assert.ok(realisme.MINIMISATIONS.alcool.includes(premiere), premiere);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'alcool' });
  avancer(2000);
  assert.match(appel.dialogue.at(-1).texte, /honnête|ennuis|pas tout à fait|vérité/);
  assert.ok(realisme.aCacher('alcool', 'Oui, une bouteille de whisky depuis ce matin.'));
  assert.ok(!realisme.aCacher('alcool', 'Non, il ne boit jamais.'));
});

test('réalisme : ligne qui grésille, bruit de fond, interlocuteur qui change, zone blanche', () => {
  const realisme = require('../src/shared/realisme');
  let i = 0;
  const alea = () => [0.1, 0.9, 0.05, 0.3][i++ % 4];
  const t = realisme.degrader('Il est tombé dans la cuisine et il ne se relève pas du tout', 'gresille', alea);
  assert.match(t, /…/);
  assert.ok(t.startsWith('Il'));
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocher(engine, 'chute-rue', 'avc');
  appel.fonds = ['(un chien aboie)'];
  appel.fondsRestants = 1;
  avancer(25000);
  assert.ok(appel.dialogue.some((l) => l.qui === 'FOND' && /chien/.test(l.texte)));
  appel.relais = { apresQuestions: 1, nom: 'Sa femme', annonce: 'Je vous passe sa femme.', reprise: 'Allô ? Oui ?', humeur: 'panique' };
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'age' });
  avancer(10000);
  assert.strictEqual(appel.interlocuteur, 'Sa femme');
  assert.strictEqual(appel.dialogue.at(-1).nom, 'Sa femme');
  assert.ok(dossier.journal.some((j) => /interlocuteur/.test(j.texte)));
  // Zone blanche : la communication coupe, l'appelant rappelle sur le même dossier.
  appel.ligneQualite = 'zone_blanche';
  appel.coupeApresMs = 1;
  avancer(2000);
  assert.strictEqual(appel.statut, 'termine');
  assert.notStrictEqual(dossier.statut, 'termine', 'dossier réouvert');
  avancer(40000);
  const rappel = engine.getState().appels.find((a) => a.dossierId === dossier.id && a.type === 'rappel');
  assert.ok(rappel, 'rappel après la coupure');
  assert.strictEqual(rappel.ligneQualite, 'gresille');
});

test('radio : départ, « où en êtes-vous ? », adresse introuvable puis précisions du requérant', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.aleas = true; // imprévus (le tirage vaut 0 : l'adresse sera introuvable)
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  avancer(v.mission.departA - engine.now() + 1000);
  assert.ok(engine.state.radio.some((r) => /VSAV.*parti.*Arrivée estimée/.test(r.texte)));
  engine.dispatch('local', { type: 'RADIO_APPELER', vehiculeId: v.id });
  avancer(4000);
  assert.match(engine.state.radio.at(-1).texte, /On est à \d+ minute/);
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.strictEqual(v.statut, 'en_route', 'adresse introuvable : pas encore sur place');
  assert.ok(v.mission.introuvable);
  assert.ok(engine.state.radio.some((r) => /ne trouve pas l'adresse/.test(r.texte)));
  // L'ARM est toujours en ligne avec le requérant : il demande des repères.
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'reperes' });
  avancer(3000);
  assert.ok(engine.state.radio.some((r) => r.sens === 'emis' && /précisions du requérant/.test(r.texte)));
  avancer(90000);
  assert.strictEqual(v.statut, 'sur_place');
});

test('radio : décès constaté sur place, il faut prévenir les forces de l\'ordre avant de libérer', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'pendaison', 'deces');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 400000);
  for (const b of dossier.bilans.filter((x) => x.type === 'flash')) engine.dispatch('local', { type: 'REFUSER_SMUR', dossierId: dossier.id, bilanId: b.id });
  avancer(60000);
  assert.ok(dossier.deces, 'décès constaté');
  assert.ok(engine.state.radio.some((r) => /décès constaté/.test(r.texte)));
  engine.dispatch('local', { type: 'ORIENTER', vehiculeId: v.id });
  assert.notStrictEqual(v.statut, 'retour', 'pas de libération sans PN/GN');
  engine.dispatch('local', { type: 'PREVENIR', dossierId: dossier.id, service: 'FDO' });
  engine.dispatch('local', { type: 'ORIENTER', vehiculeId: v.id });
  assert.strictEqual(v.statut, 'retour');
});

test('radio : porte fermée, l\'équipe attend les sapeurs-pompiers pour entrer', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier, { ...LUNEL, precision: 'adresse', adresse: '1 rue de la Libération' });
  const v = engine.state.vehicules.find((x) => x.type === 'ASSU' && x.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.aleas = true;
  v.mission.incidentTire = true; // pas d'adresse introuvable ici
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.strictEqual(v.statut, 'sur_place');
  assert.ok(v.mission.porte, 'porte fermée');
  avancer(300000);
  assert.ok(!dossier.bilans.length, 'pas de bilan derrière une porte fermée');
  engine.dispatch('local', { type: 'PREVENIR', dossierId: dossier.id, service: 'SP' });
  avancer(200000);
  assert.ok(engine.state.radio.some((r) => /porte ouverte par les sapeurs-pompiers/.test(r.texte)));
  assert.ok(dossier.bilans.length > 0);
});

test('relevage : l\'équipe demande des personnels en plus, le transport attend le renfort', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const varianteMalaise = sc.trouverVariante(sc.trouverScenario('malaise-domicile'), 'vagal');
  varianteMalaise.relevage = 3; // 3 personnels de plus
  try {
    const { dossier } = decrocher(engine, 'malaise-domicile', 'vagal');
    localiser(engine, dossier, { ...LUNEL, precision: 'adresse', adresse: '1 rue de la Libération' });
    const assu = engine.state.vehicules.find((x) => x.type === 'ASSU' && x.statut === 'disponible');
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: assu.id });
    engine.dispatch('local', { type: 'FERMER_DOSSIER' });
    avancer(assu.mission.arriveeA - engine.now() + 1000);
    assert.strictEqual(dossier.relevage.requis, 5, 'ASSU (2) + 3 personnels');
    assert.ok(engine.state.radio.some((r) => /il nous faut 3 personnels de plus/.test(r.texte)));
    assert.ok(dossier.demandesPart.some((d) => d.service === 'SP' && /VTU/.test(d.motif)));
    avancer(200000);
    assert.strictEqual(assu.statut, 'bilan');
    engine.dispatch('local', { type: 'ORIENTER', vehiculeId: assu.id, hopitalId: 'CHU_LAP' });
    assert.strictEqual(assu.statut, 'bilan', 'pas de départ sans le renfort');
    assert.ok(dossier.orientationsEnAttente.V1.relevage);
    // Un VSAV (3 personnels) : le compte y est.
    const vsav = engine.state.vehicules.find((x) => x.type === 'VSAV' && x.statut === 'disponible');
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vsav.id, dossierId: dossier.id });
    avancer(vsav.mission.arriveeA - engine.now() + 2000);
    assert.ok(dossier.relevage.ok);
    avancer(2000);
    assert.strictEqual(assu.statut, 'transport', 'patient brancardé, départ');
    assert.ok(dossier.journal.some((j) => /Patient brancardé : départ vers/.test(j.texte)));
  } finally {
    delete varianteMalaise.relevage;
  }
});

test('relevage : les pompiers prévenus envoient un VTU (2 personnels)', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'malaise-domicile', 'vagal');
  dossier.relevage = { requis: 2, a: engine.now(), par: 'X', raison: 'test', ok: false };
  assert.strictEqual(engine.personnelsSurPlace(dossier), 0);
  engine.dispatch('local', { type: 'PREVENIR', dossierId: dossier.id, service: 'SP' });
  avancer(60000);
  assert.ok(!dossier.relevage.ok, 'le VTU roule encore');
  avancer(8 * 60000);
  assert.strictEqual(engine.personnelsSurPlace(dossier), 2);
  assert.ok(dossier.relevage.ok);
});

test('accès bloqué : chien, portail, digicode ; le requérant recontacté débloque', () => {
  for (const motif of ['chien', 'portail', 'digicode']) {
    const { engine, avancer } = creer({ premierAppelMs: 1e12 });
    const { dossier } = decrocher(engine, 'malaise-domicile', 'vagal');
    localiser(engine, dossier, { ...LUNEL, precision: 'adresse', adresse: '1 rue de la Libération' });
    const v = engine.state.vehicules.find((x) => x.type === 'ASSU' && x.statut === 'disponible');
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
    engine.dispatch('local', { type: 'FERMER_DOSSIER' });
    avancer(v.mission.arriveeA - engine.now() - 1000);
    v.mission.accesTire = true;
    avancer(2000);
    engine.bloquerAcces(v, dossier, motif);
    avancer(120000);
    assert.ok(!dossier.bilans.length, `${motif} : pas de bilan sans accès`);
    engine.dispatch('local', { type: 'CONTRE_APPEL', dossierId: dossier.id });
    avancer(10000);
    const appel = engine.appelActif('local');
    assert.ok(appel.dialogue.some((l) => l.qui === 'APPELANT' && /chien|portail|code/i.test(l.texte)), motif);
    engine.dispatch('local', { type: 'RACCROCHER' });
    avancer(70000);
    assert.ok(v.mission.porte === null, `${motif} : accès ouvert`);
    assert.ok(engine.state.radio.some((r) => /le chien est enfermé|le requérant nous a ouvert le portail|on a le code/.test(r.texte)));
    avancer(200000);
    assert.ok(dossier.bilans.length > 0, `${motif} : bilan après l'accès`);
  }
});

test('patient introuvable : personne sur place, le requérant dit où il est parti', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'chute-rue', 'avc');
  localiser(engine, dossier);
  const v = engine.state.vehicules.find((x) => x.type === 'VSAV' && x.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 1000);
  v.mission.absent = { a: engine.now(), retrouveA: null };
  v.mission.flashA = null;
  v.mission.bilanA = null;
  avancer(60000);
  assert.ok(!dossier.bilans.length);
  engine.dispatch('local', { type: 'CONTRE_APPEL', dossierId: dossier.id });
  avancer(10000);
  const appel = engine.appelActif('local');
  assert.ok(appel.dialogue.some((l) => l.qui === 'APPELANT' && /parti|raccompagné|café/.test(l.texte)));
  assert.ok(v.mission.absent.retrouveA);
  engine.dispatch('local', { type: 'RACCROCHER' });
  avancer(5 * 60000);
  assert.ok(!v.mission.absent, 'patient retrouvé');
  assert.ok(dossier.journal.some((j) => /patient retrouvé, prise en charge/.test(j.texte)));
  avancer(300000);
  assert.ok(dossier.bilans.length > 0);
});

test('le VSAV ne voit rien de grave : il demande si le SMUR en route est maintenu', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'malaise-domicile', 'vagal');
  localiser(engine, dossier, { ...LUNEL, precision: 'adresse', adresse: '1 rue de la Libération' });
  const vsav = engine.state.vehicules.find((x) => x.type === 'VSAV' && x.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vsav.id });
  // Un SMUR loin, qui arrive bien après le VSAV.
  const smur = engine.state.vehicules.find((x) => x.type === 'VLM' && x.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: smur.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  smur.mission.arriveeA = vsav.mission.arriveeA + 20 * 60000; // SMUR encore loin
  avancer(vsav.mission.arriveeA - engine.now() + 1000);
  avancer(120000);
  assert.ok(dossier.smurInutile, 'le VSAV pose la question');
  assert.ok(engine.state.radio.some((r) => new RegExp(`Le ${smur.nom} est toujours nécessaire`).test(r.texte)));
  // Le régulateur fait rentrer le SMUR : le VSAV passe son bilan.
  engine.dispatch('local', { type: 'LIBERER_MOYEN', vehiculeId: smur.id });
  avancer(200000);
  assert.ok(dossier.bilans.some((b) => b.type === 'complet' && /VSAV/.test(b.vehicule || b.texte)));
});

test('l\'appelant rappelle pour annuler ; annulé à tort, il rappelle : il est retombé', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier, { ...LUNEL, precision: 'adresse', adresse: '1 rue de la Libération' });
  const v = engine.state.vehicules.filter((x) => x.type === 'ASSU' && x.statut === 'disponible')
    .sort((a, b) => geoDistance(b.position, LUNEL) - geoDistance(a.position, LUNEL))[0];
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  dossier.annulationTiree = false;
  engine.prevoirAnnulation(dossier, true);
  avancer(2000);
  const rappel = engine.state.appels.find((a) => a.annulation);
  assert.ok(rappel, 'rappel pour annuler');
  assert.match(rappel.pitch, /annuler/);
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  engine.dispatch('local', { type: 'LIBERER_MOYEN', vehiculeId: v.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(2000);
  assert.ok(dossier.journal.some((j) => /Secours annulés à la demande de l'appelant/.test(j.texte)));
  assert.strictEqual(dossier.annulation.etape, 'retombe');
  const retombeDe = () => engine.state.appels.find((a) => a.dossierId === dossier.id && /retombé/.test(a.pitch || ''));
  for (let i = 0; i < 16 * 60 && !retombeDe(); i++) avancer(1000);
  const retombe = retombeDe();
  assert.ok(retombe, 'il rappelle : il est retombé');
  assert.notStrictEqual(dossier.statut, 'termine', 'dossier réouvert');
});

test('soignant de passage : prend le téléphone et donne un bilan, parfois trop rassurant', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const s = sc.trouverScenario('douleur-thoracique');
  const r = engine.relaisSoignant(s, sc.trouverVariante(s, 'infarctus'));
  assert.ok(r && r.soignant);
  assert.match(r.reprise, /infirmière|docteur/);
  assert.match(r.reprise, /examiné/);
  assert.doesNotMatch(r.reprise, /SMUR|Transport/);
});

test('transport programmé et prison : lignes partenaires', () => {
  {
    const { engine, avancer } = creer({ premierAppelMs: 1e12 });
    const { dossier } = decrocher(engine, 'ambulance-transport', 'dialyse-malaise');
    const assu = engine.moyensDuDossier(dossier.id)[0];
    assert.strictEqual(assu.type, 'ASSU', 'l\'ambulance est déjà avec le patient');
    assert.ok(dossier.journal.some((j) => /transport programmé/.test(j.texte)));
    avancer(20000);
    const appel = engine.appelActif('local');
    assert.ok(appel.dialogue.some((l) => /Ambulancier du/.test(l.texte)));
  }
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'prison-unite-sanitaire', 'ingestion-lames');
  const s = sc.trouverScenario('prison-unite-sanitaire');
  const lieu = engine.lieuScenario(s, sc.trouverVariante(s, 'ingestion-lames'));
  assert.strictEqual(lieu.commune, 'Béziers', 'adresse de la maison d\'arrêt');
  localiser(engine, dossier, { ...lieu, precision: 'adresse' });
  const v = engine.state.vehicules.filter((x) => x.type === 'VSAV' && x.statut === 'disponible')
    .sort((a, b) => geoDistance(a.position, lieu) - geoDistance(b.position, lieu))[0];
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.strictEqual(v.mission.porte.motif, 'prison', 'contrôle d\'accès');
  avancer(8 * 60000);
  assert.ok(engine.state.radio.some((r) => /contrôle d'accès passé/.test(r.texte)));
  avancer(5 * 60000);
  assert.ok((dossier.demandesPart || []).some((d) => d.service === 'FDO'), 'escorte demandée');
});

test('cas pièges : lancés à la demande, sans débriefing ni score', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, hoteId: 'local' });
  engine.dispatch('local', { type: 'SIMULER_PIEGE', scenarioId: 'piege-homme', varianteId: 'gastro-idm' });
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  assert.strictEqual(appel.varianteId, 'gastro-idm');
  avancer(2000);
  assert.match(appel.dialogue.at(-1).texte, /gastro/);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'sueurs' });
  avancer(2000);
  assert.match(appel.dialogue.at(-1).texte, /sueur/);
  const dossier = engine.trouverDossier(appel.dossierId);
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'regulation.priorite', valeur: 'P3' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine');
  assert.strictEqual(dossier.debrief, undefined);
  assert.ok(!engine.getState().notifications.some((n) => /Cas piège/.test(n.texte)));
  assert.ok(!dossier.journal.some((j) => /Débriefing/.test(j.texte)));
});

test('plusieurs victimes (AVP) : les moyens se répartissent, un bilan et une orientation par victime', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'avp-voiture', 'incarcere');
  localiser(engine, dossier);
  const libres = (type) => engine.state.vehicules.filter((x) => x.type === type && x.statut === 'disponible')
    .sort((a, b) => engine.dureeTrajetMs(a, a.position, LUNEL) - engine.dureeTrajetMs(b, b.position, LUNEL));
  const [vsav1, vsav2] = libres('VSAV');
  const vlsm = libres('VLSM')[0];
  const vlm = libres('VLM')[0];
  for (const v of [vsav1, vsav2, vlsm, vlm]) engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.victimes.length, 2);
  // Un VSAV par victime ; le médecin pour la victime grave, la VLSM pour l'autre.
  assert.notStrictEqual(vsav1.mission.victimeId, vsav2.mission.victimeId);
  assert.strictEqual(vlm.mission.victimeId, 'V1');
  assert.strictEqual(vlsm.mission.victimeId, 'V2');
  avancer(Math.max(...[vsav1, vsav2, vlsm, vlm].map((v) => v.mission.arriveeA)) - engine.now() + 400000);
  const b1 = dossier.bilans.find((b) => b.victimeId === 'V1' && b.type === 'complet');
  const b2 = dossier.bilans.find((b) => b.victimeId === 'V2' && b.type === 'complet');
  assert.ok(b1 && b2, 'un bilan par victime');
  assert.strictEqual(b1.vehicule, vlm.nom);
  assert.strictEqual(b2.vehicule, vlsm.nom);
  assert.match(b2.texte, /Passagère/);
  // Orientation de la victime 2 seulement : son équipe part, l'autre reste.
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, victimeId: 'V2', hopitalId: 'CHU_LAP' });
  const v2vsav = [vsav1, vsav2].find((v) => v.mission && v.mission.victimeId === 'V2');
  assert.strictEqual(v2vsav.statut, 'transport');
  assert.strictEqual(vlm.statut, 'bilan');
  assert.strictEqual(dossier.victimes[1].statut, 'evacuee');
  assert.ok(!b1.traite);
});

test('plusieurs victimes : un seul VSAV sur place demande un renfort', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'avp-voiture', 'accrochage');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.ok(engine.state.radio.some((r) => /2 victimes sur place pour 1 moyen de transport, demande 1 VSAV supplémentaire/.test(r.texte)));
});

test('localisation (D98-8) : réseau d\'abord, puis AML à 5–50 m, sans rien demander', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocher(engine, 'chute-rue', 'avc');
  const geo = require('../src/shared/geo');
  const g = dossier.geoloc;
  assert.ok(g && g.etat === 'attente', 'rien de reçu au décroché');
  engine.dispatch('local', { type: 'LOCALISER_GEOLOC', dossierId: dossier.id });
  assert.ok(!dossier.localisation, 'rien à utiliser avant la réception');
  avancer(4000);
  assert.strictEqual(g.etat, 'reseau', 'l\'opérateur transmet sans délai la localisation réseau');
  assert.ok(g.rayon >= 150 && g.rayon <= 2000);
  assert.ok(geo.distanceKm(g, appel.lieu) * 1000 <= g.rayon);
  avancer(8000);
  assert.strictEqual(g.etat, 'precise', 'puis l\'AML du téléphone');
  assert.ok(g.rayon >= 5 && g.rayon <= 50);
  assert.ok(geo.distanceKm(g, appel.lieu) * 1000 <= g.rayon, 'le lieu est dans le cercle');
  engine.dispatch('local', { type: 'LOCALISER_GEOLOC', dossierId: dossier.id });
  assert.strictEqual(dossier.localisation.precision, 'adresse');
  assert.match(dossier.localisation.libelle, /Géolocalisation AML ± \d+ m/);
  assert.ok(dossier.circonstances.commune);
  assert.ok(dossier.journal.some((j) => /Données de l'opérateur reçues : localisation réseau/.test(j.texte || j)));
});

test('localisation (D98-8) : appelant à distance, adresse d\'abonné, et sans AML le réseau seul', () => {
  const geo = require('../src/shared/geo');
  {
    const { engine, avancer } = creer({ premierAppelMs: 1e12 });
    const { appel, dossier } = decrocher(engine, 'psy-sans-consentement', 'rupture-traitement');
    avancer(12000);
    assert.ok(dossier.geoloc.ailleurs, 'le frère appelle de chez lui');
    assert.ok(geo.distanceKm(dossier.geoloc, appel.lieu) > 3, 'la position est celle du téléphone, pas du patient');
    const ab = dossier.geoloc.abonne;
    assert.ok(ab && ab.adresse !== appel.lieu.adresse, 'l\'abonné habite ailleurs');
  }
  {
    // Appel de chez soi : l'adresse d'abonné est celle du lieu, utilisable directement.
    const { engine, avancer } = creer({ premierAppelMs: 1e12 });
    const { appel, dossier } = decrocher(engine, 'suicide-en-ligne', 'fusil');
    avancer(4000);
    assert.strictEqual(dossier.geoloc.abonne.adresse, appel.lieu.adresse);
    engine.dispatch('local', { type: 'LOCALISER_ABONNE', dossierId: dossier.id });
    assert.strictEqual(dossier.localisation.precision, 'adresse');
    assert.strictEqual(dossier.circonstances.adresse, appel.lieu.adresse);
  }
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocher(engine, 'suicide-en-ligne', 'medicaments-sans-aml');
  assert.strictEqual(dossier.geoloc.etat, 'attente');
  avancer(4000);
  assert.strictEqual(dossier.geoloc.etat, 'reseau');
  assert.strictEqual(dossier.geoloc.abonne, null, 'carte prépayée : pas d\'adresse d\'abonné');
  avancer(60000);
  assert.strictEqual(dossier.geoloc.etat, 'reseau', 'pas d\'AML : le réseau seul');
  assert.ok(dossier.geoloc.rayon >= 150);
  assert.ok(geo.distanceKm(dossier.geoloc, appel.lieu) * 1000 <= dossier.geoloc.rayon);
  engine.dispatch('local', { type: 'LOCALISER_GEOLOC', dossierId: dossier.id });
  assert.strictEqual(dossier.localisation.precision, 'commune');
  assert.match(dossier.localisation.libelle, /Localisation réseau ± \d+ m/);
  engine.dispatch('local', { type: 'LOCALISER_ABONNE', dossierId: dossier.id });
  assert.match(dossier.localisation.libelle, /Localisation réseau/, 'rien à localiser sans abonné');
});

test('médecin de garde : refuse, ou ne passe que dans 2 h (délai accepté), rappel si ça s\'aggrave', () => {
  // Samedi soir 21 h : permanence des soins ouverte.
  const { engine, avancer } = creer({ premierAppelMs: 1e12, aleas: true });
  engine.dateJeu = () => new Date(2026, 11, 12, 21, 0);
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  const tirage = trouverTirage((s, v) => v.attendu.priorite === 'P2' && !s.ligne && !s.rare && !s.soignant && !v.clinique && !v.tapote);
  const appel = engine.genererAppelRegulation(tirage);
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  const dossier = engine.trouverDossier(appel.dossierId);
  // Réponse « dans 2 h » : random entre 0.6 et 0.85 (jour) ou 0.45 et 0.75 (nuit).
  engine.random = () => 0.7;
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'pdsa' });
  avancer(15000);
  assert.ok(dossier.propositionEffecteur, 'le médecin propose un passage tardif');
  assert.ok(!dossier.decision);
  engine.random = () => 0.1;
  engine.dispatch('mr', { type: 'REPONDRE_EFFECTEUR', dossierId: dossier.id, accepter: true });
  assert.strictEqual(dossier.effecteur.statut, 'differe');
  assert.match(dossier.decision.label, /dans/);
  assert.ok(appel.dialogue.some((l) => l.qui === 'MR' && /pas avant/.test(l.texte)));
  engine.dispatch('mr', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine', 'visite différée : dossier clos');
  assert.ok(dossier.suivi, 'P2 : l\'appelant rappellera');
  avancer(dossier.suivi.rappelA - engine.now() + 1000);
  assert.notStrictEqual(dossier.statut, 'termine', 'rappel : dossier rouvert');
  assert.strictEqual(dossier.effecteur.statut, 'annule');

  // Autre dossier : refus du médecin, bouton grisé ensuite.
  const appel2 = engine.genererAppelRegulation(tirage);
  engine.dispatch('mr', { type: 'FERMER_DOSSIER' });
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel2.id });
  const d2 = engine.trouverDossier(appel2.dossierId);
  engine.random = () => 0.95;
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'pdsa' });
  avancer(15000);
  assert.ok(!d2.decision && !d2.effecteur);
  assert.deepStrictEqual(d2.refusEffecteurs, ['pdsa']);
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'pdsa' });
  assert.match(engine.state.operateurs.mr.message.texte, /déjà refusé/);
});

test('médecin de garde : refuse de se déplacer pour un patient grave', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dateJeu = () => new Date(2026, 11, 12, 21, 0);
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  const tirage = trouverTirage((s, v) => v.attendu.priorite === 'P1' && !s.ligne && !s.rare && !s.soignant && !v.clinique && !v.tapote);
  const appel = engine.genererAppelRegulation(tirage);
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  const dossier = engine.trouverDossier(appel.dossierId);
  engine.dispatch('mr', { type: 'DECISION_MEDICALE', decision: 'pdsa' });
  avancer(15000);
  assert.ok(!dossier.effecteur);
  assert.ok(dossier.journal.some((j) => /SMUR/.test(j.texte)));
});

test('appel silencieux : la victime ne répond qu\'en tapotant, après le code oui / non', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel } = decrocher(engine, 'appel-silencieux', 'violences');
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'danger' });
  avancer(5000);
  const derniere = () => appel.dialogue.filter((l) => l.qui === 'APPELANT').pop().texte;
  assert.match(derniere(), /silence|frottement/, 'sans code : rien');
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'code_tapes' });
  avancer(5000);
  assert.ok(appel.dialogue.some((l) => l.qui === 'SYSTEME' && /1 coup = oui/.test(l.texte)));
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'danger' });
  avancer(5000);
  assert.match(derniere(), /un coup : oui/);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'saigne_abondamment' });
  avancer(5000);
  assert.match(derniere(), /deux coups : non/);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'adresse' });
  avancer(5000);
  assert.match(derniere(), /ne peut pas répondre/, 'question ouverte : pas de réponse');
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'p:enfants' });
  avancer(5000);
  assert.match(derniere(), /un coup : oui/, 'questions de situation précise fermées');
});

test('renseignements : l\'appelant remercie si la réponse est la bonne, sinon il redit ce qu\'il cherche', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel } = decrocher(engine, 'renseignement', 'pharmacie-garde');
  const derniere = () => appel.dialogue.filter((l) => l.qui === 'APPELANT').pop().texte;
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'reorienter_17' });
  avancer(5000);
  assert.match(derniere(), /pharmacie de garde/);
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'info_pharmacie' });
  avancer(5000);
  assert.match(derniere(), /3237.*[Mm]erci/);
});

test('réglages : passer d\'ARM à médecin régulateur pendant la partie (pas pendant un appel)', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('local', { type: 'CONNEXION', nom: 'Test', prenom: 'Arm', fonction: 'ARM' });
  const { appel } = decrocher(engine);
  engine.dispatch('local', { type: 'CHANGER_FONCTION', fonction: 'MR' });
  assert.strictEqual(engine.state.operateurs.local.fonction, 'ARM', 'appel en cours : refusé');
  assert.match(engine.state.operateurs.local.message.texte, /Terminez l'appel/);
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.dispatch('local', { type: 'CHANGER_FONCTION', fonction: 'MR' });
  const op = engine.state.operateurs.local;
  assert.strictEqual(op.fonction, 'MR');
  assert.match(op.poste, /^MR-/);
  assert.ok(engine.estMR('local'));
  engine.dispatch('local', { type: 'CHANGER_FONCTION', fonction: 'ARM' });
  assert.strictEqual(op.fonction, 'ARM');
  assert.match(op.poste, /^ARM-/);
  void appel;
});

test('urgences saturées : le VSAV attend un brancard 10 à 20 min avant de repartir', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, saturation: true });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 76000);
  const flash = dossier.bilans.find((b) => b.type === 'flash');
  engine.dispatch('local', { type: 'REFUSER_SMUR', dossierId: dossier.id, bilanId: flash.id });
  avancer(20000);
  engine.dispatch('local', { type: 'ORIENTER', vehiculeId: v.id, hopitalId: 'CHU_LAP' });
  avancer(v.mission.arriveeA - engine.now() + 1000);
  assert.strictEqual(v.statut, 'hopital');
  assert.ok(v.mission.brancard, 'bloqué faute de brancard');
  assert.ok(dossier.journal.some((j) => /pas de brancard/.test(j.texte)));
  avancer(200000);
  assert.strictEqual(v.statut, 'hopital', 'toujours bloqué après la transmission habituelle');
  avancer(10 * 60000 * 0.5);
  assert.strictEqual(v.statut, 'retour');
  assert.ok(dossier.journal.some((j) => /brancard récupéré/.test(j.texte)));
});

test('urgences saturées : jamais pour une ASSU accompagnée d\'une équipe médicale, ni pour un VLM', () => {
  const { engine } = creer({ premierAppelMs: 1e12, saturation: true });
  const { dossier } = decrocher(engine);
  const h = require('../src/shared/hopitaux').HOPITAUX.find((x) => x.id === 'CHU_LAP');
  const vsav = engine.trouverVehicule('VSAV_200');
  const vlm = engine.trouverVehicule('VLM_LUNEL');
  for (const x of [vsav, vlm]) {
    Object.assign(x, { statut: 'transport', dossierId: dossier.id, mission: { dossierId: dossier.id, hopitalId: 'CHU_LAP', finA: 0 } });
    dossier.moyens.push({ vehiculeId: x.id, nom: x.nom, type: x.type, victimeId: null });
  }
  assert.strictEqual(engine.bloquerBrancard(vlm, dossier, h), false, 'VLM : jamais');
  assert.strictEqual(engine.bloquerBrancard(vsav, dossier, h), false, 'le SMUR arrive avec : patient prioritaire');
  vlm.mission.hopitalId = 'CHU_GDC';
  assert.strictEqual(engine.bloquerBrancard(vsav, dossier, h), true);
});

const tirageCarence = () => trouverTirage((s, v) => s.lieuType === 'domicile' && v.attendu.priorite === 'P3'
  && !s.ligne && !s.deja && !s.soignant && !s.rare && !v.prevenir && !v.tapote && !v.clinique);

test('garde ambulancière de nuit : moins d\'ASSU, carence notée ou signalée à la clôture', () => {
  const { engine } = creer({ premierAppelMs: 1e12, decalageMs: 12 * 3600000 }); // 23 h 45
  engine.tick();
  const assu = engine.state.vehicules.filter((v) => v.type === 'ASSU');
  const secteurs = new Set(assu.map((v) => v.secteur));
  for (const s of secteurs) {
    assert.ok(assu.filter((v) => v.secteur === s && v.statut === 'disponible').length <= 1, s);
  }
  assert.ok(engine.state.mainCourante.some((l) => /Garde ambulancière de nuit/.test(l.texte)));
  const { scenario, variante } = tirageCarence();
  // Sans carence notée : signalé.
  let { dossier } = decrocher(engine, scenario.id, variante.id);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_203' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.dispatch('local', { type: 'CLOTURER_DOSSIER', dossierId: dossier.id });
  assert.ok(dossier.journal.some((j) => /⚠.*carence ambulancière non notée/.test(j.texte)));
  // Carence notée dans le dossier.
  ({ dossier } = decrocher(engine, scenario.id, variante.id));
  assert.strictEqual(dossier.regulation.carence, 'Non');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'regulation.carence', valeur: 'Oui — VSAV en carence' });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_203' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.dispatch('local', { type: 'CLOTURER_DOSSIER', dossierId: dossier.id });
  assert.ok(dossier.journal.some((j) => /Carence ambulancière notée/.test(j.texte)));
  assert.ok(!dossier.journal.some((j) => /⚠/.test(j.texte)));
  const { MOTIFS } = require('../src/shared/catalog');
  assert.ok(MOTIFS.some((m) => /^DIV09 .*Carence/.test(m)));
});

test('relance : l\'appelant rappelle quand les secours tardent ; l\'ARM donne le délai', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, relances: true });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_228' }); // Agde, loin de Lunel
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.ok(dossier.relance);
  avancer(dossier.relance.a - engine.now() + 1000);
  const rappel = engine.state.appels.find((a) => a.relance);
  assert.ok(rappel, 'rappel de relance');
  assert.strictEqual(rappel.type, 'rappel');
  assert.match(rappel.pitch, /minutes/);
  assert.ok(dossier.journal.some((j) => /Rappel de relance/.test(j.texte)));
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(2000);
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'delai_secours' });
  const dit = rappel.dialogue.filter((l) => l.qui !== 'APPELANT' && l.qui !== 'SYSTEME').pop().texte;
  assert.match(dit, /arrivent dans/);
  avancer(5000);
  assert.notStrictEqual(rappel.humeur, 'agace');
});

test('relance : l\'appelant raccroche quand les secours arrivent pendant le rappel', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, relances: true });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_228' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(dossier.relance.a - engine.now() + 1000);
  const rappel = engine.state.appels.find((a) => a.relance);
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(2000);
  assert.strictEqual(rappel.statut, 'prise_en_charge');
  const vsav = engine.trouverVehicule('VSAV_228');
  avancer(vsav.mission.arriveeA - engine.now() + 2000);
  assert.strictEqual(rappel.statut, 'termine');
  assert.ok(rappel.dialogue.some((l) => /secours sont arrivés/.test(l.texte)));
});

test('départ réflexe : le CODIS engage un VSAV sans appel au 15, le bilan arrive au CRRA', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const tirage = trouverTirage((s, v) => GameEngine.estDepartReflexe(s, v) && v.attendu.priorite === 'P2');
  const dossier = engine.genererDepartReflexe(tirage);
  assert.ok(dossier);
  assert.deepStrictEqual(dossier.appelIds, []);
  assert.ok(dossier.departReflexe);
  assert.match(dossier.appelant.provenance, /CTA-CODIS/);
  assert.ok(dossier.localisation);
  const m = dossier.moyens[0];
  assert.strictEqual(m.type, 'VSAV');
  assert.ok(m.parPartenaire);
  assert.ok(engine.state.notifications.some((n) => /Départ réflexe/.test(n.texte)));
  assert.strictEqual(engine.state.appels.length, 0, 'aucun appel');
  const v = engine.trouverVehicule(m.vehiculeId);
  avancer(v.mission.arriveeA - engine.now() + 200000);
  assert.ok(dossier.bilans.length, 'bilan reçu');
  engine.dispatch('local', { type: 'ORIENTER', vehiculeId: v.id, hopitalId: 'CHU_LAP' });
  assert.strictEqual(v.statut, 'transport');
});

test('ECG télétransmis : le VSAV envoie le tracé, le régulateur le lit (alerte cathétérisme)', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'Doc', prenom: 'Mr', fonction: 'MR' });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 76000);
  const b = dossier.bilans.find((x) => x.ecg);
  assert.ok(b, 'ECG joint au premier bilan');
  assert.strictEqual(b.ecg.trace, 'st_inf');
  assert.doesNotMatch(b.texte, /sus-décalage/, 'les secouristes ne posent pas le diagnostic');
  assert.match(b.texte, /télétransmis/);
  engine.dispatch('local', { type: 'LIRE_ECG', dossierId: dossier.id, bilanId: b.id, lecture: 'st' });
  assert.strictEqual(b.ecg.lecture, null, 'l\'ARM ne lit pas l\'ECG');
  engine.dispatch('mr', { type: 'LIRE_ECG', dossierId: dossier.id, bilanId: b.id, lecture: 'st' });
  assert.ok(b.ecg.juste);
  assert.ok(dossier.alerteCathe);
  assert.ok(dossier.journal.some((j) => /Alerte cathétérisme/.test(j.texte)));
  assert.strictEqual(GameEngine.ecgDuBilan('ECG : BAV de haut degré'), 'bav');
  assert.strictEqual(GameEngine.ecgDuBilan('sus-décalage ST en antérieur'), 'st_ant');
});

test('ECG : une mauvaise lecture est relevée ; pas d\'ECG quand un SMUR est engagé', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'Doc', prenom: 'Mr', fonction: 'MR' });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
  const v = engine.trouverVehicule('VSAV_200');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(v.mission.arriveeA - engine.now() + 76000);
  const b = dossier.bilans.find((x) => x.ecg);
  engine.dispatch('mr', { type: 'LIRE_ECG', dossierId: dossier.id, bilanId: b.id, lecture: 'normal' });
  assert.strictEqual(b.ecg.juste, false);
  assert.ok(dossier.journal.some((j) => /⚠ ECG mal interprété.*inférieur/.test(j.texte)));
  const r2 = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, r2.dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_203' });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  avancer(600000);
  assert.ok(r2.dossier.bilans.length);
  // Le SMUR fait son propre ECG : joint à son bilan, déjà lu par son médecin.
  assert.ok(!r2.dossier.bilans.some((x) => x.ecg && !x.ecg.parSmur), 'pas d\'ECG à lire par le régulateur');
  const smur = r2.dossier.bilans.find((x) => x.vehiculeId === 'VLM_LUNEL' && x.type === 'complet');
  if (smur) {
    assert.ok(smur.ecg && smur.ecg.parSmur && smur.ecg.lecture === 'st', 'ECG du SMUR joint et lu');
    assert.match(smur.texte, /ECG 12 dérivations : sus-décalage/);
  }
});

test('filières : centre des brûlés, caisson hyperbare, alertes nommées', () => {
  const lits = require('../src/shared/lits');
  const { HOPITAUX } = require('../src/shared/hopitaux');
  assert.strictEqual(lits.filiere({ motif: 'CIRC01 - Brûlure grave', priorite: 'P1', grave: true, age: 40 }), 'BRULES');
  assert.strictEqual(lits.filiere({ motif: 'TOX02 - CO', priorite: 'P1', grave: true, age: 40 }), 'CAISSON');
  assert.strictEqual(lits.filiere({ motif: 'TOX02 - CO', priorite: 'P2', grave: false, age: 40 }), null, 'CO sans critère : urgences');
  assert.strictEqual(lits.filiere({ motif: 'DIV08', priorite: 'P3', grave: false, age: 40, force: 'CATHE' }), 'USIC');
  assert.strictEqual(lits.verite('BRULES', { bilan: 'brûlures 25 % dont le visage' }), 'grave');
  assert.strictEqual(lits.verite('BRULES', { bilan: 'brûlure 4 % de la main' }), 'limitee');
  assert.strictEqual(lits.verite('CAISSON', { bilan: 'perte de connaissance initiale, HbCO 30 %' }), 'criteres');
  assert.strictEqual(lits.verite('CAISSON', { bilan: 'céphalées, pas de perte de connaissance' }), 'aucun');
  assert.ok(HOPITAUX.find((h) => h.id === 'CHU_LAP').services.includes('BRULES'));
  assert.ok(HOPITAUX.filter((h) => h.services.includes('CAISSON')).length >= 2);
  for (const f of Object.values(lits.FILIERES).filter((x) => ['USIC', 'UNV', 'DECHOC', 'BRULES', 'CAISSON'].includes(x.service))) {
    assert.ok(f.alerte && f.criteres, f.service);
  }
});

const decrocherTirage = (engine, scenarioId, varianteId) => {
  engine.genererAppel(trouverTirage((s, v) => s.id === scenarioId && v.id === varianteId));
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('local');
  return { appel, dossier: engine.trouverDossier(appel.dossierId) };
};

test('eCall : données du véhicule, position GPS précise, souvent personne au bout du fil', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocherTirage(engine, 'ecall', 'silence');
  assert.strictEqual(appel.telephone, 'eCall 112');
  const sys = appel.dialogue.find((l) => l.qui === 'SYSTEME');
  assert.match(sys.texte, /FLUX eCALL.*automatique/);
  assert.match(sys.texte, /Position GPS : \d+\.\d{5}, \d+\.\d{5}/);
  assert.match(sys.texte, /Occupants.*1/);
  assert.strictEqual(dossier.localisation.precision, 'adresse');
  assert.strictEqual(dossier.appelant.provenance, 'Flux data eCall');
  avancer(2000);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'age' });
  avancer(3000);
  assert.match(appel.dialogue.filter((l) => l.qui === 'APPELANT').pop().texte, /personne ne répond/);
});

test('conférence à trois : le centre antipoison parle à l\'appelant et donne son avis', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocherTirage(engine, 'intox-cap', 'produit-menager');
  avancer(2000);
  engine.dispatch('local', { type: 'CONFERENCE', partenaire: 'CAP' });
  assert.strictEqual(appel.conference, 'CAP');
  assert.ok(appel.dialogue.some((l) => l.qui === 'SYSTEME' && /Conférence à trois/.test(l.texte)));
  engine.dispatch('local', { type: 'CONFERENCE', partenaire: 'SP' });
  assert.match(engine.state.operateurs.local.message.texte, /déjà en cours/);
  avancer(40000);
  const partenaire = appel.dialogue.filter((l) => l.qui === 'PARTENAIRE');
  assert.ok(partenaire.length >= 2);
  assert.strictEqual(partenaire[0].nom, 'CENTRE ANTIPOISON');
  assert.match(partenaire.pop().texte, /pas vomir/);
  assert.strictEqual(appel.conference, null);
  assert.match(dossier.avisCap, /faible toxicité/);
  assert.ok(dossier.journal.some((j) => /Avis du centre antipoison/.test(j.texte)));
});

test('conférence à trois : les pompiers engagent leurs moyens ; oubli relevé à la clôture', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  let { dossier } = decrocherTirage(engine, 'conference-secours', 'fumee-escalier');
  avancer(2000);
  engine.dispatch('local', { type: 'CONFERENCE', partenaire: 'SP' });
  avancer(40000);
  assert.ok(dossier.prevenus && dossier.prevenus.SP, 'SP prévenus par la conférence');
  avancer(10000);
  assert.ok(dossier.prevenus.SP.repondu);
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  ({ dossier } = decrocherTirage(engine, 'intox-cap', 'champignons'));
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  engine.dispatch('local', { type: 'CLOTURER_DOSSIER', dossierId: dossier.id });
  assert.ok(dossier.journal.some((j) => /⚠.*conférence à trois avec le centre antipoison/.test(j.texte)));
});

test('grands événements : le lieu de la variante est imposé (Feria, Mosson)', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const { appel } = decrocherTirage(engine, 'dps-bilan', 'mosson-douleur-thoracique');
  assert.strictEqual(appel.lieu.commune, 'Montpellier');
  assert.match(appel.lieu.adresse, /Mosson/);
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  const r = decrocherTirage(engine, 'feria-public', 'ami-ivre');
  assert.strictEqual(r.appel.lieu.commune, 'Béziers');
});

test('ACR : le défibrillateur ne fait pas toujours repartir le cœur', () => {
  const scenarios = require('../src/shared/scenarios');
  const issues = [0, 0.5, 0.9].map((t) => scenarios.effetConsigne('chute-rue', 'acr', 'acr_rcp', 'dae', t));
  assert.deepStrictEqual(issues.map((e) => e.vers), ['acr_dae', 'acr_rcp_choc', 'acr_rcp_sans_choc']);
  assert.deepStrictEqual(issues.map((e) => e.reprise), [true, false, false]);
  assert.deepStrictEqual(issues.map((e) => e.choc), [true, true, false]);
  assert.match(scenarios.reponse('chute-rue', 'acr', 'respire', 'acr_rcp_choc'), /^Non/);
  // Le DAE déjà posé ne retire pas au sort.
  assert.strictEqual(scenarios.effetConsigne('chute-rue', 'acr', 'acr_rcp_sans_choc', 'dae', 0).vers, null);
  const gen = [0, 0.5, 0.9].map((t) => scenarios.effetConsigne('douleur-thoracique', 'infarctus', 'gen_acr_rcp', 'dae', t).vers);
  assert.deepStrictEqual(gen, ['gen_acr_dae', 'gen_acr_rcp_choc', 'gen_acr_rcp_sans_choc']);
});

test('ACR : le médecin régulateur qui prend l\'appel entend la situation actuelle (massage en cours)', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('mr', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  const { appel, dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  avancer(3000);
  dossier.degradation = { a: 0 };
  avancer(3000);
  engine.dispatch('local', { type: 'DONNER_CONSIGNE', consigneId: 'rcp' });
  avancer(3000);
  assert.strictEqual(dossier.clinique.etat, 'gen_acr_rcp');
  engine.dispatch('local', { type: 'TRANSFERER_RM' });
  engine.dispatch('mr', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  avancer(3000);
  const derniere = appel.dialogue.filter((l) => l.qui === 'APPELANT').at(-1).texte;
  assert.match(derniere, /respire plus/);
  assert.match(derniere, /poitrine/);
  assert.doesNotMatch(derniere, /très mal à la poitrine/);
});

test('fausse route en arrêt : le massage n\'expulse pas toujours le morceau', () => {
  const scenarios = require('../src/shared/scenarios');
  assert.strictEqual(scenarios.regleTemporelle('detresse-respiratoire', 'fausse-route', 'rcp', 60, 0.2).vers, 'reprise');
  assert.strictEqual(scenarios.regleTemporelle('detresse-respiratoire', 'fausse-route', 'rcp', 60, 0.8).vers, 'rcp_echec');
  assert.strictEqual(scenarios.regleTemporelle('detresse-respiratoire', 'fausse-route', 'rcp', 20, 0.2), null);
  assert.match(scenarios.reponse('detresse-respiratoire', 'fausse-route', 'respire_normal', 'reprise'), /l'air passe/);
});

test('filières spécialisées : psychiatrie, ophtalmologie, SOS Mains, neurochirurgie', () => {
  const lits = require('../src/shared/lits');
  assert.strictEqual(lits.filiere({ motif: 'PSY01 - Idées suicidaires', priorite: 'P2', grave: false }), 'PSY');
  assert.strictEqual(lits.filiere({ motif: 'PSY02', priorite: 'P1', grave: true }), 'REA');
  assert.strictEqual(lits.filiere({ motif: 'DOUL04', priorite: 'P3', grave: false }), 'OPHTALMO');
  assert.strictEqual(lits.filiere({ motif: 'TRAU09', priorite: 'P2', grave: false, bilan: 'Section du pouce droit à la scie' }), 'MAIN');
  assert.strictEqual(lits.filiere({ motif: 'TRAU09', priorite: 'P1', grave: true, bilan: 'Amputation de la jambe' }), 'DECHOC');
  assert.strictEqual(lits.filiere({ motif: 'TRAU04', priorite: 'P1', grave: true, bilan: 'TC grave, Glasgow 7' }), 'NEUROCHIR');
  assert.strictEqual(lits.verite('PSY', { bilan: 'Patient agité, menaçant, refuse les soins' }), 'contrainte');
  assert.strictEqual(lits.verite('MAIN', { bilan: 'Amputation de l\'index' }), 'amputation');
  const { HOPITAUX } = require('../src/shared/hopitaux');
  for (const f of ['PSY', 'OPHTALMO', 'MAIN', 'NEUROCHIR']) {
    assert.ok(HOPITAUX.some((h) => h.services.includes(f)), `un établissement a le service ${f}`);
    assert.ok(lits.FILIERES[f].question.options.length >= 2);
  }
});

test('lits : plus de places au départ (CHU > CH > clinique)', () => {
  const lits = require('../src/shared/lits');
  const { HOPITAUX } = require('../src/shared/hopitaux');
  const l = lits.litsInitiaux(HOPITAUX, () => 0);
  assert.ok(l.CHU_LAP.REA >= 4 && l.CH_BEZ.REA >= 3 && l.CL_MIL.USIC >= 2);
  assert.ok(l.CHU_LAP.PSY >= 5);
  assert.strictEqual(lits.litsMax(HOPITAUX.find((h) => h.id === 'CHU_LAP'), 'REA'), 8);
});

test('part d\'arrêts cardiaques réglable par l\'hôte (5 % le jour, 4,5 % la nuit par défaut)', () => {
  const scenarios = require('../src/shared/scenarios');
  const mesure = (options) => {
    let x = 7;
    const r = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
    let acr = 0;
    let recents = [];
    for (let i = 0; i < 20000; i++) {
      const t = scenarios.tirerScenario(r, recents, options);
      recents = [t.scenario.id, ...recents].slice(0, 12);
      if (/^ACR0[1-4]/.test(t.variante.attendu.motif)) acr++;
    }
    return acr / 20000;
  };
  assert.ok(Math.abs(mesure({ partAcr: 0.15 }) - 0.15) < 0.015, 'plus d\'ACR');
  assert.ok(mesure({ partAcr: 0.01 }) < 0.02, 'moins d\'ACR');
  assert.strictEqual(mesure({ partAcr: 0 }), 0, 'aucun ACR');
  assert.ok(Math.abs(mesure({ nuit: true }) - 0.045) < 0.01);
  const { engine } = creer({ hoteId: 'local' });
  assert.deepStrictEqual([engine.state.reglages.acrJour, engine.state.reglages.acrNuit], [5, 4.5]);
  engine.dispatch('local', { type: 'REGLER_SESSION', acrJour: '8', acrNuit: '2,5' });
  assert.deepStrictEqual([engine.state.reglages.acrJour, engine.state.reglages.acrNuit], [8, 2.5]);
  engine.dispatch('local', { type: 'REGLER_SESSION', acrJour: 'abc' });
  assert.strictEqual(engine.state.reglages.acrJour, 8, 'valeur invalide ignorée');
});

test('environ 5 % d\'arrêts cardiaques parmi les appels', () => {
  const scenarios = require('../src/shared/scenarios');
  let x = 42;
  const r = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
  let acr = 0;
  const N = 20000;
  let recents = [];
  for (let i = 0; i < N; i++) {
    const t = scenarios.tirerScenario(r, recents);
    recents = [t.scenario.id, ...recents].slice(0, 12);
    if (/^ACR0[1-4]/.test(t.variante.attendu.motif)) acr++;
  }
  assert.ok(acr / N > 0.035 && acr / N < 0.065, `${(100 * acr / N).toFixed(1)} %`);
});

test('patient grave : parfois une VLSM (infirmier) suffit, parfois le VSAV seul', () => {
  // Un infirmier suffit : le VSAV demande une VLSM, la VLSM passe un bilan sans SMUR.
  {
    const { engine, avancer } = creer({ premierAppelMs: 1e12 });
    const { dossier } = decrocher(engine); // chute-rue / avc (P1)
    localiser(engine, dossier);
    dossier.besoin = 'infirmier';
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
    avancer(240000);
    const flash = dossier.bilans.find((b) => b.type === 'flash');
    assert.ok(flash, 'bilan flash');
    assert.strictEqual(flash.demande, 'Renfort infirmier (VLSM)');
    assert.match(flash.texte, /renfort infirmier/);
    assert.doesNotMatch(flash.texte, /SMUR/);
    const vlsm = engine.state.vehicules.find((v) => v.type === 'VLSM' && v.statut === 'disponible');
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vlsm.id, dossierId: dossier.id });
    assert.ok(flash.traite, 'la VLSM engagée répond à la demande');
    avancer(3600000);
    assert.strictEqual(dossier.bilans.filter((b) => b.type === 'flash').length, 1, 'la VLSM ne redemande pas de SMUR');
    const complet = dossier.bilans.find((b) => b.type === 'complet' && b.vehiculeId === vlsm.id);
    assert.ok(complet, 'bilan infirmier');
    assert.strictEqual(complet.niveau, 'infirmier');
    assert.doesNotMatch(complet.texte, /SMUR/);
  }
  // Patient finalement stable : pas de bilan flash, le VSAV passe son bilan complet.
  {
    const { engine, avancer } = creer({ premierAppelMs: 1e12 });
    const { dossier } = decrocher(engine);
    localiser(engine, dossier);
    dossier.besoin = 'aucun';
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
    avancer(900000);
    assert.ok(!dossier.bilans.some((b) => b.type === 'flash'));
    const complet = dossier.bilans.find((b) => b.type === 'complet');
    assert.ok(complet);
    assert.doesNotMatch(complet.texte, /renfort médical/);
  }
  // P0 / arrêt cardiaque : toujours un SMUR.
  {
    const { engine } = creer({ premierAppelMs: 1e12 });
    const { dossier } = decrocher(engine, 'chute-rue', 'acr');
    dossier.besoin = 'aucun';
    assert.strictEqual(engine.besoinMedical(dossier), 'smur');
  }
});

test('appelant : peu de « dépêchez-vous », et une question reposée après « je ne sais pas » obtient une réponse', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  avancer(3000);
  appel.humeur = 'panique';
  for (let i = 0; i < 12; i++) { engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'conscient' }); avancer(2500); }
  const presses = appel.dialogue.filter((l) => l.qui === 'APPELANT' && /Dépêchez|Faites vite/.test(l.texte)).length;
  assert.ok(presses <= 2, `${presses} « dépêchez-vous »`);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'poids' });
  avancer(2500);
  assert.match(appel.dialogue.at(-1).texte, /sais pas/);
  engine.dispatch('local', { type: 'POSER_QUESTION', questionId: 'poids' });
  avancer(2500);
  assert.match(appel.dialogue.at(-1).texte, /kilos/, 'il a réfléchi');
  // Un témoin qui ne connaît pas la victime ne s'invente pas ses antécédents.
  const scenarios = require('../src/shared/scenarios');
  assert.strictEqual(scenarios.reponseRelance('acr-public', 'supermarche', 'antecedents'), null);
  assert.strictEqual(scenarios.reponseRelance('chute-rue', 'avc', 'douleur_type'), null, 'pas de douleur inventée');
});

test('scénarios insolites : une centaine de variantes peu graves (VSAV ou ambulance)', () => {
  const insolites = [
    ...require('../src/shared/scenarios/familles/insolites'),
    ...require('../src/shared/scenarios/familles/insolites-2'),
  ];
  const { SCENARIOS } = require('../src/shared/scenarios');
  const variantes = insolites.flatMap((s) => s.variantes);
  assert.strictEqual(variantes.length, 100);
  for (const s of insolites) assert.ok(SCENARIOS.some((x) => x.id === s.id), s.id);
  for (const v of variantes) {
    assert.ok(['P2', 'P3'].includes(v.attendu.priorite), `${v.id} : ${v.attendu.priorite}`);
    assert.ok(!/SMUR/.test(v.bilan), `${v.id} : pas de SMUR`);
  }
});

test('hélico et Dragon font SMUR + transport, comme une AR', () => {
  for (const id of ['DRAGON_34', 'SIN_HELICO']) {
    const { engine, avancer } = creer({ premierAppelMs: 1e12 });
    engine.dispatch('local', { type: 'REGLER_SESSION', heureDebut: 12, meteo: 'beau' });
    avancer(1000);
    const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
    localiser(engine, dossier);
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VSAV_200' });
    engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: id });
    const aero = engine.trouverVehicule(id);
    assert.ok(aero.dossierId, `${id} engagé`);
    avancer(aero.mission.arriveeA - engine.now() + 400000);
    // L'équipe médicale de l'appareil passe le bilan, pas le VSAV.
    const complet = dossier.bilans.find((b) => b.type === 'complet');
    assert.ok(complet, `${id} : bilan`);
    assert.strictEqual(complet.vehiculeId, id);
    assert.ok(!dossier.bilans.some((b) => b.type === 'flash' && !b.traite), 'pas de demande de SMUR en plus');
    engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP' });
    assert.strictEqual(aero.statut, 'transport', `${id} transporte`);
    assert.notStrictEqual(engine.trouverVehicule('VSAV_200').statut, 'transport', 'le VSAV rentre');
    assert.ok(dossier.journal.some((l) => /Transport médicalisé/.test(l.texte || l)), 'transport médicalisé');
  }
});

test('bilans détaillés : bilan vital complet, constantes cohérentes et stables, antécédents rédigés', () => {
  const { composerBilan } = require('../src/shared/scenarios/bilans');
  const o = (s, v, niveau, graine = 'D1') => composerBilan({
    texte: sc.bilan(s, v, null, 'complet'), niveau, grave: sc.estGrave(s, v, null), graine,
    motif: sc.trouverVariante(sc.trouverScenario(s), v).attendu.motif, hypothese: 'x', reponse: (q) => sc.reponse(s, v, q, null),
  });
  for (const s of sc.SCENARIOS) {
    for (const v of s.variantes) {
      const b = o(s.id, v.id, 'secouriste');
      assert.doesNotMatch(b, /undefined|null|NaN/, `${s.id}/${v.id}`);
      for (const rubrique of ['Conscience :', 'Ventilation :', 'Circulation :', 'ATCD :', 'Gestes :']) assert.ok(b.includes(rubrique), `${s.id}/${v.id} : ${rubrique}`);
    }
  }
  // Les constantes écrites dans la variante sont reprises telles quelles.
  const infarctus = o('douleur-thoracique', 'infarctus', 'infirmier');
  assert.match(infarctus, /TA 150\/90/);
  assert.match(infarctus, /FC 95/);
  assert.match(infarctus, /Réévaluation à 10 min/);
  // Antécédents en termes médicaux, pas cités entre guillemets.
  assert.match(infarctus, /ATCD : HTA, dyslipidémie/);
  assert.doesNotMatch(infarctus, /«/);
  // Constantes complétées : identiques pour une même intervention, plausibles.
  assert.strictEqual(o('animaux', 'vipere', 'medical'), o('animaux', 'vipere', 'medical'));
  const fc = Number(o('animaux', 'vipere', 'medical').match(/FC (\d+)/)[1]);
  assert.ok(fc >= 50 && fc <= 130, `FC ${fc}`);
  // Nourrisson : pas de TA au brassard adulte, FC de nourrisson.
  const bebe = o('bebe-fievre', 'bronchiolite', 'secouriste');
  assert.match(bebe, /TA non prise/);
  assert.ok(Number(bebe.match(/FC (\d+)/)[1]) >= 110);
  // Choc hémorragique : pouls filant, TRC allongé.
  assert.match(o('mal-au-ventre', 'hemorragie-digestive', 'secouriste'), /filant.*TRC > 3 s/);
  // Arrêt cardiaque : pas de constantes inventées.
  const acr = o('chute-rue', 'acr', 'medical');
  assert.match(acr, /pas de pouls carotidien/);
  assert.doesNotMatch(acr, /FC \d/);
});

test('lieux cohérents : plage sur le littoral, randonnée dans l\'arrière-pays, vignes à la campagne', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const geo = require('../src/shared/geo');
  const lieu = (s, v) => {
    const S = sc.trouverScenario(s);
    return engine.lieuScenario(S, sc.trouverVariante(S, v));
  };
  const commune = (nom) => geo.COMMUNES.find((c) => c.nom === nom);
  for (let i = 0; i < 20; i++) {
    const plage = lieu('plage', 'noyade-adulte');
    assert.ok(['Sète', 'Agde', 'Palavas-les-Flots', 'Mauguio', 'La Grande-Motte', 'Frontignan', 'Marseillan', 'Vias', 'Portiragnes',
      'Sérignan', 'Valras-Plage', 'Vendres', 'Villeneuve-lès-Maguelone', 'Pérols', 'Balaruc-les-Bains'].includes(plage.commune), plage.commune);
    const rando = commune(lieu('randonnee', 'ravin').commune);
    assert.ok(rando.population < 4000 && (rando.lat > 43.62 || rando.lon < 3.05), rando.nom);
    assert.ok(commune(lieu('agricole', 'tracteur').commune).population < 5000);
  }
  assert.strictEqual(engine.profilLieu(sc.trouverScenario('acr-public'), sc.trouverVariante(sc.trouverScenario('acr-public'), 'piscine')), null);
});

test('fiche dossier : ARM qui a pris l\'appel et MR qui l\'a régulé', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('a', { type: 'CONNEXION', nom: 'Martin', prenom: 'Julie', fonction: 'ARM' });
  engine.dispatch('b', { type: 'CONNEXION', nom: 'House', prenom: 'Greg', fonction: 'MR' });
  engine.genererAppel();
  engine.dispatch('a', { type: 'APPEL_SUIVANT' });
  const appel = engine.appelActif('a');
  const dossier = engine.trouverDossier(appel.dossierId);
  assert.match(dossier.priseParARM, /Martin/);
  assert.strictEqual(dossier.regulePar ?? null, null);
  engine.dispatch('a', { type: 'TRANSFERER_RM' });
  engine.dispatch('b', { type: 'PRENDRE_REGULATION', appelId: appel.id });
  assert.match(dossier.regulePar, /^Dr .*House/);
  assert.match(dossier.priseParARM, /Martin/);
});

test('plusieurs patients : identité par patient et moyens rattachés à un patient', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'circonstances.nbVictimes', valeur: '2' });
  engine.dispatch('local', { type: 'SAISIR_PATIENT', dossierId: dossier.id, victimeId: 'V2', champs: { nom: 'Durand', age: '34', pirate: 'x' } });
  engine.dispatch('local', { type: 'SAISIR_PATIENT', dossierId: dossier.id, victimeId: 'V1', champs: { nom: 'Martin' } });
  assert.deepStrictEqual(dossier.patients.V2, { ageUnite: 'ans', nom: 'Durand', age: '34' });
  assert.strictEqual(dossier.patient.nom, 'Martin');
  const [a, b] = engine.state.vehicules.filter((x) => x.type === 'VSAV' && x.statut === 'disponible');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: a.id, dossierId: dossier.id });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: b.id, dossierId: dossier.id });
  engine.dispatch('local', { type: 'AFFECTER_PATIENT', dossierId: dossier.id, vehiculeId: b.id, victimeId: 'V2' });
  assert.deepStrictEqual(dossier.affectations, { [b.id]: 'V2' });
  assert.ok(dossier.journal.some((l) => /affecté au patient 2/.test(l.texte || l)));
});

test('plusieurs victimes simulées : réaffecter un moyen en route vers une autre victime', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'avp-voiture', 'incarcere');
  localiser(engine, dossier);
  const [v1, v2] = engine.state.vehicules.filter((x) => x.type === 'VSAV' && x.statut === 'disponible');
  for (const v of [v1, v2]) engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id });
  const autre = v1.mission.victimeId === 'V1' ? 'V2' : 'V1';
  engine.dispatch('local', { type: 'AFFECTER_PATIENT', dossierId: dossier.id, vehiculeId: v1.id, victimeId: autre });
  assert.strictEqual(v1.mission.victimeId, autre);
  assert.strictEqual(engine.engagement(dossier, v1.id).victimeId, autre);
});

test('formulaire : chaque champ du dossier garde son attribut data-champ', () => {
  // Régression v1.2.3 : `.map(champHTML)` passait l'index comme attributs.
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/renderer/formulaire.js'), 'utf8');
  assert.doesNotMatch(src, /\.map\(champHTML\)/);
});

test('bilan télétransmis : la fiche BILAN du patient est remplie, terminée, et se corrige', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  const v = engine.state.vehicules.find((x) => x.type === 'VSAV');
  v.mission = {};
  engine.emettreBilan(v, dossier, 'complet');
  const fiche = dossier.fiches.V1;
  assert.strictEqual(fiche.terminee, true);
  assert.strictEqual(fiche.vehicule, v.nom);
  assert.match(fiche.fc, /^\d+$/);
  assert.match(fiche.ta, /^\d+\/\d+$/);
  assert.match(fiche.atcd, /HTA/);
  engine.dispatch('local', { type: 'SAISIR_FICHE', dossierId: dossier.id, victimeId: 'V1', champs: { fc: '200' } });
  assert.notStrictEqual(fiche.fc, '200', 'fiche terminée : pas de saisie');
  engine.dispatch('local', { type: 'CORRIGER_FICHE', dossierId: dossier.id, victimeId: 'V1' });
  engine.dispatch('local', { type: 'SAISIR_FICHE', dossierId: dossier.id, victimeId: 'V1', champs: { fc: '200' } });
  assert.strictEqual(fiche.fc, '200');
  engine.dispatch('local', { type: 'TERMINER_FICHE', dossierId: dossier.id, victimeId: 'V1' });
  assert.strictEqual(fiche.terminee, true);
});

// Amène un VSAV sur place jusqu'au bilan complet (renfort SMUR refusé si demandé).
function jusquAuBilan(engine, avancer, dossier) {
  const v = engine.state.vehicules.filter((x) => x.type === 'VSAV' && x.statut === 'disponible')
    .sort((a, b) => engine.dureeTrajetMs(a, a.position, LUNEL) - engine.dureeTrajetMs(b, b.position, LUNEL))[0];
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: v.id, dossierId: dossier.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  for (let i = 0; i < 400 && !(v.statut === 'bilan' && dossier.bilans.some((b) => b.type === 'complet')); i++) {
    avancer(5000);
    const flash = dossier.bilans.find((b) => b.type === 'flash' && !b.traite);
    if (flash) engine.dispatch('local', { type: 'REFUSER_SMUR', dossierId: dossier.id, bilanId: flash.id });
  }
  return v;
}

test('décision : hôpital puis service ; orientation absurde refusée à l\'arrivée, réorientation', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, accords: true });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  const v = jusquAuBilan(engine, avancer, dossier);
  assert.strictEqual(v.statut, 'bilan');
  assert.strictEqual(dossier.plausibles.V1.service, 'USIC', 'orientation plausible : USIC');
  // Psychiatrie choisie, sans appel, pour un infarctus : pas de blocage au départ…
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP', service: 'PSY' });
  assert.strictEqual(v.statut, 'transport');
  assert.strictEqual(v.mission.service, 'PSY');
  avancer(3 * 3600 * 1000 / 4);
  // … mais refus à l'arrivée : le moyen attend la réorientation.
  assert.ok(v.mission.refus, 'refus de la réanimation');
  assert.match(v.mission.refus.raison, /orientation inadaptée/);
  assert.ok(engine.state.notifications.some((n) => /plaisantez/.test(n.texte)));
  assert.strictEqual(v.statut, 'hopital');
  avancer(60000);
  assert.strictEqual(v.statut, 'hopital', 'il attend la nouvelle destination');
  // Réorientation vers les urgences d'un autre hôpital : admis sans appel.
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CH_BEZ', service: 'SAU' });
  assert.strictEqual(v.statut, 'transport');
  assert.strictEqual(v.mission.hopitalId, 'CH_BEZ');
  assert.strictEqual(v.mission.refus, null);
  avancer(3 * 3600 * 1000 / 4);
  assert.ok(['hopital', 'retour', 'disponible'].includes(v.statut));
  assert.ok(!v.mission || !v.mission.refus);
  assert.ok(dossier.journal.some((l) => /relevant de USIC adressé aux urgences/.test(l.texte || l)));
});

test('orientation libre : le régulateur choisit, seule une orientation absurde est refusée', () => {
  const lits = require('../src/shared/lits');
  assert.strictEqual(lits.compatibilite({ requis: 'USIC', service: 'USIC' }), 'ok');
  assert.strictEqual(lits.compatibilite({ requis: 'USIC', service: 'SAU' }), 'discutable');
  assert.strictEqual(lits.compatibilite({ requis: 'USIC', service: 'REA', grave: true }), 'discutable');
  assert.strictEqual(lits.compatibilite({ requis: 'REA', service: 'MAIN', arret: true }), 'absurde');
  assert.strictEqual(lits.compatibilite({ requis: 'SAU', service: 'USIC' }), 'pas_pour_nous');
  assert.strictEqual(lits.compatibilite({ requis: 'SAU', service: 'SAU_PED', age: 40 }), 'absurde');
});

test('appel du service choisi : c\'est son spécialiste qui répond, pas celui de l\'orientation plausible', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, accords: true });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  jusquAuBilan(engine, avancer, dossier);
  engine.dispatch('local', { type: 'APPELER_SERVICE', dossierId: dossier.id, hopitalId: 'CHU_LAP', service: 'PSY' });
  assert.strictEqual(dossier.avis.code, 'PSY');
  assert.match(dossier.avis.specialiste, /psychiatre/);
  avancer(20000);
  assert.strictEqual(dossier.avis.statut, 'refus');
  assert.ok(dossier.avis.lignes.some((l) => /plaisantez/.test(l.texte)));
  engine.dispatch('local', { type: 'APPELER_SERVICE', dossierId: dossier.id, hopitalId: 'CHU_LAP', service: 'USIC' });
  assert.match(dossier.avis.specialiste, /cardiologue/);
});

test('critères de réanimation : défaillance vitale exigée, sinon urgences', () => {
  const lits = require('../src/shared/lits');
  assert.strictEqual(lits.filiere({ motif: 'TOX01 - Intox', priorite: 'P1', grave: true, bilan: 'Glasgow 6, intubé' }), 'REA');
  assert.strictEqual(lits.filiere({ motif: 'TOX01 - Intox', priorite: 'P1', grave: true, bilan: 'coma hypoglycémique, resucrage, réveil. Transport urgences.' }), null);
  assert.strictEqual(lits.filiere({ motif: 'CARD01 - Douleur thoracique', priorite: 'P1', grave: true, bilan: 'douleur thoracique, ECG normal' }), null);
  assert.strictEqual(lits.filiere({ motif: 'CARD01 - Douleur thoracique', priorite: 'P1', grave: true, bilan: 'sus-décalage ST en inférieur' }), 'USIC');
});

test('sauvegarde puis reprise : état, heure de jeu et échéances décalées', () => {
  const { engine, avancer } = creer();
  engine.dispatch('local', { type: 'CONNEXION', nom: 'A', prenom: 'B', fonction: 'ARM' });
  avancer(4000);
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  avancer(3000);
  const appel = engine.state.appels[0];
  assert.strictEqual(appel.statut, 'prise_en_charge');
  const heureJeu = engine.dateJeu(engine.now()).getTime();
  const sauvegarde = engine.exporterSauvegarde({ nom: 'test' });
  // Le texte JSON se relit (fichier sur disque).
  const relue = JSON.parse(JSON.stringify(sauvegarde));

  // Deux heures plus tard, nouvelle partie qui reprend la sauvegarde.
  let t2 = sauvegarde.enregistreeA + 2 * 3600 * 1000;
  const autre = new GameEngine({ now: () => t2, random: () => 0, schedule: () => {}, aleas: false, traits: false, premiereRotationMs: 1e12 });
  autre.restaurerSauvegarde(relue);
  assert.strictEqual(autre.state.dossiers.length, engine.state.dossiers.length);
  assert.strictEqual(autre.state.dossiers[0].numero, engine.state.dossiers[0].numero);
  // L'heure de jeu reprend là où elle était.
  assert.strictEqual(autre.dateJeu(autre.now()).getTime(), heureJeu);
  // Instants décalés de deux heures.
  assert.strictEqual(autre.state.dossiers[0].creeA, engine.state.dossiers[0].creeA + 2 * 3600 * 1000);
  // L'appel en ligne est remis en attente, le joueur déconnecté.
  const a2 = autre.state.appels[0];
  assert.notStrictEqual(a2.statut, 'prise_en_charge');
  assert.strictEqual(autre.state.operateurs.local.connecte, false);
  autre.dispatch('local', { type: 'CONNEXION', nom: 'A', prenom: 'B', fonction: 'ARM' });
  assert.strictEqual(autre.state.operateurs.local.connecte, true);
  t2 += 1000;
  autre.tick();
  assert.throws(() => autre.restaurerSauvegarde({ format: 99 }));
});

test('VLM seule sur place : l\'orientation est notée, le transport part à l\'arrivée du VSAV', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  const vlm = engine.state.vehicules.filter((x) => x.type === 'VLM' && x.statut === 'disponible')
    .sort((a, b) => engine.dureeTrajetMs(a, a.position, LUNEL) - engine.dureeTrajetMs(b, b.position, LUNEL))[0];
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vlm.id, dossierId: dossier.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  for (let i = 0; i < 400 && !(vlm.statut === 'bilan' && dossier.bilans.some((b) => b.type === 'complet')); i++) avancer(5000);
  assert.strictEqual(vlm.statut, 'bilan');
  // Orientation sans vecteur de transport : notée, la VLM reste sur place.
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP', service: 'USIC' });
  assert.strictEqual(vlm.statut, 'bilan');
  assert.strictEqual(dossier.orientationsEnAttente.V1.hopitalId, 'CHU_LAP');
  assert.ok(dossier.journal.some((j) => /Orientation décidée/.test(j.texte)));
  // Le VSAV engagé arrive : départ vers l'établissement choisi, la VLM accompagne.
  const vsav = engine.state.vehicules.filter((x) => x.type === 'VSAV' && x.statut === 'disponible')
    .sort((a, b) => engine.dureeTrajetMs(a, a.position, LUNEL) - engine.dureeTrajetMs(b, b.position, LUNEL))[0];
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vsav.id, dossierId: dossier.id });
  for (let i = 0; i < 400 && vsav.statut !== 'transport'; i++) avancer(5000);
  assert.strictEqual(vsav.statut, 'transport');
  assert.strictEqual(vsav.mission.hopitalId, 'CHU_LAP');
  assert.strictEqual(vsav.mission.service, 'USIC');
  assert.strictEqual(vlm.statut, 'transport', 'le SMUR accompagne le transport');
  assert.ok(!dossier.orientationsEnAttente);
});

test('Évacuer par autre moyen : l\'hélico choisi est engagé, prend le patient en charge et les autres moyens sont désengagés', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  const proche = (type) => engine.state.vehicules.filter((x) => x.type === type && x.statut === 'disponible')
    .sort((a, b) => engine.dureeTrajetMs(a, a.position, LUNEL) - engine.dureeTrajetMs(b, b.position, LUNEL))[0];
  const vlm = proche('VLM');
  const vsav = proche('VSAV');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vlm.id, dossierId: dossier.id });
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vsav.id, dossierId: dossier.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  for (let i = 0; i < 400 && !(vlm.statut === 'bilan' && vsav.statut !== 'en_route' && vsav.statut !== 'alerte'
    && dossier.bilans.some((b) => b.type === 'complet' && /VLM/.test(b.vehicule))); i++) avancer(5000);
  const heli = proche('HELI');
  assert.ok(heli, 'un hélicoptère disponible');
  engine.dispatch('local', { type: 'ORIENTER', dossierId: dossier.id, hopitalId: 'CHU_LAP', service: 'USIC', evacuationPar: heli.id });
  assert.strictEqual(heli.dossierId, dossier.id, 'l\'hélico est engagé');
  assert.strictEqual(dossier.orientationsEnAttente.V1.vecteurId, heli.id);
  assert.notStrictEqual(vsav.statut, 'transport', 'le VSAV ne part pas');
  assert.strictEqual(vlm.statut, 'bilan', 'la VLM reste avec le patient');
  for (let i = 0; i < 600 && heli.statut !== 'transport'; i++) avancer(5000);
  assert.strictEqual(heli.statut, 'transport');
  assert.strictEqual(heli.mission.hopitalId, 'CHU_LAP');
  assert.strictEqual(heli.mission.service, 'USIC');
  assert.strictEqual(vlm.dossierId, null, 'VLM désengagée');
  assert.strictEqual(vsav.dossierId, null, 'VSAV désengagé');
  assert.ok(dossier.journal.some((j) => /pris en charge par/.test(j.texte)));
  assert.ok(!dossier.orientationsEnAttente);
});

test('Bilan d\'une VLSM repris par un SMUR engagé ensuite : marqué en suspens, la VLSM attend le bilan médical', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { dossier } = decrocher(engine, 'douleur-thoracique', 'infarctus');
  localiser(engine, dossier);
  const proche = (type) => engine.state.vehicules.filter((x) => x.type === type && x.statut === 'disponible')
    .sort((a, b) => engine.dureeTrajetMs(a, a.position, LUNEL) - engine.dureeTrajetMs(b, b.position, LUNEL))[0];
  const vlsm = proche('VLSM');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vlsm.id, dossierId: dossier.id });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  for (let i = 0; i < 400 && !dossier.bilans.some((b) => b.type === 'complet' && b.vehiculeId === vlsm.id); i++) avancer(5000);
  const bilan = dossier.bilans.find((b) => b.type === 'complet' && b.vehiculeId === vlsm.id);
  assert.ok(bilan && !bilan.traite);
  const vlm = proche('VLM');
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: vlm.id, dossierId: dossier.id });
  assert.ok(bilan.traite && bilan.suspendu, 'bilan de la VLSM en suspens');
  assert.match(bilan.suite, new RegExp(vlm.nom));
  assert.strictEqual(vlsm.statut, 'sur_place');
  for (let i = 0; i < 600 && !dossier.bilans.some((b) => b.type === 'complet' && b.vehiculeId === vlm.id); i++) avancer(5000);
  assert.ok(dossier.bilans.some((b) => b.type === 'complet' && b.vehiculeId === vlm.id), 'le SMUR passe son bilan');
});

test('oui / non : l\'ARM répond à la question de l\'appelant', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel } = decrocher(engine, 'malaise-domicile', 'avc');
  avancer(3000);
  // Sans question de l'appelant : il ne comprend pas.
  engine.dispatch('local', { type: 'REPONDRE_APPELANT', reponse: 'oui' });
  assert.strictEqual(appel.dialogue.at(-1).texte, 'Oui.');
  avancer(4000);
  assert.match(appel.dialogue.at(-1).texte, /Pardon|comprends|demandé/);
  // « Vous envoyez quelqu'un ? » → « Oui, des secours vont venir », l'appelant est rassuré.
  engine.ligne(appel, 'APPELANT', 'Vous envoyez quelqu\'un ou pas ?');
  assert.strictEqual(engine.questionDeLAppelant(appel).type, 'envoi');
  engine.dispatch('local', { type: 'REPONDRE_APPELANT', reponse: 'oui' });
  assert.match(appel.dialogue.at(-1).texte, /secours vont venir/);
  assert.strictEqual(engine.questionDeLAppelant(appel), null, 'question répondue');
  avancer(4000);
  assert.strictEqual(appel.dialogue.at(-1).qui, 'APPELANT');
  assert.ok(appel.promis);
  // « Je continue ? » → « Non, vous pouvez arrêter ».
  engine.ligne(appel, 'APPELANT', 'Je continue à appuyer ?');
  engine.dispatch('local', { type: 'REPONDRE_APPELANT', reponse: 'non' });
  assert.match(appel.dialogue.at(-1).texte, /pouvez arrêter/);
});

test('dictée : « oui » et « non » sont des réponses à l\'appelant', () => {
  const R = require('../src/shared/reconnaissance');
  assert.strictEqual(R.ouiNon('oui on vous envoie quelqu\'un'), 'oui');
  assert.strictEqual(R.ouiNon('Non, pas pour l\'instant'), 'non');
  assert.strictEqual(R.ouiNon('alors madame il respire'), null);
});

test('situation précise : questions de l\'intoxication au monoxyde de carbone', () => {
  for (const [s, v] of [['piege-homme', 'fatigue-co'], ['camping-hotel', 'co-camping-car'], ['novi', 'co'], ['voisin-ne-repond-pas', 'co']]) {
    const ids = sc.precisions(s, v).map((p) => p.id);
    for (const id of ['p:co_appareil', 'p:co_plusieurs', 'p:co_dehors', 'p:co_detecteur']) assert.ok(ids.includes(id), `${s}/${v} : ${id}`);
    assert.ok(sc.precisions(s, v).every((p) => p.reponse && !/undefined/.test(p.reponse)), `${s}/${v} : réponse manquante`);
  }
});

test('file d\'attente d\'une ASSU : priorité puis ancienneté, détournement vers un P0/P1', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const assu = engine.state.vehicules.find((v) => v.type === 'ASSU' && v.statut === 'disponible');
  const dossiers = [];
  for (let i = 0; i < 4; i++) {
    const { dossier } = decrocher(engine, 'chute-rue', 'avc');
    localiser(engine, dossier);
    dossier.regulation.priorite = 'P2';
    dossiers.push(dossier);
    avancer(1000);
  }
  const [d1, d2, d3, d4] = dossiers;
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: assu.id, dossierId: d1.id });
  // ENGAGER_MOYEN vise le dossier de l'appel en ligne : on passe par la file pour les autres.
  if (assu.dossierId !== d1.id) engine.dispatch('local', { type: 'METTRE_EN_FILE', vehiculeId: assu.id, dossierId: d1.id });
  assert.strictEqual(assu.dossierId, d1.id);
  engine.dispatch('local', { type: 'METTRE_EN_FILE', vehiculeId: assu.id, dossierId: d2.id });
  d3.regulation.priorite = 'P3';
  engine.dispatch('local', { type: 'METTRE_EN_FILE', vehiculeId: assu.id, dossierId: d3.id });
  assert.deepStrictEqual(assu.file.map((x) => x.dossierId), [d2.id, d3.id]);
  // Un P1 arrive dans la file : l'ASSU, en route vers un P2, se détourne.
  d4.regulation.priorite = 'P1';
  engine.dispatch('local', { type: 'METTRE_EN_FILE', vehiculeId: assu.id, dossierId: d4.id });
  assert.strictEqual(assu.dossierId, d4.id, 'détournée vers le P1');
  assert.ok(assu.file.some((x) => x.dossierId === d1.id), 'le dossier quitté revient dans la file');
  // Fin de mission : départ sur le plus urgent puis le plus ancien (d1, plus vieux que d2).
  engine.dispatch('local', { type: 'LIBERER_MOYEN', vehiculeId: assu.id });
  assert.strictEqual(assu.dossierId, d1.id);
  engine.dispatch('local', { type: 'LIBERER_MOYEN', vehiculeId: assu.id });
  assert.strictEqual(assu.dossierId, d2.id);
  engine.dispatch('local', { type: 'RETIRER_DE_FILE', vehiculeId: assu.id, dossierId: d3.id });
  engine.dispatch('local', { type: 'LIBERER_MOYEN', vehiculeId: assu.id });
  assert.strictEqual(assu.dossierId, null);
  assert.strictEqual(assu.file.length, 0);
});

test('collègues simulés : un ARM simulé décroche, un médecin simulé régule et engage', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12, hoteId: 'local' });
  engine.dispatch('local', { type: 'CONNEXION', nom: 'Test', prenom: 'Joueur', fonction: 'ARM' });
  engine.dispatch('local', { type: 'REGLER_SESSION', botsArm: 1, botsMr: 1 });
  const bots = Object.values(engine.getState().operateurs).filter((o) => o.bot && o.connecte);
  assert.deepStrictEqual(bots.map((o) => o.fonction).sort(), ['ARM', 'MR']);
  // Le médecin simulé ne prend pas les bilans par défaut : l'ARM joueur décide.
  assert.strictEqual(engine.mrPresent(), false);
  const garde = engine.genererAppel();
  const appel = engine.genererAppel();
  // Le joueur est libre : l'ARM simulé lui laisse toujours un appel (le plus ancien).
  avancer(60000);
  assert.strictEqual(garde.statut, 'entrant', 'un appel reste pour le joueur');
  assert.strictEqual(appel.statut, 'prise_en_charge');
  const d = engine.trouverDossier(appel.dossierId);
  assert.ok(d, 'dossier créé par l\'ARM simulé');
  // Un vrai appel : il dure plus d'une minute, le dialogue s'écrit au fil de l'eau.
  const lignes = appel.dialogue.length;
  avancer(15000);
  assert.ok(appel.dialogue.length > lignes, 'le dialogue avance');
  avancer(200000);
  assert.strictEqual(appel.statut === 'regulation' || appel.statut === 'prise_en_charge' || appel.statut === 'termine', true);
  assert.match(d.regulation.resume, / \/\/$/);
  // Le médecin simulé prend l'appel transféré, discute, puis applique la conduite à tenir.
  avancer(320000);
  assert.strictEqual(appel.statut, 'termine');
  assert.ok(d.regulePar, 'régulé par le médecin simulé');
  const p = d.regulation.priorite;
  if (p !== 'P3') assert.ok(d.moyens.length > 0, 'moyen engagé');
  // Retrait des collègues.
  engine.dispatch('local', { type: 'REGLER_SESSION', botsArm: 0, botsMr: 0 });
  assert.strictEqual(Object.values(engine.getState().operateurs).filter((o) => o.bot && o.connecte).length, 0);
});

test('collègues simulés : le médecin prend les bilans si l\'option est cochée', () => {
  const { engine } = creer({ premierAppelMs: 1e12, hoteId: 'local' });
  engine.dispatch('local', { type: 'CONNEXION', nom: 'Test', prenom: 'Joueur', fonction: 'ARM' });
  engine.dispatch('local', { type: 'REGLER_SESSION', botsMr: 1, botsMrBilans: true });
  assert.strictEqual(engine.mrPresent(), true);
  assert.strictEqual(engine.getState().reglages.bots.mrBilans, true);
});

test('résumé de l\'ARM automatique en style télégraphique, abréviations', () => {
  const { resumeARM, abreger } = require('../src/shared/resume-arm');
  const r = resumeARM({
    sexe: 'H', age: 'Il a 58 ans.', pitch: 'Mon mari a très mal à la poitrine, ça serre comme un étau !',
    intensite: 'Il dit 7 sur 10.', conscient: 'Oui, il me parle.', respire: 'Oui, normalement.',
    antecedents: 'Il a un stent depuis 2 mois.', traitement: 'Du Kardégic.',
  });
  assert.strictEqual(r, 'H 58 ANS // DOULEUR THORACIQUE EN ETAU // EVA 7/10 // CONSCIENT // RESPIRE // ATCD STENT // TRAITEMENT ANTIAGREGANTS //');
  assert.strictEqual(abreger(r), 'H 58 ANS // DLR THO EN ETAU // EVA 7/10 // CS // RESPIRE // ATCD STENT // TTT ANTIAGREGANTS //');
});

test('départ réflexe : sans SMUR après 3 min, alerte ; engagé par l\'ARM, le MR est informé', () => {
  const { engine, avancer } = creer();
  const { dossier } = decrocher(engine, 'deces-deuil', 'recent');
  assert.strictEqual(dossier.reflexeSmur.statut, 'attendu');
  avancer(185000);
  assert.strictEqual(dossier.reflexeSmur.statut, 'retard');
  assert.ok(dossier.journal.some((j) => /Départ réflexe/.test(j.texte)));
  const e2 = creer().engine;
  const autre = decrocher(e2, 'deces-deuil', 'recent').dossier;
  localiser(e2, autre);
  e2.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  assert.strictEqual(autre.reflexeSmur.statut, 'fait');
  assert.strictEqual(autre.reflexeSmur.parArm, true);
  assert.ok(e2.state.notifications.some((n) => /départ réflexe/.test(n.texte) && n.pour === 'MR'));
});

test('raccrocher laisse le dossier à l\'écran : moyens engageables, appel suivant bloqué jusqu\'à « Fermer dossier »', () => {
  const { engine } = creer();
  const { appel, dossier } = decrocher(engine);
  localiser(engine, dossier);
  engine.genererAppel();
  engine.dispatch('local', { type: 'RACCROCHER' });
  assert.strictEqual(appel.statut, 'termine');
  assert.strictEqual(dossier.statut, 'actif');
  assert.strictEqual(engine.state.operateurs.local.dossierOuvertId, dossier.id);
  // Appel suivant refusé
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  assert.strictEqual(engine.appelActif('local'), null);
  assert.match(engine.state.operateurs.local.message.texte, /Fermez le dossier actuel/);
  // Engagement encore possible après le raccroché
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  assert.strictEqual(dossier.moyens.length, 1);
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(engine.state.operateurs.local.dossierOuvertId, null);
  assert.strictEqual(dossier.statut, 'actif');
  engine.dispatch('local', { type: 'APPEL_SUIVANT' });
  assert.ok(engine.appelActif('local'));
});

test('fermer un dossier sans moyen le termine', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'RACCROCHER' });
  assert.strictEqual(dossier.statut, 'actif');
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.strictEqual(dossier.statut, 'termine');
  assert.strictEqual(dossier.fin, 'Sans moyen engagé');
});

test('pas de départ réflexe pour un décès ancien ni pour un navire à quai', () => {
  const { engine } = creer();
  assert.ok(!decrocher(engine, 'ehpad-astreinte', 'deces-ancien').dossier.reflexeSmur);
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  assert.ok(!decrocher(engine, 'navire', 'a-quai').dossier.reflexeSmur);
});

test('plaie du cœur et dissection aortique : admission directe au bloc', () => {
  const { filiere } = require('../src/shared/lits');
  assert.strictEqual(filiere({ motif: 'DOUL01', priorite: 'P1', grave: true, bilan: 'Homme de 30 ans, dissection aortique de type A, douleur thoracique déchirante.' }), 'BLOC');
  assert.strictEqual(filiere({ motif: 'TRAU02', priorite: 'P0', grave: true, bilan: 'Plaie du cœur par arme blanche, TA 80/50.' }), 'BLOC');
});

test('établissement remarquable : la fiche est rattachée au dossier localisé', () => {
  const { engine, avancer } = creer();
  const { dossier } = decrocher(engine);
  const { lieu } = require('../src/shared/etablissements');
  const l = lieu('EHPAD_GARRIGUE');
  localiser(engine, dossier, { ...l, precision: 'adresse', libelle: l.adresse });
  avancer(1000);
  assert.strictEqual(dossier.etablissement, 'EHPAD_GARRIGUE');
});

test('numéros : deux appelants différents n\'ont jamais le même numéro', () => {
  const { engine } = creer();
  const tels = new Set();
  for (let i = 0; i < 30; i++) tels.add(engine.genererAppel().telephone);
  assert.strictEqual(tels.size, 30);
});

test('même événement : un témoin appelle, l\'ARM rattache son appel au dossier existant', () => {
  const { engine } = creer();
  const { appel, dossier } = decrocher(engine, 'chute-rue', 'avc');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_MOYEN', vehiculeId: 'VLM_LUNEL' });
  engine.dispatch('local', { type: 'FERMER_DOSSIER' });
  const temoin = engine.genererTemoin(appel.id);
  assert.ok(temoin.temoin);
  assert.notStrictEqual(temoin.telephone, appel.telephone);
  engine.dispatch('local', { type: 'APPEL_SUIVANT', appelId: temoin.id });
  const neuf = engine.trouverDossier(temoin.dossierId);
  assert.notStrictEqual(neuf.id, dossier.id);
  assert.match(engine.reponseAppelant(temoin, neuf, 'qualite'), /passant/);
  engine.dispatch('local', { type: 'RATTACHER_APPEL', dossierId: dossier.id });
  assert.strictEqual(temoin.dossierId, dossier.id);
  assert.ok(!engine.trouverDossier(neuf.id), 'le dossier vide du témoin disparaît');
  assert.strictEqual(engine.state.operateurs.local.dossierOuvertId, dossier.id);
  assert.ok(dossier.journal.some((j) => /rattaché/.test(j.texte)));
});

test('sauvegarde : les témoins à venir se rechargent, sans planter', () => {
  const { engine } = creer();
  const a = engine.genererAppel();
  engine.prevus.push({ a: engine.now() + 5000, type: 'temoin', source: a.id }, { a: engine.now() + 5000, fn: () => {} });
  const sauvegarde = engine.exporterSauvegarde();
  const { engine: e2, avancer } = creer();
  e2.restaurerSauvegarde(sauvegarde);
  assert.strictEqual(e2.prevus.length, 1, 'seul l\'événement décrit par des données est gardé');
  const avant = e2.state.appels.length;
  avancer(10000);
  assert.ok(e2.state.appels.some((x) => x.temoin), 'le témoin appelle après rechargement');
  assert.ok(e2.state.appels.length > avant);
});

test('clic droit : engager le SMUR / le VSAV le plus proche d\'un dossier localisé', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  engine.dispatch('local', { type: 'ENGAGER_PLUS_PROCHE', dossierId: dossier.id, famille: 'SMUR' });
  assert.strictEqual(dossier.moyens.length, 0, 'non localisé : rien n\'est engagé');
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_PLUS_PROCHE', dossierId: dossier.id, famille: 'SMUR' });
  engine.dispatch('local', { type: 'ENGAGER_PLUS_PROCHE', dossierId: dossier.id, famille: 'VSAV' });
  assert.strictEqual(dossier.moyens.length, 2);
  assert.ok(['VLM', 'AR', 'AR_PED'].includes(dossier.moyens[0].type));
  assert.strictEqual(dossier.moyens[1].type, 'VSAV');
});

test('session hôte : lancer un scénario au choix (variante précise), réservé à l\'hôte', () => {
  const { engine } = creer({ premierAppelMs: 1e12, hoteId: 'local' });
  const avant = engine.state.appels.length;
  engine.dispatch('autre', { type: 'SIMULER_SCENARIO', scenarioId: 'navire', varianteId: 'kite-plage' });
  assert.strictEqual(engine.state.appels.length, avant, 'un autre joueur ne peut pas lancer de scénario');
  engine.dispatch('local', { type: 'SIMULER_SCENARIO', scenarioId: 'navire', varianteId: 'kite-plage' });
  const appel = engine.state.appels[engine.state.appels.length - 1];
  assert.strictEqual(appel.scenarioId, 'navire');
  assert.strictEqual(appel.varianteId, 'kite-plage');
  const ref = engine.getReferentiel();
  assert.ok(ref.scenarios.length > 100 && ref.scenarios.every((s) => s.variantes.length));
});

test('aide appel : une piste de plus à chaque demande, sur l\'appel en cours', () => {
  const { engine } = creer();
  decrocher(engine);
  const a1 = engine.aideAppel('local');
  assert.strictEqual(a1.niveau, 1);
  assert.match(a1.indices[0], /Questions encore utiles|questions utiles/);
  engine.dispatch('local', { type: 'AIDE_APPEL' });
  engine.dispatch('local', { type: 'AIDE_APPEL' });
  const a = engine.appelActif('local').aide;
  assert.strictEqual(a.niveau, 3);
  assert.strictEqual(a.indices.length, 3);
  assert.match(a.indices[2], /Priorité habituelle/);
});

test('CROSS demandé pour un appel de plage : l\'appelant dit qu\'il est sur la plage', () => {
  const { reactionOrientation } = require('../src/shared/scenarios/orientations');
  const scenarios = require('../src/shared/scenarios');
  const navire = scenarios.trouverScenario('navire');
  assert.match(reactionOrientation('transfert_cross', scenarios.trouverVariante(navire, 'kite-plage'), false, false), /sur la plage/);
  assert.match(reactionOrientation('transfert_cross', scenarios.trouverVariante(navire, 'a-quai'), false, false), /à quai/);
  assert.match(reactionOrientation('transfert_cross', scenarios.trouverVariante(navire, 'large-douleur'), false, false), /CROSS… d'accord/);
});

test('plages des scénarios : sur le sable, plus dans l\'eau (points vérifiés sur l\'altimétrie IGN)', () => {
  const { catalogue } = require('../src/shared/lieux-publics');
  const lieu = (debut) => catalogue().find((l) => l.adresse.startsWith(debut));
  assert.deepStrictEqual([lieu('Plage du Lido').lat, lieu('Plage du Lido').lon], [43.36693, 3.61583]);
  assert.deepStrictEqual([lieu('Plage Richelieu').lat, lieu('Plage Richelieu').lon], [43.27524, 3.49965]);
  assert.deepStrictEqual([lieu('Plage de Carnon').lat, lieu('Plage de Carnon').lon], [43.54562, 3.98825]);
});

test('raccourci : engager la VLSM / VLM la plus proche', () => {
  const { engine } = creer();
  const { dossier } = decrocher(engine);
  localiser(engine, dossier);
  engine.dispatch('local', { type: 'ENGAGER_PLUS_PROCHE', dossierId: dossier.id, famille: 'VL' });
  assert.ok(['VLSM', 'VLM'].includes(dossier.moyens[0].type));
});

test('ASSU de garde hors intervention : elles circulent dans leur secteur, pas les autres moyens', () => {
  let n = 0;
  const { engine, avancer } = creer({ premierAppelMs: 1e12, balades: true, random: () => ((n = (n * 9301 + 49297) % 233280) / 233280) });
  const geo = require('../src/shared/geo');
  const assu = engine.state.vehicules.filter((v) => v.type === 'ASSU' && v.statut === 'disponible');
  const vlm = engine.state.vehicules.find((v) => v.id === 'VLM_GANGES');
  const vlmAvant = { ...vlm.position };
  avancer(3 * 3600 * 1000);
  const bouge = assu.filter((v) => geo.distanceKm(v.position, v.basePosition) > 0.05 || v.balade.vers);
  assert.ok(bouge.length >= assu.length / 2, `${bouge.length}/${assu.length} ASSU ont bougé`);
  for (const v of assu) assert.ok(geo.distanceKm(v.position, v.basePosition) <= 4.5, `${v.id} reste dans son secteur`);
  assert.deepStrictEqual(vlm.position, vlmAvant);
  // Hors garde : elles ne bougent pas.
  for (const v of engine.state.vehicules.filter((x) => x.statut === 'hors_garde')) assert.deepStrictEqual(v.position, v.basePosition);
});

test('VLM des SMUR périphériques basées à leur hôpital', () => {
  const { engine } = creer();
  const geo = require('../src/shared/geo');
  const { HOPITAUX } = require('../src/shared/hopitaux');
  for (const [vlm, h] of [['VLM_GANGES', 'CH_GAN'], ['VLM_LUNEL', 'CH_LUN'], ['VLM_COEUR_DHERAULT', 'CH_CLE'], ['VLM_SIN_80', 'CH_BEZ'], ['VLM_SIN_14', 'CHU_LAP']]) {
    const v = engine.state.vehicules.find((x) => x.id === vlm);
    assert.ok(geo.distanceKm(v.basePosition, HOPITAUX.find((x) => x.id === h)) < 0.1, vlm);
  }
});

test('transfert inter-hospitalier : situation actuelle, motif d\'hospitalisation et examens demandables', () => {
  const scenarios = require('../src/shared/scenarios');
  const { SCENARIOS } = scenarios;
  for (const s of SCENARIOS.filter((x) => x.id.startsWith('transfert-'))) {
    for (const v of s.variantes) {
      const p = scenarios.precisions(s.id, v.id);
      for (const id of ['p:etat_actuel', 'p:motif_hospit', 'p:examens', 'p:motif_transfert']) {
        const q = p.find((x) => x.id === id);
        assert.ok(q && q.reponse, `${s.id}/${v.id} : ${id}`);
      }
    }
  }
  const sepsis = scenarios.precisions('transfert-rea', 'sepsis');
  assert.match(sepsis.find((x) => x.id === 'p:examens').reponse, /Lactates/);
});

test('interphone : demande de rappel destinée à un seul poste, annonce à la salle réservée au MR ou à l\'hôte', () => {
  const { engine } = creer({ premierAppelMs: 1e12 });
  engine.dispatch('arm1', { type: 'CONNEXION', nom: 'Roux', prenom: 'Paul', fonction: 'ARM' });
  engine.dispatch('mr1', { type: 'CONNEXION', nom: 'Martin', prenom: 'Claire', fonction: 'MR' });
  engine.dispatch('arm1', { type: 'DEMANDE_RAPPEL', a: 'mr1', motif: 'Bilan à passer' });
  const rappel = engine.state.notifications.find((n) => n.type === 'rappel');
  assert.ok(rappel, 'demande de rappel notifiée');
  assert.strictEqual(rappel.pour, 'mr1');
  assert.strictEqual(rappel.de, 'arm1');
  assert.match(rappel.texte, /vous demande de le rappeler : Bilan à passer/);
  // Un ARM (non hôte) ne peut pas faire d'annonce.
  engine.dispatch('arm1', { type: 'ANNONCE_SALLE', texte: 'Test' });
  assert.ok(!engine.state.notifications.some((n) => n.type === 'annonce'));
  engine.dispatch('mr1', { type: 'ANNONCE_SALLE', texte: '  Plan blanc   déclenché au CHU. ' });
  const annonce = engine.state.notifications.find((n) => n.type === 'annonce');
  assert.strictEqual(annonce.texte, 'Plan blanc déclenché au CHU.');
  assert.strictEqual(annonce.pour, 'tous');
  engine.dispatch('arm1', { type: 'ANNONCE_LUE', notifId: annonce.id });
  engine.dispatch('arm1', { type: 'ANNONCE_LUE', notifId: annonce.id });
  engine.dispatch('mr1', { type: 'ANNONCE_LUE', notifId: annonce.id });
  assert.deepStrictEqual(annonce.lus, ['arm1'], 'lu une fois, pas par son auteur');
  assert.ok(engine.state.mainCourante.some((l) => /Annonce à la salle/.test(l.texte || l)));
});

test('crise suicidaire en ligne : le lieu ne vient qu\'avec le lien, le silence fait raccrocher', () => {
  const { engine, avancer } = creer({ premierAppelMs: 1e12 });
  const { appel, dossier } = decrocher(engine, 'suicide-en-ligne', 'pont');
  const dire = (q) => { engine.dispatch('local', { type: 'POSER_QUESTION', questionId: q }); avancer(6000); return appel.dialogue[appel.dialogue.length - 1].texte; };
  assert.ok(appel.crise, 'crise démarrée au décroché');
  // Demander l'adresse d'emblée : refus, le lien baisse.
  const refus = dire('adresse');
  assert.doesNotMatch(refus, /Près de|pont, à/);
  assert.ok(appel.crise.lien < 25);
  // Écouter, prénom, question franche, proches, rester en ligne, raisons.
  assert.match(dire('crise_ecoute'), /femme est partie/);
  assert.match(dire('crise_prenom'), /Karim/);
  dire('crise_intention');
  assert.match(dire('crise_proche'), /filles/);
  dire('crise_rester');
  assert.match(dire('crise_raisons'), /filles/);
  assert.ok(appel.crise.lien >= 60, `lien ${appel.crise.lien}`);
  assert.match(dire('crise_eloigner'), /de l'autre côté/);
  const lieu = dire('crise_ou');
  assert.ok(appel.crise.lien >= 70 ? /à .+\. Près de/.test(lieu) : /Hérault/.test(lieu), lieu);
  assert.ok(dossier.journal.length);
  // Une question administrative alors que le lien est solide : réponse normale.
  dire('age');
  assert.ok(!appel.crise.fini);

  // Autre appel : on ne lui parle plus, il finit par raccrocher.
  const b = creer({ premierAppelMs: 1e12 });
  const { appel: a2, dossier: d2 } = decrocher(b.engine, 'suicide-en-ligne', 'toit');
  b.avancer(6 * 60000);
  assert.strictEqual(a2.statut, 'termine', 'il a raccroché');
  assert.ok(d2.journal.some((j) => /a raccroché/.test(j.texte)));
  assert.ok(a2.dialogue.some((l) => /encore là|raccrocher|en avez rien à faire|respirer|respire fort/.test(l.texte)));
});

test('soins sans consentement : questions et réponses propres à chaque situation', () => {
  assert.match(sc.reponse('soins-contrainte', 'peril-sans-tiers', 'ssc_tiers'), /n'a personne/);
  assert.match(sc.reponse('soins-contrainte', 'curatelle', 'ssc_protection'), /curatelle renforcée/);
  assert.match(sc.reponse('soins-contrainte', 'epouse-hesite', 'ssc_expliquer'), /Je signerai/);
  assert.match(sc.reponse('psy-sans-consentement', 'rupture-traitement', 'ssc_tiers'), /frère/);
  // Hors psychiatrie : une réponse neutre, pas d'invention.
  assert.match(sc.reponse('chute-rue', 'avc', 'ssc_tiers'), /Pourquoi signer/);
});
