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

const orientations = require('./orientations');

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
  ...require('./familles/sans-urgence'),
  ...require('./familles/urgences-vraies'),
  ...require('./familles/relatives'),
  ...require('./familles/pieges'),
  ...require('./familles/novi'),
  ...require('./familles/ecall'),
  ...require('./familles/conference'),
  ...require('./familles/pros-nuit'),
  ...require('./familles/acr-plus'),
  ...require('./familles/dps'),
  ...require('./familles/lieux-publics'),
  ...require('./familles/lieux-publics-2'),
  ...require('./familles/insolites'),
  ...require('./familles/insolites-2'),
  ...require('./familles/nouveaux'),
  ...require('./familles/guide'),
  ...require('./familles/crise'),
];

// Réponses aux questions ciblées, ajoutées aux scénarios et variantes.
const CIBLEES = require('./reponses-ciblees');
const FORMULATIONS = require('./formulations');
for (const s of SCENARIOS) {
  Object.assign(s.reponses, { ...(CIBLEES[s.id] || {}), ...s.reponses });
  for (const v of s.variantes) v.reponses = { ...(CIBLEES[`${s.id}/${v.id}`] || {}), ...v.reponses };
}
const { QUESTIONS, CONSIGNES } = require('../catalog');
const DEFAUTS = new Map(QUESTIONS.filter((q) => q.defaut).map((q) => [q.id, q.defaut]));
const { COUCHE, profil, corriger, sans, classerRespiration, estFemme } = require('./coherence');
const parole = require('./parole');

// Réponses ciblées selon le motif réel de chaque variante (reponses-motif.js),
// pour les questions que ni le scénario ni la variante n'écrivent.
const { reponsesMotif } = require('./reponses-motif');
for (const s of SCENARIOS) {
  for (const v of s.variantes) {
    const liste = reponsesMotif(v.attendu.motif);
    if (!Object.keys(liste).length) continue;
    const femme = sexeVictime(s, v) === 'F';
    const g = femme ? { il: 'elle', Il: 'Elle', e: 'e', le: 'la', lui: 'elle' } : { il: 'il', Il: 'Il', e: '', le: 'le', lui: 'lui' };
    const soi = appelantEstVictime(s, v);
    const inconnu = !soi && s.patient && s.patient.inconnu && !(v.reponses && v.reponses.antecedents);
    for (const [q, texte] of Object.entries(liste)) {
      if (v.reponses[q] || s.reponses[q]) continue;
      if (inconnu && FORMULATIONS.HISTOIRE.includes(q)) continue;
      if (soi && / dit /.test(texte)) continue;
      const t = parole.accorder(texte, g);
      v.reponses[q] = soi ? parole.premierePersonne(t) : t;
    }
  }
}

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

const estAcr = (v) => /^ACR0[1-4]/.test(v.attendu.motif);
/** Part d'arrêts cardiaques par défaut (réglable par l'hôte) : 5 % le jour, 4,5 % la nuit. */
const PART_ACR = { jour: 0.05, nuit: 0.045 };

/**
 * Tire au sort un scénario et une de ses variantes, en évitant les
 * scénarios tirés récemment (`recents` : liste d'ids) ; la nuit, les
 * appels de nuit sortent plus souvent. `partAcr` (0 à 1) : part
 * d'arrêts cardiaques visée parmi les appels.
 */
// Fréquence relative d'une variante selon sa priorité : les urgences
// vitales sont rares (environ un SMUR pour dix appels, arrêts compris).
const POIDS_PRIORITE = { P0: 0.1, P1: 0.14, P2: 1, P3: 1.15 };
const poidsVariante = (v) => POIDS_PRIORITE[v.attendu.priorite] ?? 1;
/** Poids d'un scénario : son moment (jour, nuit) × la fréquence moyenne de ses variantes. */
function poidsTirage(s, nuit) {
  const p = poidsScenario(s, nuit);
  if (!p || !s.variantes.length) return 0;
  return p * (s.variantes.reduce((t, v) => t + poidsVariante(v), 0) / s.variantes.length);
}
function tirerVariante(scenario, random) {
  const total = scenario.variantes.reduce((t, v) => t + poidsVariante(v), 0);
  let r = random() * total;
  return scenario.variantes.find((v) => (r -= poidsVariante(v)) < 0) || scenario.variantes[scenario.variantes.length - 1];
}

