// Mise en forme des bilans selon qui les passe :
//  - secouriste (VSAV, ASSU) : bilan circonstanciel, vital (conscience,
//    ventilation, circulation) et lésionnel, constantes, antécédents et
//    gestes, sans diagnostic ;
//  - infirmier (VLSM) : bilan détaillé avec scope, deuxième série de
//    constantes et soins sur protocole, peut demander un SMUR ;
//  - médical (VLM, AR, hélico, Dragon) : vrai bilan médical pour le
//    régulateur (antécédents, histoire, examen par appareil, ECG, hypothèse,
//    thérapeutique, décision), sans demande de SMUR puisque c'est lui le SMUR.
// Le texte de départ est le bilan écrit dans la variante du scénario. Les
// constantes qu'il donne sont reprises telles quelles ; celles qui manquent
// sont complétées de façon plausible (âge, gravité, signes décrits), et
// toujours de la même façon pour une même intervention.

const NIVEAUX = {
  VSAV: 'secouriste', ASSU: 'secouriste',
  VLSM: 'infirmier',
  VLM: 'medical', AR: 'medical', AR_PED: 'medical', HELI: 'medical', DRAGON: 'medical',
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
  ['T°', /(?:température |fièvre |hyperthermie (?:à )?|à )?\b([234]\d(?:,\d)?) ?°C/i, (m) => `${m[1].includes(',') ? m[1] : `${m[1]},0`} °C`],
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

const phrases = (t) => String(t).split(/(?<=\.)\s+(?=[A-ZÉÀ0-9])/).map((p) => p.trim()).filter(Boolean);
const clauses = (p) => p.replace(/\.$/, '').split(/,\s+/);
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Minuscule initiale, sauf pour un sigle (O2, DAE, RCP, VVP…).
const minuscule = (t) => (/^[A-Z0-9]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const DEMANDE_SMUR = /\b(demande (de )?(renfort )?smur|smur (sur place|en route|en urgence|pédiatrique sur place)|smur\b)/i;
const DIAGNOSTIC = /suspicion|ecg|diagnost|alerte|demande|orientation|filière|caisson|transport|sous o2 2|administr|resucr|naloxone|adrénaline|antibio|garrot posé|refroidissement|réchauffement|hospitalis|signalement|police|bloc|coronaro|neurochir|scanner|urgences|laissé|conseil|maison médicale|sus-décalage|syndrome|thrombose|infarctus|sca\b|avc\b|embolie|fracture|luxation|kératite|envenimation|grade|hypoglycémie|intoxication|cinétose|gastro|ivresse|crise d'angoisse|paralysie du sommeil|maladie de lyme|érythème migrant|sepsis|pneumo|ostéoporose|cétose|décompensation|toxi-infection|anaphyla|œdème de quincke/i;
const CONSTANTE_CLAUSE = /^(FC|TA|SpO2|FR|Glasgow|glyc|EVA|température|T°|fièvre à|\d{2},\d ?°C)/i;
const GESTE = /^(immobilisation|attelle|pansement|refroidissement|réchauffement|resucrage|désobstruction|garrot|o2|oxyg|mise en|installation|lavage|rinçage|relevage|dégagement|désincarcération|ouverture de porte|section|libération|compression|écharpe|collier|matelas|brancardage|corps étranger laissé|œil protégé|réhydratation|hydratation|antalgi|antihistaminique|glace|miel|surveillance(?! hospitalière)|ablation|extraction|soins locaux|vitre brisée|réassurance|aérosol|position|pas de manœuvre|pas de tentative|pas d'ablation|pas de manipulation)/i;
const DECISION = /^(demande|alerte|orientation|transport|hospitalisation|laissée?s? sur place|laissé|conseil|police|prise en charge|surveillance hospitalière|pas de moyen engagé|consultation|avis|accident du travail|parents prévenus)/i;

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

// Thérapeutique propre à l'hypothèse, quand le motif est trop large (RESP01
// couvre l'OAP, l'embolie et le pneumothorax ; TOX06 l'héroïne et la MDMA…).
const THERAPEUTIQUES_HYPOTHESE = [
  [/œdème aigu du poumon|\bOAP\b/i, 'Position demi-assise, O2 titré, dérivés nitrés IV en bolus si TA > 110 mmHg, furosémide IV, VNI (CPAP) si détresse persistante.'],
  [/embolie/i, 'O2 titré, VVP, héparine après avis, thrombolyse si état de choc, pas d\'effort.'],
  [/pneumothorax/i, 'O2, position demi-assise, exsufflation à l\'aiguille si pneumothorax compressif, drainage à l\'arrivée.'],
  [/épiglottite/i, 'Position assise respectée, ne pas allonger ni examiner la gorge, O2, adrénaline en aérosol, anesthésiste prévenu pour l\'intubation.'],
  [/prématuré|nouveau-né/i, 'CPAP, O2 titré, réchauffement, incubateur de transport, glycémie.'],
  [/purpura/i, 'Ceftriaxone IV immédiate (2 g, 100 mg/kg chez l\'enfant), remplissage, O2.'],
  [/méningite|méningo/i, 'Hémocultures si sans délai, ceftriaxone IV, antipyrétique, isolement.'],
  [/palu/i, 'VVP, glycémie, remplissage prudent, artésunate IV dès l\'arrivée.'],
  [/delirium/i, 'Benzodiazépines IV titrées, hydratation, vitamine B1, surveillance scopée.'],
  [/mdma|ecstasy|hyperthermie/i, 'Refroidissement actif, hydratation IV, benzodiazépines si agitation, scope.'],
  [/cocaïne/i, 'Benzodiazépines, aspirine, dérivés nitrés, pas de bêtabloquant, ECG répétés.'],
  [/ghb|soumission chimique/i, 'PLS, O2, surveillance de la ventilation, glycémie, prélèvements conservés.'],
  [/tricycl|amitriptyline/i, 'Bicarbonates molaires si QRS larges, intubation si coma, benzodiazépines si convulsions.'],
  [/benzodiaz/i, 'Surveillance de la ventilation, flumazénil à discuter (pas si épileptique ou tricycliques associés).'],
  [/insuline/i, 'Resucrage G30 % IV puis perfusion de G10 %, glycémie capillaire toutes les 15 min.'],
];

function therapeutique(motif, hypothese = '') {
  const special = hypothese && THERAPEUTIQUES_HYPOTHESE.find(([re]) => re.test(hypothese));
  if (special) return special[1];
  const code = String(motif || '').split(' - ')[0];
  const t = THERAPEUTIQUES.find(([c]) => code.startsWith(c));
  return t ? t[1] : 'Prise en charge symptomatique et surveillance.';
}

/** Prise en charge d'un patient non grave par l'équipe médicale. */
const PEC_LEGERES = [
  ['TRAU12', 'Lavage abondant, désinfection, antalgie per os, vérification du statut antitétanique, antibioprophylaxie à discuter.'],
  ['TRAU07', 'Lavage, pansement, antalgie per os, statut antitétanique à vérifier.'],
  ['TRAU', 'Immobilisation adaptée, antalgie (paracétamol 1 g, ± kétoprofène, ± morphine titrée si EVA ≥ 6), glace.'],
  ['AVP', 'Examen lésionnel complet, immobilisation adaptée, antalgie selon EVA.'],
  ['CIRC02', 'Refroidissement complété, pansement gras, antalgie per os, statut antitétanique à vérifier.'],
  ['CIRC', 'Prise en charge symptomatique, surveillance des constantes.'],
  ['DOUL04', 'Lavage oculaire au sérum physiologique, occlusion de l\'œil, antalgie per os, pas de collyre anesthésiant en continu.'],
  ['DOUL', 'Antalgie per os adaptée à l\'EVA, installation confortable.'],
  ['META04', 'Antihistaminique per os, surveillance de l\'apparition de signes de gravité.'],
  ['META03', 'Antipyrétique, hydratation, recherche de purpura et de signes de sepsis.'],
  ['PSY', 'Réassurance, mise au calme, évaluation du risque suicidaire.'],
  ['CARD04', 'Allongé jambes surélevées, ECG, glycémie, hydratation.'],
  ['DIG', 'Antiémétique, hydratation, patient à jeun.'],
  ['TOX', 'Surveillance, avis du centre antipoison si besoin, pas de vomissement provoqué.'],
  ['PED', 'Antalgie et antipyrétique adaptés au poids, réassurance des parents.'],
];
function priseEnChargeLegere(motif) {
  const code = String(motif || '').split(' - ')[0];
  const t = PEC_LEGERES.find(([c]) => code.startsWith(c));
  return t ? t[1] : 'Examen clinique complet, antalgie per os si besoin, pas de geste invasif.';
}

// ---- Antécédents et traitements, dits par l'entourage, en termes médicaux ----

const INCONNU = /sais pas|connais pas|aucune idée|je ne sais|pas que je sache|ne crois pas|^…|^\.\.\./i;
const RIEN = /^(rien|non|aucun|pas de|la maman dit qu'(il|elle|ils) n'|sa maman dit qu'il n'a rien|rien de particulier|d'après le dossier, rien)/i;

const PATHOLOGIES = [
  [/infarctus|crise cardiaque(?! à| il)/i, 'IDM'], [/stent au c|stents?\b(?! dans la jambe)/i, 'coronaropathie stentée'],
  [/stent dans la jambe|artères bouchées/i, 'AOMI stentée'], [/insuffisance cardiaque|c(œ|oe)ur (un peu )?fatigué/i, 'insuffisance cardiaque'],
  [/fibrillation|arythmie|c(œ|oe)ur qui bat de travers/i, 'ACFA'], [/tension|hypertendu|hypertension/i, 'HTA'],
  [/cholest|dyslipid/i, 'dyslipidémie'], [/insuline|pompe à insuline/i, 'diabète insulinotraité'], [/diab/i, 'diabète'],
  [/bpco|poumons malades|insuffisance respiratoire/i, 'BPCO'], [/oxyg[eè]ne/i, 'OLD'], [/asthm/i, 'asthme'],
  [/avc/i, 'AVC'], [/épilep/i, 'épilepsie'], [/alzheimer|démence/i, 'troubles neurocognitifs'],
  [/schizophr/i, 'schizophrénie'], [/dépression/i, 'syndrome dépressif'], [/angoisse/i, 'trouble anxieux'],
  [/psychiatr|cmp/i, 'suivi psychiatrique'], [/alcool|boit|buvait|beaucoup bu/i, 'OH chronique'], [/cirrhose/i, 'cirrhose'],
  [/toxico|méthadone/i, 'toxicomanie substituée'], [/fumeur|fumait|tabagisme|fumé/i, 'tabagisme'],
  [/insuffisance rénale/i, 'IRC'], [/cancer|palliatif/i, 'néoplasie'], [/prostate/i, 'HBP'], [/sonde/i, 'sonde urinaire à demeure'],
  [/arthrose/i, 'arthrose'], [/goutte/i, 'goutte'], [/phlébite/i, 'antécédent de TVP'], [/ostéoporose/i, 'ostéoporose'],
  [/opérer du genou/i, 'chirurgie du genou récente'], [/fibrome/i, 'fibrome utérin'], [/kyste/i, 'kyste poplité'],
  [/reflux/i, 'RGO'], [/épaule qui se déboîte/i, 'luxations récidivantes de l\'épaule'], [/grossesse mal suivie/i, 'grossesse mal suivie'],
  [/artère un peu grosse dans le ventre/i, 'anévrisme de l\'aorte abdominale'], [/dénutrition/i, 'dénutrition'],
  [/hospitalis|réanimation/i, 'hospitalisation antérieure en réanimation'],
  [/oncle est mort subitement|père a fait un infarctus|père est mort d'une crise/i, 'ATCD familiaux de mort subite ou de coronaropathie précoce'],
];

const MEDICAMENTS = [
  [/kard[ée]gic|aspirine/i, 'Kardégic'], [/apixaban|eliquis/i, 'apixaban'], [/xarelto/i, 'rivaroxaban'], [/previscan/i, 'fluindione'],
  [/bisoprolol|bêtabloquant/i, 'bisoprolol'], [/amlodipine/i, 'amlodipine'], [/ramipril/i, 'ramipril'], [/coversyl/i, 'périndopril'],
  [/furos[ée]mide|lasilix/i, 'furosémide'], [/diurétique/i, 'diurétique'], [/statine|atorvastatine|pour le cholest/i, 'statine'],
  [/metformine/i, 'metformine'], [/diamicron/i, 'gliclazide'], [/lantus/i, 'insuline glargine'], [/novorapid/i, 'insuline asparte'],
  [/insuline(?!.*lantus)/i, 'insuline'], [/ventoline/i, 'salbutamol'], [/flixotide/i, 'fluticasone'], [/inhalateur/i, 'bronchodilatateurs inhalés'],
  [/oxyg[eè]ne/i, 'OLD'], [/d[ée]pakine/i, 'valproate'], [/keppra/i, 'lévétiracétam'], [/buccolam/i, 'midazolam buccal (en cas de crise)'],
  [/lexomil/i, 'bromazépam'], [/xanax/i, 'alprazolam'], [/zopiclone/i, 'zopiclone'], [/laroxyl/i, 'amitriptyline'],
  [/hydroxyzine/i, 'hydroxyzine'], [/pour dormir/i, 'hypnotique'], [/m[ée]thadone/i, 'méthadone'], [/morphine/i, 'morphiniques (patchs)'],
  [/l[ée]vothyrox/i, 'lévothyroxine'], [/xatral/i, 'alfuzosine'], [/donépézil/i, 'donépézil'], [/cortisone/i, 'corticothérapie au long cours'],
  [/amoxicilline/i, 'amoxicilline (en cours)'], [/pilule/i, 'contraception orale'], [/ibuprof/i, 'ibuprofène'], [/doliprane/i, 'paracétamol à la demande'],
  [/calcium/i, 'calcium'], [/vitamine d/i, 'vitamine D'], [/fer\b/i, 'fer'], [/malarone/i, 'atovaquone-proguanil (arrêté)'],
  [/stylo d'adr[ée]naline/i, 'stylo d\'adrénaline'], [/estomac/i, 'IPP à la demande'],
  [/(médicament|cachets?|comprimé).{0,25}tension/i, 'antihypertenseur (nom non connu)'], [/pour le c(œ|oe)ur/i, 'traitement cardiologique (nom non connu)'],
];

function traduire(texte, dico) {
  const res = [];
  for (const [re, nom] of dico) if (re.test(texte) && !res.includes(nom)) res.push(nom);
  // Insuline : le détail (glargine, asparte) remplace le terme général.
  if (res.some((x) => /insuline /.test(x))) return res.filter((x) => x !== 'insuline');
  if (res.includes('diabète insulinotraité')) return res.filter((x) => x !== 'diabète');
  return res;
}

// Antécédents chroniques cités dans le bilan de l'équipe (« insuffisante
// cardiaque », « diabétique »…) : ils figurent aussi dans la ligne ATCD.
const ATCD_BILAN = [
  [/insuffisante? cardiaque|insuffisance cardiaque/i, 'insuffisance cardiaque'], [/diabétique|diabète/i, 'diabète'],
  [/\bBPCO\b|insuffisance respiratoire chronique/i, 'BPCO'], [/asthmatique/i, 'asthme'], [/épileptique|épilepsie connue/i, 'épilepsie'],
  [/insuffisance rénale|dialys/i, 'insuffisance rénale chronique'], [/cirrho/i, 'cirrhose'], [/coronarien|stenté/i, 'coronaropathie'],
  [/drépanocyt/i, 'drépanocytose'], [/alzheimer|démence|troubles cognitifs/i, 'troubles neurocognitifs'],
];
// Traitements cités dans le bilan (« sous anticoagulant ») : repris dans la ligne Traitement.
const TTT_BILAN = [
  [/sous (anticoagulant|AVK|apixaban|Eliquis)/i, 'anticoagulant (apixaban)'], [/sous (rivaroxaban|Xarelto)/i, 'anticoagulant (rivaroxaban)'],
  [/sous (Préviscan|fluindione)/i, 'AVK (fluindione)'], [/sous (Kardégic|antiagrégant|aspirine)/i, 'antiagrégant (Kardégic)'],
  [/sous insuline|insulino(-dépendant|traité)|insuliné/i, 'insuline'], [/sous corticoïdes/i, 'corticothérapie'], [/sous bêtabloquant/i, 'bêtabloquant'],
  [/sous méthadone/i, 'méthadone'], [/sous (pilule|contraception orale)/i, 'contraception orale'], [/sous sulfamide/i, 'sulfamide hypoglycémiant'],
];
function completerTraitement(ttt, texte) {
  const vus = TTT_BILAN.filter(([re]) => re.test(texte)).map(([, nom]) => nom)
    .filter((nom) => !new RegExp(nom.split(' ')[0].slice(0, 6), 'i').test(ttt) && !(/^anticoagulant/.test(nom) && /apixaban|rivaroxaban|fluindione|AVK|anticoag/i.test(ttt)));
  if (!vus.length) return ttt;
  return /^aucun|^non connus/.test(ttt) ? vus.join(', ') : `${ttt}, ${vus.join(', ')}`;
}

function completerAtcd(atcd, texte) {
  const vus = ATCD_BILAN.filter(([re]) => re.test(texte)).map(([, nom]) => nom)
    .filter((nom) => !new RegExp(nom.split(' ')[0], 'i').test(atcd));
  if (!vus.length) return atcd;
  return /^aucun|^non connus/.test(atcd) ? vus.join(', ') : `${atcd}, ${vus.join(', ')}`;
}

/** Antécédents, traitement ou allergies, rédigés pour le bilan. */
function rediger(reponse, sorte) {
  const r = String(reponse || '').trim();
  if (!r || INCONNU.test(r)) return sorte === 'allergies' ? 'non connues' : 'non connus (pas d\'information fiable sur place)';
  if (RIEN.test(r) && !/(?:à part|sauf|mais|juste)/i.test(r)) return sorte === 'allergies' ? 'aucune connue' : 'aucun';
  const termes = traduire(r, sorte === 'traitement' ? MEDICAMENTS : PATHOLOGIES);
  if (sorte === 'allergies') {
    const m = r.replace(/^(oui,?\s*)/i, '').replace(/[.…]+$/, '');
    if (/pas à ma connaissance|^non|aucune|pas que je sache/i.test(m)) return 'aucune connue';
    return m.replace(/^(il|elle|je)\s+(est|suis|a|ai)\s+(une\s+)?allergi\w*\s*/i, '').replace(/^(une\s+)?allergi\w*\s*/i, '')
      .replace(/^(aux|au|à la|à l'|à)\s*/i, '').replace(/^./, (c) => c.toLowerCase());
  }
  if (termes.length) {
    const nuances = [];
    if (/oubli|ne prend pas|ne le prend plus|pas toujours|arrêté|ne se soignait pas|pas pris/i.test(r)) nuances.push('observance médiocre');
    if (/pilulier est vide|pris deux fois|tout son stylo|deux boîtes|j'en ai pris deux/i.test(r)) nuances.push('prise excessive possible');
    if (/dossier de liaison|DLU|fiche/i.test(r)) nuances.push('selon le DLU');
    return termes.join(', ') + (nuances.length ? ` (${nuances.join(', ')})` : '');
  }
  if (/plein de|beaucoup de/i.test(r)) return 'polymédication (ordonnance à récupérer)';
  if (/dossier de liaison/i.test(r)) return 'selon le dossier de liaison';
  return `selon l'entourage : ${r.replace(/^Oui,?\s*/i, '').replace(/[.…]+$/, '').toLowerCase()}`;
}

// ---- Constantes complétées ----

/** Générateur pseudo-aléatoire stable pour une même intervention. */
function generateur(graine) {
  let h = 2166136261;
  for (const c of String(graine)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Âge en années tiré du texte (« de 58 ans », « 10 mois », « nourrisson »). */
function ageAns(texte) {
  const m = String(texte).match(/(\d+)\s*(ans|mois|semaines|jours)/i);
  if (m) return /mois/i.test(m[2]) ? Number(m[1]) / 12 : /semaines|jours/i.test(m[2]) ? 0.05 : Number(m[1]);
  if (/nouveau-né/i.test(texte)) return 0;
  if (/nourrisson|bébé/i.test(texte)) return 0.5;
  if (/enfant|garçon|fillette|fille de/i.test(texte)) return 7;
  if (/âgée?|personne âgée/i.test(texte)) return 82;
  return 45;
}

/** Retire les tournures négatives (« pas de dyspnée », « sans déficit »). */
const sansNegations = (t) => String(t).replace(/\b(pas d[e']|sans|ni|aucune?|absence d[e'])\s*[^,.;]+/gi, ' ');

const entre = (r, a, b) => Math.round(a + r() * (b - a));
const virgule = (x) => x.toFixed(1).replace('.', ',');
const GLASGOW = {
  15: 'Y4 V5 M6', 14: 'Y4 V4 M6', 13: 'Y3 V4 M6', 12: 'Y3 V3 M6', 11: 'Y3 V3 M5', 10: 'Y2 V3 M5',
  9: 'Y2 V2 M5', 8: 'Y2 V2 M4', 7: 'Y1 V2 M4', 6: 'Y1 V1 M4', 5: 'Y1 V1 M3', 4: 'Y1 V1 M2', 3: 'Y1 V1 M1',
};

/**
 * Tableau clinique complet : les constantes du texte, complétées selon
 * l'âge et les signes décrits.
 */
function tableau(texte, { motif = '', grave = false, graine = '', reponse = () => '', ecg = null } = {}) {
  const r = generateur(`${graine}|${texte}`);
  const t = sansNegations(texte);
  const code = String(motif).split(' - ')[0];
  const age = ageAns(texte);
  const lus = Object.fromEntries(constantes(texte));
  const arret = /arrêt cardio|\bACR\b|en arrêt|asystolie|fibrillation ventriculaire|décédée?|décès|rigidité|mort/i.test(t) && !/reprise d'activité|RACS|récupér/i.test(t)
    || (/^ACR/.test(code) && !/reprise|RACS|récupér|respire/i.test(t));
  const signes = {
    detresseResp: /dyspn|polypn|détresse respi|tirage|sifflant|\bsibilant|cyanose|lutte|asthme|bronchospasme|encombr|crépitant|désaturation|œdème pulmonaire|OAP|dysphonie|stridor|œdème (de la luette|laryngé|de la glotte)|gêne respiratoire|respiration (bruyante|difficile|superficielle)|gasp/i.test(t) || /^RESP0[1346]/.test(code),
    tachycardie: /tachycard/i.test(t),
    bradycardie: /bradycard/i.test(t),
    coma: /inconscien|\bcoma\b|comateux|ne répond (pas|plus)|aréacti|réactivité nulle|ne se réveille pas|RACS|reprise d'activité cardiaque|récupéré après|après (\d+ )?chocs?/i.test(t),
    hypoglycemie: /hypoglyc/i.test(t) && !/resucré|après resucrage|corrigée|normalisée/i.test(t),
    choc: /choc|hypotension|marbr|hémorragi|exsangu|collapsus|pouls filant|imprenable/i.test(t),
    tachy: /tachycard|pâle|pâleur|sueurs|douleur intense|atroce|angoisse|panique|fièvre|hyperthermie|déshydrat|vomissements? (répétés|incoercibles)|agit/i.test(t),
    fievre: (/fièvre|fébri|hyperthermie/i.test(t) || /3[89],\d ?°C|40,\d ?°C/.test(texte)) && !/hypotherm/i.test(t),
    hypotherm: /hypotherm|gelé|glacée?|froid|frissons|grelott/i.test(t),
    douleur: /douleur|algie|mal |traumatisme|fracture|entorse|luxation|plaie|brûlure|morsure|piqûre|déformation|contusion|œdème|coincé|écrasement|colique|envenimation|lombalgie|amputation/i.test(t),
    douleurForte: /^(CARD01|DIG04|TRAU0[5689])/.test(code) || /douleur \w+ (intense|violente|atroce)|douleur (intense|atroce|importante|violente)|très mal|hurle|EVA [89]|insupportable|déformation|luxation|amputation|colique/i.test(t),
    confus: /confus|désorient|somnolen|obnubil|ralenti|agité|incohérent/i.test(t),
    deficit: /déficit|hémiparésie|hémiplégie|aphasie|paralysie faciale|dysarthrie/i.test(t),
    hta: /HTA|hypertendu/i.test(t),
    pale: /pâle|pâleur/i.test(t), sueurs: /sueurs|moite/i.test(t), cyanose: /cyanose|cyanosé|bleu/i.test(t), marbrures: /marbr/i.test(t),
    diabete: /diab/i.test(`${t} ${reponse('antecedents')} ${reponse('traitement')}`),
    ivresse: /ivresse|alcool|éthyl|saoul/i.test(t),
    // Pupilles : anisocorie, mydriase d'un côté.
    anisocorie: /anisocorie|mydriase (droite|gauche)|pupilles? asymétrique/i.test(t),
    mydriase: (String(texte).match(/mydriase (droite|gauche|bilatérale)/i) || [])[1] || null,
    // Saignement : HemoCue utile (ASSU, VLSM, SMUR).
    saignement: /hémorrag|saign|méléna|hématémèse|rectorragie|anémi|exsangu|ménorragie|métrorragie|plaie (profonde|artérielle)/i.test(t),
  };
  // Les valeurs données par la variante comptent aussi.
  const tas = lus.TA ? Number(lus.TA.split('/')[0]) : null;
  if (tas && tas < 95 && age >= 12) signes.choc = true;
  if (signes.detresseResp) signes.tachy = true;
  const feminin = /^(une |la )?(femme|fille|fillette|adolescente|jeune femme|dame|patiente|parturiente|grand-mère|mère|résidente|passagère|étudiante|nourrissonne|mme|madame|cycliste de \d+ ans, femme)/i.test(String(texte).trim());
  const nourrisson = age < 1.5;
  const enfant = age < 12;
  const vieux = age >= 70;
  const v = {};
  if (arret) {
    v.arret = true;
    for (const k of Object.keys(lus)) v[k] = lus[k];
    return { age, signes, v, enfant, nourrisson, feminin };
  }
  // Conscience
  v.Glasgow = lus.Glasgow || (signes.coma ? String(/RACS|reprise d'activité|chocs?\b/i.test(t) ? entre(r, 3, 5) : entre(r, 5, 8))
    : signes.confus ? String(signes.ivresse ? entre(r, 12, 14) : 14) : '15');
  // Ventilation
  const frBase = nourrisson ? [30, 40] : enfant ? [20, 26] : [14, 18];
  v.FR = lus.FR || String(signes.detresseResp ? entre(r, frBase[1] + 6, frBase[1] + 14) : entre(r, ...frBase));
  v.SpO2 = lus.SpO2 || `${signes.detresseResp ? entre(r, 88, 93) : vieux ? entre(r, 94, 97) : entre(r, 96, 99)} %`;
  // Circulation
  const fcBase = nourrisson ? [115, 145] : enfant ? [85, 110] : vieux ? [64, 84] : [66, 88];
  const ecgFa = ecg === 'fa';
  const ecgLent = ecg === 'bav';
  v.FC = lus.FC || String(ecgLent || signes.bradycardie ? entre(r, 34, 46) : ecgFa ? entre(r, 115, 140)
    : signes.tachycardie ? entre(r, nourrisson ? 180 : enfant ? 140 : 118, nourrisson ? 210 : enfant ? 165 : 145) : signes.choc ? entre(r, 115, 135)
    : signes.tachy || signes.fievre || signes.douleurForte ? entre(r, fcBase[1] + 8, fcBase[1] + 25) : entre(r, ...fcBase));
  if (!lus.TA) {
    if (nourrisson) v.TA = null;
    else if (signes.choc) v.TA = `${entre(r, 78, 92)}/${entre(r, 45, 58)}`;
    else if (enfant) v.TA = `${entre(r, 95, 110)}/${entre(r, 55, 68)}`;
    else if (signes.hta || vieux) v.TA = `${entre(r, 138, 162)}/${entre(r, 76, 92)}`;
    else v.TA = `${entre(r, 115, 138)}/${entre(r, 68, 84)}`;
  } else v.TA = lus.TA;
  v.TRC = signes.choc || signes.marbrures ? '> 3 s' : '< 3 s';
  // Température et glycémie
  const hypothermieFranche = /hypotherm/i.test(t) && !/légère/i.test(t);
  v['T°'] = lus['T°'] || `${virgule(signes.fievre ? 38.3 + r() * 1.1 : hypothermieFranche ? (/sévère|profonde/i.test(t) ? 28.5 + r() * 2.5 : 32.2 + r() * 2.4)
    : signes.hypotherm ? 35.2 + r() * 0.8 : 36.5 + r() * 0.7)} °C`;
  v.Glycémie = lus.Glycémie || `${(signes.hypoglycemie ? 0.25 + r() * 0.3 : signes.diabete ? 1.4 + r() * 0.6 : 0.9 + r() * 0.35).toFixed(2).replace('.', ',')} g/L`;
  // Douleur
  const sansDouleur = /^non\b/i.test(String(reponse('douleur') || '')) && !signes.douleurForte;
  v.EVA = lus.EVA || (signes.douleur && !sansDouleur ? `${signes.douleurForte ? entre(r, 7, 9) : entre(r, 3, 6)}/10` : null);
  if (Number(v.Glasgow) <= 10) v.EVA = null;
  v.lus = lus;
  // Perte de connaissance initiale : utile après une chute ou un malaise.
  const contextePc = /^(TRAU|AVP|CARD0[34]|NEUR|CIRC0[389]|TOX0[45])/.test(code) || /chute|tomb|malaise|perte de connaissance/i.test(t);
  // HemoCue (hémoglobine capillaire) : seulement si un saignement ou un choc le justifie.
  v.HemoCue = signes.saignement || signes.choc || /^(DIG03|OBS04|OBS05|TRAU08)/.test(code)
    ? `${virgule(signes.choc ? 7 + r() * 2.5 : (feminin ? 10.2 : 11) + r() * 2.5)} g/dL` : null;
  return { age, signes, v, enfant, nourrisson, ecg, contextePc, feminin };
}

// Signes de détresse cités dans le bilan : renfort médical justifié.
const SIGNES_VITAUX = [
  [/polytrau/i, 'polytraumatisme'], [/incarcér/i, 'victime incarcérée'], [/éjectée?/i, 'éjection'],
  [/haute cinétique/i, 'haute cinétique'], [/chute de (grande hauteur|[4-9]|\d{2})(,\d)? ?m|chute d'un toit/i, 'chute de grande hauteur'],
  [/purpur|taches? (violacées? )?qui ne s'effacent? pas/i, 'purpura'], [/hémorragie (massive|abondante|active)|exsangu|métrorragies [^.]*abondantes/i, 'hémorragie grave'],
  [/garrot/i, 'garrot posé'], [/plaie (pénétrante|thoracique|abdominale)|éviscération|arme (à feu|blanche)[^.]*(thorax|abdomen)/i, 'plaie pénétrante'],
  [/anaphyla|œdème de quincke|œdème (du visage|de la langue|des lèvres)[^.]*(dysphonie|dysphagie|voix|stridor)|stridor/i, 'œdème des voies aériennes'],
  [/obstruction (totale|complète)|arrêt respiratoire|pas de ventilation spontanée/i, 'obstruction des voies aériennes'],
  [/état de mal|crises? (subintrantes|répétées)|deuxième crise sans reprise|convulsion[^.]*plus de (5|10) min|sans reprise de conscience/i, 'crises convulsives répétées'],
  [/éclampsie|TA 1[89]\d\/1[12]\d[^.]*(crise|convuls)|(crise|convuls)[^.]*TA 1[89]\d\/1[12]\d/i, 'éclampsie'],
  [/accouchement (inopiné|imminent)|tête visible|procidence|nouveau-né|naissance/i, 'accouchement'], [/\b(2\d|3[0-3]) SA\b[^.]*contractions|contractions[^.]*\b(2\d|3[0-3]) SA\b|30 SA/i, 'menace d\'accouchement prématuré'],
  [/paraplégi|tétraplégi|anesthésie sous|respiration diaphragmatique/i, 'atteinte médullaire'],
  [/fracture ouverte|traumatisme du bassin|fracture[^.]*bassin/i, 'traumatisme grave (bassin, fracture ouverte)'],
  [/voix rauque|vibrisses|poils du nez|suie|inhalation de fumées|crachats noirâtres/i, 'brûlure des voies aériennes'],
  [/dissection|déchirante/i, 'suspicion de dissection aortique'], [/ischémie aiguë|pouls (pédieux )?absents?|pas de pouls pédieux/i, 'ischémie aiguë de membre'],
  [/kussmaul|acidocétose|cétonémie [3-9]/i, 'acidocétose'], [/raideur de nuque/i, 'syndrome méningé fébrile'],
  [/bav (complet|de haut degré)|BAV complet|torsade|tachycardie ventriculaire/i, 'trouble du rythme grave'],
  [/sédation|agitation (extrême|délirante)|menace au couteau|menaçant/i, 'agitation nécessitant une sédation'],
  [/haute tension|\b\d{3,} ?V\b|ESV/i, 'électrisation haute tension'], [/delirium/i, 'delirium tremens'], [/paludisme grave|ictère[^.]*confusion|confusion[^.]*ictère/i, 'paludisme grave'],
  [/thrombolyse|thrombectomie|NIHSS (1\d|[2-4]\d)/i, 'AVC en cours de thrombolyse'], [/hématome intracrânien|anisocorie/i, 'suspicion d\'hématome intracrânien'],
  [/hyperthermie (à )?4[01]|4[1-2](,\d)? ?°C|coup de chaleur/i, 'hyperthermie maligne'], [/hypothermie (à )?(2\d|3[01])\b|hypothermie sévère/i, 'hypothermie sévère'],
  [/bradycardie|FC [34]\d\b/i, 'bradycardie'], [/vérapamil|bêtabloquant|tricycl|digoxine|cardiotrope/i, 'intoxication aux cardiotropes'],
  [/asymétrie tensionnelle/i, 'asymétrie tensionnelle'], [/organophosph|myosis[^.]*sueurs|sueurs[^.]*myosis/i, 'syndrome cholinergique'],
  [/degré[^.]*\b(1[5-9]|[2-9]\d) ?%/i, 'brûlure étendue'], [/brûlures? (du|au) visage|brûlures? [^.]*\b(1[5-9]|[2-9]\d) ?%/i, 'brûlure étendue ou du visage'],
  [/délabr|amputation (de la main|du bras|de la jambe|du pied|de membre)/i, 'délabrement ou amputation de membre'],
  [/blast|ensevel|asphyxie/i, 'ensevelissement, asphyxie'], [/somnolen[^.]*(myosis|tramadol)|myosis[^.]*somnolen/i, 'intoxication aux opiacés'],
];

// Signes de gravité modérée : un infirmier (VLSM) suffit.
const SIGNES_MODERES = [
  [/œdème (extensif|remontant)|envenim/i, 'envenimation'], [/oropharynx|gêne à la déglutition/i, 'risque d\'œdème des voies aériennes'],
  [/anticoag[^.]*(traumatisme crânien|\bTC\b)|(traumatisme crânien|\bTC\b)[^.]*anticoag|(apixaban|rivaroxaban|AVK|Préviscan)[^.]*(TC|crânien)/i, 'TC sous anticoagulant'],
  [/plus de \d{2} piqûres|piqûres multiples/i, 'piqûres multiples'], [/gelure|épuisement[^.]*(neige|froid)/i, 'hypothermie, gelures'],
  [/phalloïd|incubation (de )?(\d{2}|[6-9]) ?h/i, 'intoxication aux champignons'], [/(chaudière|chauffage d'appoint|monoxyde|\bCO\b)[^.]*(céphal|nausée|vomi)|(céphal|nausée|vomi)[^.]*(chaudière|chauffage d'appoint|monoxyde)/i, 'intoxication au CO'],
  [/(acide|soude|chimique)[^.]*(visage|œil|oculaire)/i, 'brûlure chimique du visage'], [/hypoglycémie probable|propos incohérents/i, 'troubles de conscience'],
];

/**
 * Gravité d'après le tableau clinique (constantes et signes) : justifie la
 * demande de renfort. niveau 'vital' (SMUR), 'modere' (infirmier) ou null,
 * avec les raisons à citer dans le bilan (« Glasgow 7, SpO2 86 % »).
 */
function evaluerGravite(tab, texte = '') {
  const t = sansNegations(texte);
  const v = tab.v;
  const vital = [];
  const modere = [];
  if (v.arret) return { niveau: 'vital', raisons: ['arrêt cardio-respiratoire'] };
  const g = Number(v.Glasgow);
  const spo2 = parseInt(v.SpO2, 10);
  const fr = Number(v.FR);
  const fc = Number(v.FC);
  const tas = v.TA ? Number(String(v.TA).split('/')[0]) : null;
  const temp = parseFloat(String(v['T°']).replace(',', '.'));
  const gly = parseFloat(String(v.Glycémie).replace(',', '.'));
  const eva = parseInt(v.EVA, 10);
  const [frHaut, fcHaut, fcBas] = tab.nourrisson ? [60, 190, 90] : tab.enfant ? [40, 160, 60] : [30, 140, 40];
  if (g <= 8) vital.push(`Glasgow ${g}`); else if (g <= 13) modere.push(`Glasgow ${g}`);
  if (spo2 && spo2 <= 90) vital.push(`SpO2 ${spo2} %`); else if (spo2 && spo2 < 94) modere.push(`SpO2 ${spo2} %`);
  if (fr && (fr >= frHaut || (!tab.enfant && fr <= 8))) vital.push(`FR ${fr}/min`);
  else if (tab.signes.detresseResp) modere.push('détresse respiratoire');
  if (fc && (fc >= fcHaut + 10 || fc < fcBas)) vital.push(`FC ${fc}/min`);
  else if (fc && (fc >= (tab.nourrisson ? 180 : tab.enfant ? 140 : 120) || fc < fcBas + 10)) modere.push(`FC ${fc}/min`);
  if (tas && !tab.enfant && tas < 90) vital.push(`TA ${v.TA}`);
  else if (tas && !tab.enfant && tas < 100) modere.push(`TA ${v.TA}`);
  if (v.TRC === '> 3 s' && tab.signes.choc) vital.push('signes de choc');
  if (temp && temp < 32) vital.push(`T° ${v['T°']}`);
  else if (temp && (temp < 35 || temp >= 40)) modere.push(`T° ${v['T°']}`);
  const corrigee = /réveil complet|glycémie de contrôle|calme\b|corrigée|amélioration(?! partielle)/i.test(texte) && g >= 14;
  if (gly && gly < 0.6 && !corrigee) (g <= 12 ? vital : modere).push(`glycémie ${v.Glycémie}`);
  else if (gly && gly >= 3.5) modere.push(`glycémie ${v.Glycémie}`);
  if (eva >= 7) modere.push(`EVA ${eva}/10`);
  if (/reprise d'activité|RACS|récupéré après/i.test(t)) vital.push('ACR récupéré');
  const brulure = String(texte).match(/brûl[^.]*?(\d{2}) ?%/i);
  if (brulure && Number(brulure[1]) >= (tab.enfant ? 10 : 20)) vital.push(`brûlures ${brulure[1]} %`);
  for (const [re, libelle] of SIGNES_VITAUX) if (re.test(texte)) vital.push(libelle);
  for (const [re, libelle] of SIGNES_MODERES) if (re.test(texte)) modere.push(libelle);
  if (tab.signes.detresseResp && spo2 && spo2 < 92) vital.push('détresse respiratoire');
  if (tas && tab.enfant && tas < 80) vital.push(`TA ${v.TA}`);
  const hbco = String(texte).match(/HbCO (\d+)/);
  if (hbco && Number(hbco[1]) >= 20) vital.push(`HbCO ${hbco[1]} %`);
  if (tab.signes.deficit) modere.push('déficit neurologique');
  if (/convuls/i.test(t) && !vital.length && !/résolutive|réveil complet|examen normal/i.test(texte)) modere.push('crise convulsive');
  if (tab.signes.douleur && /thoraci|constrictive|rétrosternale/i.test(t) && !/pariétale|reprodu/i.test(t)) modere.push('douleur thoracique');
  if (tab.signes.saignement && !vital.length) modere.push('saignement');
  const uniques = (l) => [...new Set(l)];
  if (vital.length) return { niveau: 'vital', raisons: uniques(vital) };
  if (modere.length) return { niveau: 'modere', raisons: uniques(modere) };
  return { niveau: null, raisons: [] };
}

/** Gravité d'une victime à partir du bilan de la variante (même graine que le bilan). */
function gravite({ texte, motif = '', graine = '', reponse = () => '', ecg = null }) {
  return evaluerGravite(tableau(texte, { motif, grave: true, graine, reponse, ecg }), texte);
}

/** Ligne de demande de renfort, avec ce qui la justifie. */
function ligneRenfort(tab, texte, quoi = 'médical') {
  const { raisons } = evaluerGravite(tab, texte);
  const pourquoi = raisons.length ? ` (${raisons.slice(0, 4).join(', ')})` : '';
  return `Victime en détresse${pourquoi} : demande de renfort ${quoi}.`;
}

/** Phrases du bilan rangées : circonstances, examen, gestes, décision. */
function ranger(texte, { medical = false, sansSmur = false } = {}) {
  const res = { circonstances: '', examen: [], gestes: [], decision: [] };
  const ps = phrases(texte);
  ps.forEach((p0, i) => {
    const p = medical || sansSmur ? sansDemandeSmur(p0).replace(/transport médicalisé/gi, (m) => (medical ? m : 'Transport')) : p0;
    if (!p) return;
    if (i === 0) {
      // Les constantes de la première phrase vont dans les paramètres.
      const cs = clauses(p).filter((c) => !CONSTANTE_CLAUSE.test(c));
      res.circonstances = `${majuscule(cs.join(', '))}.`;
      return;
    }
    if (DECISION.test(p)) { res.decision.push(p); return; }
    // Une phrase peut mêler gestes et constantes : on la coupe.
    const cs = clauses(p);
    const gestes = cs.filter((c) => GESTE.test(c));
    const estDecision = (c) => DECISION.test(c) || DEMANDE_SMUR.test(c);
    const decision = cs.filter((c) => !GESTE.test(c) && estDecision(c));
    // Une étiquette restée seule (« ECG : » dont le résultat est parti ailleurs) est retirée.
    const reste = cs.filter((c) => !GESTE.test(c) && !estDecision(c) && !CONSTANTE_CLAUSE.test(c) && !/:\s*$/.test(c.trim())
      // Le résultat de l'ECG a sa propre ligne (lu par le SMUR, ou à lire par le régulateur).
      && !/^ECG\b/i.test(c.trim()));
    if (gestes.length) res.gestes.push(...gestes.map(majuscule));
    if (decision.length) res.decision.push(`${majuscule(decision.join(', '))}.`);
    if (reste.length) res.examen.push(`${majuscule(reste.join(', '))}.`);
  });
  return res;
}

// Ce que la victime ressent ou ce que l'équipe voit (plaintes, signes), et
// les lésions : chacun sa ligne dans le bilan, pour qu'aucun ne manque.
const LESION = /plaie|déformation|hématome|brûlure|brûlée?s?\b|contusion|ecchymose|dermabrasion|morsure|piqûre|amputation|écrasement|cloques?|érythème|taches|purpur|marbr|œdème|gonfl|fracture ouverte|saign|hémorragi|sillon|gelure|lésion|bosse|écorchure|coupure|entaille|abrasion|corps étranger|dard|ecchymotique|délabr|arrachement|pétéchies|urticaire|plaques/i;
const PLAINTE = /déficit|aphasie|hémipl|paralys|asymétrie|dysarthr|douleur|douloureu|dyspn|essouffl|céphal|mal (à|au|aux) |nausée|vomi|vertige|palpitation|malaise|toux|tousse|prurit|démange|fièvre|frisson|diarrh|crampe|fourmill|paresthés|engourd|gêne|oppression|brûlures? (urinaires|mictionnelles)|angoiss|faiblesse|asthénie|fatigue|refus (du biberon|de s'alimenter)|alimentation|photophobie|raideur|sueurs|trouble|vision|cécité|acouphène|hallucination|tremblement|agitation|confusion|somnolen|hypotonie|pleur|hoquet|épistaxis|métrorragie|contractions|perte des eaux|impotence|boiterie|cervicalgie|lombalgie|dorsalgie|syncope|lipothymie|anxiété|hématurie|rétention|ne peut (plus )?(marcher|se lever|bouger)|dysphagie|dysphonie|voix (modifiée|rauque)|déglutition|ictère|myosis|mydriase|hypersialorrhée|bave|larmoiement|irritation/i;
const IDENTITE = /^(homme|femme|enfant|nourrisson|bébé|adolescente?|garçon|fillette|fille|jeune|patiente?|personne|monsieur|madame|dame|résidente?|couple|famille|nouveau-né|étudiante?|ouvrier|cycliste|motard|piéton|conducteur|passagère?|joueur|randonneur|sportif|militaire|agriculteur|retraitée?)\b/i;

function plaintesEtLesions(texte, rangé, tab, reponse) {
  const premieres = clauses(rangé.circonstances.replace(/\.$/, '')).filter(Boolean);
  const examen = rangé.examen.flatMap((p) => clauses(p.replace(/\.$/, ''))).filter((c) => c.length > 3);
  const circonstances = [];
  const plaintes = [];
  const lesions = [];
  const signes = [];
  const NON_PLAINTE = /manipulation|PGHM|hélico|pronostic|bascule|114|renfort|relais|transfert|analgésie|suspicion|consigne|propos|VSAV|intubation|intubée?|écoute|rappel du cadre|appel clos|couverture|immobilisée?|attelle|consultation|conseil|surveillance|transport|retour|laissée?|refus|décharge|probable|constantes? normales?|stable|calmée?|accompagnée?|perfusion|sous O2|voie veineuse|réassur|alcoolisation|ivre|^vsav|^suite/i;
  const ORIENTATION = /^(urgences?|gendarmerie|police|SMUR|CHU|CH\b|transport|hospitalisation|évacuation|orientation|vers |direction|médecin|SOS|demande|avis|laissée? sur place|maternité|pédiatrie|service|bilan|déchoc|USIC|UNV|réa)/i;
  const ranger1 = (c, i, source) => {
    const net = c.replace(/^(sur place|à l'arrivée)\s*:?\s*/i, '').replace(/\s*:\s*(Glasgow|SpO2|FC|FR|TA|glyc|T°|EVA)\b.*$/i, '').trim();
    if (!net || CONSTANTE_CLAUSE.test(net) || DEMANDE_SMUR.test(net) || ORIENTATION.test(net)) return;
    if (/^(RCP|pas de geste|massage|DAE|réanimation|en PLS|PLS)\b/i.test(net)) return;
    const negatif = /^(pas d[e']|sans|aucune?|ni)\b/i.test(net);
    if (source === 'circ' && i === 0 && IDENTITE.test(net)) { circonstances.push(net); return; }
    if (!negatif && LESION.test(net) && !/brûlures? (urinaires|mictionnelles|d'estomac)/i.test(net) && !DIAGNOSTIC.test(net)) { lesions.push(net); return; }
    if (NON_PLAINTE.test(net)) return;
    if (!negatif && PLAINTE.test(net) && (!DIAGNOSTIC.test(net) || /douleur|dyspn|céphal|vomi/i.test(net))) { plaintes.push(net); return; }
    if (negatif) { if (source === 'examen' && /plaie|lésion|saign|déformation|trauma/i.test(net)) lesions.push(net); return; }
    if (source === 'circ') { circonstances.push(net); return; }
    if (/inconscient|respire|pouls|conscient|orienté|ventil/i.test(net) || DIAGNOSTIC.test(net)) return;
    signes.push(net);
  };
  premieres.forEach((c, i) => ranger1(c, i, 'circ'));
  examen.forEach((c, i) => ranger1(c, i, 'examen'));
  if (!plaintes.length) {
    const dl = String(reponse('douleur') || '');
    const ou = String(reponse('douleur_ou') || '').replace(/^(oui,?\s*)/i, '').replace(/[.!…]+$/, '').trim();
    if (/^oui/i.test(dl) && ou && !/sais pas|partout$|pas mal|endroit précis|^non\b/i.test(ou)) {
      const lieu = `${ou.charAt(0).toLowerCase()}${ou.slice(1)}`.replace(/^les /, 'aux ').replace(/^le /, 'au ').replace(/^(la |l')/, 'à $1');
      plaintes.push(`douleur ${lieu}`);
    }
  }
  if (!plaintes.length) plaintes.push(tab.v.arret ? 'sans objet (arrêt cardio-respiratoire)' : Number(tab.v.Glasgow) <= 10 ? 'non évaluables (troubles de la conscience)' : 'aucune plainte exprimée');
  plaintes.push(...signes);
  return { circonstances, plaintes, lesions };
}

/** Ligne « Conscience » du bilan. */
function ligneConscience(tab, reponse) {
  if (tab.v.arret) return 'Aucune réaction à la stimulation.';
  const g = Number(tab.v.Glasgow) || 15;
  const morceaux = [`Glasgow ${g}${GLASGOW[g] ? ` (${GLASGOW[g]})` : ''}`];
  const e = tab.feminin ? 'e' : '';
  if (tab.nourrisson) morceaux.push(g >= 14 ? `réacti${tab.feminin ? 've' : 'f'}, tonique, cri vigoureux` : `hypotonique, peu réacti${tab.feminin ? 've' : 'f'}`);
  else if (g === 15) morceaux.push(`orienté${e} dans le temps et l'espace`);
  else if (g <= 8) morceaux.push('inconscient' + e + ', ne répond pas aux ordres simples, réaction à la douleur seulement');
  else if (g <= 12) morceaux.push(`obnubilé${e}, réponses inadaptées`);
  else morceaux.push(tab.signes.confus ? `désorienté${e}` : `ralenti${e}`);
  const pc = String(reponse('pc') || 'non');
  if (g <= 8) morceaux.push('pas de reprise de conscience depuis la découverte');
  else if (/non\b|pas perdu/i.test(pc)) morceaux.push('pas de perte de connaissance initiale');
  else if (/oui|quelques secondes|secondes|minute/i.test(pc)) morceaux.push('perte de connaissance initiale brève');
  const s = tab.signes;
  if (s.mydriase && /bilat/i.test(s.mydriase)) morceaux.push('mydriase bilatérale aréactive');
  else if (s.anisocorie) morceaux.push(`anisocorie, mydriase ${s.mydriase ? s.mydriase.toLowerCase() : 'droite'} aréactive, pupille ${s.mydriase && /gauche/i.test(s.mydriase) ? 'droite' : 'gauche'} réactive`);
  else morceaux.push(g <= 8 ? 'pupilles symétriques, peu réactives' : 'pupilles symétriques et réactives');
  if (!tab.nourrisson) morceaux.push(s.deficit ? 'déficit moteur' : 'pas de déficit moteur');
  return `${morceaux.join(', ')}.`;
}

function ligneVentilation(tab) {
  if (tab.v.arret) return 'Absente.';
  const s = tab.signes;
  const libFr = `FR ${tab.v.FR}/min`;
  const libSpo2 = `SpO2 ${tab.v.SpO2} en air ambiant`;
  const spo2 = parseInt(tab.v.SpO2, 10);
  const fr = Number(tab.v.FR);
  const rapide = tab.nourrisson ? fr >= 50 : tab.enfant ? fr >= 30 : fr >= 25;
  const lente = !tab.enfant && fr && fr <= 10;
  const qualite = s.detresseResp ? (lente ? 'bradypnée, ventilation superficielle et irrégulière' : 'polypnée avec signes de lutte (tirage, battement des ailes du nez)')
    : lente || Number(tab.v.Glasgow) <= 8 ? 'ventilation lente et superficielle, ronflement'
      : spo2 && spo2 < 92 ? 'ventilation superficielle, peu efficace'
        : rapide ? 'polypnée sans signe de lutte' : 'ventilation ample et régulière, pas de signe de lutte';
  return `${libFr}, ${libSpo2}, ${qualite}${s.cyanose ? ', cyanose' : ''}.`;
}

function ligneCirculation(tab) {
  if (tab.v.arret) return 'Pas de pouls carotidien.';
  const s = tab.signes;
  const morceaux = [`FC ${tab.v.FC}/min, pouls radial ${s.choc ? 'filant' : 'bien frappé'}${tab.v.FC && /^(fa)$/.test(tab.ecg || '') ? ' et irrégulier' : ''}`];
  morceaux.push(tab.v.TA ? `TA ${tab.v.TA} au bras gauche` : 'TA non prise (brassard inadapté)');
  morceaux.push(`TRC ${tab.v.TRC}`);
  const temp = parseFloat(String(tab.v['T°'] || '').replace(',', '.'));
  const froide = temp && temp < 35;
  const chaude = temp && temp >= 39.5;
  const peau = [s.pale || froide ? 'pâle' : null, froide ? 'froide' : chaude ? 'chaude' : null, s.sueurs ? 'moite' : null, s.marbrures ? 'marbrures des genoux' : null].filter(Boolean);
  morceaux.push(peau.length ? `peau ${peau.join(', ')}` : 'peau normalement colorée, chaude et sèche');
  return `${morceaux.join(', ')}.`;
}

/** Gestes de secourisme déduits du bilan quand la variante n'en cite pas. */
// Signes de mort évidente : rigidité, lividités, décès ancien, décapitation…
const MORT_EVIDENTE = /rigidit|lividit|décès (estimé|ancien|depuis)|décédée? depuis|retrouvée? décédée?|putréfaction|pas de geste de réanimation|constat de décès/i;

function gestesDeduits(tab, texte, motif) {
  const t = sansNegations(texte);
  const code = String(motif).split(' - ')[0];
  const g = [];
  if (tab.v.arret && MORT_EVIDENTE.test(texte)) return ['aucun geste de réanimation (signes de mort évidente)'];
  if (tab.v.arret && /RCP (arrêtée|interrompue)|arrêt de la réanimation/i.test(texte)) return ['réanimation arrêtée'];
  if (tab.v.arret) return ['RCP en cours', 'DAE posé', 'insufflations au BAVU avec O2'];
  if (/reprise d'activité|RACS|récupér/i.test(texte) && Number(tab.v.Glasgow) <= 8) g.push('PLS, O2 au masque haute concentration, DAE laissé en place');
  else if (Number(tab.v.Glasgow) <= 8 && !tab.signes.hypoglycemie) g.push('PLS, aspiration si besoin, O2 au masque haute concentration');
  if (/rachis|nuque|dos|chute de (\d+|grande)|> 3 m|cinétique/i.test(t) && /^(TRAU0[2-6]|AVP|CIRC09)/.test(code)) g.push('collier cervical, matelas immobilisateur à dépression');
  else if (/déformation|fracture|entorse|luxation|poignet|cheville|épaule|jambe|bras/i.test(t) && /^(TRAU|AVP|CIRC09|CIRC08)/.test(code)) g.push('immobilisation du membre (attelle)');
  if (/plaie|saign|coupure|entaille/i.test(t)) g.push('pansement compressif');
  if (/brûl/i.test(t)) g.push('refroidissement à l\'eau tempérée, emballage');
  if (/hypotherm|froid|glacée?|grelott/i.test(t)) g.push('déshabillage des vêtements mouillés, couverture de survie');
  const spo2 = parseInt(tab.v.SpO2, 10);
  if (spo2 && spo2 < 94 && !g.some((x) => /O2/.test(x))) g.push('O2 au masque haute concentration 9 L/min');
  if (tab.signes.hypoglycemie || /hypoglyc/i.test(t)) {
    if (Number(tab.v.Glasgow) <= 12 || /impossible de (le |la )?resucrer|ne peut pas avaler/i.test(texte)) g.push('PLS, pas de resucrage per os (troubles de la conscience)');
    else if (!/resucr/i.test(texte)) g.push('resucrage per os');
  }
  if (!g.length) g.push('installation en position de confort, couverture, surveillance');
  return g;
}

/** Ligne des constantes, pour la deuxième série (VLSM) ou le SMUR. */
function serie(tab, decalage = 0) {
  if (tab.v.arret) return null;
  const n = (x, d) => (x ? String(Number(x) + d) : x);
  const ta = tab.v.TA ? tab.v.TA.split('/').map((x, i) => Number(x) + (i ? -decalage : -2 * decalage)).join('/') : null;
  return [`FC ${n(tab.v.FC, -2 * decalage)}`, ta ? `TA ${ta}` : null, `FR ${n(tab.v.FR, -decalage)}`, `SpO2 ${tab.v.SpO2}`,
    tab.v.EVA ? `EVA ${Math.max(1, parseInt(tab.v.EVA, 10) - 2 * decalage)}/10` : null].filter(Boolean).join(', ');
}

const TRACES = {
  st_ant: 'sus-décalage du segment ST en antérieur avec miroir inférieur',
  st_inf: 'sus-décalage du segment ST en inférieur avec miroir antérieur',
  bav: 'bloc auriculo-ventriculaire complet, échappement ventriculaire lent',
  fa: 'fibrillation atriale rapide, QRS fins',
  tv: 'tachycardie à QRS larges',
  normal: 'rythme sinusal, QRS fins, pas de trouble de la repolarisation',
};

/** Examen par appareil du médecin. */
function examenMedical(tab, texte, motif, ecg) {
  const t = sansNegations(texte);
  const code = String(motif).split(' - ')[0];
  const s = tab.signes;
  const lignes = [];
  if (tab.v.arret) return lignes;
  const deficit = clauses(phrases(texte).join(' ')).filter((c) => /déficit|hémipar|hémipl|aphasie|paralysie faciale|dysarthrie/i.test(c) && !/^(pas|sans)/i.test(c));
  lignes.push(`Neurologique : Glasgow ${tab.v.Glasgow}${GLASGOW[Number(tab.v.Glasgow)] ? ` (${GLASGOW[Number(tab.v.Glasgow)]})` : ''}, ${s.deficit && deficit.length ? deficit.join(', ').replace(/\.$/, '') : 'pas de déficit sensitivo-moteur'}, ${/^NEUR05|méning|raideur/i.test(code + t) ? 'raideur méningée à rechercher' : 'pas de syndrome méningé'}, ${s.mydriase && /bilat/i.test(s.mydriase) ? 'mydriase bilatérale aréactive' : s.anisocorie ? `anisocorie, mydriase ${s.mydriase ? s.mydriase.toLowerCase() : 'droite'} aréactive` : `pupilles symétriques${Number(tab.v.Glasgow) <= 8 ? ', peu réactives' : ' et réactives'}`}.`);
  lignes.push(`Cardio-vasculaire : ${ecg === 'fa' ? 'bruits du cœur irréguliers' : 'bruits du cœur réguliers'}, pas de souffle, pouls périphériques ${s.choc ? 'faiblement perçus' : 'perçus et symétriques'}, ${s.marbrures ? 'marbrures' : 'pas de marbrures'}, ${/œdème des membres|œdèmes? des jambes|mollet/i.test(t) ? 'œdème du membre inférieur' : 'pas d\'œdème des membres inférieurs'}.`);
  const auscult = /bronchiolite/i.test(t) ? 'sibilants et crépitants fins diffus, encombrement'
    : /\bsibil|sifflant|asthme|bronchospasme/i.test(t) || code === 'RESP03' ? 'sibilants diffus bilatéraux'
    : /crépitant|OAP|œdème pulmonaire/i.test(t) || code === 'CARD07' ? 'crépitants des deux bases'
      : /encombr|BPCO/i.test(t) || code === 'RESP04' ? 'ronchi diffus, expiration prolongée'
        : /pneumo|toux, fièvre/i.test(t) || code === 'RESP07' ? 'foyer de crépitants en base droite'
          : 'murmure vésiculaire symétrique, pas de bruit surajouté';
  lignes.push(`Respiratoire : FR ${tab.v.FR}/min, SpO2 ${tab.v.SpO2} en air ambiant, ${auscult}.`);
  const abdo = /ventre dur|défense|contracture/i.test(t) ? 'défense abdominale'
    : /^DIG|abdomin|ventre|épigastr|fosse iliaque/i.test(code + t) ? 'abdomen sensible à la palpation, sans défense'
      : 'abdomen souple, dépressible, indolore';
  lignes.push(`Abdomen : ${abdo}.`);
  lignes.push(`ECG 12 dérivations : ${ecg ? TRACES[ecg] || 'tracé à interpréter' : /sus-décalage/i.test(texte) ? texte.match(/sus-décalage[^.,]*/i)[0] : `rythme sinusal à ${tab.v.FC}/min, QRS fins, pas de trouble de la repolarisation`}.`);
  return lignes;
}

/** Tracé ECG d'après le bilan de la variante ('normal' sans anomalie décrite). */
function ecgDeduit(texte) {
  const b = String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/sus-decalage|st\+|sca st|stemi/.test(b) && !/sans sus-decalage|pas de sus/.test(b)) return /inferieur/.test(b) ? 'st_inf' : 'st_ant';
  if (/tachycardie ventriculaire|\btv\b/.test(b)) return 'tv';
  if (/\bbav\b|bloc auriculo/.test(b)) return 'bav';
  if (/fibrillation (atriale|auriculaire)|acfa|\bfa\b/.test(b)) return 'fa';
  return 'normal';
}

/**
 * @param {object} o
 * @param {string} o.texte     bilan de la variante (style médical)
 * @param {string} o.niveau    'secouriste' | 'infirmier' | 'medical'
 * @param {boolean} o.grave
 * @param {string} o.motif     motif attendu de la variante
 * @param {string} o.hypothese titre de la variante
 * @param {(q: string) => string} o.reponse réponse de l'appelant à une question
 * @param {boolean} [o.sansSmur] pas de SMUR à demander (VLSM ou VSAV seul suffit)
 * @param {string} [o.graine]  identifiant de l'intervention (constantes stables)
 * @param {string} [o.ecg]     tracé télétransmis de la variante, s'il y en a un
 */
function composerBilan({ texte, niveau, grave, motif, hypothese, reponse = () => '', sansSmur = false, graine = '', ecg = null, type = null }) {
  const medical = niveau === 'medical';
  const tab = tableau(texte, { motif, grave, graine, reponse, ecg });
  const rangé = ranger(texte, { medical, sansSmur: sansSmur || medical });
  const atcd = completerAtcd(rediger(reponse('antecedents'), 'antecedents'), texte);
  const ttt = completerTraitement(rediger(reponse('traitement'), 'traitement'), texte);
  const allergies = rediger(reponse('allergies'), 'allergies');
  const anticoag = /apixaban|rivaroxaban|fluindione|Kardégic|anticoagulant|antiagrégant/.test(ttt);
  const temperature = tab.v['T°'] ? `T° ${tab.v['T°']}` : null;
  const glycemie = tab.v.Glycémie ? `glycémie capillaire ${tab.v.Glycémie}` : null;
  const eva = tab.v.EVA ? `EVA ${tab.v.EVA}` : tab.v.arret ? null : Number(tab.v.Glasgow) <= 10 ? 'douleur non évaluable' : 'pas de douleur exprimée';
  const pl = plaintesEtLesions(texte, rangé, tab, reponse);
  const lignePlaintes = `Plaintes / signes : ${majuscule([...new Set(pl.plaintes.map(minuscule))].join(', '))}.`;
  const ligneLesions = `Lésions : ${pl.lesions.length ? majuscule([...new Set(pl.lesions.map(minuscule))].join(', ')) : 'pas de lésion visible'}.`;
  // HemoCue : les ambulanciers (ASSU), l'infirmier et le SMUR en ont un, pas le VSAV.
  const hemocue = tab.v.HemoCue && type !== 'VSAV' && (niveau !== 'secouriste' || type === 'ASSU') ? `HemoCue ${tab.v.HemoCue}` : null;
  // ECG : toujours pour le SMUR (lu par le médecin) et pour la VLSM (télétransmis, lu par le régulateur).
  const traceEcg = ecg || ecgDeduit(texte);

  if (niveau === 'secouriste') {
    // Ce que voit l'équipe : les faits, sans diagnostic.
    const tout = pl.circonstances;
    const vu0 = tout.filter((c) => !DIAGNOSTIC.test(c));
    const vu = vu0.length ? vu0 : tout.slice(0, 1);
    // « Fille sur place », « épouse présente » : c'est le contexte, pas une lésion.
    const ENTOURAGE = /\b(fille|fils|famille|[ée]pou(?:x|se)|mari|voisine?|t[ée]moins?|proches?|aidante?)\b.*\b(sur place|pr[ée]sente?s?)\b/i;
    vu.push(...pl.lesions.filter((c) => ENTOURAGE.test(c)).map(minuscule));
    pl.lesions = pl.lesions.filter((c) => !ENTOURAGE.test(c));
    const gestes = [...rangé.gestes.filter((g) => !DIAGNOSTIC.test(g)), ...gestesDeduits(tab, texte, motif)];
    return [
      'BILAN SECOURISTE',
      vu.length ? `Circonstances : ${vu.join(', ').replace(/\.$/, '')}.` : null,
      `Conscience : ${ligneConscience(tab, reponse)}`,
      `Ventilation : ${ligneVentilation(tab)}`,
      `Circulation : ${ligneCirculation(tab)}`,
      tab.v.arret ? null : `Autres : ${[temperature, glycemie, eva, hemocue].filter(Boolean).join(', ')}.`,
      lignePlaintes,
      `Lésions : ${pl.lesions.length ? majuscule([...new Set(pl.lesions.map(minuscule))].join(', ')) : 'pas de lésion visible'}.`,
      `ATCD : ${atcd}. Traitement : ${ttt}. Allergies : ${allergies}.`,
      `Gestes : ${[...new Set(gestes.map((g) => minuscule(g.replace(/\.$/, ''))))].join(', ')}.`,
      grave && !sansSmur ? ligneRenfort(tab, texte) : 'Demande d\'avis pour l\'orientation.',
    ].filter(Boolean).join('\n');
  }

  const lignes = [
    medical ? 'BILAN MÉDICAL (SMUR)' : 'BILAN INFIRMIER (ISP)',
    `ATCD : ${atcd}. Traitement : ${ttt}${anticoag ? ' — sous antithrombotique' : ''}. Allergies : ${allergies}.`,
    `Histoire : ${rangé.circonstances}`,
    lignePlaintes,
    ligneLesions,
  ];
  if (rangé.examen.length) lignes.push(`Constatations : ${rangé.examen.join(' ')}`);
  if (tab.v.arret) {
    const cs = constantes(texte).map(([n, x]) => `${n} ${x}`).join(', ');
    lignes.push(`Paramètres : arrêt cardio-respiratoire${cs ? ` — ${cs}` : ''}.`);
    const choquable = /\bFV\b|fibrillation ventriculaire|choc délivré|chocs délivrés|\d+ chocs?\b|rythme choquable/i.test(texte) && !/non choquable|sans choc|aucun choc/i.test(texte);
    const rythme = choquable ? 'fibrillation ventriculaire'
      : /asystolie/i.test(texte) || tab.enfant || /noyade|pendaison|asphyxi|fausse route/i.test(texte) ? 'asystolie'
        : 'rythme non choquable au DAE';
    lignes.push(MORT_EVIDENTE.test(texte)
      ? 'Examen : pas de ventilation, pas de pouls carotidien, mydriase bilatérale aréactive, signes de mort évidente (rigidité, lividités). Pas de réanimation entreprise.'
      : `Examen : pas de ventilation, pas de pouls carotidien, mydriase bilatérale aréactive. Rythme initial : ${rythme}. No-flow et low-flow à préciser.`);
  } else if (medical) {
    lignes.push(...examenMedical(tab, texte, motif, traceEcg));
    lignes.push(`Paramètres : ${[serie(tab), temperature, glycemie, hemocue].filter(Boolean).join(', ')}.`);
  } else {
    lignes.push(`Conscience : ${ligneConscience(tab, reponse)}`);
    lignes.push(`Ventilation : ${ligneVentilation(tab)}`);
    lignes.push(`Circulation : ${ligneCirculation(tab)}`);
    lignes.push(`Autres : ${[temperature, glycemie, eva, hemocue].filter(Boolean).join(', ')}.`);
    lignes.push(`Scope : ${traceEcg === 'fa' ? 'rythme irrégulier rapide' : traceEcg === 'bav' ? 'bradycardie régulière' : /^tv$/.test(traceEcg) ? 'tachycardie régulière à QRS larges' : 'rythme régulier'}.`);
    lignes.push('ECG 12 dérivations : réalisé et télétransmis au CRRA, à interpréter par le médecin régulateur.');
    lignes.push(`Réévaluation à 10 min : ${serie(tab, grave ? 0 : 1)}.`);
  }
  if (medical) {
    lignes.push(`Hypothèse diagnostique : ${hypothese}.`);
    const gestes = rangé.gestes.length ? ` Déjà réalisé : ${rangé.gestes.map(minuscule).join(', ')}.` : '';
    const pec = tab.v.arret ? therapeutique(/^ACR05/.test(motif) ? 'ACR05' : 'ACR')
      : grave ? therapeutique(motif, hypothese) : priseEnChargeLegere(motif);
    lignes.push(`Thérapeutique : ${tab.enfant && tab.v.arret ? pec.replace('adrénaline 1 mg', 'adrénaline 0,01 mg/kg') : pec}${gestes}`);
    lignes.push(`Décision : ${rangé.decision.join(' ') || (grave ? 'Transport médicalisé, accord du régulateur pour l\'établissement receveur.' : 'Demande d\'orientation.')}`);
  } else {
    const soins = [];
    if (tab.v.arret) soins.push('RCP en cours', 'DAE : analyses répétées', tab.enfant ? 'voie intra-osseuse' : 'VVP 18 G, NaCl 0,9 %', tab.enfant ? 'adrénaline 0,01 mg/kg sur protocole' : 'adrénaline 1 mg IV sur protocole');
    else if (tab.signes.choc) soins.push('2 VVP 16 G', 'remplissage NaCl 0,9 % 500 mL sur protocole');
    else if (grave) soins.push('VVP 18 G au pli du coude, NaCl 0,9 % garde-veine');
    const spo2 = parseInt(tab.v.SpO2, 10);
    if (spo2 && spo2 < 94) soins.push('O2 titré pour SpO2 ≥ 94 %');
    const eva2 = parseInt(tab.v.EVA, 10);
    if (eva2 >= 6 && Number(tab.v.Glasgow) >= 14) soins.push('antalgie sur protocole infirmier (paracétamol 1 g IV, morphine titrée 2 mg/5 min)');
    else if (eva2 >= 6) soins.push('paracétamol 1 g IV (pas de morphine : troubles de la conscience)');
    else if (eva2) soins.push('paracétamol 1 g per os sur protocole');
    soins.push(...rangé.gestes.map((g) => minuscule(g.replace(/\.$/, ''))));
    if (!soins.length) soins.push('surveillance, pas de geste invasif');
    lignes.push(`Soins réalisés : ${[...new Set(soins)].join(', ')}.`);
    lignes.push(rangé.decision.join(' ') || (grave && !sansSmur ? ligneRenfort(tab, texte, 'SMUR') : 'Demande d\'orientation.'));
  }
  return lignes.join('\n');
}

/**
 * Bilan flash des secouristes (demande de renfort) : court mais structuré,
 * avec les constantes de la première série (les mêmes que celles du bilan
 * complet qui suivra : même graine).
 * @param {object} o
 * @param {string} o.flash  texte flash de la variante
 * @param {string} [o.complet]  bilan complet de la variante (pour compléter les constantes)
 */
/** Découpe en propositions, sans couper l'intérieur des parenthèses. */
const propositions = (t) => String(t).replace(/\.$/, '').split(/[,;]\s+(?![^()]*\))|\.\s+/).map((c) => c.trim()).filter(Boolean);

/**
 * Motif du bilan flash, court et clair : qui (sexe, âge) et pourquoi on
 * demande un renfort (2 ou 3 faits, sans constantes ni demande).
 */
function motifFlash(flash, complet, titre) {
  const sources = [flash, complet].map((t) => propositions(String(t || '').replace(DEMANDE_SMUR, '')));
  const AGE = /\d+ (ans|mois|semaines|jours)|nouveau-né|nourrisson/i;
  let identite = null;
  for (const l of sources) {
    const c = l.find((x) => IDENTITE.test(x) && AGE.test(x));
    if (c) { identite = c.replace(/\s*\([^)]*\)/g, '').match(/^[^,:]*?(\d+ (ans|mois|semaines|jours)|nouveau-né|nourrisson)/i)[0]; break; }
  }
  const INUTILE = /^(sous |heure de|vsav|pompiers|sur place|à l'arrivée|smur|demande|alerte|transport|transfert|orientation|filière|centre antipoison|avis|police|fdo|gendarmerie|surveillance|laissée?|conseils?|urgences?|hydroxocobalamine|en renfort|suspicion)\b/i;
  const mots = (t) => new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((m) => m.length > 3));
  const proche = (a, b) => { const A = mots(a); const B = mots(b); if (!A.size || !B.size) return false; let n = 0; A.forEach((m) => { if (B.has(m)) n += 1; }); return n / Math.min(A.size, B.size) >= 0.6; };
  const faits = [];
  for (const l of sources) {
    for (const c0 of l) {
      const c = c0.replace(/^[^,:]*?(\d+ (ans|mois|semaines|jours))\s*(\([^)]*\))?\s*/i, (m) => (identite && IDENTITE.test(m) ? '' : m))
        .replace(/\s+de \d+ ans\b/i, '').replace(/^[:,/\s]+/, '').replace(/\s*:\s*(suspicion|urgence|smur|alerte|orientation)\b.*$/i, '').trim();
      if (!c || c.length < 6 || CONSTANTE_CLAUSE.test(c) || DEMANDE_SMUR.test(c) || INUTILE.test(c)) continue;
      if (/^(suspicion|probable|évoquant)/i.test(c)) continue;
      if (faits.some((f) => f.toLowerCase() === c.toLowerCase() || proche(f, c))) continue;
      faits.push(c);
      if (faits.length >= 3) break;
    }
    if (faits.length >= 2) break;
  }
  const quoi = faits.length ? faits.map(minuscule).join(', ') : (titre ? minuscule(titre) : '');
  if (!identite) return quoi ? majuscule(quoi) : null;
  return quoi ? `${majuscule(identite)} : ${quoi}` : majuscule(identite);
}

function composerFlash({ flash, complet = '', motif = '', graine = '', reponse = () => '', ecg = null, titre = '' }) {
  const tab = tableau(complet || flash, { motif, grave: true, graine, reponse, ecg });
  // Les valeurs annoncées dans le flash priment.
  if (!tab.v.arret) for (const [k, val] of constantes(flash)) tab.v[k] = val;
  // Flash générique (« victime en situation de gravité ») : on décrit d'après le bilan complet.
  const generique = /situation de gravité/i.test(flash) || (complet && flash.replace(DEMANDE_SMUR, '').trim().length < 40);
  const source = generique && complet ? complet : flash;
  const r = ranger(source);
  const motifLigne = motifFlash(generique ? '' : flash, complet || flash, titre);
  const lesions = r.examen.flatMap(clauses).filter((c) => c && !CONSTANTE_CLAUSE.test(c) && !DEMANDE_SMUR.test(c) && !DIAGNOSTIC.test(c)
    && /douleur|plaie|déformation|brûl|saign|hémorrag|œdème|morsure|contusion|hématome|purpura|cyanose|marbr|myosis|mydriase|somnolen|déshydrat|hypotherm|vomi|escarre|toux|convuls|déficit|aphasie|paralysie|amput|écrasement|muqueuses/i.test(c) && !/centre|risque|suspect|probable/i.test(c));
  const gestes = [...r.gestes.filter((g) => !DIAGNOSTIC.test(g)), ...gestesDeduits(tab, source, motif)].filter((g, i, l) => l.indexOf(g) === i);
  return [
    'BILAN FLASH',
    motifLigne ? `Motif : ${majuscule(motifLigne).replace(/\.$/, '')}.` : null,
    `Conscience : ${ligneConscience(tab, reponse)}`,
    `Ventilation : ${ligneVentilation(tab)}`,
    `Circulation : ${ligneCirculation(tab)}`,
    lesions.length ? `Lésions / plaintes : ${majuscule(lesions.map(minuscule).join(', ')).replace(/\.$/, '')}.` : null,
    (() => { const pl = plaintesEtLesions(source, r, tab, reponse); return lesions.length ? null : `Plaintes / signes : ${majuscule([...new Set(pl.plaintes.map(minuscule))].join(', '))}.`; })(),
    `Gestes en cours : ${gestes.map(minuscule).join(', ')}.`,
    (() => { const { raisons } = evaluerGravite(tab, `${source} ${complet}`); return `Demande de renfort SMUR${raisons.length ? ` (${raisons.slice(0, 4).join(', ')})` : ''}.`; })(),
  ].filter(Boolean).join('\n');
}

module.exports = { gravite, evaluerGravite, composerBilan, composerFlash, niveauBilan, constantes, therapeutique, tableau, rediger, ecgDeduit, TRACES };
