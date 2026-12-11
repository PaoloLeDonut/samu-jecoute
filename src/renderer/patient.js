// Onglet « Patient » : une sous-page par victime (Patient 1, Patient 2…),
// la fiche BILAN que l'ARM remplit sous la dictée du chef d'agrès (ou que le
// MR consulte), et la DÉCISION MÉDICALE (transport, renfort, laisser sur
// place, appeler le service). Partagé par la fenêtre d'appel et la fenêtre
// « dossier ».
/* global window, document, REF, echapper, formatHeure, estMR, htmlBilans, majHTMLOrientation, texteBilanHTML,
   gererClicBilan, libelleStatutVehicule, delaiArriveeMs, STATUTS_ENGAGEABLES */

// Rubriques de la fiche BILAN, dans l'ordre où le chef d'agrès les dicte.
const RUBRIQUES_FICHE = [
  { id: 'vehicule', label: 'Moyen sur place', court: true },
  { id: 'circonstances', label: 'Circonstances', zone: true },
  { id: 'conscience', label: 'Conscience' },
  { id: 'glasgow', label: 'Glasgow', court: true },
  { id: 'fr', label: 'FR (/min)', court: true },
  { id: 'spo2', label: 'SpO2 (%)', court: true },
  { id: 'fc', label: 'FC (/min)', court: true },
  { id: 'ta', label: 'TA (mmHg)', court: true },
  { id: 'trc', label: 'TRC', court: true },
  { id: 'glycemie', label: 'Glycémie', court: true },
  { id: 'temperature', label: 'T° (°C)', court: true },
  { id: 'eva', label: 'EVA (/10)', court: true },
  { id: 'plaintes', label: 'Plaintes', zone: true },
  { id: 'lesions', label: 'Lésions', zone: true },
  { id: 'atcd', label: 'Antécédents' },
  { id: 'traitements', label: 'Traitements' },
  { id: 'allergies', label: 'Allergies' },
  { id: 'gestes', label: 'Gestes réalisés', zone: true },
  { id: 'demande', label: 'Demande du chef d\'agrès' },
  { id: 'notes', label: 'Notes', zone: true },
];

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

/** Moyens auprès d'une victime (tous les moyens actifs s'il n'y en a qu'une). */
function moyensDeLaVictime(d, etat, vid) {
  const actifs = etat.vehicules.filter((v) => v.dossierId === d.id);
  if (!d.victimes || !d.victimes.length) return vid === 'V1' ? actifs : [];
  return actifs.filter((v) => (v.mission && v.mission.victimeId) === vid);
}

/** Bilans reçus pour une victime (les bilans dictés au téléphone et pas encore transmis restent cachés). */
function bilansDeLaVictime(d, vid, tous = true) {
  const avecVictimes = d.victimes && d.victimes.length;
  return d.bilans.filter((b) => !b.masque && (tous || !b.traite)
    && (avecVictimes ? (b.victimeId || 'V1') === vid : vid === 'V1'));
}