function tirerScenario(random = Math.random, recents = [], { nuit = false, partAcr = null } = {}) {
  const cible = Math.max(0, Math.min(1, partAcr ?? (nuit ? PART_ACR.nuit : PART_ACR.jour)));
  const candidats = SCENARIOS.filter((s) => !recents.includes(s.id) && poidsTirage(s, nuit) > 0);
  const liste = candidats.length ? candidats : SCENARIOS.filter((s) => !s.rare);
  const total = liste.reduce((t, s) => t + poidsTirage(s, nuit), 0);
  // Part d'ACR que donnerait le tirage normal.
  const partAcrScenario = (s) => {
    const tv = s.variantes.reduce((t, v) => t + poidsVariante(v), 0);
    return tv ? s.variantes.filter(estAcr).reduce((t, v) => t + poidsVariante(v), 0) / tv : 0;
  };
  const naturelle = total ? liste.reduce((t, s) => t + poidsTirage(s, nuit) * partAcrScenario(s), 0) / total : 0;
  // Pas assez d'ACR : on en ajoute ; trop : on en écarte une partie.
  if (cible > naturelle && random() >= 1 - (cible - naturelle) / (1 - naturelle)) {
    const acr = liste.flatMap((scenario) => scenario.variantes.filter(estAcr).map((variante) => ({ scenario, variante })));
    if (acr.length) return acr[Math.floor(random() * acr.length)];
  }
  const garder = naturelle > 0 && cible < naturelle ? cible / naturelle : 1;
  let tirage = null;
  for (let essai = 0; essai < 30; essai++) {
    let r = random() * total;
    const scenario = liste.find((s) => (r -= poidsTirage(s, nuit)) < 0) || liste[liste.length - 1];
    const variante = tirerVariante(scenario, random);
    tirage = { scenario, variante };
    if (!estAcr(variante) || garder >= 1 || random() < garder) return tirage;
  }
  return tirage;
}

const PRECISIONS = { ...require('./precisions'), ...require('./precisions-2'), ...require('./precisions-transferts') };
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
  const bases = appelantEstVictime(s, v) ? s.basesSoi : s.bases;
  const couches = [e.reponses, v && v.reponses, s.reponses, bases && bases[sexeVictime(s, v)]];
  for (let i = 0; i < couches.length; i++) {
    const t = couches[i] && couches[i][questionId];
    // « Que s'est-il passé ? » : la phrase d'accroche de la variante, si elle
    // en a une propre (pas celle, générale, du scénario).
    if (questionId === 'quoi' && i >= COUCHE.SCENARIO && v && v.pitch && (!t || t === s.pitch)) return { texte: v.pitch, couche: COUCHE.VARIANTE };
    // Appelant qui ne peut pas parler (aphasie, chuchotements…) : tout ce
    // que la variante ne précise pas reçoit la même « réponse ».
    if (i >= COUCHE.SCENARIO && v && v.autresReponses) return { texte: v.autresReponses, couche: COUCHE.VARIANTE };
    if (t) return { texte: t, couche: i };
  }
  if (v && v.autresReponses) return { texte: v.autresReponses, couche: COUCHE.VARIANTE };
  if (DEFAUTS.has(questionId)) {
    // Les réponses par défaut du catalogue parlent d'une femme (« elle »).
    const t = DEFAUTS.get(questionId);
    const h = sexeVictime(s, v) === 'H';
    return { texte: h ? t.replace(/\belle\b/g, 'il').replace(/\bElle\b/g, 'Il') : t, couche: COUCHE.CATALOGUE };
  }
  return { texte: s.reponseParDefaut || 'Je ne sais pas…', couche: COUCHE.AUCUNE };
}

