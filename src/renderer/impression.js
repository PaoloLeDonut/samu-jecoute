// Impression (pour le plaisir) : dossier complet, ticket de départ des
// équipes, récapitulatif de la partie. Mise en page volontairement sobre,
// façon logiciel des années 2000 : police à chasse fixe, traits, majuscules.
// On imprime une zone cachée de la page (CSS @media print) : pas de fenêtre
// en plus, la boîte d'impression de Windows s'ouvre comme partout.
/* global window, document, etat, dernierEtat, echapper, formatHeure, formatDate, LIBELLES_STATUT_DOSSIER, LIBELLES_STATUT_VEHICULE */
/* exported ouvrirImpression, imprimerRecap */

const VERSION_PARS = 'PARS 15 v3.2.7';

const imp = {
  e: (t) => echapper(t === undefined || t === null || t === '' ? '—' : t),
  h: (ms) => (ms ? `${formatDate(ms)} ${formatHeure(ms, true)}` : '—'),
  hc: (ms) => (ms ? formatHeure(ms, true) : '—'),
  maj: (t) => String(t ?? '').toUpperCase(),
};

/** État courant de la fenêtre (fenêtre 1 et dossier : etat ; fenêtre 2 : dernierEtat). */
function etatImp() {
  if (typeof etat !== 'undefined' && etat) return etat;
  if (typeof dernierEtat !== 'undefined' && dernierEtat) return dernierEtat;
  return null;
}

function auteurImpression() {
  const op = etatImp() && etatImp().operateurs && etatImp().operateurs[window.samu.operateurId];
  if (!op) return '';
  return `${imp.maj(op.nom)} ${op.prenom ? `${op.prenom[0].toUpperCase()}.` : ''} (${op.fonction})`;
}

function enteteImpression(titre, sousTitre = '') {
  return `<div class="imp-entete">
    <div class="imp-ligne-entete"><span>${VERSION_PARS} — SAMU 34 — CRRA de Montpellier</span><span>${imp.h(Date.now())}</span></div>
    <div class="imp-titre">${echapper(titre)}</div>
    ${sousTitre ? `<div class="imp-sous-titre">${echapper(sousTitre)}</div>` : ''}
  </div>`;
}

function piedImpression() {
  return `<div class="imp-pied">Imprimé le ${imp.h(Date.now())} par ${echapper(auteurImpression())} — ${VERSION_PARS} — Document à usage interne, confidentiel (secret médical)</div>`;
}

const tableauImp = (lignes) => `<table class="imp-table">${lignes
  .filter(([, v]) => v !== undefined)
  .map(([k, v]) => `<tr><th>${echapper(k)}</th><td>${imp.e(v)}</td></tr>`).join('')}</table>`;

const sectionImp = (titre, contenu) => `<div class="imp-section"><div class="imp-titre-section">${echapper(imp.maj(titre))}</div>${contenu}</div>`;

/** Partenaires avisés (PN/GN, SP) et conférences à trois, pour toutes les impressions. */
function partenairesAvises(d) {
  const p = (d && d.prevenus) || {};
  const ligne = (cle, nom) => {
    const x = p[cle];
    if (!x) return [nom, 'Non avisés'];
    return [nom, `Avisés à ${imp.hc(x.a)} — ${x.unite}${x.par ? ` (par ${x.par})` : ''}${x.repondu ? ', accusé de réception' : ', sans réponse'}`];
  };
  const conf = ((d && d.conferences) || []).map((c) => ({ CAP: 'centre antipoison', SP: 'pompiers', FDO: 'police/gendarmerie' }[c] || c));
  return [ligne('FDO', 'PN/GN'), ligne('SP', 'Sapeurs-pompiers'), ['Conférence à trois', conf.length ? conf.join(', ') : 'Aucune']];
}

