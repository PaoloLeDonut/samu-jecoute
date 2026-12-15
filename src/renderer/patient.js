// Onglet « Patient » : une sous-page par victime (Patient 1, Patient 2…),
// la fiche BILAN que l'ARM remplit sous la dictée du chef d'agrès (ou que le
// MR consulte), et la DÉCISION MÉDICALE (transport, renfort, laisser sur
// place, appeler le service). Partagé par la fenêtre d'appel et la fenêtre
// « dossier ».
/* global window, document, REF, htmlNovi, echapper, vecteurAttendu, formatHeure, estMR, htmlBilans, majHTMLOrientation, texteBilanHTML, htmlEcg, htmlOrientation, htmlPlausible, majHTML,
   gererClicBilan, accueilSousFenetres, libelleStatutVehicule, delaiArriveeMs, STATUTS_ENGAGEABLES */

// Fiche BILAN, par sections, dans l'ordre où le chef d'agrès dicte son bilan.
// Le niveau de détail suit l'équipe : secouriste (VSAV), ambulanciers (ASSU,
// + HemoCue), infirmier (VLSM, + ECG, auscultation), médecin (VLM, AR,
// hélico : + examen, hypothèse, thérapeutique).
const NIVEAUX_FICHE = [
  ['secouriste', 'VSAV (secouristes)'], ['assu', 'ASSU (ambulanciers)'], ['infirmier', 'VLSM (infirmier)'], ['medical', 'VLM / AR (médecin)'],
];
const RANG_NIVEAU = { secouriste: 0, assu: 1, infirmier: 2, medical: 3 };
const NIVEAU_DU_TYPE = { VSAV: 'secouriste', ASSU: 'assu', VLSM: 'infirmier', VLM: 'medical', AR: 'medical', AR_PED: 'medical', HELI: 'medical', DRAGON: 'medical' };
const GLASGOW_Y = [[4, 'spontanée'], [3, 'au bruit'], [2, 'à la douleur'], [1, 'aucune']];
const GLASGOW_V = [[5, 'orientée'], [4, 'confuse'], [3, 'inappropriée'], [2, 'incompréhensible'], [1, 'aucune']];
const GLASGOW_M = [[6, 'obéit'], [5, 'orientée'], [4, 'évitement'], [3, 'flexion'], [2, 'extension'], [1, 'aucune']];

const SECTIONS_FICHE = [
  { titre: 'Intervention', champs: [
    { id: 'vehicule', label: 'Moyen sur place', court: true },
    { id: 'niveau', label: 'Bilan de', type: 'choix', options: NIVEAUX_FICHE, court: true },
    { id: 'circonstances', label: 'Circonstances', zone: true },
  ] },
  { titre: 'Neurologique', champs: [
    { id: 'glasgow_y', label: 'Glasgow Y (yeux)', type: 'choix', options: GLASGOW_Y.map(([n, l]) => [String(n), `${n} — ${l}`]), court: true },
    { id: 'glasgow_v', label: 'V (verbal)', type: 'choix', options: GLASGOW_V.map(([n, l]) => [String(n), `${n} — ${l}`]), court: true },
    { id: 'glasgow_m', label: 'M (moteur)', type: 'choix', options: GLASGOW_M.map(([n, l]) => [String(n), `${n} — ${l}`]), court: true },
    { id: 'glasgow', label: 'Glasgow total', type: 'total', court: true },
    { id: 'pci', label: 'PCI (perte de connaissance initiale)', type: 'ouinon' },
    { id: 'oriente', label: 'Orienté temps / espace', type: 'ouinon' },
    { id: 'pupilles_sym', label: 'Pupilles symétriques', type: 'ouinon' },
    { id: 'pupille_d', label: 'Réactivité pupille droite', type: 'ouinon' },
    { id: 'pupille_g', label: 'Réactivité pupille gauche', type: 'ouinon' },
    { id: 'deficit', label: 'Déficit moteur', type: 'ouinon' },
    { id: 'conscience', label: 'Remarques neuro', large: true },
  ] },
  { titre: 'Respiratoire', champs: [
    { id: 'fr', label: 'FR (/min)', court: true },
    { id: 'spo2', label: 'SpO2 (%)', court: true },
    { id: 'o2', label: 'O2 (L/min)', court: true },
    { id: 'lutte', label: 'Signes de lutte', type: 'ouinon' },
    { id: 'cyanose', label: 'Cyanose', type: 'ouinon' },
    { id: 'auscultation', label: 'Auscultation', large: true, min: 'infirmier' },
  ] },
  { titre: 'Circulatoire', champs: [
    { id: 'fc', label: 'FC (/min)', court: true },
    { id: 'ta', label: 'TA (mmHg)', court: true },
    { id: 'trc', label: 'TRC', court: true },
    { id: 'pouls_regulier', label: 'Pouls régulier', type: 'ouinon' },
    { id: 'paleur', label: 'Pâleur / sueurs', type: 'ouinon' },
    { id: 'marbrures', label: 'Marbrures', type: 'ouinon' },
  ] },
  { titre: 'Autres paramètres', champs: [
    { id: 'glycemie', label: 'Glycémie', court: true },
    { id: 'temperature', label: 'T° (°C)', court: true },
    { id: 'eva', label: 'EVA (/10)', court: true },
    { id: 'hemocue', label: 'HemoCue (g/dL)', court: true, min: 'assu' },
    { id: 'ecg', label: 'ECG 12 dérivations', large: true, min: 'infirmier' },
  ] },
  { titre: 'Lésions et terrain', champs: [
    { id: 'plaintes', label: 'Plaintes', zone: true },
    { id: 'lesions', label: 'Lésions', zone: true },
    { id: 'atcd', label: 'Antécédents' },
    { id: 'traitements', label: 'Traitements' },
    { id: 'allergies', label: 'Allergies' },
  ] },
  { titre: 'Prise en charge', champs: [
    { id: 'examen', label: 'Examen clinique', zone: true, min: 'medical' },
    { id: 'hypothese', label: 'Hypothèse diagnostique', large: true, min: 'medical' },
    { id: 'gestes', label: 'Gestes / soins réalisés', zone: true },
    { id: 'therapeutique', label: 'Thérapeutique', zone: true, min: 'medical' },
    { id: 'demande', label: 'Demande du chef d\'agrès / de l\'équipe', large: true },
    { id: 'notes', label: 'Notes', zone: true },
  ] },
];

