// Fiche BILAN remplie à partir d'un bilan télétransmis (VSAV, ASSU, VLSM,
// SMUR) : chaque rubrique du texte est rangée dans le champ correspondant de
// la fiche — constantes, Glasgow détaillé (Y, V, M), cases OUI / NON
// (perte de connaissance, orientation, pupilles, signes de lutte…), ECG,
// HemoCue, examen et thérapeutique du médecin.

const premier = (texte, re) => {
  const m = String(texte || '').match(re);
  return m ? m[1].trim() : '';
};

// Glasgow total → Y V M (même table que la rédaction des bilans).
const GLASGOW = {
  15: [4, 5, 6], 14: [4, 4, 6], 13: [3, 4, 6], 12: [3, 3, 6], 11: [3, 3, 5], 10: [2, 3, 5],
  9: [2, 2, 5], 8: [2, 2, 4], 7: [1, 2, 4], 6: [1, 1, 4], 5: [1, 1, 3], 4: [1, 1, 2], 3: [1, 1, 1],
};

// Niveau de détail de la fiche selon l'équipe.
const NIVEAUX = {
  VSAV: 'secouriste', ASSU: 'assu', VLSM: 'infirmier', VLM: 'medical', AR: 'medical', AR_PED: 'medical', HELI: 'medical', DRAGON: 'medical',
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
 * @param {string} [type] type du moyen (VSAV, ASSU, VLSM, VLM…)
 * @returns {object} champs de la fiche (seulement ceux trouvés)
 */
function ficheDepuisBilan(texte, vehicule = '', type = '') {
  const r = rubriques(texte);
  const tout = String(texte || '');
  const f = {};
  const mettre = (cle, val) => { if (val) f[cle] = String(val).trim(); };
  mettre('vehicule', vehicule);
  mettre('niveau', NIVEAUX[type]
    || (/BILAN MÉDICAL/.test(tout) ? 'medical' : /BILAN INFIRMIER/.test(tout) ? 'infirmier' : /BILAN SECOURISTE/.test(tout) ? 'secouriste' : ''));
  mettre('circonstances', r.circonstances || r.histoire || r['circonstances / histoire']);

  // ---- Neurologique ----
  const neuro = r.conscience || r.neurologique || '';
  const g = premier(tout, /Glasgow(?: pédiatrique)?\s*(\d{1,2})/i);
  mettre('glasgow', g);
  const yvm = tout.match(/\bY(\d)\s*V(\d)\s*M(\d)\b/);
  const comp = yvm ? yvm.slice(1, 4).map(Number) : GLASGOW[Number(g)];
  if (comp) [f.glasgow_y, f.glasgow_v, f.glasgow_m] = comp.map(String);
  if (neuro) {
    mettre('pci', /pas de perte de connaissance/i.test(neuro) ? 'non' : /perte de connaissance/i.test(neuro) ? 'oui' : '');
    mettre('oriente', /désorienté|confus|ralenti/i.test(neuro) ? 'non' : /orienté/i.test(neuro) ? 'oui' : '');
    if (/mydriase bilatérale aréactive/i.test(neuro)) Object.assign(f, { pupilles_sym: 'oui', pupille_d: 'non', pupille_g: 'non' });
    else if (/anisocorie|asymétrique/i.test(neuro)) {
      const cote = (neuro.match(/mydriase (droite|gauche)/i) || [])[1] || 'droite';
      Object.assign(f, { pupilles_sym: 'non', pupille_d: /droite/i.test(cote) ? 'non' : 'oui', pupille_g: /gauche/i.test(cote) ? 'non' : 'oui' });
    } else if (/pupilles symétriques et réactives/i.test(neuro)) Object.assign(f, { pupilles_sym: 'oui', pupille_d: 'oui', pupille_g: 'oui' });
    else if (/pupilles symétriques/i.test(neuro)) f.pupilles_sym = 'oui';
    mettre('deficit', /pas de déficit/i.test(neuro) ? 'non' : /déficit|hémipar|hémipl|aphasie/i.test(neuro) ? 'oui' : '');
    // Ce qui ne rentre dans aucune case (tonus du nourrisson, agitation…).
    const reste = neuro.split(/,\s+/).filter((c) => c && !/^Glasgow|orienté|perte de connaissance|pupille|mydriase|anisocorie|déficit|syndrome méningé|raideur/i.test(c));
    mettre('conscience', reste.join(', '));
  } else if (/Aucune réaction/i.test(tout)) {
    mettre('conscience', 'Aucune réaction à la stimulation');
  }

  // ---- Respiratoire ----
  const respi = r.ventilation || r.respiratoire || '';
  mettre('fr', premier(tout, /\bFR\s*(\d{1,2})/));
  mettre('spo2', premier(tout, /SpO2\s*(\d{2,3})\s*%/i));
  mettre('o2', premier(tout, /O2[^.,]*?(\d{1,2})\s*L\/min/i));
  if (respi && !/^Absente/i.test(respi)) {
    mettre('lutte', /pas de signe de lutte/i.test(respi) ? 'non' : /signes? de lutte|tirage|polypnée/i.test(respi) ? 'oui' : '');
    mettre('cyanose', /cyanose/i.test(respi) ? 'oui' : 'non');
  }
  if (r.respiratoire) mettre('auscultation', r.respiratoire.replace(/^FR \d+\/min, SpO2 \d+ % en air ambiant,?\s*/i, ''));

  // ---- Circulatoire ----
  const circ = r.circulation || r['cardio-vasculaire'] || '';
  mettre('fc', premier(tout, /\bFC\s*(\d{2,3})/));
  mettre('ta', premier(tout, /\bTA\s*(\d{2,3}\s*\/\s*\d{2,3})/));
  mettre('trc', premier(tout, /\bTRC\s*([<>]?\s*\d+\s*s)/));
  if (circ && !/^Pas de pouls/i.test(circ)) {
    mettre('pouls_regulier', /irrégulier/i.test(circ) ? 'non' : 'oui');
    mettre('paleur', /pâle|moite|sueurs/i.test(circ) ? 'oui' : 'non');
    mettre('marbrures', /pas de marbrures/i.test(circ) ? 'non' : /marbrures/i.test(circ) ? 'oui' : 'non');
  }

  // ---- Autres paramètres ----
  mettre('glycemie', premier(tout, /glyc[ée]mie(?: capillaire)?\s*([\d,.]+\s*g\/L)/i));
  mettre('temperature', premier(tout, /T°\s*([\d,.]+)/));
  mettre('eva', premier(tout, /EVA\s*(\d{1,2})\s*\/\s*10/i));
  mettre('hemocue', premier(tout, /HemoCue\s*:?\s*([\d,.]+\s*g\/dL)/i));
  mettre('ecg', r['ecg 12 dérivations'] || (r.scope ? `Scope : ${r.scope}` : ''));

  // ---- Lésions, terrain, prise en charge ----
  mettre('plaintes', [r.plaintes, r.constatations].filter(Boolean).join(' · '));
  mettre('lesions', r['lésions / plaintes'] || r['lésions'] || r.lesions);
  mettre('atcd', r.atcd || r['antécédents']);
  mettre('traitements', r.traitement || r.traitements);
  mettre('allergies', r.allergies || r.allergie);
  mettre('gestes', r.gestes || r['soins réalisés'] || r['gestes en cours']);
  mettre('examen', [r.neurologique && `Neuro : ${r.neurologique}`, r['cardio-vasculaire'] && `Cardio : ${r['cardio-vasculaire']}`,
    r.respiratoire && `Respi : ${r.respiratoire}`, r.abdomen && `Abdomen : ${r.abdomen}`, r.examen && `Examen : ${r.examen}`].filter(Boolean).join('\n'));
  mettre('hypothese', r['hypothèse diagnostique']);
  mettre('therapeutique', r['thérapeutique']);
  const demande = r['décision'] || r.demande
    || premier(tout, /^(?:\[[^\]]*\]\s*)?((?:Victime en détresse|Demande|Fin de bilan|Transport|Laissé)[^\n]*)/m) || r.divers
    // À défaut, la dernière ligne du bilan (« Conseil : … », « Orientation … »).
    || tout.trim().split('\n').pop().replace(/^\[[^\]]*\]\s*/, '');
  mettre('demande', demande);
  mettre('notes', [r['réévaluation à 10 min'] && `Réévaluation à 10 min : ${r['réévaluation à 10 min']}`,
    r['paramètres'] && /arrêt/i.test(r['paramètres']) ? `Paramètres : ${r['paramètres']}` : ''].filter(Boolean).join(' · '));
  return f;
}

module.exports = { ficheDepuisBilan, NIVEAUX };
