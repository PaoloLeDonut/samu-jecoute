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
  ...require('./familles/transferts'),
  ...require('./familles/appels-pro'),
  ...require('./familles/lignes'),
  ...require('./familles/nuit'),
  ...require('./familles/novi'),
];

// Réponses aux questions ciblées, ajoutées aux scénarios et variantes.
const CIBLEES = require('./reponses-ciblees');
for (const s of SCENARIOS) {
  Object.assign(s.reponses, { ...(CIBLEES[s.id] || {}), ...s.reponses });
  for (const v of s.variantes) v.reponses = { ...(CIBLEES[`${s.id}/${v.id}`] || {}), ...v.reponses };
}
const { QUESTIONS } = require('../catalog');
const DEFAUTS = new Map(QUESTIONS.filter((q) => q.defaut).map((q) => [q.id, q.defaut]));
const { COUCHE, profil, corriger, sans } = require('./coherence');

function trouverScenario(id) {
  return SCENARIOS.find((s) => s.id === id) || null;
}

function trouverVariante(scenario, varianteId) {
  return (scenario && scenario.variantes.find((v) => v.id === varianteId)) || null;
}

// Moment de la journée où un scénario est plus fréquent (en plus du champ
// `moment` des scénarios) : la nuit, alcool, psychiatrie, personnes âgées
// seules ; le jour, travail, sport, transferts programmés.
const MOMENTS = {
  nuit: ['alcool', 'drogue', 'suicide', 'agitation', 'peur-mourir', 'confusion-agee', 'chute-personne-agee',
    'voisin-ne-repond-pas', 'agression', 'medecin-garde', 'nourrisson-pleure', 'bebe-fievre', 'dyspnee-agee', 'appel-police'],
  jour: ['accident-travail', 'agricole', 'accident-sport', 'randonnee', 'canicule', 'materiel-medical', 'transfert-simple',
    'transfert-pedia', 'teleassistance', 'chute-hauteur', 'noyade'],
};
const momentDe = (s) => s.moment || (MOMENTS.nuit.includes(s.id) ? 'nuit' : MOMENTS.jour.includes(s.id) ? 'jour' : null);

/** Poids d'un scénario au tirage selon le moment (jour ou nuit). */
function poidsScenario(s, nuit) {
  if (s.rare) return 0;
  const m = momentDe(s);
  if (nuit) return m === 'nuit' ? 3 : m === 'jour' ? 0.25 : 1;
  return m === 'nuit' ? 0.6 : m === 'jour' ? 1.5 : 1;
}

/**
 * Tire au sort un scénario et une de ses variantes, en évitant les
 * scénarios tirés récemment (`recents` : liste d'ids) ; la nuit, les
 * appels de nuit sortent plus souvent.
 */
function tirerScenario(random = Math.random, recents = [], { nuit = false } = {}) {
  const candidats = SCENARIOS.filter((s) => !recents.includes(s.id) && poidsScenario(s, nuit) > 0);
  const liste = candidats.length ? candidats : SCENARIOS.filter((s) => !s.rare);
  const total = liste.reduce((t, s) => t + poidsScenario(s, nuit), 0);
  let r = random() * total;
  const scenario = liste.find((s) => (r -= poidsScenario(s, nuit)) < 0) || liste[liste.length - 1];
  const variante = scenario.variantes[Math.floor(random() * scenario.variantes.length)];
  return { scenario, variante };
}

const PRECISIONS = require('./precisions');
/**
 * Questions de « situation précise » de l'appel : celles du scénario, puis
 * celles de la variante (qui peuvent changer une réponse).
 * @returns {Array<{id, label, texte, reponse}>}
 */
