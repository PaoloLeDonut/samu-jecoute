// Lits d'hospitalisation et avis des médecins d'astreinte.
//
// Un patient grave relève d'une filière (USIC pour un infarctus, UNV pour un
// AVC, déchocage pour un polytraumatisé…). Avant de l'y orienter, le médecin
// régulateur appelle le spécialiste de garde de l'établissement : il présente
// le patient, répond à sa question clé (heure de début, ECG…), et obtient —
// ou non — un accord et un lit. Les services saturent au fil de la garde.

const FILIERES = {
  USIC: {
    service: 'USIC',
    alerte: 'Alerte cathétérisme (coronarographie)',
    criteres: 'Douleur thoracique avec sus-décalage du segment ST à l\'ECG : admission directe en salle de cathétérisme, sans passer par les urgences.',
    specialiste: 'cardiologue de garde',
    question: {
      texte: 'Vous avez un ECG ? Il y a un sus-décalage du segment ST ?',
      options: [
        { id: 'st_plus', texte: 'Oui, sus-décalage ST confirmé sur l\'ECG.' },
        { id: 'st_moins', texte: 'Non, pas de sus-décalage, mais un trouble du rythme ou de la conduction.' },
        { id: 'pas_ecg', texte: 'Je n\'ai pas d\'ECG interprétable.' },
      ],
    },
  },
  UNV: {
    service: 'UNV',
    alerte: 'Alerte thrombolyse (unité neurovasculaire)',
    criteres: 'Déficit neurologique brutal (visage, bras, parole) avec heure de début connue de moins de 4 h 30 : imagerie et thrombolyse en urgence.',
    specialiste: 'neurologue de garde (UNV)',
    question: {
      texte: 'Quelle est l\'heure de début des symptômes ? On est dans les délais pour une thrombolyse ?',
      options: [
        { id: 'moins_4h30', texte: 'Moins de 4 h 30 : heure de début connue et récente.' },
        { id: 'plus_4h30', texte: 'Plus de 4 h 30.' },
        { id: 'inconnue', texte: 'Heure de début inconnue (découvert ainsi, réveil).' },
      ],
    },
  },
  DECHOC: {
    service: 'DECHOC',
    alerte: 'Centre de traumatologie (déchocage)',
    criteres: 'Traumatisé grave (critères de Vittel : cinétique, lésions, constantes) : trauma center avec déchocage, chirurgie et radiologie interventionnelle.',
    specialiste: 'réanimateur du déchocage',
    question: {
      texte: 'Il est stable sur le plan hémodynamique ?',
      options: [
        { id: 'instable', texte: 'Non, instable : choc, hémorragie, détresse.' },
        { id: 'stable', texte: 'Oui, stable après la prise en charge.' },
      ],
    },
  },
  BLOC: {
    service: 'BLOC',
    alerte: 'Admission directe au bloc opératoire',
    criteres: 'Plaie pénétrante du thorax ou de l\'abdomen avec choc, plaie du cœur, dissection ou rupture de l\'aorte : directement au bloc opératoire, sans passer par les urgences ni le scanner. Le bloc doit être prévenu avant l\'arrivée.',
    specialiste: 'chirurgien de garde (bloc opératoire)',
    question: {
      texte: 'Il est stable ? On le monte directement au bloc ?',
      options: [
        { id: 'instable', texte: 'Non, instable malgré le remplissage : choc hémorragique, il faut ouvrir tout de suite.' },
        { id: 'stable', texte: 'Oui, stabilisé : il peut passer par le scanner.' },
      ],
    },
  },
  REA: {
    service: 'REA',
    specialiste: 'réanimateur de garde',
    question: {
      texte: 'Il est intubé ? Quelles sont ses défaillances ?',
      options: [
        { id: 'defaillance', texte: 'Défaillance vitale : intubé ou sur le point de l\'être, ou sous drogues.' },
        { id: 'stable', texte: 'Pas de défaillance vitale actuellement, surveillance.' },
      ],
    },
  },
  SAU_PED: {
    service: 'SAU_PED',
    specialiste: 'pédiatre de garde',
    question: {
      texte: 'Quel âge a l\'enfant, et il a besoin de la réanimation ?',
      options: [
        { id: 'grave', texte: 'Enfant en détresse vitale, besoin de réanimation pédiatrique.' },
        { id: 'stable', texte: 'Enfant stabilisé, surveillance en pédiatrie.' },
      ],
    },
  },
  BRULES: {
    service: 'BRULES',
    alerte: 'Centre des brûlés',
    criteres: 'Brûlure de plus de 20 % de la surface corporelle (10 % chez l\'enfant), du visage ou des voies aériennes, circulaire, électrique ou chimique : centre des brûlés du CHU de Montpellier.',
    specialiste: 'anesthésiste-réanimateur du centre des brûlés',
    question: {
      texte: 'Quelle surface brûlée, et est-ce qu\'il y a une atteinte du visage ou des voies aériennes ?',
      options: [
        { id: 'grave', texte: 'Plus de 20 % de surface brûlée, ou atteinte du visage / des voies aériennes.' },
        { id: 'limitee', texte: 'Brûlure limitée, moins de 10 %, sans zone fonctionnelle ni voies aériennes.' },
      ],
    },
  },
  CAISSON: {
    service: 'CAISSON',
    alerte: 'Oxygénothérapie hyperbare (caisson)',
    criteres: 'Intoxication au monoxyde de carbone avec perte de connaissance, signes neurologiques ou cardiaques, ou grossesse : séance de caisson hyperbare.',
    specialiste: 'médecin du caisson hyperbare',
    question: {
      texte: 'Il y a eu une perte de connaissance, des signes neurologiques ou cardiaques ? C\'est une femme enceinte ?',
      options: [
        { id: 'criteres', texte: 'Oui : perte de connaissance, signes neurologiques ou cardiaques, ou grossesse.' },
        { id: 'aucun', texte: 'Non : céphalées et nausées seulement.' },
      ],
    },
  },
  MATER: {
    service: 'MATER',
    specialiste: 'gynécologue-obstétricien de garde',
    question: {
      texte: 'Elle est à quel terme ? Il y a une urgence obstétricale ?',
      options: [
        { id: 'urgence', texte: 'Oui : hémorragie, pré-éclampsie ou accouchement imminent.' },
        { id: 'pas_urgence', texte: 'Non, situation stable, simple surveillance.' },
      ],
    },
  },
  PSY: {
    service: 'PSY',
    specialiste: 'psychiatre de garde',
    question: {
      texte: 'Il est d\'accord pour être hospitalisé ? Il y a un risque de passage à l\'acte, une agitation ?',
      options: [
        { id: 'libre', texte: 'Il est calme et d\'accord pour être hospitalisé (soins libres).' },
        { id: 'contrainte', texte: 'Il refuse les soins ou il est agité, avec un danger pour lui ou pour autrui : soins sans consentement.' },
      ],
    },
  },
  OPHTALMO: {
    service: 'OPHTALMO',
    specialiste: 'ophtalmologiste de garde',
    question: {
      texte: 'Il y a une baisse brutale de la vision, une projection chimique ou un traumatisme du globe ?',
      options: [
        { id: 'urgent', texte: 'Oui : baisse brutale de la vision, brûlure chimique ou plaie du globe.' },
        { id: 'simple', texte: 'Non : œil rouge, gêne ou petit corps étranger superficiel.' },
      ],
    },
  },
  MAIN: {
    service: 'MAIN',
    specialiste: 'chirurgien de la main (SOS Mains)',
    question: {
      texte: 'Il y a une amputation, un segment détaché ? Il est conservé correctement ?',
      options: [
        { id: 'amputation', texte: 'Oui : amputation ou section complète, segment conservé au sec dans un sachet, sur de la glace.' },
        { id: 'plaie', texte: 'Non : plaie ou écrasement de la main, doigts attachés.' },
      ],
    },
  },
  NEUROCHIR: {
    service: 'NEUROCHIR',
    alerte: 'Avis neurochirurgical (traumatisme crânien grave)',
    criteres: 'Traumatisme crânien avec Glasgow ≤ 8, anisocorie ou aggravation neurologique : scanner et neurochirurgie en urgence (CHU Gui de Chauliac).',
    specialiste: 'neurochirurgien de garde',
    question: {
      texte: 'Quel est son Glasgow ? Les pupilles sont symétriques ?',
      options: [
        { id: 'grave', texte: 'Glasgow 8 ou moins, ou anisocorie, ou aggravation neurologique.' },
        { id: 'surveillance', texte: 'Glasgow au-dessus de 8, pupilles symétriques, pas d\'aggravation.' },
      ],
    },
  },
};

