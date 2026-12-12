// Cohérence des scénarios : pour chaque scénario, variante et état clinique,
// les réponses de l'appelant ne doivent pas se contredire.
const test = require('node:test');
const assert = require('node:assert');
const sc = require('../src/shared/scenarios');
const { QUESTIONS } = require('../src/shared/catalog');
const {
  classerConscience, classerRespiration, estOui, estNon, neSaitPas, sansSang, sans,
} = require('../src/shared/scenarios/coherence');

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

/** Contradictions d'une situation (liste de messages). */
function contradictions({ s, v, etat, initial }) {
  const R = {};
  for (const q of QUESTIONS) R[q.id] = sc.reponse(s.id, v.id, q.id, etat);
  const p = sc.profilVictime(s, v, etat);
  const pb = [];
  const si = (cond, msg) => { if (cond) pb.push(msg); };
  const conscience = classerConscience(R.conscient);
  const respiration = classerRespiration(R.respire);
  if (conscience === 'aucune') {
    si(estOui(R.parole) || /^oui|normalement/.test(sans(R.parole)), `inconscient mais parole « ${R.parole} »`);
    si(/^oui\.?$/.test(sans(R.yeux)), `inconscient mais yeux « ${R.yeux} »`);
    si(estOui(R.oriente), `inconscient mais orienté « ${R.oriente} »`);
    si(estOui(R.bouge) && !/convuls|secou|trembl/.test(sans(R.bouge)), `inconscient mais bouge « ${R.bouge} »`);
    si(estOui(R.se_lever), `inconscient mais se relève « ${R.se_lever} »`);
    si(estOui(R.phrases), `inconscient mais fait des phrases « ${R.phrases} »`);
    si(/^(oui|non)/.test(sans(R.douleur)) && !neSaitPas(R.douleur), `inconscient mais douleur « ${R.douleur} »`);
    si(/sur 10/.test(sans(R.intensite)), `inconscient mais intensité « ${R.intensite} »`);
  }
  if (conscience === 'normale' && !p.etouffe) {
    si(/^non\b|ne dit rien|ne repond/.test(sans(R.parole)) && !/pas normalement|pas bien|bafouill|mal|aphas/.test(sans(R.parole)), `conscient mais parole « ${R.parole} »`);
  }
  if (respiration === 'absente' && !p.etouffe) {
    si(estOui(R.respire_normal), `ne respire pas mais respiration normale « ${R.respire_normal} »`);
    si(conscience !== 'aucune', `ne respire pas mais conscience « ${R.conscient} »`);
  }
  if (respiration === 'normale' && conscience === 'normale') {
    si(/ne respire (pas|plus)/.test(sans(R.respire_normal)), `respire mais « ${R.respire_normal} »`);
  }
  si(p.hemorragie && sansSang(R.ou_saigne), `saigne abondamment mais « ${R.ou_saigne} »`);
  si(!sansSang(R.ou_saigne) && /il n'y a pas de sang/.test(sans(R.quantite)), `saigne (« ${R.ou_saigne} ») mais quantité « ${R.quantite} »`);
  // (une absence de douleur écrite dans la variante est voulue : ischémie silencieuse…)
  const sansDouleurVoulue = !!(v.reponses.douleur || (etat && (v.clinique.etats[etat].reponses || {}).douleur));
  if (p.douleur && conscience === 'normale' && !sansDouleurVoulue) {
    si(estNon(R.douleur), `${p.code} (${v.titre}) mais douleur « ${R.douleur} »`);
    si(/pas beaucoup/.test(sans(R.intensite)) && p.grave, `${p.code} grave mais intensité « ${R.intensite} »`);
  }
  if (initial && /^ACR0[1-4]$/.test(p.code)) {
    si(conscience !== 'aucune', `ACR mais conscience « ${R.conscient} »`);
    si(respiration === 'normale', `ACR mais respiration « ${R.respire} »`);
  }
  // Accord : une victime femme n'est pas « il » dans les réponses banales.
  const f = p.g.il === 'elle';
  for (const q of ['conscient', 'position', 'hauteur', 'douleur_ou', 'aupres']) {
    const t = R[q];
    if (f && /\b(il est|il me|il n'a|il ne|il a)\b/.test(t) && !/il y a/.test(t)) pb.push(`femme mais ${q} « ${t} »`);
    if (!f && /\b(elle est|elle me|elle n'a|elle ne|elle a)\b/.test(t)) pb.push(`homme mais ${q} « ${t} »`);
  }
  return pb.map((m) => `${s.id}/${v.id}${etat ? `[${etat}]` : ''} : ${m}`);
}

test('cohérence : aucune réponse ne contredit l\'état de la victime', () => {
  const erreurs = situations().flatMap(contradictions);
  assert.deepStrictEqual(erreurs, []);
});

test('cohérence : réponses banales corrigées selon le profil', () => {
  // Inconscient : la réponse banale « Oui, normalement » ne doit pas sortir.
  const tc = sc.reponse('avp-deux-roues', 'tc-grave', 'parole');
  assert.match(tc, /ne dit rien/);
  assert.match(sc.reponse('avp-deux-roues', 'tc-grave', 'yeux'), /^Non/);
  // Blessé en randonnée : il a mal, et là où il s'est blessé.
  assert.match(sc.reponse('randonnee', 'cheville', 'douleur'), /^Oui/);
  assert.match(sc.reponse('randonnee', 'canyoning', 'douleur_ou'), /bassin/i);
  assert.doesNotMatch(sc.reponse('randonnee', 'cheville', 'intensite'), /pas beaucoup/i);
});

module.exports = { situations, contradictions };

test('audit : aucune contradiction entre les faits (stylo, diabète, âge, point de vue, consignes…)', () => {
  const audit = require('../src/shared/scenarios/audit');
  assert.deepStrictEqual(audit.situations().flatMap(audit.contradictionsFaits), []);
});

test('choc anaphylactique : stylo utilisé à la consigne ⇒ il existe aussi aux questions', () => {
  for (const id of ['allergies', 'stylo_adrenaline']) {
    assert.doesNotMatch(sc.reponse('detresse-respiratoire', 'quincke', id), /pas de stylo|n'a pas de stylo/i);
  }
  assert.match(sc.reponseConsigne('detresse-respiratoire', 'quincke', null, 'traitement'), /stylo|cuisse/i);
});

test('réponses variées : plusieurs formulations, toutes cohérentes', () => {
  const vues = new Set();
  let i = 0;
  const random = () => ((i++ * 0.37) % 1);
  for (let k = 0; k < 30; k++) vues.add(sc.reponse('palpitations', 'fa', 'depuis', null, random));
  assert.ok(vues.size >= 1);
  const toutes = new Set();
  for (const s of sc.SCENARIOS) for (const v of s.variantes) for (const q of ['respire', 'alcool', 'tabac']) {
    for (let k = 0; k < 4; k++) toutes.add(sc.reponse(s.id, v.id, q, null, random));
  }
  assert.ok(toutes.size > 20, `seulement ${toutes.size} formulations`);
});

// ---- Chaque appel a une réponse possible côté ARM ou MR ----
test('audit : chaque appel non urgent a une réponse logique (renseignement ARM, décision MR, moyen ou clôture)', () => {
  const { CONSIGNES, QUESTIONS_FERMEES } = require('../src/shared/catalog');
  const horaires = require('../src/shared/horaires');
  const { orientationsVariante } = require('../src/shared/scenarios/orientations');
  const consignes = new Set(CONSIGNES.map((c) => c.id));
  const decisions = new Set(Object.keys(horaires.EFFECTEURS));
  const MOYENS = /VSAV|SMUR|ambulance|pompiers|équipe|transfert|engag|relevée?|ECG|Glasgow|\bTA\b|constantes|police|examen|ouverture de porte|décès|transport sanitaire/i;
  const CLOTURE = /contre-appel|pas d'intervention|pas de victime|annulation/i;
  const sansReponse = [];
  for (const s of sc.SCENARIOS) {
    for (const v of s.variantes) {
      const o = orientationsVariante(v);
      for (const id of o.arm) assert.ok(consignes.has(id), `${s.id}/${v.id} : pas de bouton ARM « ${id} »`);
      for (const id of o.mr) assert.ok(decisions.has(id) || consignes.has(id), `${s.id}/${v.id} : pas de décision MR « ${id} »`);
      if (v.attendu.priorite !== 'P3') continue;
      if (!o.arm.length && !o.mr.length && !MOYENS.test(v.bilan) && !CLOTURE.test(v.bilan)) sansReponse.push(`${s.id}/${v.id}`);
    }
  }
  assert.deepStrictEqual(sansReponse, [], 'appels P3 sans aucune réponse possible');
  // Appelant qui tapote : il ne répond qu'à des questions fermées.
  for (const s of sc.SCENARIOS) {
    for (const v of s.variantes.filter((x) => x.tapote)) {
      const precises = new Set(sc.precisions(s.id, v.id).map((p) => p.id));
      for (const id of Object.keys(v.tapote)) {
        assert.ok(QUESTIONS_FERMEES.has(id) || precises.has(id), `${s.id}/${v.id} : « ${id} » n'est pas une question fermée`);
      }
    }
  }
});

// ---- Point de vue et accords sur toutes les situations ----
test('audit : point de vue (témoin / victime), accord du genre, aucun gabarit non rempli', () => {
  const { CONSIGNES } = require('../src/shared/catalog');
  const pb = [];
  for (const { s, v, etat } of situations()) {
    const w = `${s.id}/${v.id}${etat ? `[${etat}]` : ''}`;
    const soi = sc.appelantEstVictime(s, v);
    const f = sc.profilVictime(s, v, etat).g.il === 'elle';
    for (const q of QUESTIONS) {
      const r = sc.reponse(s.id, v.id, q.id, etat);
      if (/undefined|\$\{|\bnull\b|NaN|\[object/.test(String(r))) pb.push(`${w} ${q.id} : gabarit « ${r} »`);
    }
    for (const c of CONSIGNES) {
      const r = sc.reponseConsigne(s.id, v.id, etat, c.id);
      if (r && /undefined|\$\{|\bnull\b|NaN|\[object/.test(r)) pb.push(`${w} consigne ${c.id} : gabarit « ${r} »`);
    }
    for (const q of ['conscient', 'respire', 'parole', 'bouge', 'yeux', 'respire_normal', 'oriente', 'douleur', 'se_lever']) {
      const t = sans(sc.reponse(s.id, v.id, q, etat));
      if (!soi && /^(oui|non)?[ ,.]*(je suis|je respire|je parle|j'ai mal|je bouge)\b/.test(t)) pb.push(`${w} ${q} : un témoin parle de la victime à la 1re personne « ${t} »`);
      if (soi) continue;
      if (f && /^(oui|non)?[ ,.]*il (est|respire|parle|bouge|a)\b/.test(t)) pb.push(`${w} ${q} : victime femme mais « ${t} »`);
      if (!f && /^(oui|non)?[ ,.]*elle (est|respire|parle|bouge|a)\b/.test(t)) pb.push(`${w} ${q} : victime homme mais « ${t} »`);
    }
  }
  assert.deepStrictEqual(pb, []);
});