/** Total de Glasgow d'après Y, V et M ('' s'il en manque un). */
function totalGlasgow(y, v, m) {
  return y && v && m ? String(Number(y) + Number(v) + Number(m)) : '';
}

/** Niveau de détail de la fiche : choisi, sinon celui du moyen sur place, sinon secouriste. */
function niveauFiche(fiche, d, etat, vid) {
  if (fiche.niveau && RANG_NIVEAU[fiche.niveau] !== undefined) return fiche.niveau;
  const parNom = fiche.vehicule && etat && etat.vehicules.find((v) => v.nom === fiche.vehicule);
  if (parNom && NIVEAU_DU_TYPE[parNom.type]) return NIVEAU_DU_TYPE[parNom.type];
  const b = d && [...d.bilans].reverse().find((x) => (x.victimeId || 'V1') === vid);
  const v = b && etat && etat.vehicules.find((x) => x.id === b.vehiculeId);
  return (v && NIVEAU_DU_TYPE[v.type]) || 'secouriste';
}

/** Un médecin régulateur est-il connecté ? */
function mrConnecte(etat) {
  return Object.values(etat.operateurs).some((o) => o.connecte && o.fonction === 'MR');
}

/** Peut-on prendre la décision médicale depuis ce poste ? */
function peutDeciderIci(etat) {
  return estMR(etat) || !mrConnecte(etat);
}

/**
 * Victimes du dossier : celles du moteur (plusieurs victimes sur place), ou
 * autant de patients que le « nombre de victimes » saisi.
 */
function victimesDuDossier(d) {
  if (d.victimes && d.victimes.length) return d.victimes.map((x) => ({ id: x.id, label: x.label, statut: x.statut, orientation: x.orientation, moteur: true }));
  const n = Math.max(1, Math.min(12, parseInt(d.circonstances && d.circonstances.nbVictimes, 10) || 1));
  return Array.from({ length: n }, (_, i) => ({ id: `V${i + 1}`, label: i ? '' : 'patient principal', statut: null, orientation: i ? null : d.orientation, moteur: i === 0 }));
}

/** Patient auquel un moyen du dossier est rattaché ('V1' par défaut). */
function patientDuMoyen(d, vehiculeId, etat) {
  if (d.victimes && d.victimes.length) {
    const v = etat && etat.vehicules.find((x) => x.id === vehiculeId);
    return (v && v.mission && v.mission.victimeId) || 'V1';
  }
  return (d.affectations && d.affectations[vehiculeId]) || 'V1';
}

/** Moyens auprès d'une victime (tous les moyens actifs s'il n'y en a qu'une). */
function moyensDeLaVictime(d, etat, vid) {
  return etat.vehicules.filter((v) => v.dossierId === d.id && patientDuMoyen(d, v.id, etat) === vid);
}

/** Bilans reçus pour une victime (les bilans dictés au téléphone et pas encore transmis restent cachés). */
function bilansDeLaVictime(d, vid, tous = true) {
  const avecVictimes = d.victimes && d.victimes.length;
  return d.bilans.filter((b) => !b.masque && (tous || !b.traite)
    && (avecVictimes ? (b.victimeId || 'V1') === vid
      : ((d.affectations && b.vehiculeId && d.affectations[b.vehiculeId]) || 'V1') === vid));
}

