// Mise en forme des bilans selon qui les passe :
//  - secouriste (VSAV, ASSU…) : bilan court, ce que voit l'équipe et les
//    constantes, sans diagnostic ;
//  - infirmier (VLSM) : bilan détaillé, peut demander un SMUR ;
//  - médical (VLM, AR, hélico) : vrai bilan médical pour le médecin
//    régulateur (antécédents, examen, hypothèse, thérapeutique, décision),
//    sans demande de SMUR puisque c'est lui le SMUR.
// Le texte de départ est le bilan écrit dans la variante du scénario.

const NIVEAUX = {
  VSAV: 'secouriste', ASSU: 'secouriste', DRAGON: 'secouriste',
  VLSM: 'infirmier',
  VLM: 'medical', AR: 'medical', AR_PED: 'medical', HELI: 'medical',
};
const niveauBilan = (type) => NIVEAUX[type] || 'secouriste';

// Constantes reconnues dans le texte d'un bilan.
const CONSTANTES = [
  ['Glasgow', /Glasgow(?: pédiatrique)? (\d+)/i, (m) => m[1]],
  ['TA', /TA (?:couché )?(\d+\/\d+)/i, (m) => m[1]],
  ['FC', /FC (\d+)/i, (m) => m[1]],
  ['FR', /FR (\d+)/i, (m) => m[1]],
  ['SpO2', /SpO2 (\d+) ?%/i, (m) => `${m[1]} %`],
  ['Glycémie', /glyc[ée]mie(?: capillaire| de contrôle)? (?:à )?([\d,]+ g\/L|« HI »)/i, (m) => m[1]],
  ['T°', /(?:température |fièvre |hyperthermie (?:à )?|à )?(\d{2},\d) ?°C/i, (m) => `${m[1]} °C`],
  ['EVA', /EVA (\d+)/i, (m) => `${m[1]}/10`],
];

function constantes(texte) {
  const res = [];
  for (const [nom, re, f] of CONSTANTES) {
    const m = texte.match(re);
    if (m) res.push([nom, f(m)]);
  }
  return res;
}

const phrases = (t) => String(t).split(/(?<=\.)\s+(?=[A-ZÉÀ])/).map((p) => p.trim()).filter(Boolean);
const clauses = (p) => p.replace(/\.$/, '').split(/,\s+/);
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const DEMANDE_SMUR = /\b(demande (de )?(renfort )?smur|smur (sur place|en route|en urgence|pédiatrique sur place)|smur\b)/i;
const DIAGNOSTIC = /suspicion|ecg|diagnost|alerte|demande|orientation|filière|caisson|transport|sous o2 2|administr|resucr|naloxone|adrénaline|antibio|garrot posé|refroidissement|réchauffement|hospitalis|signalement|police|bloc|coronaro|neurochir|scanner|urgences|laissé|conseil|maison médicale/i;

/** Retire les demandes de SMUR d'une phrase ; renvoie '' s'il ne reste rien. */
function sansDemandeSmur(p) {
  const reste = clauses(p).filter((c) => !DEMANDE_SMUR.test(c));
  return reste.length ? `${majuscule(reste.join(', '))}.` : '';
}

