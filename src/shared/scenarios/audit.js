// Audit des faits : pour chaque scénario, variante et état clinique, les
// réponses aux différentes questions et consignes ne doivent pas se
// contredire entre elles (stylo d'adrénaline, Ventoline, diabète,
// anticoagulants, grossesse, âge et date de naissance, consignes…).
// Utilisé par les tests (test/coherence.test.js) et par scripts/fiches.js.

const sc = require('./index');
const { QUESTIONS, CONSIGNES } = require('../catalog');
const { sans, estNon } = require('./coherence');

const ANNEE_JEU = 2026;
const NEGATIF_STYLO = /pas de stylo|n'a pas de stylo|n'en a pas|pas d'(anapen|epipen|adrenaline)|elle a pas de stylo|il a pas de stylo/;
const ANTICOAGULANTS = /previscan|eliquis|xarelto|coumadine|sintrom|pradaxa|lovenox|anticoagul|fluidifi/;

/** Toutes les situations : (scénario, variante, état clinique). */
function situations() {
  const liste = [];
  for (const s of sc.SCENARIOS) {
    for (const v of s.variantes) {
      const etats = v.clinique ? Object.keys(v.clinique.etats) : [null];
      for (const etat of etats) liste.push({ s, v, etat, initial: !v.clinique || etat === v.clinique.initial });
    }
  }
  return liste;
}

/** Contradictions entre faits d'une situation (liste de messages). */
function contradictionsFaits({ s, v, etat }) {
  const R = {};
  for (const q of QUESTIONS) R[q.id] = sc.reponse(s.id, v.id, q.id, etat);
  const C = {};
  for (const c of CONSIGNES) C[c.id] = sc.reponseConsigne(s.id, v.id, etat, c.id);
  const t = (q) => sans(R[q]);
  const p = sc.profilVictime(s, v, etat);
  const f = sc.faitsVictime(s.id, v.id, etat);
  const pb = [];
  const si = (cond, msg) => { if (cond) pb.push(msg); };
  // -- Traitement d'urgence (stylo d'adrénaline, Ventoline) --
  const ct = sans(C.traitement);
  const styloUtilise = /stylo|anapen|epipen/.test(ct) && !/pas de stylo|n'a rien|n'en a pas|pas d'anapen/.test(ct);
  if (styloUtilise) {
    si(estNon(R.stylo_adrenaline) || NEGATIF_STYLO.test(t('stylo_adrenaline')), `stylo utilisé (consigne) mais « ${R.stylo_adrenaline} »`);
    for (const q of ['allergies', 'traitement', 'antecedents']) si(NEGATIF_STYLO.test(t(q)), `stylo utilisé (consigne) mais ${q} « ${R[q]} »`);
  }
  if (f.traitement === 'adrenaline') {
    si(/n'a rien de tout ca|pas de stylo/.test(ct), `a un stylo (questions) mais consigne « ${C.traitement} »`);
  }
  if (/ventoline/.test(ct) && /bouffee|pris/.test(ct)) {
    si(/^non/.test(t('ventoline')) && !/marche pas|fait rien|ne fait rien/.test(t('ventoline')), `Ventoline donnée (consigne) mais « ${R.ventoline} »`);
  }
  // -- Diabète --
  if (/^non/.test(t('diabete'))) {
    si(/insuline|metformine|diamicron|antidiabet/.test(t('traitement')), `non diabétique mais traitement « ${R.traitement} »`);
    si(/diabet/.test(t('antecedents')) && !/pas diabet|n'est pas diabet/.test(t('antecedents')), `non diabétique mais antécédents « ${R.antecedents} »`);
  }
  // -- Anticoagulants --
  if (/^non\b/.test(t('anticoagulants'))) {
    si(ANTICOAGULANTS.test(t('traitement')) && !/kardegic|aspirine/.test(t('traitement')), `pas d'anticoagulant mais traitement « ${R.traitement} »`);
  }
  // -- Problème de cœur --
  if (/^non\b/.test(t('cardiaque'))) {
    si(/infarctus|stent|pontage|insuffisan\w* cardiaque|pacemaker|\bpile\b|arythmie|fibrillation/.test(t('antecedents')), `pas de problème de cœur mais antécédents « ${R.antecedents} »`);
  }
  // -- Sexe, grossesse --
  const femme = p.g.il === 'elle';
  if (!femme) si(/^oui/.test(t('enceinte')), `homme mais enceinte « ${R.enceinte} »`);
  // -- Âge et date de naissance --
  const age = Number((/(\d+)\s*ans/.exec(t('age')) || [])[1]);
  const annee = Number((/\b(19\d\d|20[0-2]\d)\b/.exec(t('naissance')) || [])[1]);
  if (age && annee && !p.bebe) si(Math.abs((ANNEE_JEU - annee) - age) > 1, `âge « ${R.age} » mais naissance « ${R.naissance} »`);
  // -- Consignes : la réaction suit l'état de la victime --
  const consciente = p.conscience === 'normale';
  if (consciente && p.respiration !== 'absente') {
    si(/j'appuie|un, deux, trois/.test(sans(C.rcp)), `consciente mais RCP « ${C.rcp} »`);
  }
  if (p.conscience === 'aucune') {
    si(/^d'accord, on respire/.test(sans(C.calme)), `inconsciente mais « ${C.calme} »`);
    si(/je lui donne du sucre|je lui donne un jus/.test(sans(C.resucrer)), `inconsciente mais resucrée « ${C.resucrer} »`);
  }
  if (!p.hemorragie && !p.saigne) si(/^d'accord, j'appuie\.?$/.test(sans(C.compression)), `ne saigne pas mais « ${C.compression} »`);
  if (!p.etouffe) si(/je tape dans le dos/.test(sans(C.desobstruction)), `ne s'étouffe pas mais « ${C.desobstruction} »`);
  if (!f.brulure) si(/je la mets sous l'eau/.test(sans(C.refroidir)), `pas de brûlure mais « ${C.refroidir} »`);
  // -- Point de vue : l'appelant parle de lui-même ou d'un tiers --
  if (sc.appelantEstVictime(s, v)) {
    si(/^(il|elle) a \d+ ans/.test(t('age')), `appelant victime mais âge « ${R.age} »`);
    for (const q of ['antecedents', 'traitement', 'nom_patient']) si(/je ne (le|la) connais pas/.test(t(q)), `appelant victime mais ${q} « ${R[q]} »`);
  } else if (!/c'est moi|pour moi/.test(t('qualite'))) {
    si(/^je me suis (brule|fait|coupe|blesse)/.test(t('quoi')), `appelant tiers mais « ${R.quoi} »`);
    si(/^j'ai \d+ ans/.test(t('age')), `appelant tiers mais âge « ${R.age} »`);
  }
  // -- Accord du genre dans les réactions aux consignes --
  for (const c of Object.keys(C)) {
    const x = C[c];
    if (femme && /\b(il est|il ne|il a|il me) /.test(x) && !/il y a|il faut|il n'y a/.test(x) && !/\b(mon|son) (mari|fils|pere|frere|ami|copain)/.test(sans(x))) pb.push(`femme mais consigne ${c} « ${x} »`);
  }
  return pb.map((m) => `${s.id}/${v.id}${etat ? `[${etat}]` : ''} : ${m}`);
}

module.exports = { situations, contradictionsFaits };