/**
 * C'est la victime elle-même qui appelle (« C'est moi ») : la variante peut
 * changer l'appelant (« Je suis son ami »).
 */
function appelantEstVictime(s, v) {
  const qualite = sans((v && v.reponses.qualite) || s.reponses.qualite || '');
  return /c'est moi|pour moi|moi-meme/.test(qualite);
}

/** Sexe de la victime ('H' ou 'F') : la variante peut changer celui du scénario. */
function sexeVictime(s, v) {
  const t = (v && v.reponses.sexe) || s.reponses.sexe || '';
  if (!t) return s.sexe || 'H';
  return estFemme(t, s.sexe) ? 'F' : 'H';
}

const PROFILS = new Map();
/** Profil de la victime (conscience, respiration, douleur…) pour un état donné. */
function profilVictime(s, v, etat) {
  const cle = `${s.id}/${v ? v.id : ''}/${etat || ''}`;
  if (!PROFILS.has(cle)) {
    const e = etatClinique(s.id, v && v.id, etat);
    PROFILS.set(cle, profil((q) => reponseBrute(s, v, e, q), v, s.sexe));
  }
  return PROFILS.get(cle);
}

/**
 * Réponse de l'appelant à une question : l'état clinique actuel (la
 * situation a pu évoluer), sinon la variante, sinon le scénario, sinon la
 * réponse par défaut — corrigée pour rester cohérente avec l'état de la
 * victime (voir coherence.js).
 */
function reponse(scenarioId, varianteId, questionId, etat = null, random = null) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const e = etatClinique(scenarioId, varianteId, etat);
  const brute = reponseBrute(s, v, e, questionId);
  const p = profilVictime(s, v, etat);
  const derivee = deduire(s, v, e, questionId, brute, p);
  if (derivee) return derivee;
  const soi = appelantEstVictime(s, v);
  // Témoin qui ne connaît pas la victime : rien sur son histoire.
  if (!soi && FORMULATIONS.HISTOIRE.includes(questionId) && brute.couche >= COUCHE.BASE
    && /connais pas/.test(reponseBrute(s, v, e, 'antecedents').texte)) {
    const liste = FORMULATIONS.INCONNU.map((t) => parole.accorder(t, p.g));
    return random ? liste[Math.floor(random() * liste.length)] : liste[0];
  }
  let texte = corriger(questionId, brute, p);
  // Réponse générale ou corrigée, alors que c'est la victime qui parle : « je ».
  if (soi && (brute.couche >= COUCHE.BASE || texte !== brute.texte)) texte = parole.premierePersonne(texte);
  // Réponse banale : une autre formulation, de même sens (moins mécanique).
  return random && brute.couche >= COUCHE.BASE ? parole.varier(questionId, texte, p.g, random, soi) : texte;
}

const ANNEE = new Date().getFullYear();

const NE_SAIT_PAS = /sais pas|sais plus|aucune idée|je ne (le|la) connais pas|pas la moindre idée/i;

/**
 * Question reposée alors que l'appelant avait dit « je ne sais pas » : le
 * stress retombe, il réfléchit, regarde autour de lui ou demande à
 * quelqu'un. Retourne une réponse plus précise si elle est plausible
 * (null sinon : il ne sait vraiment pas, ou ne connaît pas la victime).
 */