/** Barre de l'onglet Patient : sous-onglets par victime, BILAN, DÉCISION MÉDICALE, moyens auprès d'elle. */
function htmlBarrePatient(d, etat, vid) {
  if (!d) return '';
  const victimes = victimesDuDossier(d);
  const onglets = victimes.map((x) => {
    const aTraiter = bilansDeLaVictime(d, x.id, false).length;
    const fait = x.statut && x.statut !== 'attente';
    return `<button type="button" class="onglet-patient ${x.id === vid ? 'actif' : ''} ${aTraiter ? 'a-traiter' : ''} ${fait ? 'fait' : ''}"
      data-onglet-patient="${x.id}" title="${echapper(x.label || '')}">Patient ${x.id.slice(1)}${aTraiter ? ' ●' : ''}</button>`;
  }).join('');
  const victime = victimes.find((x) => x.id === vid) || victimes[0];
  const moyens = moyensDeLaVictime(d, etat, victime.id);
  const bilans = bilansDeLaVictime(d, victime.id);
  const enDictee = d.bilans.some((b) => b.masque);
  const fiche = (d.fiches || {})[victime.id];
  const orientation = victime.orientation || (victime.id === 'V1' && !d.victimes ? d.orientation : null);
  const decision = peutDeciderIci(etat);
  return `<div class="onglets-patients">${onglets}</div>
    <div class="resume-patient">
      <div><b>${echapper(victime.label ? `Patient ${victime.id.slice(1)} — ${victime.label}` : `Patient ${victime.id.slice(1)}`)}</b>
        ${orientation ? ` — <span class="orientation-faite">${echapper(orientation)}</span>` : ''}</div>
      <div>Moyens : ${moyens.length ? moyens.map((v) => `${echapper(v.nom)} <i>(${echapper(libelleStatutVehicule(v))})</i>`).join(', ') : '<i>aucun moyen auprès de ce patient</i>'}</div>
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

function ouvrirFichePatient(dossierId, vid, vue = 'bilan') {
  Object.assign(fichePatient, { dossierId, vid: vid || 'V1', vue });
  modalePatient.hidden = false;
  modalePatient.querySelector('[data-vue="bilan"]').innerHTML = '';
  modalePatient.querySelector('[data-vue="bilan"]')._cle = null;
  if (window.__etatPatient) majFichePatient(window.__etatPatient);
}

function fermerFichePatient() {
  modalePatient.hidden = true;
  fichePatient.dossierId = null;
}

/** Formulaire de la fiche BILAN (construit une fois par victime, puis tenu à jour). */
function htmlFormulaireFiche(fiche, actif) {
  return `<div class="grille-fiche">${RUBRIQUES_FICHE.map((r) => `
    <label class="champ-fiche ${r.court ? 'court' : ''} ${r.zone ? 'large' : ''}">
      <span>${echapper(r.label)}</span>
      ${r.zone ? `<textarea rows="2" data-fiche="${r.id}" ${actif ? '' : 'disabled'}>${echapper(fiche[r.id] || '')}</textarea>`
    : `<input data-fiche="${r.id}" value="${echapper(fiche[r.id] || '')}" ${actif ? '' : 'disabled'}>`}
    </label>`).join('')}</div>`;
}

/** Moyens médicaux engageables en renfort (VLM, AR, VLSM, hélico), du plus rapide au plus lent. */
function htmlRenfortMedical(d, etat, vid) {
  const lieu = d.localisation;
  if (!lieu || d.statut === 'termine') return '';
  const moyens = moyensDeLaVictime(d, etat, vid);
  if (moyens.some((v) => ['VLM', 'AR', 'AR_PED', 'HELI', 'DRAGON', 'VLSM'].includes(v.type))) return '';
  const now = Date.now();
  const options = etat.vehicules
    .filter((v) => ['VLM', 'AR', 'AR_PED', 'HELI', 'DRAGON', 'VLSM'].includes(v.type) && STATUTS_ENGAGEABLES.includes(v.statut))
    .map((v) => ({ v, delai: delaiArriveeMs(v, lieu, now) }))
    .sort((a, b) => a.delai - b.delai)
    .slice(0, 12)
    .map(({ v, delai }) => `<option value="${v.id}">${echapper(v.nom)} (${v.type === 'VLSM' ? 'infirmier' : 'SMUR'}) — ${Math.max(1, Math.round(delai / 60000))} min</option>`)
    .join('');
  return `<div class="renfort-medical"><b>Renfort médical (SMUR / infirmier) :</b>
    <select data-renfort-medical>${options || '<option value="">Aucun moyen médical disponible</option>'}</select>
    <button type="button" class="btn btn-petit" data-engager-renfort="${d.id}" ${options ? '' : 'disabled'}>Engager</button>
    <span class="aide-renfort">L'équipe médicale passera son bilan et demandera l'orientation.</span></div>`;
}

/** Décision médicale d'une victime : ses bilans, l'orientation, le renfort. */
function htmlDecisionPatient(d, etat, vid) {
  if (!peutDeciderIci(etat)) return '<p class="vide">La décision médicale revient au médecin régulateur : transférez-lui l\'appel avec le bilan.</p>';
  const victimes = victimesDuDossier(d);
  const avecVictimes = d.victimes && d.victimes.length;
  const vue = {
    ...d,
    bilans: d.bilans.filter((b) => !b.masque && (avecVictimes ? (b.victimeId || 'V1') === vid : vid === 'V1')),
    victimes: avecVictimes ? d.victimes.filter((x) => x.id === vid) : d.victimes,
  };
  const victime = victimes.find((x) => x.id === vid);
  if (!avecVictimes && vid !== 'V1') {
    return '<p class="vide">Pas d\'équipe ni de bilan pour ce patient : engagez un moyen depuis la liste des moyens.</p>';
  }
  const fiche = (d.fiches || {})[vid];
  const resumeFiche = fiche ? `<div class="resume-fiche"><b>Fiche BILAN (${echapper(fiche.par || '')}) :</b> ${RUBRIQUES_FICHE
    .filter((r) => fiche[r.id]).map((r) => `<span><i>${echapper(r.label)}</i> ${echapper(fiche[r.id])}</span>`).join(' · ')}</div>` : '';
  const orientation = victime && victime.orientation;
  const bilans = htmlBilans([vue], etat, { tous: true });
  return `${resumeFiche}${orientation ? `<div class="orientation-faite">Décision prise : ${echapper(orientation)}</div>` : ''}
    ${htmlRenfortMedical(d, etat, vid)}${bilans}`;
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
  const actif = d.statut !== 'termine';
  const cle = `${d.id}|${vid}|${actif}`;
  if (zoneBilan._cle !== cle) {
    zoneBilan._cle = cle;
    zoneBilan.innerHTML = `<div class="fiche-gauche">${htmlFormulaireFiche(fiche, actif)}</div><div class="fiche-droite"><div class="titre-bilans-recus">Bilans reçus</div><div data-bilans-recus class="bilans-recus"></div></div>`;
  } else {
    zoneBilan.querySelectorAll('[data-fiche]').forEach((el) => {
      const val = fiche[el.dataset.fiche] || '';
      if (document.activeElement !== el && !fichePatient.minuteries.has(el.dataset.fiche) && el.value !== val) el.value = val;
    });
  }
  const recus = bilansDeLaVictime(d, vid);
  const enDictee = d.bilans.some((b) => b.masque && (b.victimeId || 'V1') === vid);
  majHTML(zoneBilan.querySelector('[data-bilans-recus]'), `${enDictee ? '<p class="dictee-en-cours">☎ Bilan dicté au téléphone par le chef d\'agrès : reportez-le dans la fiche, puis transférez au médecin régulateur.</p>' : ''}${recus.slice().reverse().map((b) => `
    <div class="bilan ${b.niveau || ''} ${b.traite ? 'traite' : ''}"><div class="entete-bilan"><span>${formatHeure(b.a, true)} — ${echapper(b.vehicule)}${b.telephone ? ' (téléphone)' : ''}${b.traite ? ' — traité' : ''}</span></div>
    <div class="texte-bilan">${texteBilanHTML(b.texte)}</div></div>`).join('') || (enDictee ? '' : '<p class="vide">Aucun bilan reçu pour ce patient.</p>')}`);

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
  clearTimeout(fichePatient.minuteries.get(champ));
  const { dossierId, vid } = fichePatient;
  fichePatient.minuteries.set(champ, setTimeout(() => {
    fichePatient.minuteries.delete(champ);
    window.samu.dispatch({ type: 'SAISIR_FICHE', dossierId, victimeId: vid, champs: { [champ]: el.value } });
  }, 400));
});

modalePatient.addEventListener('click', (e) => {
  if (e.target.closest('[data-fermer-fiche]')) { fermerFichePatient(); return; }
  const v = e.target.closest('.onglets-fiche [data-vue-fiche]');
  if (v && !v.disabled) {
    fichePatient.vue = v.dataset.vueFiche;
    if (window.__etatPatient) majFichePatient(window.__etatPatient);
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

/**
 * Branche l'onglet Patient d'un formulaire de dossier : barre des victimes
 * et boutons BILAN / DÉCISION MÉDICALE.
 * @returns {{ maj(dossier, etat): void }}
 */
function brancherOngletPatient(conteneur) {
  let victimeActive = 'V1';
  let dossierId = null;
  conteneur.addEventListener('click', (e) => {
    const o = e.target.closest('[data-onglet-patient]');
    if (o) { victimeActive = o.dataset.ongletPatient; if (window.__etatPatient) maj(); return; }
    const f = e.target.closest('[data-fiche-patient]');
    if (f && !f.disabled && dossierId) ouvrirFichePatient(dossierId, f.dataset.fichePatient, f.dataset.vueFiche);
  });
  let dernier = { d: null, etat: null };
  function maj(d = dernier.d, etat = dernier.etat || window.__etatPatient) {
    dernier = { d, etat };
    const barre = conteneur.querySelector('.barre-patient');
    if (!barre) return;
    if (!d) { dossierId = null; majHTML(barre, ''); return; }
    if (d.id !== dossierId) { dossierId = d.id; victimeActive = 'V1'; }
    if (!victimesDuDossier(d).some((x) => x.id === victimeActive)) victimeActive = 'V1';
    majHTML(barre, htmlBarrePatient(d, etat, victimeActive));
  }
  return { maj: (d, etat) => maj(d, etat) };
}