function precisions(scenarioId, varianteId) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  if (!s) return [];
  const liste = new Map();
  const ajouter = (source) => {
    if (!source) return;
    if (Array.isArray(source)) {
      for (const p of source) liste.set(p.id, { ...liste.get(p.id), ...p });
    } else {
      for (const [id, reponse] of Object.entries(source)) if (liste.has(id)) liste.get(id).reponse = reponse;
    }
  };
  ajouter(s.precisions);
  ajouter(PRECISIONS[s.id]);
  ajouter(v && v.precisions);
  ajouter(v && PRECISIONS[`${s.id}/${v.id}`]);
  return [...liste.values()].map((p) => ({ ...p, id: `p:${p.id}` }));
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

const degradation = require('./degradation');
/**
 * Bloc clinique qui décrit cet état : celui de la variante, ou le bloc
 * générique d'aggravation brutale (états « gen_… »).
 */
function blocDe(scenarioId, varianteId, etat) {
  if (degradation.estGenerique(etat)) {
    const s = trouverScenario(scenarioId);
    return degradation.blocGenerique(sexeVictime(s, trouverVariante(s, varianteId)));
  }
  return clinique(scenarioId, varianteId);
}

/** Description d'un état clinique de la variante ({} si aucun). */
function etatClinique(scenarioId, varianteId, etat) {
  const c = blocDe(scenarioId, varianteId, etat);
  return (c && etat && c.etats[etat]) || {};
}

/**
 * Réponse brute à une question et la couche d'où elle vient : état
 * clinique, variante, scénario, réponses banales, défaut du catalogue.
 */
function reponseBrute(s, v, e, questionId) {
  const couches = [e.reponses, v && v.reponses, s.reponses, s.bases && s.bases[sexeVictime(s, v)]];
  for (let i = 0; i < couches.length; i++) {
    const t = couches[i] && couches[i][questionId];
    if (t) return { texte: t, couche: i };
  }
  if (DEFAUTS.has(questionId)) {
    // Les réponses par défaut du catalogue parlent d'une femme (« elle »).
    const t = DEFAUTS.get(questionId);
    const h = sexeVictime(s, v) === 'H';
    return { texte: h ? t.replace(/\belle\b/g, 'il').replace(/\bElle\b/g, 'Il') : t, couche: COUCHE.CATALOGUE };
  }
  return { texte: s.reponseParDefaut || 'Je ne sais pas…', couche: COUCHE.AUCUNE };
}

/** Sexe de la victime ('H' ou 'F') : la variante peut changer celui du scénario. */
function sexeVictime(s, v) {
  const t = sans((v && v.reponses.sexe) || s.reponses.sexe || '');
  if (!t) return s.sexe || 'H';
  return /femme|fille|dame|\belle\b|mere|maman|mamie/.test(t) ? 'F' : 'H';
}

const PROFILS = new Map();
/** Profil de la victime (conscience, respiration, douleur…) pour un état donné. */
function profilVictime(s, v, etat) {
  const cle = `${s.id}/${v ? v.id : ''}/${etat || ''}`;
  if (!PROFILS.has(cle)) {
    const e = etatClinique(s.id, v && v.id, etat);
    PROFILS.set(cle, profil((q) => reponseBrute(s, v, e, q), v));
  }
  return PROFILS.get(cle);
}

/**
 * Réponse de l'appelant à une question : l'état clinique actuel (la
 * situation a pu évoluer), sinon la variante, sinon le scénario, sinon la
 * réponse par défaut — corrigée pour rester cohérente avec l'état de la
 * victime (voir coherence.js).
 */
function reponse(scenarioId, varianteId, questionId, etat = null) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const e = etatClinique(scenarioId, varianteId, etat);
  const brute = reponseBrute(s, v, e, questionId);
  return corriger(questionId, brute, profilVictime(s, v, etat));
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
  const c = blocDe(scenarioId, varianteId, etat);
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
  const c = blocDe(scenarioId, varianteId, etat);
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
  momentDe,
  precisions,
  pitch,
  clinique,
  etatClinique,
  reponse,
  reponseBrute,
  profilVictime,
  reponseContreAppel,
  sexeVictime,
  effetConsigne,
  regleTemporelle,
  estGrave,
  bilan,
};
