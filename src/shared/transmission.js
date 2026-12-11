// Transmission ARM → médecin régulateur : le résumé « oral » que l'ARM fait
// avant de transférer l'appel. On vérifie qu'il contient les éléments
// essentiels (qui, quoi, où, gravité, terrain, ce qui a été fait).

const sans = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const ELEMENTS = [
  { id: 'age', label: 'âge', re: /\d+\s*(ans|an|mois|semaines)|\bage\b|nourrisson|bebe|enfant|ado(lescent)?|personne agee|octogenaire|nonagenaire|quadra|quinqua|sexagenaire|septuagenaire/ },
  { id: 'sexe', label: 'sexe', re: /\b(homme|femme|garcon|fille|monsieur|madame|mr|mme|bebe|nourrisson|patiente|dame|jeune homme|jeune femme|h|f)\b/ },
  { id: 'plainte', label: 'motif / plainte', re: null }, // mots du motif ou plainte médicale
  { id: 'conscience', label: 'conscience', re: /conscien|repond|inconscien|glasgow|reveill|somnolen|confus|desorient|orient|pc\b|perte de connaissance/ },
  { id: 'respiration', label: 'respiration', re: /respir|souffle|dyspn|etouff|ventil|sature|spo2|siffl|polypn|apnee/ },
  { id: 'lieu', label: 'lieu (commune)', re: null }, // commune du dossier ou type de lieu
  { id: 'terrain', label: 'antécédents / traitement', re: /antecedent|atcd|traitement|traite|sous |anticoag|diabet|cardiaque|asthm|epilep|enceinte|grossesse|sans particularite|rien de particulier|aucun antecedent|pas d'antecedent|alzheimer|hta|tension/ },
  { id: 'actions', label: 'moyens engagés / consignes', re: /vsav|smur|vlm|vlsm|\bar\b|assu|ambulance|pompiers|engage|consigne|rcp|massage|pls|desobstru|compression|aucun moyen|pas de moyen|rien engage|dae|defibrillateur|en attente/ },
];

const MOTS_VIDES = new Set(['avec', 'sans', 'pour', 'dans', 'autre', 'autres', 'signes', 'chez', 'sur', 'des', 'les', 'une', 'probleme', 'motif']);
const PLAINTES = /douleur|mal |malaise|chute|tombe|saign|hemorrag|brul|fievre|vomi|convuls|paralys|avc|infarctus|thorac|poitrine|ventre|tete|cephal|plaie|fracture|trauma|intox|ivre|alcool|suicid|agit|accouch|contraction|allerg|gonfl|etouff|arret|acr|inconscien|detresse|crise|angoisse|accident|avp|agression|coup|morsure|piqure|noyade|electris|pendaison|overdose|hypoglyc|diabet|confus|vertige|syncope|palpitation|tension/;

/**
 * Évalue une transmission.
 * @param {string} texte
 * @param {object} d { motif, commune, typeLieu }
 * @returns {{ score: number, total: number, elements: Array<{id,label,ok}>, manquants: string[] }}
 */
function evaluer(texte, d = {}) {
  const t = ` ${sans(texte).replace(/[^a-z0-9' ]+/g, ' ')} `;
  const motsMotif = sans(String(d.motif || '').replace(/^[A-Z]{3,4}\d\d\s*-\s*/i, ''))
    .split(/[^a-z]+/).filter((m) => m.length >= 4 && !MOTS_VIDES.has(m));
  const commune = sans(d.commune || '');
  const elements = ELEMENTS.map(({ id, label, re }) => {
    let ok;
    if (id === 'plainte') ok = PLAINTES.test(t) || motsMotif.some((m) => t.includes(m.slice(0, 6)));
    else if (id === 'lieu') ok = (commune && t.includes(commune.split(/[ -]/)[0])) || /domicile|maison|appartement|voie publique|dans la rue|sur la route|travail|commune|ehpad|magasin|restaurant|gare|plage|ecole|stade/.test(t);
    else ok = re.test(t);
    return { id, label, ok: !!ok };
  });
  const score = elements.filter((e) => e.ok).length;
  return { score, total: elements.length, elements, manquants: elements.filter((e) => !e.ok).map((e) => e.label) };
}

/** Appréciation courte (pour le message à l'ARM et la file du MR). */
function appreciation({ score, total }) {
  const r = score / total;
  return r >= 0.85 ? 'complète' : r >= 0.6 ? 'correcte' : r >= 0.35 ? 'incomplète' : 'insuffisante';
}

module.exports = { evaluer, appreciation, ELEMENTS };