function lignesPatient(p) {
  return [
    ['Nom', [p.nom, p.prenom].filter(Boolean).join(' ')],
    ['Sexe / âge', [p.sexe, ageImp(p)].filter(Boolean).join(' — ')],
    ['Date de naissance', p.dateNaissance],
    ['Conscience', p.conscience],
    ['Respiration', p.respiration],
    ['Saignement', p.saignement],
    ['Médecin traitant', p.medecinTraitant],
    ['Antécédents', p.antecedents],
    ['Traitements', p.traitements],
    ['Allergies', p.allergies],
  ];
}

function ageImp(p) {
  return p && p.age ? `${p.age} ${p.ageUnite || 'ans'}` : '';
}

/** Dossier complet : identification, lieu, appelant, patient, régulation, moyens, bilans, main courante, dialogue. */
function htmlImpressionDossier(d) {
  const appels = etatImp().appels.filter((a) => a.dossierId === d.id).sort((a, b) => a.recuA - b.recuA);
  const p = d.patient || {};
  const c = d.circonstances || {};
  const a = d.appelant || {};
  const r = d.regulation || {};
  const moyens = (d.moyens || []).length
    ? `<table class="imp-grille"><tr><th>Moyen</th><th>Type</th><th>Engagé</th><th>Parti</th><th>Sur place</th><th>Destination</th><th>Libéré</th></tr>${d.moyens.map((m) => `<tr>
        <td>${imp.e(m.nom)}</td><td>${imp.e(m.type)}</td><td>${imp.hc(m.engageA)}</td><td>${imp.hc(m.departA)}</td>
        <td>${imp.hc(m.surPlaceA)}</td><td>${imp.e(m.hopital || (m.libereA && !m.hopital ? 'Laissé sur place' : ''))}</td><td>${imp.hc(m.libereA)}</td></tr>`).join('')}</table>`
    : '<p class="imp-vide">Aucun moyen engagé.</p>';
  const bilans = (d.bilans || []).filter((b) => !b.masque).map((b) => `<div class="imp-bilan">
      <div class="imp-bilan-titre">${imp.hc(b.a)} — Bilan ${b.type === 'flash' ? 'flash' : 'complet'} de ${imp.e(b.vehicule)}${b.suite ? ` — Suite : ${echapper(b.suite)}` : ''}</div>
      <pre>${echapper(b.texte || '')}</pre></div>`).join('') || '<p class="imp-vide">Aucun bilan.</p>';
  const journal = (d.journal || []).map((j) => `<tr><td class="imp-heure">${imp.hc(j.a)}</td><td>${echapper(j.texte)}</td></tr>`).join('');
  const dialogue = appels.map((ap) => `<div class="imp-appel">
      <div class="imp-bilan-titre">Appel ${imp.e(ap.type === 'contre_appel' ? 'sortant (contre-appel)' : ap.type === 'rappel' ? 'entrant (rappel)' : 'entrant')} — ${imp.e(ap.telephone)} — reçu ${imp.hc(ap.recuA)}${ap.decrocheA ? `, décroché ${imp.hc(ap.decrocheA)}` : ''}${ap.termineA ? `, fin ${imp.hc(ap.termineA)}` : ''}</div>
      <pre>${(ap.dialogue || []).filter((l) => l.qui !== 'FOND').map((l) => `[${imp.hc(l.a)}] ${l.qui === 'SYSTEME' ? `*** ${l.texte} ***` : `${l.qui} : ${l.texte}`}`).map(echapper).join('\n')}</pre></div>`).join('');
  return `<div class="imp-page">
    ${enteteImpression('FICHE DE RÉGULATION MÉDICALE', `Dossier N° ${d.numero}`)}
    ${sectionImp('Récapitulatif', tableauImp([
      ['N° de dossier', d.numero],
      ['Ouvert le', imp.h(d.creeA)],
      ['Statut', `${LIBELLES_STATUT_DOSSIER[d.statut] || d.statut}${d.fin ? ` — ${d.fin}` : ''}`],
      ['Clos le', d.termineA ? imp.h(d.termineA) : ''],
      ['Appel pris par', d.priseParARM || ''],
      ['Régulé par', d.regulePar || ''],
      ['Motif de recours', r.motif],
      ['Priorité', r.priorite],
      ['Carence ambulancière', r.carence],
      ['Résumé / circonstances', r.resume],
      ['Transmission ARM → MR', d.transmission ? `${d.transmission.texte} (${d.transmission.par}, ${imp.hc(d.transmission.a)})` : ''],
      ['Décision', d.decision ? d.decision.label : ''],
      ['Orientation', d.orientation || ''],
    ]))}
    ${sectionImp('Lieu d\'intervention', tableauImp([
      ['Adresse', c.adresse],
      ['Commune', c.commune],
      ['Complément', c.complement],
      ['Point de repère', c.repere],
      ['Type de lieu', c.typeLieu],
      ['Localisation', d.localisation ? `${d.localisation.libelle || ''} (${d.localisation.lat.toFixed(5)}, ${d.localisation.lon.toFixed(5)})` : 'NON LOCALISÉ'],
      ['Nombre de victimes', c.nbVictimes],
    ]))}
    ${sectionImp('Patient', tableauImp(lignesPatient(p)))}
    ${sectionImp('Appelant', tableauImp([
      ['Nom', [a.nom, a.prenom].filter(Boolean).join(' ')],
      ['Téléphone', a.telephone],
      ['Rappel', a.rappel],
      ['Qualité', a.type],
      ['Auprès du patient', a.aupres],
      ['Provenance', a.provenance],
    ]))}
    ${sectionImp('Moyens engagés', moyens)}
    ${sectionImp('Partenaires avisés', tableauImp(partenairesAvises(d)))}
    ${sectionImp('Bilans', bilans)}
    ${sectionImp('Main courante du dossier', `<table class="imp-grille imp-journal">${journal}</table>`)}
    ${sectionImp('Transcription des appels', dialogue || '<p class="imp-vide">Aucun appel.</p>')}
    ${piedImpression()}
  </div>`;
}