/** Barre de l'onglet Patient : sous-onglets par victime, BILAN, DÉCISION MÉDICALE, moyens auprès d'elle. */
function htmlBarrePatient(d, etat, vid) {
  if (!d) return '';
  const victimes = victimesDuDossier(d);
  const victime = victimes.find((x) => x.id === vid) || victimes[0];
  const moyens = moyensDeLaVictime(d, etat, victime.id);
  const bilans = bilansDeLaVictime(d, victime.id);
  const enDictee = d.bilans.some((b) => b.masque);
  const fiche = (d.fiches || {})[victime.id];
  const orientation = victime.orientation || (victime.id === 'V1' && !d.victimes ? d.orientation : null);
  const decision = peutDeciderIci(etat);
  // Affecter à ce patient un moyen du dossier rattaché à un autre patient.
  const autres = victimes.length > 1 ? etat.vehicules.filter((v) => v.dossierId === d.id
    && patientDuMoyen(d, v.id, etat) !== victime.id) : [];
  const affecter = autres.length ? `<label class="affecter-patient">Affecter à ce patient :
      <select data-affecter-patient="${victime.id}"><option value="">— moyen du dossier —</option>
        ${autres.map((v) => `<option value="${v.id}">${echapper(v.nom)} (patient ${patientDuMoyen(d, v.id, etat).slice(1)}, ${echapper(libelleStatutVehicule(v))})</option>`).join('')}
      </select></label>` : '';
  return `<div class="resume-patient">
      <div><b>${echapper(victime.label ? `Patient ${victime.id.slice(1)} — ${victime.label}` : `Patient ${victime.id.slice(1)}`)}</b>
        ${orientation ? ` — <span class="orientation-faite">${echapper(orientation)}</span>` : ''}</div>
      <div>Moyens : ${moyens.length ? moyens.map((v) => `${echapper(v.nom)} <i>(${echapper(libelleStatutVehicule(v))})</i>`).join(', ') : '<i>aucun moyen auprès de ce patient</i>'}
        ${affecter}</div>
      <div>Bilans : ${bilans.length ? `${bilans.length} reçu${bilans.length > 1 ? 's' : ''}${bilans.some((b) => !b.traite) ? ' — <b class="alerte">à traiter</b>' : ''}` : '<i>aucun</i>'}
        ${enDictee ? ' — <b>bilan dicté au téléphone en cours</b>' : ''}${fiche ? ` — fiche remplie par ${echapper(fiche.par || '?')}` : ''}</div>
      <div class="boutons-patient">
        <button type="button" class="btn btn-bilan-patient" data-fiche-patient="${victime.id}" data-vue-fiche="bilan">BILAN</button>
        <button type="button" class="btn btn-bleu" data-fiche-patient="${victime.id}" data-vue-fiche="decision" ${decision ? '' : 'disabled title="Décision réservée au médecin régulateur"'}>DÉCISION MÉDICALE</button>
      </div>
    </div>`;
}

// ---- Fenêtre « fiche patient » (BILAN / DÉCISION MÉDICALE) -----------------

const fichePatient = { dossierId: null, vid: null, vue: 'bilan', minuteries: new Map(), envoyer: null };

const modalePatient = document.createElement('div');
modalePatient.className = 'modale-fond modale-patient-fond';
modalePatient.hidden = true;
modalePatient.innerHTML = `<div class="modale fenetre-xp modale-patient">
  <div class="titre-modale"><span data-titre-fiche></span><button type="button" class="fermer-modale" data-fermer-fiche title="Fermer (Échap)">✕</button></div>
  <div class="onglets onglets-fiche">
    <button type="button" class="onglet" data-vue-fiche="bilan">BILAN</button>
    <button type="button" class="onglet" data-vue-fiche="decision">DÉCISION MÉDICALE</button>
  </div>
  <div class="corps-modale corps-fiche"><div data-vue="bilan"></div><div data-vue="decision" class="bilans-dossier"></div></div>
  <div class="boutons-modale"><span data-pied-fiche class="pied-fiche"></span><button type="button" class="btn" data-fermer-fiche>Fermer</button></div>
</div>`;
document.body.appendChild(modalePatient);

// Dans sa propre fenêtre (patient.html), la fiche occupe toute la fenêtre ;
// ailleurs, l'ouvrir demande cette fenêtre au processus principal.
const FICHE_SEULE = document.body.classList.contains('fenetre-fiche');

function ouvrirFichePatient(dossierId, vid, vue = 'bilan') {
  if (!FICHE_SEULE && window.samu.ouvrirFiche) {
    window.samu.ouvrirFiche(dossierId, vid || 'V1', vue);
    return;
  }
  Object.assign(fichePatient, { dossierId, vid: vid || 'V1', vue });
  modalePatient.hidden = false;
  modalePatient.querySelector('[data-vue="bilan"]').innerHTML = '';
  modalePatient.querySelector('[data-vue="bilan"]')._cle = null;
  if (window.__etatPatient) majFichePatient(window.__etatPatient);
}