const sans = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Âge (ans) de la victime d'après une réponse (« Il a 3 ans », « 8 mois »). */
function ageAns(texte) {
  const t = sans(texte);
  if (/\bmois\b|semaines|nourrisson|bebe/.test(t)) return 0.5;
  const m = /(\d+)\s*ans/.exec(t);
  return m ? Number(m[1]) : null;
}

/**
 * Filière (service spécialisé) dont relève le patient, ou null (urgences
 * générales, sans accord préalable).
 * @param {object} p { motif: 'CARD01 - …', priorite, grave, age }
 */
function filiere({ motif, priorite, grave, age, force = null, bilan = '' }) {
  // Filière désignée par le scénario (brûlé, monoxyde de carbone…).
  if (force) return { CATHE: 'USIC', THROMBOLYSE: 'UNV', TRAUMA: 'DECHOC' }[force] || force;
  const code = String(motif || '').split(' ')[0];
  const b = sans(bilan);
  // Services spécialisés, grave ou pas : psychiatrie, œil, main.
  // Crise d'angoisse calmée, écoute, isolement : pas de psychiatrie (urgences
  // si transport) ; idées suicidaires, délire, agitation : psychiatrie.
  if (/^PSY0[45]$/.test(code) && !grave && !/psychiatri|hospitalisation|tiers|hdt|scarification/.test(b)) return null;
  if (/^PSY0[1345]$/.test(code) && !grave) return 'PSY';
  if (code === 'DOUL04') return 'OPHTALMO';
  if (code === 'TRAU09' && /\bmain|doigt|pouce|phalange/.test(b) && !/bras|jambe|avant-bras|cuisse|pied/.test(b)) return 'MAIN';
  // Grossesse adressée à la maternité par l'équipe (perte des eaux, bébé qui bouge moins…).
  if (/maternite/.test(b) && (/^OBS/.test(code) || /enceinte|\bsa\b/.test(b))) return 'MATER';
  if (!grave && !['P0', 'P1'].includes(priorite)) return null;
  if (code === 'CIRC01') return 'BRULES';
  if (code === 'TOX02') return 'CAISSON';
  if (age !== null && age !== undefined && age < 15 && !/^OBS/.test(code)) return 'SAU_PED';
  // Dissection aortique : chirurgie vasculaire en urgence (déchocage) ;
  // hémorragie méningée : neurochirurgie ; arrêt cardiaque non récupéré : réanimation.
  if (/dissection (aortique|de l'aorte|type)|aorte|rupture (d'(un )?)?anevrisme|anevrisme rompu|plaie (du coeur|cardiaque)/.test(b)) return 'BLOC';
  if (/hemorragie (sous-arachnoidienne|meningee)|\bhsa\b/.test(b)) return 'NEUROCHIR';
  if (/^CARD0/.test(code) && /\bacr\b|arret cardio/.test(b) && !/reprise d'activite|racs/.test(b)) return 'REA';
  // USIC : sus-décalage ST ou trouble du rythme / de la conduction grave.
  // Une douleur thoracique sans ces critères va aux urgences.
  if (/^(CARD0[1-3])$/.test(code)) return !bilan || verite('USIC', { bilan }) !== 'pas_ecg' ? 'USIC' : null;
  if (/^NEUR01$/.test(code)) return 'UNV';
  if (/^OBS/.test(code)) return 'MATER';
  // Traumatisme crânien grave isolé : neurochirurgie.
  // Traumatisme crânien grave isolé (coma, anisocorie, hématome connu) :
  // neurochirurgie ; sinon les urgences (scanner).
  if (code === 'TRAU04' && !/polytraum|bassin|abdom|thora|hemorragi|choc/.test(b)) {
    return /glasgow [3-8]\b|coma|anisocorie|mydriase|hematome (sous-dural|extra-dural|intra)|effet de masse|engagement/.test(b) ? 'NEUROCHIR' : null;
  }
  if (/^(TRAU|AVP|CIRC0[1-37])/.test(code) || (/^CIRC08/.test(code) && /ecrase|ecrasement|amputation|chute|plaie|hemorragi|incarcer/.test(b))) {
    // Morsures, piqûres, envenimations : urgences, pas le déchocage.
    if (/^TRAU12/.test(code)) return null;
    if (/vers les urgences|chirurgie orthopedique|transport (aux )?urgences/.test(b) && !/dechocage|trauma center/.test(b)) return null;
    if (/sos mains?/.test(b)) return 'MAIN';
    if (/centre des brules/.test(b)) return 'BRULES';
    if (/^CIRC03/.test(code)) {
      // Électrisation : réanimation après un arrêt, brûlés si brûlures étendues, sinon surveillance scopée aux urgences.
      if (/\bacr\b|arret cardio/.test(b)) return 'REA';
      return /brulures? etendues|haute tension/.test(b) ? 'BRULES' : null;
    }
    // Traumatisé stable, sans critère de gravité : urgences (orthopédie).
    const stable = /glasgow 1[45]\b|pas de deficit|\bconscient/.test(b)
      && !/choc|ta [4-9]\d\/|instable|detresse|hemorragi|polytraum|haute cinetique|haute vitesse|\bbassin|tonneau|incarcer|ejecte|plaie (thoracique|abdominale|thoraco|par balle)|arme|inconscient|detresse respi|ecrasement thoracique|\bfc 1[2-9]\d|amputation (de (la |du )?(jambe|bras|cuisse|main))|tetraplegi|paraplegi|deficit moteur|glasgow ([3-9]|1[0-3])\b/.test(b);
    if (stable) return null;
    // Plaie pénétrante du tronc en état de choc : directement au bloc.
    if (/plaie (thoracique|abdominale|thoraco|par balle|du coeur|cardiaque)|arme (blanche|a feu)|couteau|balle/.test(b)
      && /choc|ta [4-8]\d\/|instable|exsangu/.test(b) && !/^TRAU04/.test(code)) return 'BLOC';
    return 'DECHOC';
  }
  // Réanimation : seulement avec une défaillance vitale (intubé, coma, choc,
  // détresse) ; sinon les urgences (déchocage des urgences, surveillance).
  if (/^(ACR|TOX|RESP|NEUR0[23]|META0[1-5]|PSY02|CIRC0[4-6]|CIRC1|DIG03)/.test(code)) {
    if (!bilan) return 'REA';
    // Nouveau-né : réanimation néonatale / pédiatrique.
    if (/nouveau-ne|premature|neonat/.test(b)) return 'SAU_PED';
    // Arrêt cardiaque récupéré sur un rythme choquable : coronarographie d'abord.
    if (/^ACR0[1-4]/.test(code) && /reprise d'activite|racs|coronarograph/.test(b) && /\bfv\b|fibrillation|choc delivre|chocs? deliv|coronarograph|\d chocs?\b/.test(b)) return 'USIC';
    // Saignement intracrânien dans le coma : neurochirurgie.
    if (/avc hemorragique|hematome intracerebral|hemorragie (cerebrale|meningee)/.test(b)) return 'NEUROCHIR';
    if (/reveil|transport (aux )?urgences|vers les urgences|retour a domicile|laisse sur place/.test(b)) return null;
    // Pas de réanimation pour ce qui se corrige sur place ou se surveille aux
    // urgences : hypoglycémie resucrée, overdose aux opiacés sous naloxone,
    // coma éthylique, OAP, limitation thérapeutique décidée avec la famille.
    if (/limitation therapeutique|soins de confort|palliati|lata\b/.test(b)) return null;
    if (/^META01/.test(code) || /hypoglyc/.test(b)) return null;
    if (/naloxone/.test(b) && !/intub|acr\b|arret cardi|puis cardiaque|massage/.test(b)) return null;
    if (/^TOX05/.test(code) && !/intub|convuls|acr\b/.test(b)) return null;
    if (/\boap\b|oedeme (aigu )?(du )?poumon|insuffisan\w* cardiaque/.test(b) && !/intub|choc cardiogenique/.test(b)) return null;
    // Grand âge sans arrêt ni intubation : urgences, on discute la suite là-bas.
    if (age >= 80 && !/\bacr\b|arret (cardi|respi)|intub/.test(b)) return null;
    return defaillanceVitale(b) ? 'REA' : null;
  }
  return null;
}

/** Défaillance vitale dans le bilan (les négations « pas de détresse » ne comptent pas). */
function defaillanceVitale(b) {
  const t = b.replace(/\b(pas|sans|aucune?|ni)( de| d'|\s)( signe de| signes de)? ?(detresse|choc|coma|arret|intubation)\w*/g, '');
  return /intub|\bacr\b|arret (cardio|cardiaque|respiratoire|circulatoire)|glasgow [3-8]\b|noradre|detresse (vitale|respiratoire|neurologique|circulatoire)|choc (septique|anaphylactique|hemorragique|cardiogenique)|etat de choc|\bcoma\b|subintrant|etat de mal|purpura (extensif|fulminans|necrotique)|\bta [4-8]\d\/|paludisme grave/.test(t);
}

/**
 * La bonne réponse à la question du spécialiste, d'après la vérité du
 * scénario (bilan, réponses de l'appelant).
 * @param {string} f filière
 * @param {object} x { bilan, heureDebut, depuis, grave }
 */
function verite(f, { bilan, heureDebut, depuis, grave }) {
  const b = sans(bilan);
  switch (f) {
    case 'USIC':
      if (/sus-decalage|st\+|st plus|sca st|stemi|infarctus/.test(b) && !/sans sus-decalage|pas de sus/.test(b)) return 'st_plus';
      if (/bav|bradycard|tachycard|fa rapide|trouble du rythme|conduction/.test(b)) return 'st_moins';
      return 'pas_ecg';
    case 'UNV': {
      const t = sans(`${heureDebut || ''} ${depuis || ''}`);
      if (/hier|reveil|ce matin au reveil|nuit|jours|inconnu|je ne sais pas|sais pas/.test(t)) return 'inconnue';
      if (/[5-9] ?h|cinq heures|six heures|sept heures|huit heures|depuis ce matin/.test(t)) return 'plus_4h30';
      return 'moins_4h30';
    }
    case 'DECHOC':
      return /choc|instable|ta 8\d?\/|ta 7\d?\/|ta 6\d?\/|hemorragi|detresse|glasgow [3-8]\b/.test(b) || grave ? 'instable' : 'stable';
    case 'REA':
      return defaillanceVitale(b) || grave ? 'defaillance' : 'stable';
    case 'BLOC':
      return /choc|instable|ta [4-8]\d?\/|hemorragi|exsangu|dissection|rupture/.test(b) || grave ? 'instable' : 'stable';
    case 'SAU_PED':
      // Réanimation pédiatrique : seulement en détresse vitale, pas pour tout enfant « grave ».
      return defaillanceVitale(b) || (grave && !b)
        || /purpura fulminans|etat de mal|\bacr\b|arret|marbr|choc|glasgow ([3-9]|1[0-2])\b|spo2 ([5-8]\d|90) ?%|apnee|epiglott|plus de \d+ min|ta [4-7]\d\/|trc [3-9]|parle par mots|polytraum|secou|hypotonie/.test(b) ? 'grave' : 'stable';
    case 'BRULES': {
      const pct = Math.max(0, ...[...b.matchAll(/(\d+) ?%/g)].map((m) => Number(m[1])));
      return pct >= 20 || /visage|voies aeriennes|voix rauque|circulaire|electri|chimique|inhalation/.test(b) ? 'grave' : 'limitee';
    }
    case 'CAISSON':
      return /perte de connaissance|\bpc\b|coma|convuls|glasgow|enceinte|grossesse|confus|deficit|douleur thoracique|ecg anormal|troubles? (de la conscience|neuro)/.test(b) && !/pas de perte de connaissance/.test(b) ? 'criteres' : 'aucun';
    case 'MATER':
      return /hemorragi|eclampsi|accouchement|imminent|saign|premature|pre-eclampsie/.test(b) || grave ? 'urgence' : 'pas_urgence';
    case 'PSY':
      return /agit|violent|refus|contention|sans consentement|tiers|peril|hetero|menace|dangereu|fugue|arme/.test(b) ? 'contrainte' : 'libre';
    case 'OPHTALMO':
      return /baisse (brutale )?de (la )?vision|ne voit plus|cecite|chimique|caustique|acide|soude|plaie du globe|perforation|eclat|meuleuse/.test(b) ? 'urgent' : 'simple';
    case 'MAIN':
      return /amput|section complete|sectionne|detache/.test(b) ? 'amputation' : 'plaie';
    case 'NEUROCHIR':
      return /glasgow [3-8]\b|anisocor|mydriase|coma|aggravation|engagement/.test(b) || grave ? 'grave' : 'surveillance';
    default:
      return null;
  }
}

/** Ce que décide le spécialiste selon la réponse donnée. */
function decision(f, reponse) {
  switch (f) {
    case 'USIC':
      return reponse === 'st_plus'
        ? 'Je le prends en salle de coronarographie directement, sans passer par les urgences. J\'appelle l\'équipe.'
        : 'D\'accord, je le prends à l\'USIC pour la surveillance et le bilan.';
    case 'UNV':
      return reponse === 'moins_4h30'
        ? 'Alerte thrombolyse : admission directe en imagerie, je préviens l\'IRM et l\'équipe de l\'UNV.'
        : 'Hors délai pour la thrombolyse, mais je le prends en UNV : passage direct par l\'imagerie, on discutera la thrombectomie.';
    case 'DECHOC':
      return reponse === 'instable'
        ? 'On l\'attend au déchocage, je déclenche le trauma team et je fais monter du sang.'
        : 'Je le prends au déchocage pour le bilan lésionnel.';
    case 'REA':
      return 'D\'accord, j\'ai un lit, admission directe en réanimation.';
    case 'BLOC':
      return reponse === 'instable'
        ? 'On ouvre la salle : montez-le directement au bloc, sans passer par les urgences. Je fais préparer du sang O négatif.'
        : 'D\'accord : scanner d\'abord à l\'arrivée, je reste au bloc, appelez-moi dès qu\'il est passé.';
    case 'SAU_PED':
      return reponse === 'grave'
        ? 'On l\'attend en réanimation pédiatrique, je préviens l\'équipe.'
        : 'D\'accord, envoyez-le aux urgences pédiatriques, on le surveillera là-bas.';
    case 'BRULES':
      return reponse === 'grave'
        ? 'Je le prends au centre des brûlés directement, on prépare le box. Pensez au remplissage et à la protection thermique.'
        : 'Ça ne relève pas du centre des brûlés : urgences de proximité, on le reverra en consultation si besoin. Bon, envoyez-le, je préviens.';
    case 'CAISSON':
      return reponse === 'criteres'
        ? 'Indication de caisson : je le prends pour une séance d\'oxygénothérapie hyperbare, oxygène au masque haute concentration pendant le transport.'
        : 'Pas d\'indication de caisson : oxygène normobare au masque, urgences de proximité. Je vous le prends quand même si vous préférez.';
    case 'MATER':
      return reponse === 'urgence'
        ? 'On l\'attend directement en salle de naissance, je préviens l\'anesthésiste.'
        : 'D\'accord, envoyez-la aux urgences gynécologiques.';
    case 'PSY':
      return reponse === 'contrainte'
        ? 'D\'accord. Il passe d\'abord par l\'accueil psychiatrique pour le certificat d\'admission en soins sans consentement, prévoyez l\'accompagnement des forces de l\'ordre si besoin.'
        : 'D\'accord, je le reçois à l\'accueil psychiatrique, on l\'hospitalisera en soins libres.';
    case 'OPHTALMO':
      return reponse === 'urgent'
        ? 'Envoyez-le directement aux urgences ophtalmologiques. Si c\'est chimique, qu\'on lave l\'œil abondamment pendant tout le transport.'
        : 'Ça peut passer aux urgences ophtalmologiques, mais sans transport sanitaire urgent. D\'accord, je le vois.';
    case 'MAIN':
      return reponse === 'amputation'
        ? 'Je le prends au bloc SOS Mains pour une réimplantation. Le segment au sec dans un sachet, le sachet sur de la glace, jamais en contact direct. À jeun.'
        : 'D\'accord, envoyez-le à SOS Mains, on l\'opère dans la foulée. Qu\'il reste à jeun.';
    case 'NEUROCHIR':
      return reponse === 'grave'
        ? 'Scanner cérébral dès l\'arrivée, je préviens le bloc. Intubé, ventilé, tête droite, pas d\'hypotension.'
        : 'D\'accord : scanner à l\'arrivée, surveillance neurologique, je le verrai après l\'imagerie.';
    default:
      return 'D\'accord, envoyez-le aux urgences.';
  }
}

/** Nombre de lits maximal d'un service selon l'établissement (CHU, CH, clinique). */
function litsMax(h, service) {
  const base = { CHU: 8, CH: 5, Clinique: 4 }[h.type] || 4;
  // Services d'accueil (ophtalmo, main, psychiatrie) : plus de places.
  if (service === 'BLOC') return 2; // salles d'urgence
  return ['PSY', 'OPHTALMO', 'MAIN'].includes(service) ? base + 2 : base;
}

/** Lits disponibles au départ : entre la moitié et le maximum du service. */
function litsInitiaux(hopitaux, random, aleatoire = true) {
  const lits = {};
  for (const h of hopitaux) {
    lits[h.id] = {};
    for (const s of h.services) {
      if (s === 'SAU') continue;
      const max = litsMax(h, s);
      const min = Math.ceil(max / 2);
      lits[h.id][s] = aleatoire ? min + Math.floor(random() * (max - min + 1)) : max - 1;
    }
  }
  return lits;
}

const LOURDS = ['DECHOC', 'BLOC', 'REA', 'USIC', 'UNV', 'NEUROCHIR', 'BRULES'];
const LEGERS = ['MAIN', 'OPHTALMO', 'PSY', 'CAISSON', 'MATER'];
const URGENCES = ['SAU', 'SAU_PED'];

/**
 * Le service choisi par le régulateur convient-il au patient ? L'orientation
 * plausible n'est qu'une aide : le régulateur reste libre. Seule une
 * orientation vraiment mauvaise est refusée.
 * @returns {'ok'|'discutable'|'pas_pour_nous'|'absurde'}
 *  - ok : le bon service, ou un choix raisonnable ;
 *  - discutable : accepté, avec une remarque (perte de chance possible) ;
 *  - pas_pour_nous : un service spécialisé poli, mais qui refuse ;
 *  - absurde : le spécialiste s'énerve et refuse (ACR en SOS Mains…).
 */
function compatibilite({ requis, service, age = null, arret = false, grave = false }) {
  if (!service || service === requis) return 'ok';
  const adulte = age !== null && age !== undefined && age >= 18;
  const enfant = age !== null && age !== undefined && age < 15;
  if (arret) return ['REA', 'DECHOC', 'USIC', 'SAU', 'SAU_PED'].includes(service) && !(service === 'SAU_PED' && adulte) ? 'discutable' : 'absurde';
  if (service === 'SAU_PED') return adulte ? 'absurde' : 'discutable';
  if (service === 'SAU') {
    if (LOURDS.includes(requis)) return 'discutable';
    return enfant && requis === 'SAU_PED' ? 'discutable' : 'ok';
  }
  // Services « légers » ou très spécialisés : seulement leurs patients.
  if (LEGERS.includes(service)) return grave || LOURDS.includes(requis) ? 'absurde' : URGENCES.includes(requis) || !requis ? 'pas_pour_nous' : 'absurde';
  // Réanimation, déchocage : un patient des urgences y est mal orienté, mais pris.
  if (['REA', 'DECHOC'].includes(service)) {
    if (['REA', 'DECHOC', 'BLOC', 'NEUROCHIR', 'BRULES', 'USIC', 'UNV'].includes(requis)) return 'discutable';
    return grave ? 'discutable' : 'pas_pour_nous';
  }
  // Bloc : les urgences chirurgicales vitales (déchocage, dissection).
  if (service === 'BLOC') {
    if (['DECHOC', 'NEUROCHIR'].includes(requis)) return 'discutable';
    return grave ? 'discutable' : 'pas_pour_nous';
  }
  // USIC, UNV, neurochirurgie, brûlés : leur spécialité seulement.
  if (URGENCES.includes(requis) || !requis) return 'pas_pour_nous';
  return 'absurde';
}

module.exports = { compatibilite, FILIERES, filiere, verite, decision, litsInitiaux, litsMax, ageAns };