function reponseRelance(scenarioId, varianteId, questionId, etat = null, random = Math.random) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const p = profilVictime(s, v, etat);
  const R = (q) => reponse(scenarioId, varianteId, q, etat);
  const { il, Il } = p.g;
  const soi = appelantEstVictime(s, v);
  const inconnu = !soi && /connais pas/.test(sans(R('antecedents')));
  const choisir = (l) => l[Math.floor(random() * l.length)];
  const reflexion = choisir(['Attendez, je réfléchis… ', 'Pardon, j\'étais paniqué… ', 'Euh… oui, attendez… ', 'Je reprends mes esprits… ', '']);
  const conscient = p.conscience !== 'aucune';
  const age = Number((/(\d+)\s*ans/.exec(sans(R('age'))) || [])[1]);
  switch (questionId) {
    case 'heure_debut':
    case 'debut': {
      const depuis = R('depuis');
      if (NE_SAIT_PAS.test(depuis)) return null;
      return `${reflexion}${depuis.replace(/^(oui|non),?\s*/i, '').replace(/^./, (c) => c.toUpperCase())}`;
    }
    case 'naissance':
      if (!age || inconnu) return null;
      return `${reflexion}${soi ? 'Je suis' : `${Il} est`} de ${ANNEE - age - (random() < 0.5 ? 1 : 0)}${soi ? '' : ', je crois'}.`;
    case 'poids': {
      if (p.bebe) return `${reflexion}Dans les ${7 + Math.floor(random() * 5)} kilos, je dirais.`;
      if (p.enfant && age) return `${reflexion}Je dirais ${Math.max(12, Math.round((age * 3 + 8) / 5) * 5)} kilos, à peu près.`;
      const base = p.g.il === 'elle' ? 55 : 70;
      const kilos = base + 5 * Math.floor(random() * 5);
      if (inconnu) return `${reflexion}À vue d'œil, je dirais ${kilos} kilos.`;
      return `${reflexion}${soi ? 'Je fais' : `${Il} fait`} à peu près ${kilos} kilos.`;
    }
    case 'dae': {
      const lieu = s.lieuType;
      if (['public', 'travail'].includes(lieu)) return `${reflexion}Ah si, il y en a un, à l'accueil ! Quelqu'un va le chercher.`;
      if (lieu === 'rue') return `${reflexion}Je crois qu'il y en a un à la pharmacie, au coin de la rue.`;
      return `${reflexion}Non, on n'en a pas ici, j'en suis sûr.`;
    }
    case 'douleur_type': {
      if (!conscient || !p.douleur) return null;
      const c = p.code;
      const qui = soi ? 'Ça' : `${Il} dit que ça`;
      if (/^CARD0[1-3]/.test(c)) return `${reflexion}${qui} serre, comme un poids sur la poitrine.`;
      if (/^DIG|^OBS/.test(c)) return `${reflexion}${qui} tord, comme des crampes, par vagues.`;
      if (/^TRAU|^AVP/.test(c)) return `${reflexion}${qui} lance, surtout quand ${soi ? 'je bouge' : `${il} bouge`}.`;
      if (/^NEUR05|^DOUL/.test(c)) return `${reflexion}${qui} tape, ça pulse.`;
      return `${reflexion}${qui} brûle un peu, c'est difficile à décrire.`;
    }
    default:
      break;
  }
  // Histoire médicale : un proche finit par retrouver l'information.
  if (FORMULATIONS.HISTOIRE.includes(questionId) && !inconnu) {
    const trt = R('traitement');
    const ant = R('antecedents');
    if (['antecedents', 'traitement'].includes(questionId)) {
      const autre = questionId === 'antecedents' ? trt : ant;
      if (!NE_SAIT_PAS.test(autre)) return `${choisir(['Attendez, je regarde ses ordonnances… ', 'Je viens de trouver ses papiers… ', reflexion])}${autre}`;
      return `${reflexion}Je ne crois pas qu'${il} ait quelque chose de particulier, ${il} ne prend rien.`;
    }
    if (['allergies', 'operation', 'deja_arrive', 'vaccins', 'voyage', 'tabac'].includes(questionId)) {
      return `${reflexion}${choisir(['Non, je ne crois pas.', 'Non, pas que je sache.', 'Non, rien de ce côté-là.'])}`;
    }
  }
  return null;
}
const MOTS_COEUR = /infarctus|stent|pontage|insuffisan\w* cardiaque|pacemaker|\bpile\b|arythmie|fibrillation|coeur fatigue|cardiaque|angine de poitrine|valve/;
const MOTS_DIABETE = /diabet|insuline|metformine|diamicron|glucophage/;
const MOTS_ANTICOAG = /previscan|eliquis|xarelto|coumadine|sintrom|pradaxa|lovenox|anticoagul/;