/** Thérapeutique engagée par l'équipe médicale, selon le motif. */
const THERAPEUTIQUES = [
  ['ACR05', 'Constat de décès, pas de manœuvre de réanimation.'],
  ['ACR', 'RCP médicalisée, défibrillation, adrénaline 1 mg toutes les 4 min, intubation et ventilation contrôlée.'],
  ['CARD01', 'Scope, ECG 12 dérivations, VVP, aspirine 250 mg IV, héparine 70 UI/kg, morphine titrée, O2 si SpO2 < 90 %.'],
  ['CARD02', 'Scope, ECG 12 dérivations, VVP, manœuvres vagales, avis cardiologique.'],
  ['CARD05', 'Contrôle tensionnel répété, nicardipine titrée si retentissement.'],
  ['CARD06', 'Antalgie, anticoagulation selon avis, pas de massage du mollet.'],
  ['CARD07', 'Scope, 2 VVP, antalgie titrée, contrôle tensionnel strict.'],
  ['CARD', 'Scope, ECG 12 dérivations, glycémie capillaire, VVP, surveillance.'],
  ['RESP03', 'Aérosols salbutamol 5 mg + ipratropium, méthylprednisolone 1 mg/kg IV, O2 titré.'],
  ['RESP05', 'Désobstruction, laryngoscopie et pince de Magill si besoin, O2.'],
  ['RESP06', 'Désobstruction rhinopharyngée, O2 titré, surveillance SpO2 et apnées.'],
  ['RESP', 'O2 titré, position demi-assise, aérosols de bronchodilatateurs, VNI si épuisement.'],
  ['NEUR01', 'Glycémie, pas de correction tensionnelle sauf TA > 220/120, tête à 30°, VVP, heure de début confirmée.'],
  ['NEUR02', 'PLS, O2, glycémie, clonazépam 1 mg IV si récidive.'],
  ['NEUR03', 'Libération des voies aériennes, intubation si Glasgow ≤ 8, glycémie, VVP.'],
  ['NEUR05', 'Antalgie IV, antiémétique, contrôle tensionnel.'],
  ['NEUR', 'Glycémie, examen neurologique complet, VVP, surveillance.'],
  ['TRAU08', 'Garrot tactique, pansement hémostatique, 2 VVP, remplissage, acide tranexamique 1 g, hypotension permissive.'],
  ['TRAU09', 'Garrot, conditionnement du segment amputé au froid, 2 VVP, acide tranexamique 1 g, antalgie.'],
  ['TRAU10', 'Pansement compressif, 2 VVP, remplissage, acide tranexamique 1 g, hypotension permissive.'],
  ['TRAU11', 'Pansement 3 côtés, exsufflation si pneumothorax compressif, 2 VVP, acide tranexamique 1 g.'],
  ['TRAU02', 'Immobilisation complète (collier, matelas coquille), 2 VVP, remplissage, antalgie titrée, prévention de l\'hypothermie.'],
  ['TRAU06', 'Immobilisation rachidienne stricte, maintien de la PAM > 80 mmHg, antalgie.'],
  ['TRAU', 'Immobilisation, VVP, antalgie titrée (morphine, kétamine), prévention de l\'hypothermie.'],
  ['AVP', 'Bilan lésionnel complet, immobilisation, 2 VVP, remplissage, antalgie titrée, acide tranexamique si hémorragie.'],
  ['CIRC01', 'Refroidissement, emballage stérile, VVP, remplissage selon la surface brûlée, antalgie morphinique.'],
  ['CIRC03', 'Scope, ECG, VVP, recherche des points d\'entrée et de sortie.'],
  ['CIRC04', 'O2, réchauffement, surveillance respiratoire, VNI si besoin.'],
  ['CIRC05', 'Réchauffement passif, manipulation douce, scope.'],
  ['CIRC06', 'Refroidissement actif, remplissage, antipyrétique inutile.'],
  ['CIRC10', 'O2 masque haute concentration, hydroxocobalamine 5 g si fumées d\'incendie.'],
  ['CIRC', 'Prise en charge symptomatique, surveillance.'],
  ['TOX02', 'O2 masque haute concentration 15 L/min, dosage HbCO, avis caisson hyperbare.'],
  ['TOX06', 'Naloxone titrée 0,1 mg si opiacés, ventilation au masque, scope, glycémie.'],
  ['TOX04', 'PLS, glycémie, surveillance, recherche de traumatisme associé.'],
  ['TOX05', 'PLS, glycémie, surveillance, recherche de traumatisme associé.'],
  ['TOX', 'Scope, ECG, glycémie, avis du centre antipoison, antidote si indiqué.'],
  ['META01', 'Resucrage G30 % IV, puis relais per os et collation.'],
  ['META02', 'Remplissage NaCl 0,9 %, insuline selon protocole, surveillance kaliémie.'],
  ['META03', 'Bilan infectieux, remplissage si besoin, ceftriaxone 2 g IV si purpura.'],
  ['META04', 'Antihistaminique, corticoïdes.'],
  ['META05', 'Adrénaline 0,5 mg IM puis titrée IV, remplissage, aérosols, corticoïdes.'],
  ['META', 'Hydratation, glycémie, surveillance.'],
  ['DIG03', '2 VVP, remplissage, IPP IV, patient à jeun.'],
  ['DIG', 'VVP, antalgie, antiémétique, patient à jeun.'],
  ['OBS01', 'Préparation à l\'accouchement, accueil et réchauffement du nouveau-né, ocytocine 5 UI après la délivrance.'],
  ['OBS02', 'Surveillance des contractions, décubitus latéral gauche, tocolyse selon avis.'],
  ['OBS06', 'Contrôle tensionnel, sulfate de magnésium si signes neurologiques.'],
  ['OBS', 'VVP, remplissage si besoin, décubitus latéral gauche, surveillance.'],
  ['PED02', 'PLS, O2, midazolam buccal si crise > 5 min, antipyrétique.'],
  ['PED', 'Antipyrétique, glycémie, surveillance, ceftriaxone si purpura.'],
  ['PSY', 'Évaluation du risque, sédation si agitation dangereuse, surveillance.'],
  ['VIOL', 'Soins des lésions, description pour certificat, accompagnement.'],
];