function fermerFichePatient() {
  if (FICHE_SEULE) {
    // Saisies en attente : envoyées avant de fermer la fenêtre.
    for (const [champ, minuterie] of fichePatient.minuteries) {
      clearTimeout(minuterie);
      const el = modalePatient.querySelector(`[data-fiche="${champ}"]`);
      if (el) window.samu.dispatch({ type: 'SAISIR_FICHE', dossierId: fichePatient.dossierId, victimeId: fichePatient.vid, champs: { [champ]: el.value } });
    }
    fichePatient.minuteries.clear();
    window.samu.controleFenetre('fermer');
    return;
  }
  modalePatient.hidden = true;
  fichePatient.dossierId = null;
}

/** Formulaire de la fiche BILAN (construit une fois par victime et par niveau, puis tenu à jour). */
function htmlFormulaireFiche(fiche, actif, niveau) {
  const rang = RANG_NIVEAU[niveau] || 0;
  const dis = actif ? '' : 'disabled';
  const champ = (r) => {
    const val = fiche[r.id] || '';
    const classe = `champ-fiche ${r.court ? 'court' : ''} ${r.large || r.zone ? 'large' : ''} ${r.type === 'ouinon' ? 'case' : ''}`;
    if (r.type === 'ouinon') {
      return `<div class="${classe}"><span>${echapper(r.label)}</span><span class="ouinon" data-fiche-on="${r.id}">
        ${['oui', 'non'].map((x) => `<button type="button" data-val="${x}" class="${val === x ? 'actif' : ''}" ${dis}>${x.toUpperCase()}</button>`).join('')}</span></div>`;
    }
    if (r.type === 'choix') {
      return `<label class="${classe}"><span>${echapper(r.label)}</span><select data-fiche="${r.id}" ${dis}><option value=""></option>
        ${r.options.map(([v, l]) => `<option value="${v}" ${val === v ? 'selected' : ''}>${echapper(l)}</option>`).join('')}</select></label>`;
    }
    if (r.type === 'total') {
      return `<label class="${classe}"><span>${echapper(r.label)}</span><input data-fiche="${r.id}" value="${echapper(val)}" readonly class="total-glasgow" title="Calculé d'après Y + V + M" ${dis}></label>`;
    }
    return `<label class="${classe}"><span>${echapper(r.label)}</span>
      ${r.zone ? `<textarea rows="2" data-fiche="${r.id}" ${dis}>${echapper(val)}</textarea>` : `<input data-fiche="${r.id}" value="${echapper(val)}" ${dis}>`}</label>`;
  };
  return SECTIONS_FICHE.map((sec) => {
    const champs = sec.champs.filter((r) => !r.min || rang >= RANG_NIVEAU[r.min]);
    return champs.length ? `<fieldset class="section-fiche"><legend>${echapper(sec.titre)}</legend><div class="grille-fiche">${champs.map(champ).join('')}</div></fieldset>` : '';
  }).join('');
}

/** Moyens médicaux engageables en renfort (VLM, AR, VLSM, hélico), du plus rapide au plus lent. */
function htmlRenfortMedical(d, etat, vid) {
  const lieu = d.localisation;
  if (!lieu || d.statut === 'termine') return '';
  const moyens = moyensDeLaVictime(d, etat, vid);
  const MEDECIN = ['VLM', 'AR', 'AR_PED', 'HELI', 'DRAGON'];
  // Un médecin est déjà là (ou en route) : pas de renfort à proposer.
  if (moyens.some((v) => MEDECIN.includes(v.type))) return '';
  // Une VLSM (infirmier) est déjà là : seul un SMUR peut renforcer.
  const vlsm = moyens.some((v) => v.type === 'VLSM');
  const types = vlsm ? MEDECIN : [...MEDECIN, 'VLSM'];
  // Demande d'infirmier (bilan flash) : les VLSM d'abord ; demande de SMUR : les médecins d'abord.
  const flash = bilansDeLaVictime(d, vid).find((b) => b.type === 'flash' && !b.traite && !b.masque);
  const infirmier = !vlsm && flash && /infirmier/i.test(flash.demande || '');
  const rang = (v) => (!flash ? 0 : (v.type === 'VLSM') === infirmier ? 0 : 1);
  const now = Date.now();
  const options = etat.vehicules
    .filter((v) => types.includes(v.type) && STATUTS_ENGAGEABLES.includes(v.statut))
    .map((v) => ({ v, delai: delaiArriveeMs(v, lieu, now) }))
    .sort((a, b) => rang(a.v) - rang(b.v) || a.delai - b.delai)
    // Les 6 plus proches de chaque catégorie (infirmier / SMUR).
    .filter(function garder({ v }) { const k = v.type === 'VLSM' ? 'i' : 'm'; this[k] = (this[k] || 0) + 1; return this[k] <= 6; }, {})
    .map(({ v, delai }) => `<option value="${v.id}">${echapper(v.nom)} (${v.type === 'VLSM' ? 'infirmier' : 'SMUR'}) — ${Math.max(1, Math.round(delai / 60000))} min</option>`)
    .join('');
  return `<div class="renfort-medical${flash ? ' renfort-flash' : ''}"><b>${vlsm ? 'Renfort SMUR' : 'Renfort médical (SMUR / infirmier)'} :</b>
    <select data-renfort-medical data-garder="renfort-${d.id}-${vid || ''}">${options || '<option value="">Aucun moyen médical disponible</option>'}</select>
    <button type="button" class="btn btn-petit" data-engager-renfort="${d.id}" ${options ? '' : 'disabled'}>Engager</button>
    <span class="aide-renfort">L'équipe médicale passera son bilan et demandera l'orientation.</span></div>`;
}