/** Ticket de départ : ce que l'équipe emporte (format ticket, 80 mm). */
function htmlTicketDepart(d) {
  const c = d.circonstances || {};
  const p = d.patient || {};
  const r = d.regulation || {};
  const loc = d.localisation;
  const trait = '--------------------------------';
  const champ = (cle, val, gras = false) => (val ? `<div>${cle.padEnd(8, '\u00a0')}: ${gras ? `<b>${echapper(imp.maj(val))}</b>` : echapper(imp.maj(val))}</div>` : '');
  const vehicule = (m) => etatImp().vehicules.find((v) => v.id === m.vehiculeId);
  const moyens = (d.moyens || []).map((m) => {
    const v = vehicule(m);
    const etatM = m.libereA ? 'LIBÉRÉ' : v && v.dossierId === d.id ? imp.maj(LIBELLES_STATUT_VEHICULE[v.statut] || v.statut) : 'ENGAGÉ';
    return `<div>- ${echapper(m.nom)} (${echapper(m.type)})</div><div>\u00a0\u00a0engagé ${imp.hc(m.engageA)} — ${echapper(etatM)}</div>`;
  }).join('');
  const avis = partenairesAvises(d).map(([k, v]) => `<div>${echapper(imp.maj(k))} : ${echapper(v)}</div>`).join('');
  return `<div class="imp-ticket">
    <div class="imp-ticket-centre">${VERSION_PARS}<br>SAMU 34 — CRRA MONTPELLIER</div>
    <div class="imp-ticket-trait">================================</div>
    <div class="imp-ticket-titre">ORDRE DE DÉPART</div>
    <div class="imp-ticket-centre imp-ticket-num">${echapper(d.numero)}</div>
    <div class="imp-ticket-trait">${trait}</div>
    ${champ('DATE', formatDate(Date.now()))}
    ${champ('HEURE', formatHeure(Date.now(), true))}
    ${champ('PRIO', r.priorite || '—', true)}
    ${champ('MOTIF', r.motif || '—')}
    <div class="imp-ticket-trait">${trait}</div>
    <div><b>MOYENS ENGAGÉS</b></div>
    ${moyens || '<div>AUCUN</div>'}
    <div class="imp-ticket-trait">${trait}</div>
    ${champ('ADRESSE', c.adresse || '—', true)}
    ${champ('COMMUNE', c.commune || '—', true)}
    ${champ('COMPL.', c.complement)}
    ${champ('REPÈRE', c.repere)}
    ${champ('LIEU', c.typeLieu)}
    ${champ('GPS', loc ? `${loc.lat.toFixed(5)} ${loc.lon.toFixed(5)}` : 'NON LOCALISÉ')}
    <div class="imp-ticket-trait">${trait}</div>
    <div><b>PATIENT</b></div>
    ${champ('NOM', [p.nom, p.prenom].filter(Boolean).join(' '))}
    ${champ('SEXE', p.sexe)}
    ${champ('ÂGE', ageImp(p))}
    ${champ('NÉ(E)', p.dateNaissance)}
    ${champ('CONSC.', p.conscience)}
    ${champ('RESP.', p.respiration)}
    ${champ('SAIGN.', p.saignement)}
    ${champ('ATCD', p.antecedents)}
    ${champ('TTT', p.traitements)}
    ${champ('ALLERG.', p.allergies)}
    ${champ('MT', p.medecinTraitant)}
    ${champ('VICT.', c.nbVictimes)}
    ${champ('TÉL.', d.appelant && (d.appelant.rappel || d.appelant.telephone))}
    <div class="imp-ticket-trait">${trait}</div>
    <div><b>PARTENAIRES</b></div>
    ${avis}
    <div class="imp-ticket-trait">${trait}</div>
    <div>RÉSUMÉ  :</div>
    <div class="imp-ticket-texte">${imp.e(imp.maj(r.resume))}</div>
    <div class="imp-ticket-trait">================================</div>
    <div class="imp-ticket-centre">Bilan au 15 dès l'arrivée sur place</div>
  </div>`;
}

