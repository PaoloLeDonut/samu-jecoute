// Résumé de l'ARM « automatique » pour le médecin régulateur, en style
// télégraphique, comme sur les vrais logiciels de régulation :
//   « H 58 ANS // DOULEUR THORACIQUE EN ETAU // EVA 7/10 // ATCD STENT //
// Il est écrit en toutes lettres ; chaque poste peut l'afficher abrégé
// (DLR THO, ATCD, TTT…) selon ses réglages : voir abreger() et GLOSSAIRE.

(() => {
const sansAccents = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const MAJ = (t) => sansAccents(String(t || '').replace(/œ/g, 'oe').replace(/Œ/g, 'OE')).toUpperCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();

// Symptômes et circonstances reconnus dans les paroles de l'appelant.
// L'ordre compte : le premier qui correspond à un passage l'emporte.
const LEXIQUE = [
  [/ne respire (plus|pas)|respire plus/, 'NE RESPIRE PLUS'],
  [/gros soupirs|bruits bizarres|gasp/, 'GASPS'],
  [/(s'est |s')?(effondr|ecroul)/, 'EFFONDREMENT BRUTAL'],
  [/ne (repond|bouge) (plus|pas)|inconscient|sans connaissance|on n'arrive pas a (le|la) reveiller/, 'INCONSCIENT'],
  [/perdu connaissance|evanoui|tombe dans les pommes|ko quelques|a ete ko|syncope/, 'PERTE DE CONNAISSANCE'],
  [/(mal|douleur|serre|oppress|poids)[^.,]*(poitrine|thorax|thorac|coeur)|poitrine[^.,]*(mal|serre|douleur)/, 'DOULEUR THORACIQUE'],
  [/etau|ca serre|comme un poids|ecrase/, 'EN ETAU'],
  [/(n'arrive (plus|pas) a respirer|du mal a respirer|respire (mal|tres mal|difficilement|vite|tres vite)|etouff|essouffl|manque d'air|siffle)/, 'DIFFICULTES RESPIRATOIRES'],
  [/(mal|douleur)[^.,]*(ventre|abdomen)/, 'DOULEUR ABDOMINALE'],
  [/(mal|douleur)[^.,]*(tete)|migraine|cephal/, 'CEPHALEES'],
  [/(mal|douleur)[^.,]*(dos|reins|lombaire)/, 'DOULEUR LOMBAIRE'],
  [/(bouche (de travers|tordue)|visage (de travers|paralyse)|n'arrive plus a parler|parle bizarre|mots? qui (ne )?sorte|bras (qui )?ne (bouge|repond) plus|paralys)/, 'DEFICIT NEUROLOGIQUE'],
  [/taches?[^.,]*(violet|rouge|noir|ne s'efface|qui s'etend)|purpura/, 'PURPURA'],
  [/(sectionne|ampute|arrache)[^.,]*(doigt|pouce|main|pied|orteil)|(doigt|pouce|bout)[^.,]*(arrache|sectionne|tombe par terre|coupe net)/, 'SECTION DE DOIGT / MEMBRE'],
  [/(coupe|entaille|ouvert)[^.,]*(doigt|pouce|main|paume)/, 'PLAIE DE LA MAIN'],
  [/(coupe|entaille|ouvert)[^.,]*(pied|orteil)/, 'PLAIE DU PIED'],
  [/convuls|crise d'epilep|tremble de partout|spasm/, 'CONVULSIONS'],
  [/dit n'importe quoi|confus|desorient|ne sait plus ou/, 'CONFUSION'],
  [/agite|agressi|menace|violent|crise de nerfs/, 'AGITATION'],
  [/angoisse|panique|crise de panique/, 'ANGOISSE'],
  [/(idees noires|se suicider|en finir|se tuer|suicid)/, 'IDEES SUICIDAIRES'],
  [/(coup de couteau|poignard|arme blanche)/, 'PLAIE PAR ARME BLANCHE'],
  [/(balle|coup de feu|tire dessus|plombs)/, 'PLAIE PAR ARME A FEU'],
  [/saigne (beaucoup|enormement|abondamment)|hemorragie|pisse le sang|flaque de sang/, 'HEMORRAGIE'],
  [/saign/, 'SAIGNEMENT'],
  [/vomi[^.,]*sang|sang[^.,]*vomi/, 'HEMATEMESE'],
  [/vomi/, 'VOMISSEMENTS'],
  [/diarrh/, 'DIARRHEE'],
  [/brul|ebouillant|eau bouillante|huile/, 'BRULURE'],
  [/cloque/, 'PHLYCTENES'],
  [/fievre|brulant|\b(39|40)( de|°| degres)/, 'FIEVRE'],
  [/(chute|tombe|tombee|glisse)[^.,]*(escalier|echelle|escabeau|toit|hauteur|etage|balcon|arbre|falaise|ravin|mur)/, 'CHUTE DE HAUTEUR'],
  [/(chute|est tombee?|tombe par terre|au sol)/, 'CHUTE'],
  [/n'arrive pas a (se )?relever|ne peut (pas|plus) se relever|reste par terre/, 'NE PEUT SE RELEVER'],
  [/(coup|choc)[^.,]*(tete)|cogne la tete|tete[^.,]*(cogne|heurte)/, 'TRAUMATISME CRANIEN'],
  [/ne se souvient (de )?rien|amnesi/, 'AMNESIE DES FAITS'],
  [/(jambe|bras|poignet|cheville|epaule|hanche)[^.,]*(tordu|deform|casse|angle bizarre)|fracture/, 'DEFORMATION DE MEMBRE'],
  [/accident de (la route|voiture|moto|scooter|velo)|(voiture|moto|scooter|camion|bus|velo)[^.,]*(percut|renvers|accident|choc|tonneau|fosse)|(percute|renverse|fauche) par/, 'ACCIDENT DE LA VOIE PUBLIQUE'],
  [/incarcer|coince dans/, 'INCARCERE'],
  [/(pique|piqure)[^.,]*(guepe|abeille|frelon|insecte)|(guepe|abeille|frelon)/, 'PIQURE D\'HYMENOPTERE'],
  [/morsure|mordu/, 'MORSURE'],
  [/(gonfl|enfl)[^.,]*(levre|visage|gorge|langue|yeux|paupiere)|plaques rouges|urticaire|boutons? partout|allergi/, 'REACTION ALLERGIQUE'],
  [/gonfl|oedeme/, 'OEDEME'],
  [/(avale|pris|ingere)[^.,]*(medicament|comprime|cachet|boite|pilule)|pilulier|deux fois ses medicaments|surdos/, 'INGESTION MEDICAMENTEUSE'],
  [/\b(alcool|ivre|saoul|alcoolis\w*)\b|\bbu\b(?! la tasse| de l'eau)/, 'ALCOOLISATION'],
  [/(drogue|cocaine|heroine|cannabis|ecstasy|mdma|overdose)/, 'PRISE DE TOXIQUES'],
  [/monoxyde|chaudiere|poele a (bois|granul|petrole)|detecteur[^.,]*(sonne|bip)|mal de tete[^.,]*(tous|toute la famille)/, 'SUSPICION INTOXICATION CO'],
  [/fumee|incendie|feu/, 'INCENDIE / FUMEES'],
  [/noy|dans l'eau|piscine[^.,]*(fond|inanime)/, 'NOYADE'],
  [/electris|electrocut|pris (le |du )?courant|decharge electrique|prise electrique/, 'ELECTRISATION'],
  [/\bpendu|pendaison/, 'PENDAISON'],
  [/contractions|perdu les eaux|poche des eaux|accouch|bebe arrive|envie de pousser/, 'TRAVAIL / ACCOUCHEMENT'],
  [/enceinte/, 'GROSSESSE'],
  [/(palpitation|coeur bat (tres )?vite|coeur qui s'emballe|tachycard)/, 'PALPITATIONS'],
  [/defibrillateur[^.,]*(choc|decharge)|choc[^.,]*defibrillateur/, 'CHOCS DU DEFIBRILLATEUR IMPLANTE'],
  [/(tout )?(gris|pale|blanc comme)/, 'PALEUR'],
  [/sueur|transpir|en nage/, 'SUEURS'],
  [/vertige|tete qui tourne/, 'VERTIGES'],
  [/malaise/, 'MALAISE'],
  [/agress|frappe|bagarre|rixe|roue de coups/, 'AGRESSION'],
  [/(sucre|glycemie|diabet)[^.,]*(bas|basse|0,[0-9])|hypo/, 'HYPOGLYCEMIE'],
  [/question|renseignement|numero du medecin|pharmacie de garde|renouveler/, 'DEMANDE DE RENSEIGNEMENT'],
];

const ATCD_LEXIQUE = [
  [/stent/, 'STENT'], [/infarctus/, 'IDM'], [/pontage/, 'PONTAGE'], [/defibrillateur/, 'DEFIBRILLATEUR IMPLANTE'],
  [/\bpile\b|stimulateur|pacemaker/, 'PACEMAKER'], [/cardiaque|coeur/, 'CARDIOPATHIE'], [/tension|hypertension/, 'HTA'],
  [/diabet/, 'DIABETE'], [/asthm/, 'ASTHME'], [/bpco|bronchite chronique|emphyseme|oxygene/, 'BPCO'], [/epilep/, 'EPILEPSIE'],
  [/avc|attaque cerebrale/, 'AVC'], [/cancer|chimio|tumeur/, 'CANCER'], [/alzheimer|demence|memoire/, 'TROUBLES COGNITIFS'],
  [/parkinson/, 'PARKINSON'], [/schizophr/, 'SCHIZOPHRENIE'], [/bipolaire/, 'TROUBLE BIPOLAIRE'], [/depress/, 'DEPRESSION'],
  [/suivi (au )?cmp|psychiatr/, 'SUIVI PSYCHIATRIQUE'], [/dialys|rein/, 'INSUFFISANCE RENALE'], [/arythmie|fibrillation/, 'FA'],
  [/phlebite|embolie/, 'MALADIE THROMBO-EMBOLIQUE'], [/arthrose/, 'ARTHROSE'], [/prostate/, 'PROSTATE'], [/thyroid/, 'THYROIDE'],
  [/alcool/, 'OH CHRONIQUE'], [/drepanocyt/, 'DREPANOCYTOSE'], [/hemophil/, 'HEMOPHILIE'], [/allergi/, 'ALLERGIE'],
  [/enceinte|grossesse/, 'GROSSESSE EN COURS'], [/operation|opere/, 'CHIRURGIE RECENTE'],
];

const TTT_LEXIQUE = [
  [/anticoag|previscan|coumadine|xarelto|eliquis|pradaxa|sintrom|fluindione|apixaban|rivaroxaban/, 'ANTICOAGULANTS'],
  [/kardegic|aspirine|plavix|clopidogrel/, 'ANTIAGREGANTS'], [/insuline/, 'INSULINE'],
  [/tension|amlodipine|ramipril|bisoprolol|coversyl|perindopril/, 'ANTIHYPERTENSEURS'],
  [/ventoline|seretide|symbicort/, 'BRONCHODILATATEURS'], [/somnif|anxiolyt|xanax|lexomil|benzodiaz/, 'ANXIOLYTIQUES'],
  [/antidepress/, 'ANTIDEPRESSEURS'], [/neurolept|antipsych/, 'NEUROLEPTIQUES'], [/antibio|amoxicilline/, 'ANTIBIOTIQUES'],
  [/ne (le|les) prend plus|arrete son traitement/, 'ARRET DU TRAITEMENT'],
  [/plein de|beaucoup de medicaments|plusieurs medicaments/, 'NOMBREUX MEDICAMENTS'],
];

const RIEN = /^(rien|non|aucun|pas d|rien de particulier|rien du tout|en bonne sante|elle dit que non|il dit que non|je suis en bonne sante|rien, a part du doliprane)/;
const INCONNU = /je ne sais pas|je sais pas|je ne (le|la|les) connais pas|aucune idee|je ne crois pas/;

const norm = (t) => sansAccents(String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')).replace(/[’]/g, "'");

function chercher(lexique, texte, max = 6) {
  const t = norm(texte);
  const vus = [];
  for (const [re, lib] of lexique) {
    if (vus.length >= max) break;
    if (re.test(t) && !vus.includes(lib)) vus.push(lib);
  }
  return vus;
}

// Une phrase de l'appelant en style télégraphique : sans politesse,
// pronoms ni articles (« Mon fils s'est renversé la casserole d'eau
// bouillante dessus » → « RENVERSE CASSEROLE EAU BOUILLANTE »).
const VIDES = new Set(('le la les l un une des du de d au aux a et est sont ai as a ont il elle ils elles je j on nous vous tu me m te t se s '
  + 'lui leur y en ce c ca cela qui que qu dans sur avec pour par mon ma mes ton ta tes son sa ses notre nos votre vos dessus vient '
  + 'fait faire etait avait ete bien tres trop tout toute tous peu deja encore alors bon bah ben euh oui non bonjour allo madame monsieur '
  + 'docteur suis moi toi chez svp plait vite mais donc car comme quand').split(' '));
function telegraphe(phrase, max = 7) {
  const mots = norm(phrase).replace(/[^a-z0-9' -]+/g, ' ').replace(/'/g, ' ').split(/\s+/)
    .filter((m) => m && !VIDES.has(m));
  return mots.length ? MAJ(mots.slice(0, max).join(' ')) : '';
}

/** « 58 ans », « 8 mois », « 60, 65 ans » → « 58 ANS », « ~60 ANS ». */
function age(texte) {
  const t = norm(texte);
  const m = t.match(/(\d+)\s*(?:,\s*\d+\s*)?(ans|an|mois|semaines|jours)/);
  if (!m) return /nourrisson|bebe/.test(t) ? 'NOURRISSON' : null;
  const approx = /dirais|environ|a peu pres|vers|peut-etre|je pense|au moins|ou \d/.test(t);
  return `${approx ? '~' : ''}${m[1]} ${m[2] === 'an' ? 'ANS' : MAJ(m[2])}`;
}

/** « depuis une demi-heure » → « DEPUIS 30 MIN » ; rien si c'est la réponse par défaut. */
function depuis(texte) {
  const t = norm(texte);
  if (!t || /vient d'arriver|quelques minutes|pas un probleme/.test(t)) return null;
  if (/demi-heure/.test(t)) return 'DEPUIS 30 MIN';
  const m = t.match(/(\d+|une|un|deux|trois|quatre|cinq|six|dix|vingt|quinze)\s*(minutes?|min|heures?|h\b|jours?|semaines?|mois)/);
  if (m) {
    const N = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, dix: 10, quinze: 15, vingt: 20 };
    const n = N[m[1]] || m[1];
    const u = /^min/.test(m[2]) ? 'MIN' : /^h/.test(m[2]) ? 'H' : /^j/.test(m[2]) ? 'J' : /^s/.test(m[2]) ? 'SEM' : 'MOIS';
    return `DEPUIS ${n} ${u}`;
  }
  if (/ce matin/.test(t)) return 'DEPUIS CE MATIN';
  if (/hier/.test(t)) return 'DEPUIS HIER';
  if (/cette nuit/.test(t)) return 'DEPUIS CETTE NUIT';
  return null;
}

/** « 7 sur 10 », « 6 ou 7 sur 10 » → « EVA 7/10 ». */
function eva(texte) {
  const m = norm(texte).match(/(\d+)(?:\s*(?:ou|a|-)\s*(\d+))?\s*sur\s*10/);
  return m ? `EVA ${m[2] || m[1]}/10` : null;
}

function conscience(texte) {
  const t = norm(texte);
  if (!t) return null;
  if (/ne repond (pas|plus)|non\b|inconscient|ne bouge plus/.test(t) && !/^oui/.test(t)) return 'INCONSCIENT';
  if (/somnol|endormi|dans le gaz|groggy|reveille mal/.test(t)) return 'SOMNOLENT';
  if (/confus|n'importe quoi|desorient/.test(t)) return 'CONSCIENT CONFUS';
  return 'CONSCIENT';
}

function respiration(texte) {
  const t = norm(texte);
  if (!t) return null;
  if (/ne respire (pas|plus)|respire plus/.test(t)) return 'NE RESPIRE PAS';
  if (/soupir|bruits bizarres|gasp|ronfle/.test(t)) return 'RESPIRATION ANORMALE (GASPS)';
  if (/\bmal\b|vite|difficil|siffl|etouff|n'arrive|bleu|pas bien/.test(t)) return 'DIFFICULTES RESPIRATOIRES';
  return 'RESPIRE';
}

/**
 * @param {object} p
 *   sexe: 'H' | 'F' | null, age, pitch, quoi, depuis, conscient, respire,
 *   douleurType, intensite, antecedents, traitement (réponses de l'appelant)
 *   motif: libellé du motif (secours si rien n'est reconnu)
 * @returns {string} « H 58 ANS // DOULEUR THORACIQUE // EN ETAU // … // »
 */
function resumeARM(p) {
  const blocs = [];
  const a = age(p.age);
  const enfant = a && /MOIS|SEM|JOURS|NOURRISSON/.test(a) ? 'NRS' : a && Number((a.match(/\d+/) || [99])[0]) < 15 && /ANS/.test(a) ? 'ENF' : null;
  const qui = [enfant || p.sexe || null, a].filter(Boolean).join(' ');
  if (qui) blocs.push(qui);
  // Ce qui se passe : paroles de l'appelant (premier appel et précisions).
  let faits = chercher(LEXIQUE, `${p.pitch || ''}. ${p.quoi || ''}`, 5);
  // « Douleur thoracique » + « en étau » : un seul bloc.
  if (faits.includes('DOULEUR THORACIQUE') && faits.includes('EN ETAU')) faits = faits.filter((f) => f !== 'EN ETAU').map((f) => (f === 'DOULEUR THORACIQUE' ? 'DOULEUR THORACIQUE EN ETAU' : f));
  if (faits.includes('EN ETAU') && !faits.some((f) => /DOULEUR/.test(f))) faits = faits.filter((f) => f !== 'EN ETAU');
  if (faits.includes('HEMORRAGIE')) faits = faits.filter((f) => f !== 'SAIGNEMENT');
  if (faits.includes('CHUTE DE HAUTEUR')) faits = faits.filter((f) => f !== 'CHUTE');
  if (faits.includes('NE RESPIRE PLUS') || faits.includes('INCONSCIENT')) faits = faits.filter((f) => f !== 'MALAISE');
  // Peu de choses reconnues : la phrase de l'appelant, en style télégraphique.
  if (faits.length < 2) {
    const dejaDit = new Set(faits.join(' ').split(/\W+/).filter((m) => m.length > 4).map((m) => m.slice(0, 5)));
    const phrase = String(p.quoi || p.pitch || '').split(/[.!?;]|,(?= (?:et |mais )?(?:il|elle|je|on|ca|ça) )/)
      .map((x) => x.trim()).find((x) => x.length > 12 && !/^(bonjour|allo|oui|non)\b/i.test(x.trim()));
    const tg = phrase ? telegraphe(phrase) : '';
    const proche = tg && (tg.split(' ').some((m) => m.length > 4 && dejaDit.has(m.slice(0, 5))) || (/POITRINE/.test(tg) && faits.some((f) => /THORACIQUE/.test(f))));
    if (tg && tg.split(' ').length >= 2 && !proche) faits.push(tg);
  }
  if (!faits.length && p.motif) faits = [MAJ(String(p.motif).replace(/^[A-Z]{3,4}\d\d\s*-\s*/i, ''))];
  blocs.push(...faits);
  const dt = norm(p.douleurType);
  if (/poids|serre|etau|ecrase/.test(dt) && faits.some((f) => /THORACIQUE/.test(f)) && !faits.some((f) => /ETAU/.test(f))) {
    blocs[blocs.indexOf('DOULEUR THORACIQUE')] = 'DOULEUR THORACIQUE EN ETAU';
  }
  const e = eva(p.intensite);
  if (e && blocs.some((b) => /DOULEUR|BRULURE|TRAUMA|PLAIE|CEPHAL|DEFORMATION|CHUTE|MORSURE/.test(b))) blocs.push(e);
  const d = depuis(p.depuis);
  if (d) blocs.push(d);
  // Bilan vital tel que l'appelant le décrit.
  const cs = conscience(p.conscient);
  const resp = respiration(p.respire);
  // L'état décrit à la question (plus récent) l'emporte sur la première phrase.
  if (cs && cs !== 'INCONSCIENT' && blocs.includes('INCONSCIENT')) blocs.splice(blocs.indexOf('INCONSCIENT'), 1);
  if (cs && !blocs.includes(cs) && !(cs === 'INCONSCIENT' && blocs.includes('INCONSCIENT'))) blocs.push(cs);
  if (resp && !blocs.includes(resp) && !(resp === 'NE RESPIRE PAS' && blocs.includes('NE RESPIRE PLUS'))
    && !(resp === 'DIFFICULTES RESPIRATOIRES' && blocs.includes(resp))) blocs.push(resp);
  // Terrain.
  const at = norm(p.antecedents);
  if (at && !RIEN.test(at.trim()) && !INCONNU.test(at)) {
    const l = chercher(ATCD_LEXIQUE, at, 4);
    if (l.length) blocs.push(`ATCD ${l.join(', ')}`);
  } else if (at && RIEN.test(at.trim())) blocs.push('PAS D\'ATCD');
  else if (at && INCONNU.test(at)) blocs.push('ATCD INCONNUS');
  const tt = norm(p.traitement);
  if (tt && !RIEN.test(tt.trim()) && !INCONNU.test(tt)) {
    const l = chercher(TTT_LEXIQUE, tt, 3);
    if (l.length) blocs.push(`TRAITEMENT ${l.join(', ')}`);
  }
  return `${[...new Set(blocs)].join(' // ')} //`;
}

// ---- Abréviations (affichage, au choix de chaque poste) ---------------------

const GLOSSAIRE = [
  ['ACR', 'arrêt cardio-respiratoire'], ['ATCD', 'antécédent(s)'], ['AVC', 'accident vasculaire cérébral'],
  ['AVP', 'accident de la voie publique'], ['BPCO', 'bronchopneumopathie chronique obstructive'],
  ['CO', 'monoxyde de carbone'], ['CS', 'conscient'], ['DLR', 'douleur'], ['ABDO', 'abdominale'],
  ['THO', 'thoracique'], ['DRESPI', 'difficultés respiratoires'], ['ENF', 'enfant'], ['EVA', 'échelle visuelle analogique (douleur sur 10)'],
  ['F', 'femme'], ['H', 'homme'], ['FA', 'fibrillation auriculaire'], ['HTA', 'hypertension artérielle'],
  ['IDM', 'infarctus du myocarde'], ['INCS', 'inconscient'], ['MEDOC', 'médicament(s)'], ['NRS', 'nourrisson'],
  ['OH', 'alcool'], ['PC', 'perte de connaissance'], ['TC', 'traumatisme crânien'], ['TTT', 'traitement'],
  ['NSP', 'ne sait pas'], ['IMV', 'intoxication médicamenteuse volontaire'], ['TS', 'tentative de suicide'],
  ['DEF NEURO', 'déficit neurologique'], ['ATCD INC', 'antécédents inconnus'], ['SAP', 'sans antécédent particulier'],
  ['VMT', 'vomissements'], ['HEMAT', 'hématémèse (vomissement de sang)'], ['TRAV', 'travail (accouchement)'],
  ['CONV', 'convulsions'], ['SUSP', 'suspicion'], ['INTOX', 'intoxication'], ['HEMO', 'hémorragie'], ['RESPI', 'respiratoire'], ['ARM BLANCHE', 'plaie par arme blanche'], ['DPS', 'depuis'],
];

// Du plus long au plus court : « PERTE DE CONNAISSANCE » avant « CONNAISSANCE ».
const ABREVIATIONS = [
  ['ACCIDENT DE LA VOIE PUBLIQUE', 'AVP'], ['HEMORRAGIE DIGESTIVE', 'HEMO DIGESTIVE'], ['HEMORRAGIE', 'HEMO'], ['ARRET CARDIO-RESPIRATOIRE', 'ACR'], ['PERTE DE CONNAISSANCE', 'PC'],
  ['TRAUMATISME CRANIEN', 'TC'], ['DIFFICULTES RESPIRATOIRES', 'DRESPI'], ['DEFICIT NEUROLOGIQUE', 'DEF NEURO'],
  ['INGESTION MEDICAMENTEUSE', 'INGESTION MEDOC'], ['NOMBREUX MEDICAMENTS', 'NOMBREUX MEDOC'], ['ATCD INCONNUS', 'ATCD INC'],
  ["PAS D'ATCD", 'SAP'], ['ALCOOLISATION', 'OH'], ['OH CHRONIQUE', 'OH CHRONIQUE'], ['DOULEUR', 'DLR'], ['THORACIQUE', 'THO'],
  ['ABDOMINALE', 'ABDO'], ['RESPIRATOIRES', 'RESPI'], ['RESPIRATOIRE', 'RESPI'], ['TRAITEMENT', 'TTT'], ['INCONSCIENT', 'INCS'],
  ['CONSCIENT', 'CS'], ['VOMISSEMENTS', 'VMT'], ['HEMATEMESE', 'HEMAT'], ['CONVULSIONS', 'CONV'], ['DEPUIS', 'DPS'],
  ['TRAVAIL / ACCOUCHEMENT', 'TRAV'], ['PLAIE PAR ARME BLANCHE', 'ARME BLANCHE'], ['SUSPICION INTOXICATION CO', 'SUSP INTOX CO'],
];

function abreger(texte) {
  let t = String(texte || '');
  for (const [long, court] of ABREVIATIONS) t = t.split(long).join(court);
  return t;
}

const RESUME_ARM = { resumeARM, abreger, GLOSSAIRE, ABREVIATIONS, age, depuis, eva };
if (typeof module !== 'undefined') module.exports = RESUME_ARM;
else if (typeof window !== 'undefined') window.RESUME_ARM = RESUME_ARM;
})();