/**
 * Réponses déduites d'autres réponses plus précises, quand le scénario ne
 * les écrit pas lui-même : « problème de cœur ? » d'après les antécédents,
 * « diabétique ? » d'après le traitement, la date de naissance d'après l'âge
 * donné par la variante… Retourne null si rien à déduire.
 */
function deduire(s, v, e, questionId, brute, p) {
  // Un témoin appelle (la variante a changé l'appelant) : il n'est pas « le patient ».
  if (questionId === 'aupres' && brute.couche >= COUCHE.SCENARIO && !appelantEstVictime(s, v) && /c'est moi/.test(sans(brute.texte))) {
    return `Oui, je suis juste à côté ${p.g.il === 'elle' ? 'd\'elle' : 'de lui'}.`;
  }
  if (brute.couche < COUCHE.BASE) return null;
  const R = (q) => reponseBrute(s, v, e, q);
  const ant = R('antecedents');
  const trt = R('traitement');
  const connus = `${ant.couche <= COUCHE.SCENARIO ? sans(ant.texte) : ''} ${trt.couche <= COUCHE.SCENARIO ? sans(trt.texte) : ''}`;
  if (questionId === 'cardiaque' && MOTS_COEUR.test(connus)) return `Oui. ${ant.couche <= COUCHE.SCENARIO ? ant.texte : trt.texte}`;
  if (questionId === 'diabete' && MOTS_DIABETE.test(connus) && !/pas diabet|n'est pas diabet/.test(connus)) {
    return `Oui, ${p.g.il} est diabétique.`;
  }
  if (questionId === 'anticoagulants' && MOTS_ANTICOAG.test(connus)) return `Oui. ${trt.texte}`;
  // Le bilan des secours dit ce que la réponse générique ignore (chute, diabète).
  const bilanTexte = String(e.bilan || (v && v.bilan) || '');
  const fem = p.g.il === 'elle';
  if (questionId === 'chute' && /\b(chute|tomb[ée]e?s?)\b/i.test(bilanTexte)
    && !/(sans|pas de|ni) chute|chute (de tension|de pression|d'(un )?arbre|de pierres|de neige)|arbre tombé|pas tomb/i.test(bilanTexte)) {
    return `Oui, ${p.g.il} est tombé${fem ? 'e' : ''}.`;
  }
  const diabBilan = /diabétique|diabète/i.test(bilanTexte) && !/non diabétique|pas diabétique/i.test(bilanTexte);
  const diab = R('diabete');
  const diabOui = diab.couche <= COUCHE.SCENARIO && /^oui/i.test(sans(diab.texte));
  if (questionId === 'diabete' && diabBilan) return `Oui, ${p.g.il} est diabétique.`;
  if (questionId === 'antecedents' && (diabBilan || diabOui) && /rien|aucun|^non|pas de/i.test(sans(brute.texte))) {
    return `${p.g.Il} est diabétique${diabOui ? `, ${diab.texte.replace(/^oui,?\s*/i, '').replace(/[.!]+$/, '')}` : ''}.`;
  }
  if (questionId === 'naissance') {
    // Âge donné par la variante, date de naissance par le scénario : on ajuste l'année.
    const age = R('age');
    const n = Number((/(\d+)\s*ans/.exec(sans(age.texte)) || [])[1]);
    const m = /\b(19\d\d|20[0-2]\d)\b/.exec(brute.texte);
    if (n && m && age.couche < brute.couche && Math.abs(ANNEE - Number(m[1]) - n) > 1) {
      return brute.texte.replace(m[1], String(ANNEE - n - 1));
    }
  }
  return null;
}

/**
 * Réponse à une question et si elle est propre à la situation (écrite par le
 * scénario, la variante ou l'état clinique) : seules celles-là sont dites
 * spontanément ou en complément d'une autre réponse.
 */
function info(scenarioId, varianteId, questionId, etat = null) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const e = etatClinique(scenarioId, varianteId, etat);
  const brute = reponseBrute(s, v, e, questionId);
  const texte = corriger(questionId, brute, profilVictime(s, v, etat));
  return { texte, specifique: brute.couche <= COUCHE.SCENARIO && texte === brute.texte };
}

