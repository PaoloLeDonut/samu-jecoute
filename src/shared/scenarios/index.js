// Catalogue des scénarios d'appels.
//
// Un scénario = une situation de départ (pitch + réponses de base de
// l'appelant à chaque question). Chaque scénario a plusieurs variantes,
// qui remplacent une partie des réponses : même début d'appel, mais une
// pathologie, une victime ou un lieu différents.
//
// Pour ajouter un scénario : créer un fichier sur le modèle des autres,
// puis l'ajouter à la liste ci-dessous. Les familles (dossier familles/)
// utilisent la fabrique (fabrique.js), qui complète les réponses banales.

const SCENARIOS = [
  require('./chute-rue'),
  require('./douleur-thoracique'),
  require('./detresse-respiratoire'),
  ...require('./familles/domicile'),
  ...require('./familles/medical'),
  ...require('./familles/enfants'),
  ...require('./familles/trauma'),
  ...require('./familles/circonstances'),
  ...require('./familles/toxpsy'),
  ...require('./familles/divers'),
];

// Réponses aux questions ciblées, ajoutées aux scénarios et variantes.
const CIBLEES = require('./reponses-ciblees');
for (const s of SCENARIOS) {
  Object.assign(s.reponses, { ...(CIBLEES[s.id] || {}), ...s.reponses });
  for (const v of s.variantes) v.reponses = { ...(CIBLEES[`${s.id}/${v.id}`] || {}), ...v.reponses };
}
const { QUESTIONS } = require('../catalog');
const DEFAUTS = new Map(QUESTIONS.filter((q) => q.defaut).map((q) => [q.id, q.defaut]));

function trouverScenario(id) {
  return SCENARIOS.find((s) => s.id === id) || null;
}

function trouverVariante(scenario, varianteId) {
  return (scenario && scenario.variantes.find((v) => v.id === varianteId)) || null;
}

/** Tire au sort un scénario et une de ses variantes. */
function tirerScenario(random = Math.random) {
  const scenario = SCENARIOS[Math.floor(random() * SCENARIOS.length)];
  const variante = scenario.variantes[Math.floor(random() * scenario.variantes.length)];
  return { scenario, variante };
}

/** Phrase d'accroche de l'appelant. */
function pitch(scenarioId, varianteId) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  return (v && v.pitch) || s.pitch;
}

/** Évolution clinique de la variante (ou null si l'état ne change pas). */
function clinique(scenarioId, varianteId) {
  const v = trouverVariante(trouverScenario(scenarioId), varianteId);
  return (v && v.clinique) || null;
}

/** Description d'un état clinique de la variante ({} si aucun). */
function etatClinique(scenarioId, varianteId, etat) {
  const c = clinique(scenarioId, varianteId);
  return (c && etat && c.etats[etat]) || {};
}

/**
 * Réponse de l'appelant à une question : l'état clinique actuel (la
 * situation a pu évoluer), sinon la variante, sinon le scénario, sinon la
 * réponse par défaut.
 */
function reponse(scenarioId, varianteId, questionId, etat = null) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const e = etatClinique(scenarioId, varianteId, etat);
  return (e.reponses && e.reponses[questionId])
    || (v && v.reponses[questionId])
    || s.reponses[questionId]
    || DEFAUTS.get(questionId)
    || s.reponseParDefaut;
}

/** Ce que dit l'appelant quand l'ARM le rappelle. */
function reponseContreAppel(scenarioId, varianteId, etat = null) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const e = etatClinique(scenarioId, varianteId, etat);
  return e.reponseContreAppel || (v && v.reponseContreAppel) || s.reponseContreAppel || 'Allô ? Oui ?';
}

/**
 * Effet d'une consigne donnée à l'appelant.
 * @returns {{ texte: string|null, vers: string|null }} texte = réponse
 *   propre à la situation (null = réponse par défaut de la consigne),
 *   vers = nouvel état clinique éventuel.
 */
function effetConsigne(scenarioId, varianteId, etat, consigneId) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const c = clinique(scenarioId, varianteId);
  const regle = c && c.regles.find((r) => r.de === etat && r.consigne === consigneId);
  if (regle) return { texte: regle.reponse || null, vers: regle.vers || null };
  const e = etatClinique(scenarioId, varianteId, etat);
  const texte = (e.consignes && e.consignes[consigneId])
    || (v && v.consignes && v.consignes[consigneId])
    || (s.consignes && s.consignes[consigneId])
    || null;
  // Réorienter un patient grave sans secours : l'appelant proteste.
  if (!texte && REORIENTATIONS.includes(consigneId) && estGrave(scenarioId, varianteId, etat)) {
    return { texte: PROTESTATIONS[consigneId], vers: null };
  }
  return { texte, vers: null };
}

// Consignes qui orientent le patient sans envoyer de moyen.
const REORIENTATIONS = ['urgences_moyens', 'medecin_traitant', 'mmg'];
const PROTESTATIONS = {
  urgences_moyens: 'Quoi ?! Mais je ne peux pas l\'emmener, elle est vraiment très mal ! Vous n\'envoyez personne ?',
  medecin_traitant: 'Le médecin traitant ?! Mais c\'est grave, là, maintenant ! Envoyez quelqu\'un !',
  mmg: 'La maison médicale ?! Mais on ne peut pas bouger, c\'est trop grave ! Envoyez des secours !',
};

/** Règle d'aggravation déclenchée après `ecouleS` secondes dans l'état. */
function regleTemporelle(scenarioId, varianteId, etat, ecouleS) {
  const c = clinique(scenarioId, varianteId);
  return (c && c.regles.find((r) => r.de === etat && r.apresS != null && ecouleS >= r.apresS)) || null;
}

/** La victime relève-t-elle d'un renfort médical (SMUR) ? */
function estGrave(scenarioId, varianteId, etat) {
  const v = trouverVariante(trouverScenario(scenarioId), varianteId);
  const e = etatClinique(scenarioId, varianteId, etat);
  if (typeof e.grave === 'boolean') return e.grave;
  return !!(v && ['P0', 'P1'].includes(v.attendu.priorite));
}

/** Texte du bilan passé par un moyen sur place ('flash' ou 'complet'). */
function bilan(scenarioId, varianteId, etat, type) {
  const v = trouverVariante(trouverScenario(scenarioId), varianteId);
  const e = etatClinique(scenarioId, varianteId, etat);
  if (type === 'flash') {
    return e.bilanFlash || (v && v.bilanFlash) || 'Victime en situation de gravité. Demande de renfort SMUR.';
  }
  return e.bilan || (v && v.bilan) || 'Bilan sans particularité. Demande d\'orientation.';
}

module.exports = {
  SCENARIOS,
  trouverScenario,
  trouverVariante,
  tirerScenario,
  pitch,
  clinique,
  etatClinique,
  reponse,
  reponseContreAppel,
  effetConsigne,
  regleTemporelle,
  estGrave,
  bilan,
};