/**
 * Décision médicale d'une victime : la demande du moyen sur place, le renfort
 * (bilan complémentaire), l'orientation plausible, puis hôpital et service.
 * Pas de bilan ici : il se lit dans la fenêtre BILAN.
 */
function htmlDecisionPatient(d, etat, vid) {
  if (!peutDeciderIci(etat)) return '<p class="vide">La décision médicale revient au médecin régulateur : transférez-lui l\'appel avec le bilan.</p>';
  const avecVictimes = d.victimes && d.victimes.length;
  if (!avecVictimes && vid !== 'V1' && !moyensDeLaVictime(d, etat, vid).length) {
    return '<p class="vide">Pas d\'équipe ni de bilan pour ce patient : engagez un moyen et affectez-le à ce patient.</p>';
  }
  const victime = victimesDuDossier(d).find((x) => x.id === vid);
  const fiche = (d.fiches || {})[vid] || {};
  const bilans = bilansDeLaVictime(d, vid).concat(d.bilans.filter((b) => b.masque && (b.victimeId || 'V1') === vid));
  const dernier = bilans[bilans.length - 1];
  const moyens = moyensDeLaVictime(d, etat, vid);
  const blocs = [];
  if (victime && victime.orientation) blocs.push(`<div class="orientation-faite">Décision prise : ${echapper(victime.orientation)}</div>`);
  // VLSM / VLM seule : orientation notée, l'équipe attend le moyen qui transporte.
  const enAttente = (d.orientationsEnAttente || {})[vid];
  if (enAttente && enAttente.vecteurId) {
    const vec = moyens.find((v) => v.id === enAttente.vecteurId);
    blocs.push(`<div class="orientation-attente">🚁 Évacuation par <b>${echapper(enAttente.vecteur)}</b> vers <b>${echapper(enAttente.hopital)}${enAttente.service ? ` (${echapper(REF.services[enAttente.service] || enAttente.service)})` : ''}</b>
      — ${vec && vec.mission ? `arrivée vers ${formatHeure(vec.mission.arriveeA)}, ` : ''}l'équipe sur place reste avec le patient jusqu'à la prise en charge, puis est désengagée.</div>`);
  } else if (enAttente) {
    const transport = moyens.find((v) => ['VSAV', 'ASSU', 'AR', 'AR_PED', 'HELI', 'DRAGON'].includes(v.type) && ['alerte', 'en_route'].includes(v.statut));
    blocs.push(`<div class="orientation-attente">🕒 Orientation décidée : <b>${echapper(enAttente.hopital)}${enAttente.service ? ` (${echapper(REF.services[enAttente.service] || enAttente.service)})` : ''}</b>
      — l'équipe reste sur place ${transport ? `en attendant ${echapper(transport.nom)}` : '<b>: engagez un VSAV, une ASSU, une AR ou un hélicoptère pour le transport</b>'}. Vous pouvez encore la modifier ci-dessous.</div>`);
  }
  // Demande du moyen sur place (fiche BILAN, à défaut le dernier bilan).
  const demande = fiche.demande || (dernier && (dernier.demande || '')) || '';
  blocs.push(`<div class="demande-moyen"><b>Demande du moyen${dernier ? ` (${echapper(dernier.vehicule)})` : ''} :</b> ${demande ? echapper(demande) : '<i>pas encore de bilan</i>'}</div>`);
  // Renfort SMUR / infirmier demandé (bilan flash) : à trancher.
  const flash = bilans.find((b) => b.type === 'flash' && !b.traite && !b.masque);
  if (flash) {
    blocs.push(`<div class="demande-renfort">⚠ ${echapper(flash.vehicule)} demande un renfort ${/infirmier/.test(flash.demande || '') ? 'infirmier' : 'SMUR'} :
      engagez-le ci-dessous, ou <button type="button" class="btn btn-petit" data-acquitter="${flash.id}" data-dossier-bilan="${d.id}">Pas de renfort</button></div>`);
  }
  // Renfort médical pour un bilan complémentaire (VSAV ou ASSU seul sur place).
  blocs.push(htmlRenfortMedical(d, etat, vid));
  const smurAttendu = moyens.find((v) => ['VLM', 'AR', 'AR_PED', 'HELI', 'DRAGON', 'VLSM'].includes(v.type) && !vecteurAttendu(d, v) && ['alerte', 'en_route', 'sur_place'].includes(v.statut));
  if (smurAttendu) blocs.push(`<div class="attente-smur-decision">En attente du bilan de ${echapper(smurAttendu.nom)} : c'est l'équipe médicale qui demandera l'orientation.</div>`);
  blocs.push(htmlPlausible(d, avecVictimes ? vid : null));
  // Orientation : hôpital puis service (ou réorientation après un refus).
  const refuses = moyens.filter((v) => v.mission && v.mission.refus);
  const aOrienter = moyens.filter((v) => ['bilan', 'sur_place'].includes(v.statut));
  if (refuses.length) {
    blocs.push(htmlOrientation(d, refuses, etat, avecVictimes ? vid : null, { refus: refuses[0].mission.refus }));
  } else if (!flash && !smurAttendu && aOrienter.length && !(victime && victime.orientation && victime.statut !== 'attente')) {
    blocs.push(htmlOrientation(d, aOrienter, etat, avecVictimes ? vid : null));
  } else if (!aOrienter.length && !(victime && victime.orientation)) {
    blocs.push('<p class="vide">Aucun moyen sur place auprès de ce patient pour l\'instant.</p>');
  }
  return blocs.join('');
}