/** Faits sur la victime (traitement d'urgence, brûlure, lieu…), voir parole.js. */
function faitsVictime(scenarioId, varianteId, etat = null) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const p = profilVictime(s, v, etat);
  const R = (q) => reponse(scenarioId, varianteId, q, etat);
  return parole.faits(R, p, { lieuType: s.lieuType, traitementEcrit: consigneEcrite(s, v, etat, 'traitement') });
}

/** Réponse écrite par le scénario à une consigne (règle clinique ou texte), sinon null. */
function consigneEcrite(s, v, etat, consigneId) {
  const c = blocDe(s.id, v && v.id, etat);
  const regle = c && c.regles.find((r) => r.consigne === consigneId && r.reponse && (r.de === etat || etat === null));
  if (regle) return regle.reponse;
  const e = etatClinique(s.id, v && v.id, etat);
  return (e.consignes && e.consignes[consigneId]) || (v && v.consignes && v.consignes[consigneId]) || (s.consignes && s.consignes[consigneId]) || null;
}

/**
 * Ce que répond l'appelant à une consigne : la réponse prévue par le
 * scénario, sinon une réaction cohérente avec l'état de la victime (pas de
 * « j'appuie, un, deux, trois » sur quelqu'un qui parle), sinon la réponse
 * standard de la consigne.
 */