function therapeutique(motif) {
  const code = String(motif || '').split(' - ')[0];
  const t = THERAPEUTIQUES.find(([c]) => code.startsWith(c));
  return t ? t[1] : 'Prise en charge symptomatique et surveillance.';
}

/** Ce que dit l'entourage, mis en forme pour le bilan ; null si inconnu. */
function selonEntourage(r) {
  if (!r || /sais pas|connais pas|aucune idée|je ne sais|pas que je sache|^non\b|rien/i.test(r)) return null;
  return `« ${r.replace(/^Oui,?\s*/i, '')} »`;
}

/**
 * @param {object} o
 * @param {string} o.texte    bilan de la variante (style médical)
 * @param {string} o.niveau   'secouriste' | 'infirmier' | 'medical'
 * @param {boolean} o.grave
 * @param {string} o.motif    motif attendu de la variante
 * @param {string} o.hypothese titre de la variante
 * @param {(q: string) => string} o.reponse réponse de l'appelant à une question
 */
function composerBilan({ texte, niveau, grave, motif, hypothese, reponse, sansSmur = false }) {
  const ps = phrases(texte);
  const premiere = ps[0] || texte;
  const cs = constantes(texte);
  const listeConstantes = cs.map(([n, v]) => `${n} ${v}`).join(', ');

  if (niveau === 'secouriste') {
    // Ce que voit l'équipe : la première phrase, sans diagnostic ni examen.
    const vu = clauses(premiere).filter((c) => !DIAGNOSTIC.test(c) && !/^(FC|TA|SpO2|FR|Glasgow|glyc|EVA)/i.test(c));
    const conscience = cs.find(([n]) => n === 'Glasgow');
    return [
      'BILAN SECOURISTE',
      `Victime : ${vu.join(', ')}.`,
      `Conscience : ${conscience ? `Glasgow ${conscience[1]}` : 'consciente, répond aux questions'}.`,
      `Constantes : ${cs.filter(([n]) => n !== 'Glasgow').map(([n, v]) => `${n} ${v}`).join(', ') || (grave ? 'prise en cours' : 'dans les normes')}.`,
      grave && !sansSmur ? 'Victime en détresse : demande de renfort médical.' : 'Demande d\'avis pour l\'orientation.',
    ].join('\n');
  }

  // Bilan infirmier ou médical : détaillé.
  const medical = niveau === 'medical';
  const examen = [];
  const decision = [];
  for (const p of ps) {
    // Équipe médicale déjà là, ou SMUR inutile : pas de « demande SMUR ».
    const nette = medical || sansSmur ? sansDemandeSmur(p).replace(/transport médicalisé/gi, (m) => (medical ? m : 'Transport')) : p;
    if (!nette) continue;
    if (/^(demande|alerte|orientation|transport|hospitalisation|laissée?s? sur place|conseil|police|prise en charge|surveillance hospitalière)/i.test(nette)) decision.push(nette);
    else examen.push(nette);
  }
  const atcd = [
    ['ATCD', selonEntourage(reponse('antecedents'))],
    ['Traitement', selonEntourage(reponse('traitement'))],
    ['Allergies', selonEntourage(reponse('allergies'))],
  ].map(([n, v]) => `${n} : ${v || 'non renseigné'}`).join(' — ');
  const lignes = [
    medical ? 'BILAN MÉDICAL (SMUR)' : 'BILAN INFIRMIER (ISP)',
    atcd,
    `Examen : ${examen.join(' ')}`,
    `Paramètres : ${listeConstantes ? `${listeConstantes}${cs.length < 4 ? ', autres paramètres dans les normes' : ''}` : 'stables, dans les normes'}.`,
  ];
  if (medical) {
    lignes.push(`Hypothèse diagnostique : ${hypothese}.`);
    lignes.push(`Thérapeutique : ${grave ? therapeutique(motif) : 'Examen clinique complet, antalgie per os si besoin, pas de geste invasif.'}`);
    lignes.push(`Décision : ${decision.join(' ') || (grave ? 'Transport médicalisé, accord du régulateur pour l\'établissement receveur.' : 'Demande d\'orientation.')}`);
  } else {
    lignes.push('Soins : VVP, O2 si besoin, antalgie selon protocole infirmier.');
    lignes.push(decision.join(' ') || (grave && !sansSmur ? 'Demande de renfort SMUR.' : 'Demande d\'orientation.'));
  }
  return lignes.join('\n');
}

module.exports = { composerBilan, niveauBilan, constantes, therapeutique };