/** Remet la fenêtre « fiche patient » à jour avec l'état reçu. */
function majFichePatient(etat) {
  window.__etatPatient = etat;
  if (modalePatient.hidden || !fichePatient.dossierId) return;
  const d = etat.dossiers.find((x) => x.id === fichePatient.dossierId);
  if (!d) { fermerFichePatient(); return; }
  const { vid, vue } = fichePatient;
  const victime = victimesDuDossier(d).find((x) => x.id === vid);
  modalePatient.querySelector('[data-titre-fiche]').textContent = `Dossier ${d.numero} — Patient ${vid.slice(1)}${victime && victime.label ? ` (${victime.label})` : ''}`;
  modalePatient.querySelectorAll('.onglets-fiche [data-vue-fiche]').forEach((b) => b.classList.toggle('actif', b.dataset.vueFiche === vue));
  const decisionPossible = peutDeciderIci(etat);
  modalePatient.querySelector('.onglets-fiche [data-vue-fiche="decision"]').disabled = !decisionPossible;
  modalePatient.querySelectorAll('[data-vue]').forEach((x) => { x.hidden = x.dataset.vue !== vue; });

  // Fiche BILAN : saisie (construite une fois, puis champs mis à jour hors focus).
  const zoneBilan = modalePatient.querySelector('[data-vue="bilan"]');
  const fiche = (d.fiches || {})[vid] || {};
  const ouvert = d.statut !== 'termine';
  const actif = ouvert && !fiche.terminee;
  const niveau = niveauFiche(fiche, d, etat, vid);
  const cle = `${d.id}|${vid}|${actif}|${niveau}`;
  if (zoneBilan._cle !== cle) {
    zoneBilan._cle = cle;
    zoneBilan.innerHTML = `<div class="etat-fiche" data-etat-fiche></div><div class="fiche-gauche">${htmlFormulaireFiche({ ...fiche, niveau }, actif, niveau)}<div data-ecg-fiche></div></div>`;
  } else {
    zoneBilan.querySelectorAll('[data-fiche]').forEach((el) => {
      const val = el.dataset.fiche === 'niveau' ? niveau : fiche[el.dataset.fiche] || '';
      if (document.activeElement !== el && !fichePatient.minuteries.has(el.dataset.fiche) && el.value !== val) el.value = val;
    });
    zoneBilan.querySelectorAll('[data-fiche-on]').forEach((el) => {
      const val = fiche[el.dataset.ficheOn] || '';
      el.querySelectorAll('button').forEach((b) => b.classList.toggle('actif', b.dataset.val === val));
    });
  }
  // Pas de bilan « tout fait » : la fiche se remplit d'après la dictée du chef
  // d'agrès (dialogue), ou directement avec les données télétransmises.
  const enDictee = d.bilans.some((b) => b.masque && (b.victimeId || 'V1') === vid);
  const origine = fiche.teletransmis
    ? `📡 Bilan télétransmis par ${echapper(String(fiche.par || '').replace(/ \(télétransmis\)$/, ''))}${fiche.a ? ` à ${formatHeure(fiche.a, true)}` : ''}`
    : enDictee ? '☎ Bilan dicté au téléphone par le chef d\'agrès : remplissez la fiche d\'après le dialogue.'
      : fiche.par ? `Fiche remplie par ${echapper(fiche.par)}` : 'Fiche vide : elle se remplit sous la dictée du chef d\'agrès, ou avec le bilan télétransmis.';
  majHTML(zoneBilan.querySelector('[data-etat-fiche]'), `<span>${origine}${fiche.terminee
    ? ` — <b>terminée</b>${fiche.termineePar ? ` par ${echapper(fiche.termineePar)}` : ''}` : ''}</span>
    ${ouvert ? (fiche.terminee
    ? '<button type="button" class="btn btn-petit" data-corriger-fiche>CORRIGER</button>'
    : '<button type="button" class="btn btn-petit btn-vert" data-terminer-fiche>TERMINER</button>') : ''}`);

  // ECG télétransmis : à lire par le médecin régulateur, sous la fiche.
  const ecgs = bilansDeLaVictime(d, vid).filter((b) => b.ecg);
  majHTML(zoneBilan.querySelector('[data-ecg-fiche]'), ecgs.map((b) => `<div class="ecg-fiche"><b>ECG télétransmis par ${echapper(b.vehicule)}</b>${htmlEcg(d, b, etat)}</div>`).join(''));

  // Décision médicale.
  if (vue === 'decision') majHTMLOrientation(modalePatient.querySelector('[data-vue="decision"]'), htmlDecisionPatient(d, etat, vid));
  const appelEnLigne = etat.appels.find((a) => a.dossierId === d.id && a.statut === 'prise_en_charge' && a.operateurId === window.samu.operateurId);
  modalePatient.querySelector('[data-pied-fiche]').innerHTML = !estMR(etat) && appelEnLigne && mrConnecte(etat)
    ? '<button type="button" class="btn btn-bleu" data-transferer-fiche>Transférer au MR</button>' : '';
}