function reponseConsigne(scenarioId, varianteId, etat, consigneId, tirage = 0) {
  const effet = effetConsigne(scenarioId, varianteId, etat, consigneId, tirage);
  if (effet.texte) return effet.texte;
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  if (v && v.autresReponses) return v.autresReponses;
  // Renseignement ou réorientation : l'appelant remercie, ou dit que ce
  // n'est pas ce qu'il demande (ou proteste si c'est grave).
  const orientation = orientations.reactionOrientation(consigneId, v,
    estGrave(scenarioId, varianteId, etat), !!(v && /^DIV07/.test(v.attendu.motif)));
  if (orientation) return orientation;
  // L'appelant n'est pas auprès de la victime : il ne peut pas faire les gestes.
  const GESTES = ['rcp', 'dae', 'desobstruction', 'pls', 'compression', 'ne_pas_bouger', 'demi_assis', 'resucrer', 'traitement', 'refroidir', 'calme', 'jeun', 'surveiller'];
  if (GESTES.includes(consigneId) && !appelantEstVictime(s, v) && /^non\b/.test(sans(reponse(scenarioId, varianteId, 'aupres', etat)))) {
    const g = profilVictime(s, v, etat).g;
    return `Mais je ne suis pas à côté d${g.il === 'il' ? 'e lui' : '\'elle'} ! Je ne peux rien faire d'ici, il faut envoyer quelqu'un !`;
  }
  const reaction = parole.reactionConsigne(consigneId, profilVictime(s, v, etat), faitsVictime(scenarioId, varianteId, etat));
  if (reaction) return reaction;
  const c = CONSIGNES.find((x) => x.id === consigneId);
  if (!c) return 'D\'accord.';
  const p = profilVictime(s, v, etat);
  if (appelantEstVictime(s, v)) {
    return c.reponse
      .replace(/je ne la bouge pas/, 'je ne bouge plus')
      .replace(/je la mets sur le côté/, 'je me mets sur le côté')
      .replace(/je la mets sous l'eau/, 'je la passe sous l\'eau')
      .replace(/je l'installe/, 'je m\'installe')
      .replace(/je lui donne du sucre/, 'je prends du sucre')
      .replace(/on y va avec la voiture/, 'je me fais emmener');
  }
  if (p && p.g && p.g.il === 'il') {
    return c.reponse.replace(/je ne la bouge pas/, 'je ne le bouge pas').replace(/je la mets sur le côté/, 'je le mets sur le côté');
  }
  return c.reponse;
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
function effetConsigne(scenarioId, varianteId, etat, consigneId, tirage = 0) {
  const s = trouverScenario(scenarioId);
  const v = trouverVariante(s, varianteId);
  const c = blocDe(scenarioId, varianteId, etat);
  const trouvee = c && c.regles.find((r) => r.de === etat && r.consigne === consigneId);
  const regle = trouvee && issue(trouvee, tirage);
  if (regle) {
    const vers = regle.vers || null;
    const reprise = !!vers && classerRespiration(reponse(scenarioId, varianteId, 'respire', etat)) === 'absente'
      && classerRespiration(reponse(scenarioId, varianteId, 'respire', vers)) !== 'absente';
    return { texte: regle.reponse || null, vers, choc: !!regle.choc, reprise };
  }
  const e = etatClinique(scenarioId, varianteId, etat);
  const texte = (e.consignes && e.consignes[consigneId])
    || (v && v.consignes && v.consignes[consigneId])
    || (s.consignes && s.consignes[consigneId])
    || null;
  // (réorienter un patient grave : l'appelant proteste, voir reponseConsigne)
  return { texte, vers: null };
}

/** Règle d'aggravation déclenchée après `ecouleS` secondes dans l'état. */
function regleTemporelle(scenarioId, varianteId, etat, ecouleS, tirage = 0) {
  const c = blocDe(scenarioId, varianteId, etat);
  const regle = c && c.regles.find((r) => r.de === etat && r.apresS != null && ecouleS >= r.apresS);
  return (regle && issue(regle, tirage)) || null;
}

/**
 * Règle à plusieurs issues possibles (`issues: [{ proba, vers, reponse|annonce }]`) :
 * celle que désigne le tirage (0 ≤ tirage < 1). Une règle simple est rendue telle quelle.
 */
function issue(regle, tirage) {
  if (!regle.issues) return regle;
  let cumul = 0;
  for (const i of regle.issues) {
    cumul += i.proba;
    if (tirage < cumul) return { ...regle, ...i, issues: undefined };
  }
  return { ...regle, ...regle.issues[regle.issues.length - 1], issues: undefined };
}

/**
 * Ce que dit l'appelant quand le médecin régulateur prend l'appel, si l'état
 * du patient a changé depuis son premier appel (arrêt cardiaque, massage en
 * cours, reprise…) ; null sinon (il répète ce qui l'amène).
 */
function situationActuelle(scenarioId, varianteId, etat) {
  if (!etat) return null;
  const e = etatClinique(scenarioId, varianteId, etat);
  const t = e.situation || e.reponseContreAppel;
  if (!t) return null;
  return t.replace(/^All[ôo]\s*[?!…. ]*\s*/i, '').replace(/^Oui,\s*/, '').replace(/^./, (c) => c.toUpperCase());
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
  info,
  faitsVictime,
  reponseConsigne,
  profilVictime,
  reponseContreAppel,
  sexeVictime,
  appelantEstVictime,
  effetConsigne,
  situationActuelle,
  reponseRelance,
  NE_SAIT_PAS,
  regleTemporelle,
  estGrave,
  bilan,
  orientations: (scenarioId, varianteId) => orientations.orientationsVariante(trouverVariante(trouverScenario(scenarioId), varianteId)),
};
