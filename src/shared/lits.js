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
    specialiste: 'réanimateur pédiatrique',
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
function filiere({ motif, priorite, grave, age, force = null }) {
  // Filière désignée par le scénario (brûlé, monoxyde de carbone…).
  if (force) return { CATHE: 'USIC', THROMBOLYSE: 'UNV', TRAUMA: 'DECHOC' }[force] || force;
  if (!grave && !['P0', 'P1'].includes(priorite)) return null;
  const code = String(motif || '').split(' ')[0];
  if (code === 'CIRC01') return 'BRULES';
  if (code === 'TOX02') return 'CAISSON';
  if (age !== null && age !== undefined && age < 15 && !/^OBS/.test(code)) return 'SAU_PED';
  if (/^(CARD0[1-3])$/.test(code)) return 'USIC';
  if (/^NEUR01$/.test(code)) return 'UNV';
  if (/^OBS/.test(code)) return 'MATER';
  if (/^(TRAU|AVP|CIRC0[1-37])/.test(code)) return 'DECHOC';
  if (/^(ACR|TOX|RESP|NEUR0[23]|META0[1-5]|PSY02|CIRC0[4-6]|CIRC1)/.test(code)) return 'REA';
  return null;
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
      return /intub|acr|arret|glasgow [3-8]\b|noradre|detresse|choc|coma/.test(b) || grave ? 'defaillance' : 'stable';
    case 'SAU_PED':
      return grave ? 'grave' : 'stable';
    case 'BRULES': {
      const pct = Math.max(0, ...[...b.matchAll(/(\d+) ?%/g)].map((m) => Number(m[1])));
      return pct >= 20 || /visage|voies aeriennes|voix rauque|circulaire|electri|chimique|inhalation/.test(b) ? 'grave' : 'limitee';
    }
    case 'CAISSON':
      return /perte de connaissance|\bpc\b|coma|convuls|glasgow|enceinte|grossesse|confus|deficit|douleur thoracique|ecg anormal|troubles? (de la conscience|neuro)/.test(b) && !/pas de perte de connaissance/.test(b) ? 'criteres' : 'aucun';
    case 'MATER':
      return /hemorragi|eclampsi|accouchement|imminent|saign|premature|pre-eclampsie/.test(b) || grave ? 'urgence' : 'pas_urgence';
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
    case 'SAU_PED':
      return 'On l\'attend en réanimation pédiatrique, je préviens l\'équipe.';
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
    default:
      return 'D\'accord, envoyez-le aux urgences.';
  }
}

/** Lits disponibles au départ : 0 à 3 par service spécialisé. */
function litsInitiaux(hopitaux, random, aleatoire = true) {
  const lits = {};
  for (const h of hopitaux) {
    lits[h.id] = {};
    for (const s of h.services) {
      if (s === 'SAU') continue;
      lits[h.id][s] = aleatoire ? Math.floor(random() * 4) : 2;
    }
  }
  return lits;
}

module.exports = { FILIERES, filiere, verite, decision, litsInitiaux, ageAns };