modalePatient.addEventListener('input', (e) => {
  const el = e.target.closest('[data-fiche]');
  if (!el || !fichePatient.dossierId) return;
  const champ = el.dataset.fiche;
  // Listes (niveau, Glasgow) : envoyées tout de suite ; le total de Glasgow suit Y + V + M.
  if (el.tagName === 'SELECT') {
    const { dossierId, vid } = fichePatient;
    const champs = { [champ]: el.value };
    if (/^glasgow_[yvm]$/.test(champ)) {
      const lire = (k) => (modalePatient.querySelector(`[data-fiche="glasgow_${k}"]`) || {}).value || '';
      champs.glasgow = totalGlasgow(lire('y'), lire('v'), lire('m'));
      const total = modalePatient.querySelector('[data-fiche="glasgow"]');
      if (total) total.value = champs.glasgow;
    }
    window.samu.dispatch({ type: 'SAISIR_FICHE', dossierId, victimeId: vid, champs });
    return;
  }
  clearTimeout(fichePatient.minuteries.get(champ));
  const { dossierId, vid } = fichePatient;
  fichePatient.minuteries.set(champ, setTimeout(() => {
    fichePatient.minuteries.delete(champ);
    window.samu.dispatch({ type: 'SAISIR_FICHE', dossierId, victimeId: vid, champs: { [champ]: el.value } });
  }, 400));
});

modalePatient.addEventListener('click', (e) => {
  if (e.target.closest('[data-fermer-fiche]')) { fermerFichePatient(); return; }
  // Case OUI / NON : un second clic sur la même réponse l'efface.
  const on = e.target.closest('[data-fiche-on] button');
  if (on && !on.disabled && fichePatient.dossierId) {
    const groupe = on.closest('[data-fiche-on]');
    const val = on.classList.contains('actif') ? '' : on.dataset.val;
    groupe.querySelectorAll('button').forEach((b) => b.classList.toggle('actif', b.dataset.val === val));
    window.samu.dispatch({ type: 'SAISIR_FICHE', dossierId: fichePatient.dossierId, victimeId: fichePatient.vid, champs: { [groupe.dataset.ficheOn]: val } });
    return;
  }
  const v = e.target.closest('.onglets-fiche [data-vue-fiche]');
  if (v && !v.disabled) {
    fichePatient.vue = v.dataset.vueFiche;
    if (window.__etatPatient) majFichePatient(window.__etatPatient);
    return;
  }
  if (e.target.closest('[data-terminer-fiche]')) {
    // Saisies encore en attente d'envoi : envoyées avant de figer la fiche.
    const { dossierId, vid } = fichePatient;
    for (const [champ, minuterie] of fichePatient.minuteries) {
      clearTimeout(minuterie);
      const el = modalePatient.querySelector(`[data-fiche="${champ}"]`);
      if (el) window.samu.dispatch({ type: 'SAISIR_FICHE', dossierId, victimeId: vid, champs: { [champ]: el.value } });
    }
    fichePatient.minuteries.clear();
    window.samu.dispatch({ type: 'TERMINER_FICHE', dossierId, victimeId: vid });
    return;
  }
  if (e.target.closest('[data-corriger-fiche]')) {
    window.samu.dispatch({ type: 'CORRIGER_FICHE', dossierId: fichePatient.dossierId, victimeId: fichePatient.vid });
    return;
  }
  if (e.target.closest('[data-transferer-fiche]')) {
    fermerFichePatient();
    const b = document.getElementById('btn-rm');
    if (b) b.click();
    return;
  }
  const renfort = e.target.closest('[data-engager-renfort]');
  if (renfort) {
    const id = modalePatient.querySelector('[data-renfort-medical]').value;
    if (id) window.samu.dispatch({ type: 'ENGAGER_MOYEN', vehiculeId: id, dossierId: renfort.dataset.engagerRenfort });
    return;
  }
  const b = e.target.closest('button');
  if (b && !b.disabled) gererClicBilan(b);
});