/** Récapitulatif de la partie : chiffres de la garde et liste des dossiers (sans note ni score). */
function htmlRecapPartie() {
  const dossiers = [...etatImp().dossiers].sort((a, b) => (a.creeA || 0) - (b.creeA || 0));
  const appels = etatImp().appels;
  const compte = (liste, cle) => liste.reduce((m, x) => { const k = cle(x) || '—'; m[k] = (m[k] || 0) + 1; return m; }, {});
  const ligneCompte = (obj) => Object.entries(obj).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${echapper(k)} : ${n}`).join(' — ') || '—';
  const debut = Math.min(...[...appels.map((a) => a.recuA), ...dossiers.map((d) => d.creeA)].filter(Boolean), Date.now());
  const moyens = dossiers.flatMap((d) => d.moyens || []);
  const operateurs = Object.values(etatImp().operateurs || {}).filter((o) => o.nom || o.prenom)
    .map((o) => `${imp.maj(o.nom)} ${o.prenom || ''} (${o.fonction}${o.bot ? ', simulé' : ''})`);
  return `<div class="imp-page">
    ${enteteImpression('RÉCAPITULATIF DE GARDE', `Du ${imp.h(debut)} au ${imp.h(Date.now())}`)}
    ${sectionImp('Salle de régulation', tableauImp([
      ['Opérateurs', operateurs.join(', ')],
    ]))}
    ${sectionImp('Appels', tableauImp([
      ['Appels reçus', String(appels.filter((a) => a.type !== 'contre_appel').length)],
      ['dont initiaux', String(appels.filter((a) => a.type === 'initial').length)],
      ['dont rappels', String(appels.filter((a) => a.type === 'rappel').length)],
      ['Appels sortants (contre-appels)', String(appels.filter((a) => a.type === 'contre_appel').length)],
      ['Appels perdus (non décrochés)', String(appels.filter((a) => a.statut === 'termine' && !a.decrocheA && a.type !== 'contre_appel').length)],
    ]))}
    ${sectionImp('Dossiers', tableauImp([
      ['Dossiers ouverts', String(dossiers.length)],
      ['Par priorité', ligneCompte(compte(dossiers, (d) => d.regulation.priorite))],
      ['Par statut', ligneCompte(compte(dossiers, (d) => LIBELLES_STATUT_DOSSIER[d.statut] || d.statut))],
    ]))}
    ${sectionImp('Partenaires', tableauImp([
      ['PN/GN avisés', `${dossiers.filter((d) => d.prevenus && d.prevenus.FDO).length} dossier(s)`],
      ['Sapeurs-pompiers avisés', `${dossiers.filter((d) => d.prevenus && d.prevenus.SP).length} dossier(s)`],
      ['Conférences à trois', String(dossiers.reduce((n, d) => n + ((d.conferences || []).length), 0))],
    ]))}
    ${sectionImp('Moyens', tableauImp([
      ['Engagements', String(moyens.length)],
      ['Par type', ligneCompte(compte(moyens, (m) => m.type))],
      ['Destinations', ligneCompte(compte(moyens.filter((m) => m.hopital), (m) => m.hopital))],
    ]))}
    ${sectionImp('Liste des dossiers', `<table class="imp-grille"><tr><th>Heure</th><th>N°</th><th>Prio</th><th>Motif</th><th>Commune</th><th>Moyens</th><th>Avisés</th><th>Issue</th></tr>${dossiers.map((d) => `<tr>
      <td>${imp.hc(d.creeA)}</td><td>${imp.e(d.numero)}</td><td>${imp.e(d.regulation.priorite)}</td><td>${imp.e(String(d.regulation.motif || '').split(' - ').slice(-1)[0])}</td>
      <td>${imp.e(d.circonstances.commune)}</td><td>${imp.e((d.moyens || []).map((m) => m.nom).join(', '))}</td>
      <td>${imp.e([d.prevenus && d.prevenus.FDO ? 'PN/GN' : '', d.prevenus && d.prevenus.SP ? 'SP' : ''].filter(Boolean).join(', '))}</td>
      <td>${imp.e(d.fin || LIBELLES_STATUT_DOSSIER[d.statut] || d.statut)}</td></tr>`).join('')}</table>`)}
    ${piedImpression()}
  </div>`;
}

/** Lance l'impression d'un fragment HTML (boîte d'impression du système). */
function imprimerHTML(html, format = 'page') {
  let zone = document.getElementById('zone-impression');
  if (!zone) {
    zone = document.createElement('div');
    zone.id = 'zone-impression';
    document.body.appendChild(zone);
  }
  zone.className = `impression-${format}`;
  zone.innerHTML = html;
  document.body.classList.add('en-impression');
  const fin = () => { document.body.classList.remove('en-impression'); zone.innerHTML = ''; window.removeEventListener('afterprint', fin); };
  window.addEventListener('afterprint', fin);
  setTimeout(() => window.print(), 50);
}

/**
 * Aperçu avant impression : la feuille telle qu'elle sortira de
 * l'imprimante (A4 ou ticket), avec « Imprimer » et « Fermer ».
 */
let apercu = null;
function apercuImpression(titre, html, format = 'page') {
  if (!apercu) {
    apercu = document.createElement('div');
    apercu.className = 'apercu-fond';
    apercu.innerHTML = `<div class="apercu-barre">
        <span class="apercu-titre"></span>
        <button type="button" class="btn" data-apercu="imprimer">🖨 Imprimer…</button>
        <button type="button" class="btn" data-apercu="zoom">Zoom 100 %</button>
        <button type="button" class="btn" data-apercu="fermer">Fermer</button>
      </div>
      <div class="apercu-zone"><div class="apercu-feuille"><div id="zone-apercu"></div></div></div>`;
    document.body.appendChild(apercu);
    apercu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-apercu]');
      if (!b) return;
      if (b.dataset.apercu === 'fermer') apercu.hidden = true;
      else if (b.dataset.apercu === 'zoom') {
        const f = apercu.querySelector('.apercu-feuille');
        f.classList.toggle('zoom');
        b.textContent = f.classList.contains('zoom') ? 'Zoom 75 %' : 'Zoom 100 %';
      } else {
        apercu.hidden = true;
        imprimerHTML(apercu.dataset.html, apercu.dataset.format);
      }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && apercu && !apercu.hidden) apercu.hidden = true; });
  }
  apercu.dataset.html = html;
  apercu.dataset.format = format;
  apercu.querySelector('.apercu-titre').textContent = `Aperçu avant impression — ${titre}`;
  const feuille = apercu.querySelector('.apercu-feuille');
  feuille.className = `apercu-feuille feuille-${format}`;
  const zone = apercu.querySelector('#zone-apercu');
  zone.className = `impression-${format}`;
  zone.innerHTML = html;
  apercu.querySelector('[data-apercu="zoom"]').textContent = 'Zoom 100 %';
  apercu.hidden = false;
  apercu.querySelector('.apercu-zone').scrollTop = 0;
}

// Choix : dossier complet ou ticket de départ.
let modaleImpression = null;
function ouvrirImpression(dossierId) {
  const d = etatImp() && etatImp().dossiers.find((x) => x.id === dossierId);
  if (!d) return;
  if (!modaleImpression) {
    modaleImpression = document.createElement('div');
    modaleImpression.className = 'modale-fond';
    modaleImpression.innerHTML = `<div class="modale fenetre-xp modale-impression">
      <div class="titre-modale">Impression</div>
      <div class="corps-modale">
        <p data-titre-impression></p>
        <label class="choix-impression"><input type="radio" name="type-impression" value="dossier" checked> Dossier complet</label>
        <label class="choix-impression"><input type="radio" name="type-impression" value="ticket"> Ticket de départ</label>
        <p class="aide-modale">Imprimante : celle de Windows par défaut.</p>
      </div>
      <div class="boutons-modale">
        <button type="button" class="btn" data-impression="imprimer">Aperçu…</button>
        <button type="button" class="btn" data-impression="annuler">Annuler</button>
      </div>
    </div>`;
    document.body.appendChild(modaleImpression);
    modaleImpression.addEventListener('click', (e) => {
      const b = e.target.closest('[data-impression]');
      if (!b) return;
      modaleImpression.hidden = true;
      if (b.dataset.impression !== 'imprimer') return;
      const dd = etatImp().dossiers.find((x) => x.id === modaleImpression.dataset.dossier);
      if (!dd) return;
      const type = modaleImpression.querySelector('input[name="type-impression"]:checked').value;
      if (type === 'ticket') apercuImpression(`ticket de départ ${dd.numero}`, htmlTicketDepart(dd), 'ticket');
      else apercuImpression(`dossier ${dd.numero}`, htmlImpressionDossier(dd), 'page');
    });
    modaleImpression.addEventListener('keydown', (e) => { if (e.key === 'Escape') modaleImpression.hidden = true; });
  }
  modaleImpression.dataset.dossier = d.id;
  modaleImpression.querySelector('[data-titre-impression]').textContent = `Dossier N° ${d.numero} — que voulez-vous imprimer ?`;
  modaleImpression.hidden = false;
}

function imprimerRecap() {
  if (etatImp()) apercuImpression('récapitulatif de la partie', htmlRecapPartie(), 'page');
}

if (typeof module !== 'undefined') module.exports = { htmlImpressionDossier, htmlTicketDepart, htmlRecapPartie };
