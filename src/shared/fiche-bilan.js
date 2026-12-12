// Fiche BILAN remplie à partir d'un bilan télétransmis (VSAV, ASSU, SMUR…) :
// chaque rubrique du texte du bilan est rangée dans le champ correspondant
// de la fiche (circonstances, constantes, ATCD, gestes, demande…).

const premier = (texte, re) => {
  const m = String(texte || '').match(re);
  return m ? m[1].trim() : '';
};

/** Découpe « Rubrique : contenu » ligne par ligne (« ATCD : … Traitement : … » compris). */
function rubriques(texte) {
  const r = {};
  for (const ligne of String(texte || '').split('\n')) {
    const propre = ligne.replace(/^\[[^\]]*\]\s*/, '').trim();
    if (!propre || /^BILAN\b/i.test(propre)) continue;
    // Une ligne peut porter plusieurs rubriques : « ATCD : … Traitement : … Allergies : … ».
    const morceaux = propre.split(/\.\s+(?=(?:Traitements?|Allergies?)\s*:)/i);
    for (const m of morceaux) {
      const i = m.indexOf(' : ');
      if (i < 0) { r.divers = [r.divers, m].filter(Boolean).join(' '); continue; }
      const cle = m.slice(0, i).trim().toLowerCase();
      const val = m.slice(i + 3).trim().replace(/\.$/, '');
      r[cle] = r[cle] ? `${r[cle]} ${val}` : val;
    }
  }
  return r;
}

/**
 * @param {string} texte texte du bilan
 * @param {string} [vehicule] nom du moyen qui transmet
 * @returns {object} champs de la fiche (seulement ceux trouvés)
 */
function ficheDepuisBilan(texte, vehicule = '') {
  const r = rubriques(texte);
  const tout = String(texte || '');
  const f = {};
  const mettre = (cle, val) => { if (val) f[cle] = String(val).trim(); };
  mettre('vehicule', vehicule);
  mettre('circonstances', r.circonstances || r.histoire || r['circonstances / histoire']);
  mettre('conscience', r.conscience || r.neurologique);
  mettre('glasgow', premier(tout, /Glasgow\s*(\d{1,2})/i));
  mettre('fr', premier(tout, /\bFR\s*(\d{1,2})/));
  mettre('spo2', premier(tout, /SpO2\s*(\d{2,3})\s*%/i));
  mettre('fc', premier(tout, /\bFC\s*(\d{2,3})/));
  mettre('ta', premier(tout, /\bTA\s*(\d{2,3}\s*\/\s*\d{2,3})/));
  mettre('trc', premier(tout, /\bTRC\s*([<>]?\s*\d+\s*s)/));
  mettre('glycemie', premier(tout, /glyc[ée]mie(?: capillaire)?\s*([\d,.]+\s*g\/L)/i));
  mettre('temperature', premier(tout, /T°\s*([\d,.]+)/));
  mettre('eva', premier(tout, /EVA\s*(\d{1,2})\s*\/\s*10/i));
  mettre('plaintes', [r.plaintes, r.constatations, r['cardio-vasculaire'] && `Cardio : ${r['cardio-vasculaire']}`,
    r.respiratoire && `Respi : ${r.respiratoire}`, r.abdomen && `Abdomen : ${r.abdomen}`].filter(Boolean).join(' · '));
  mettre('lesions', r['lésions / plaintes'] || r['lésions'] || r.lesions);
  mettre('atcd', r.atcd || r['antécédents']);
  mettre('traitements', r.traitement || r.traitements);
  mettre('allergies', r.allergies || r.allergie);
  mettre('gestes', r.gestes || r['gestes en cours'] || r['thérapeutique']);
  const demande = r['décision'] || r.demande
    || premier(tout, /^(?:\[[^\]]*\]\s*)?((?:Victime en détresse|Demande|Fin de bilan|Transport|Laissé)[^\n]*)/m) || r.divers;
  mettre('demande', demande);
  mettre('notes', [r['hypothèse diagnostique'] && `Hypothèse : ${r['hypothèse diagnostique']}`,
    r['ecg 12 dérivations'] && `ECG : ${r['ecg 12 dérivations']}`].filter(Boolean).join(' · '));
  return f;
}

module.exports = { ficheDepuisBilan };