modalePatient.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerFichePatient(); });
// Taille de la fenêtre : redimensionnable par le coin (elle peut aussi être déplacée par son titre).
modalePatient.querySelector('.modale').classList.add('redimensionnable');

// Glissée hors de la fenêtre, la fiche peut s'ouvrir dans l'autre fenêtre de jeu.
const cadreFichePatient = modalePatient.querySelector('.modale');
cadreFichePatient._transfert = () => {
  // Vraie fenêtre : elle se déplace d'un écran à l'autre toute seule.
  if (FICHE_SEULE) return null;
  if (modalePatient.hidden || !fichePatient.dossierId) return null;
  return { type: 'fiche-patient', dossierId: fichePatient.dossierId, vid: fichePatient.vid, vue: fichePatient.vue };
};
cadreFichePatient._fermer = () => {
  // Saisies en attente : envoyées avant de quitter cette fenêtre.
  for (const [champ, minuterie] of fichePatient.minuteries) {
    clearTimeout(minuterie);
    const el = modalePatient.querySelector(`[data-fiche="${champ}"]`);
    if (el) window.samu.dispatch({ type: 'SAISIR_FICHE', dossierId: fichePatient.dossierId, victimeId: fichePatient.vid, champs: { [champ]: el.value } });
  }
  fichePatient.minuteries.clear();
  fermerFichePatient();
};
accueilSousFenetres['fiche-patient'] = ({ dossierId, vid, vue }) => {
  const d = window.__etatPatient && window.__etatPatient.dossiers.find((x) => x.id === dossierId);
  if (!d) return null;
  ouvrirFichePatient(dossierId, vid, vue === 'decision' && !peutDeciderIci(window.__etatPatient) ? 'bilan' : vue);
  return cadreFichePatient;
};

/**
 * Branche les onglets Patient d'un formulaire de dossier : un onglet
 * « Patient N » par victime (identité, moyens rattachés, bilans, boutons
 * BILAN / DÉCISION MÉDICALE).
 * @returns {{ maj(dossier, etat): void }}
 */
function brancherOngletPatient(conteneur, formulaire) {
  let dossierId = null;
  const minuteries = new Map();
  conteneur.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fiche-patient]');
    if (f && !f.disabled && dossierId) ouvrirFichePatient(dossierId, f.dataset.fichePatient, f.dataset.vueFiche);
  });
  conteneur.addEventListener('change', (e) => {
    const s = e.target.closest('[data-affecter-patient]');
    if (s && s.value && dossierId) {
      window.samu.dispatch({ type: 'AFFECTER_PATIENT', dossierId, vehiculeId: s.value, victimeId: s.dataset.affecterPatient });
      s.value = '';
    }
  });
  // Identité des patients 2, 3… : envoyée au moteur au fil de la saisie.
  conteneur.addEventListener('input', (e) => {
    const el = e.target.closest('[data-champ-patient]');
    if (!el || !dossierId) return;
    const cle = `${el.dataset.victime}.${el.dataset.champPatient}`;
    const id = dossierId;
    clearTimeout(minuteries.get(cle));
    const envoi = () => window.samu.dispatch({
      type: 'SAISIR_PATIENT', dossierId: id, victimeId: el.dataset.victime, champs: { [el.dataset.champPatient]: el.value },
    });
    if (el.tagName === 'SELECT') envoi(); else minuteries.set(cle, setTimeout(envoi, 250));
  });
  function maj(d, etat = window.__etatPatient) {
    if (!d) {
      dossierId = null;
      if (formulaire) { formulaire.majPatients([{ id: 'V1' }]); if (formulaire.majTriage) formulaire.majTriage(null); }
      conteneur.querySelectorAll('.barre-patient').forEach((b) => majHTML(b, ''));
      return;
    }
    dossierId = d.id;
    const victimes = victimesDuDossier(d);
    if (formulaire) {
      formulaire.majPatients(victimes);
      formulaire.remplirPatients(d);
      // Afflux de victimes : onglet Triage à la place des onglets Patient.
      if (formulaire.majTriage) {
        formulaire.majTriage(d.novi ? htmlNovi(d, etat, false) : null,
          !!d.novi && d.novi.victimes.some((x) => x.connueA && x.statut === 'sur_place'));
      }
    }
    // Pastille sur les onglets des patients qui ont un bilan à traiter.
    for (const x of victimes) {
      const onglet = conteneur.querySelector(`.onglets-dossier [data-onglet="${x.id === 'V1' ? 'patient' : `patient-${x.id}`}"]`);
      if (onglet) onglet.classList.toggle('a-traiter', bilansDeLaVictime(d, x.id, false).length > 0);
    }
    conteneur.querySelectorAll('.barre-patient[data-victime]').forEach((b) => majHTML(b, htmlBarrePatient(d, etat, b.dataset.victime)));
  }
  return { maj: (d, etat) => maj(d, etat) };
}
