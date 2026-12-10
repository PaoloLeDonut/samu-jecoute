// Catalogue des scénarios d'appels.
//
// Un scénario = une situation de départ (pitch + réponses de base de
// l'appelant à chaque question). Chaque scénario a plusieurs variantes,
// qui remplacent une partie des réponses : même début d'appel, mais une
// pathologie, une victime ou un lieu différents.
//
// Pour ajouter un scénario : créer un fichier sur le modèle des autres,
// puis l'ajouter à la liste ci-dessous.

const SCENARIOS = [
  require('./chute-rue'),
  require('./douleur-thoracique'),
  require('./detresse-respiratoire'),
];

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

/**
 * Réponse de l'appelant : la variante, sinon le scénario, sinon la réponse
 * par défaut. Lors d'un contre-appel, la situation a pu évoluer : la
 * variante peut alors donner d'autres réponses (`apresContreAppel`).
 */
function reponse(scenarioId, varianteId, questionId, contreAppel = false) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const evolution = contreAppel && v && v.apresContreAppel;
  return (evolution && evolution[questionId])
    || (v && v.reponses[questionId])
    || s.reponses[questionId]
    || s.reponseParDefaut;
}

/** Ce que dit l'appelant quand l'ARM le rappelle. */
function reponseContreAppel(scenarioId, varianteId) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  return (v && v.reponseContreAppel) || s.reponseContreAppel || 'Allô ? Oui ?';
}

module.exports = {
  SCENARIOS,
  trouverScenario,
  trouverVariante,
  tirerScenario,
  pitch,
  reponse,
  reponseContreAppel,
};
