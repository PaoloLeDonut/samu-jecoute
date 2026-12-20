// Réponses logiques à un appel sans moyen de secours : renseignement ou
// réorientation donnée par l'ARM (pharmacie de garde, 17, 115…), décision
// du médecin régulateur (conseil, médecin de garde, dentiste…).
//
// Elles sont déduites du bilan de la variante (ce que le centre 15 a fait
// au final) ; une variante peut aussi les donner elle-même :
//   v(…, { orientations: ['info_pharmacie', 'pharmacie'] }).
// Sert à l'appelant (il remercie, ou dit que ce n'est pas ce qu'il demande)
// et à l'audit : chaque appel doit avoir au moins une réponse possible.

/** Renseignements et réorientations de l'ARM (consignes du groupe « orienter »). */
const REGLES_ARM = [
  ['info_pharmacie', /pharmacie de garde|3237/i],
  ['info_medecin_garde', /médecin de garde|médecin généraliste|téléconsultation/i],
  ['info_dentiste', /dentiste|orthodontiste/i],
  ['reorienter_17', /vers le 17|tapage|\bFDO informées/i],
  ['reorienter_18', /vers le 18|transf\w* aux (sapeurs-)?pompiers|transf\w* au CTA/i],
  ['reorienter_115', /\b115\b|CCAS|maraude|restos du cœur/i],
  ['ecoute', /ligne d'écoute|isolée?\b.*(écoute|parler)|appel pour parler/i],
  ['reorienter_prive', /désinsectiseur|élagueur|associations/i],
  ['info_admin', /procédure écrite|certificat de non|arrêt de travail|pas du ressort du 15/i],
  ['transport_prive', /transport programmé|ambulance privée|taxi conventionné|sociétés d'ambulances/i],
  ['transfert_cross', /\bCROSS\b|\b196\b/],
  ['rappel_cadre', /canular|malveillant|rappel du cadre|itératif|usage du 15|appel de poche|erreur de numéro|jouant avec le téléphone/i],
  ['medecin_traitant', /médecin traitant|son médecin|pédiatre/i],
  ['mmg', /maison médicale/i],
  ['urgences_moyens', /propres moyens/i],
];

/** Décisions du médecin régulateur (voir horaires.EFFECTEURS). */
const REGLES_MR = [
  ['conseil', /conseil|réassur|rassur|information donnée|surveillance|écoute|calm(e|ée?)\b|douche/i],
  ['pharmacie', /pharmacie|pharmacien/i],
  ['medecin_traitant', /médecin traitant|son médecin|médecin dans les 24|consultation médicale|consultation( médicale)? dans la journée|médecin si|médecin \/|chez le médecin|généraliste/i],
  ['mmg', /maison médicale/i],
  ['urgences_moyens', /urgences|propres moyens/i],
  ['pdsa', /médecin de garde|certificat de décès|évaluation médicale à domicile|demande de médecin|garde à vue|réquisition/i],
  ['sos', /médecin de garde|certificat de décès|évaluation médicale à domicile|garde à vue/i],
  ['dentiste', /dentiste|orthodont/i],
  ['infirmier', /infirmi|\bHAD\b/i],
  ['specialiste', /ORL|ophtalmo|gynéco|spécialisée|\bCMP\b|CSAPA|addictologie|doppler|radiographie|consultation pour|consultation \(/i],
];

const ARM = REGLES_ARM.map(([id]) => id);

/** Réponses logiques (ids de consignes ARM et de décisions MR) d'une variante. */
function orientationsVariante(v) {
  if (!v) return { arm: [], mr: [] };
  if (v.orientations) {
    return { arm: v.orientations.filter((x) => ARM.includes(x)), mr: v.orientations.filter((x) => !ARM.includes(x) || ['medecin_traitant', 'mmg', 'urgences_moyens'].includes(x)) };
  }
  const t = v.bilan || '';
  return {
    arm: REGLES_ARM.filter(([, re]) => re.test(t)).map(([id]) => id),
    mr: REGLES_MR.filter(([, re]) => re.test(t)).map(([id]) => id),
  };
}

// Ce que l'appelant demande, s'il se trompe de réponse (« moi je cherche… »).
const BESOINS = {
  info_pharmacie: 'une pharmacie de garde',
  info_medecin_garde: 'un médecin',
  info_dentiste: 'un dentiste',
  reorienter_17: 'que quelqu\'un fasse cesser ça',
  reorienter_18: 'que les pompiers viennent',
  reorienter_115: 'un endroit où aller ce soir',
  ecoute: 'juste parler à quelqu\'un',
  reorienter_prive: 'savoir qui appeler pour ça',
  info_admin: 'savoir comment faire ma démarche',
  transport_prive: 'un transport pour mon rendez-vous',
  medecin_traitant: 'savoir si je dois voir un médecin',
  mmg: 'savoir où aller pour me faire soigner',
  transfert_cross: 'des secours en mer',
};

// Remerciement quand la réponse tombe juste.
const MERCI = {
  info_pharmacie: 'Le 3237… d\'accord, je note. Merci beaucoup, bonne soirée !',
  info_medecin_garde: 'Le 116 117, d\'accord, je les appelle. Merci !',
  info_dentiste: 'Le dentiste de garde, d\'accord, je note le numéro. Merci beaucoup.',
  reorienter_17: 'Ah, c\'est la police qu\'il faut appeler ? D\'accord, je fais le 17. Merci.',
  reorienter_18: 'Les pompiers, d\'accord, je reste en ligne. Merci !',
  reorienter_115: 'Le 115… d\'accord, je vais les appeler. Merci de m\'avoir écouté.',
  ecoute: 'Le 3114… d\'accord. Merci… ça m\'a fait du bien de parler un peu.',
  reorienter_prive: 'Ah bon, ce n\'est pas vous ? D\'accord, je vais trouver quelqu\'un. Merci.',
  info_admin: 'D\'accord, je ferai la démarche comme ça. Merci, au revoir.',
  transport_prive: 'D\'accord, j\'appelle une ambulance avec l\'ordonnance. Merci.',
  rappel_cadre: '… (on raccroche)',
  transfert_cross: 'Le CROSS… d\'accord, je reste en ligne. Merci, faites vite !',
};

// Réponse quand la réorientation ne correspond pas à la demande.
const A_COTE = {
  transfert_cross: 'Le CROSS ? Mais on n\'est pas en mer, on est à quai, dans le port ! Envoyez quelqu\'un ici !',
  rappel_cadre: 'Pardon ? Mais j\'appelle pour une vraie raison, moi !',
};

/** Transfert au CROSS à tort : l'appelant dit où il est (plage, port, à terre). */
function crossAcote(v) {
  const t = [v && v.titre, v && v.pitch, ...((v && v.lieux) || []).map((l) => l && l.adresse)].join(' ');
  if (/plage|sable|baign|kite|paddle|bord de l'eau|bord de mer/i.test(t)) {
    return 'Le CROSS ? Mais on est sur la plage, c\'est juste au bord, pas au large ! Envoyez quelqu\'un ici, au poste de secours !';
  }
  if (/port|quai|ponton|amarr/i.test(t)) return A_COTE.transfert_cross;
  return 'Le CROSS ? Mais on n\'est pas en mer, on est à terre ! Envoyez quelqu\'un ici !';
}

/**
 * Réaction de l'appelant à un renseignement ou une réorientation de l'ARM.
 * @returns {string|null} null si la consigne n'est pas une orientation
 */
function reactionOrientation(consigneId, v, grave, canular) {
  if (!ARM.includes(consigneId) || ['medecin_traitant', 'mmg', 'urgences_moyens'].includes(consigneId)) return null;
  // Navire en mer : le transfert au CROSS est la bonne réponse, même grave.
  if (consigneId === 'transfert_cross' && !canular) return orientationsVariante(v).arm.includes(consigneId) ? MERCI.transfert_cross : crossAcote(v);
  if (canular) return consigneId === 'rappel_cadre' ? MERCI.rappel_cadre : 'Ouais ouais… (rires)';
  if (grave) return 'Mais c\'est grave, là ! Il faut envoyer quelqu\'un, pas me donner un numéro !';
  const { arm } = orientationsVariante(v);
  if (arm.includes(consigneId)) return MERCI[consigneId] || 'D\'accord, merci.';
  if (A_COTE[consigneId]) return A_COTE[consigneId];
  const besoin = arm.map((x) => BESOINS[x]).find(Boolean);
  return besoin ? `Euh… ce n'est pas vraiment ma question. Moi, je voudrais ${besoin}.`
    : 'Euh… d\'accord… mais pour mon problème, je fais quoi, moi ?';
}

module.exports = { REGLES_ARM, REGLES_MR, ARM, orientationsVariante, reactionOrientation };
