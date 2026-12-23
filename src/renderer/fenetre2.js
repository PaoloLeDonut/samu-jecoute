// Fenêtre 2 : tableau de suivi (dossiers par onglet, moyens, fil des appels).
/* global majFichePatient, libelleStatutVehicule, window, document, abonner, echapper, majHTML, formatHeure, formatDuree,
   creerCarte, htmlBilans, majHTMLOrientation, gererClicBilan, familleMoyen,
   LIBELLES_STATUT_APPEL, LIBELLES_TYPE_APPEL, LIBELLES_STATUT_VEHICULE, estMR, libelleStatutAppel, ouvrirImpression */

const api = window.samu;
const $ = (id) => document.getElementById(id);

let ongletActif = 'actif';
let dernierEtat = null;
let filtreVehicules = 'engages';
const filesOuvertes = new Set(); // ASSU dont la file d'attente est dépliée
const rangP = (d) => ({ P0: 0, P1: 1, P2: 2, P3: 3 }[d.regulation.priorite] ?? 4);
let carte = null;

// Clic droit sur un appel qui sonne : « Prendre appel » (ligne police, appel prioritaire…).
const menuContexte = document.createElement('div');
menuContexte.className = 'menu-contexte';
menuContexte.hidden = true;
document.body.appendChild(menuContexte);
document.addEventListener('contextmenu', (e) => {
  const tr = e.target.closest('tr[data-appel-entrant]');
  const ligneDossier = !tr && e.target.closest('tr[data-dossier]');
  if ((!tr && !ligneDossier) || !dernierEtat) return;
  if (tr && estMR(dernierEtat)) return;
  e.preventDefault();
  menuContexte.innerHTML = tr
    ? `<button type="button" data-prendre-appel="${tr.dataset.appelEntrant}">Prendre appel</button>`
    : htmlMenuDossier(dernierEtat.dossiers.find((d) => d.id === ligneDossier.dataset.dossier));
  menuContexte.hidden = false;
  // Le menu reste dans la fenêtre (vers le haut ou la gauche s'il déborde).
  const { offsetWidth: l, offsetHeight: h } = menuContexte;
  menuContexte.style.left = `${Math.max(0, Math.min(e.clientX, window.innerWidth - l - 4))}px`;
  menuContexte.style.top = `${Math.max(0, Math.min(e.clientY, window.innerHeight - h - 4))}px`;
  menuContexte.classList.toggle('sous-menus-a-gauche', e.clientX + l + 140 > window.innerWidth);
});

/** Raccourcis du clic droit sur un dossier de la liste. */
function htmlMenuDossier(d) {
  if (!d) return '';
  const clos = d.statut === 'termine';
  const p = d.prevenus || {};
  const engager = (famille, libelle) => `<button type="button" data-menu-dossier="engager" data-famille="${famille}" ${clos ? 'disabled' : ''}>Engager ${libelle}</button>`;
  return `<div class="titre-menu" data-menu-cible="${d.id}">Dossier ${echapper(d.numero)}</div>
    <button type="button" data-menu-dossier="ouvrir">Ouvrir le dossier</button>
    <button type="button" data-menu-dossier="imprimer">Imprimer…</button>
    <div class="separateur-menu"></div>
    <div class="avec-sous-menu"><button type="button" ${clos ? 'disabled' : ''}>Priorité (${echapper(d.regulation.priorite || '—')}) ▸</button>
      <div class="sous-menu">${['P0', 'P1', 'P2', 'P3'].map((x) => `<button type="button" data-menu-dossier="priorite" data-priorite="${x}" ${clos ? 'disabled' : ''}>${d.regulation.priorite === x ? '✔ ' : ''}${x}</button>`).join('')}</div></div>
    <div class="avec-sous-menu"><button type="button" ${clos ? 'disabled' : ''}>Engager le plus proche ▸</button>
      <div class="sous-menu">
        ${engager('SMUR', 'le SMUR le plus proche')}
        ${engager('VSAV', 'le VSAV le plus proche')}
        ${engager('ASSU', 'l\'ASSU la plus proche')}
        ${engager('VLSM', 'la VLSM la plus proche')}
        ${engager('HELI', 'l\'hélicoptère')}
      </div></div>
    <div class="separateur-menu"></div>
    <button type="button" data-menu-dossier="prevenir" data-service="FDO" ${clos || p.FDO ? 'disabled' : ''}>${p.FDO ? 'PN/GN avisés ✔' : 'Prévenir PN/GN'}</button>
    <button type="button" data-menu-dossier="prevenir" data-service="SP" ${clos || p.SP ? 'disabled' : ''}>${p.SP ? 'SP avisés ✔' : 'Prévenir SP'}</button>
    <button type="button" data-menu-dossier="contre-appel" ${clos && d.classe !== 'autres' ? 'disabled' : ''}>Contre-appeler</button>
    <div class="separateur-menu"></div>
    ${clos ? '<button type="button" data-menu-dossier="reouvrir">Réouvrir</button>' : '<button type="button" data-menu-dossier="cloturer">Clôturer</button>'}`;
}

function actionMenuDossier(b) {
  const cible = menuContexte.querySelector('[data-menu-cible]');
  const dossierId = cible && cible.dataset.menuCible;
  if (!dossierId) return;
  const action = b.dataset.menuDossier;
  menuContexte.hidden = true;
  if (action === 'ouvrir') api.ouvrirDossier(dossierId);
  else if (action === 'imprimer') ouvrirImpression(dossierId);
  else if (action === 'priorite') api.dispatch({ type: 'MAJ_DOSSIER', dossierId, champ: 'regulation.priorite', valeur: b.dataset.priorite });
  else if (action === 'engager') api.dispatch({ type: 'ENGAGER_PLUS_PROCHE', dossierId, famille: b.dataset.famille });
  else if (action === 'prevenir') api.dispatch({ type: 'PREVENIR', dossierId, service: b.dataset.service });
  else if (action === 'contre-appel') api.dispatch({ type: 'CONTRE_APPEL', dossierId });
  else if (action === 'cloturer') api.dispatch({ type: 'CLOTURER_DOSSIER', dossierId });
  else if (action === 'reouvrir') api.dispatch({ type: 'REOUVRIR_DOSSIER', dossierId });
}

// Les tableaux sont rafraîchis chaque seconde : on réagit au "pointerdown"
// pour qu'un rafraîchissement ne puisse pas avaler le clic.
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.menu-contexte')) menuContexte.hidden = true;
  // Seul le clic gauche agit : le clic droit ouvre le menu contextuel.
  if (e.button !== 0) return;
  const choix = e.target.closest('[data-menu-dossier]');
  if (choix) { if (!choix.disabled) actionMenuDossier(choix); return; }
  if (e.target.closest('.menu-contexte')) return;
  // La fiche patient (amenée depuis l'autre fenêtre) gère ses propres clics.
  if (e.target.closest('.modale-patient-fond')) return;
  const prendre = e.target.closest('[data-prendre-appel]');
  if (prendre && !prendre.disabled) {
    menuContexte.hidden = true;
    api.dispatch({ type: 'APPEL_SUIVANT', appelId: prendre.dataset.prendreAppel });
    return;
  }
  if (e.target.closest('#radio-appeler')) {
    const id = $('radio-moyen').value;
    if (id) api.dispatch({ type: 'RADIO_APPELER', vehiculeId: id });
    return;
  }
  const lien = e.target.closest('.lien-dossier');
  if (lien) { api.ouvrirDossier(lien.dataset.dossier); return; }
  const resume = e.target.closest('.bilan-resume[data-dossier]');
  if (resume && !e.target.closest('button')) { api.ouvrirDossier(resume.dataset.dossier); return; }
  const retirerFile = e.target.closest('[data-retirer-file]');
  if (retirerFile) {
    api.dispatch({ type: 'RETIRER_DE_FILE', vehiculeId: retirerFile.dataset.retirerFile, dossierId: retirerFile.dataset.dossier });
    return;
  }
  const ligneVehicule = e.target.closest('tr[data-vehicule]');
  if (ligneVehicule && !e.target.closest('button')) {
    if (carte) carte.centrerVehicule(ligneVehicule.dataset.vehicule, dernierEtat);
    if (ligneVehicule.classList.contains('ligne-assu')) {
      const id = ligneVehicule.dataset.vehicule;
      if (filesOuvertes.has(id)) filesOuvertes.delete(id); else filesOuvertes.add(id);
      if (dernierEtat) rendu(dernierEtat);
    }
  }
  const b = e.target.closest('button:not(:disabled)');
  if (b && gererClicBilan(b)) return;
  if (b && b.dataset.filtre !== undefined) {
    filtreVehicules = b.dataset.filtre;
    document.querySelectorAll('[data-filtre]').forEach((x) => x.classList.toggle('actif', x === b));
    if (dernierEtat) rendu(dernierEtat);
    return;
  }
  if (!b) {
    // Clic sur une ligne de dossier : ouverture de la fiche dossier.
    const ligne = e.target.closest('tr[data-dossier]');
    if (ligne && !e.target.closest('button')) api.ouvrirDossier(ligne.dataset.dossier);
    return;
  }
  if (b.dataset.onglet) {
    ongletActif = b.dataset.onglet;
    document.querySelectorAll('#onglets .onglet[data-onglet]').forEach((o) => o.classList.toggle('actif', o === b));
    if (dernierEtat) rendu(dernierEtat);
  } else if (b.dataset.reguler) {
    api.dispatch({ type: 'PRENDRE_REGULATION', appelId: b.dataset.reguler });
  } else if (b.dataset.reprendre) {
    api.dispatch({ type: 'REPRENDRE_APPEL', appelId: b.dataset.reprendre });
  } else if (b.dataset.contreAppel) {
    api.dispatch({ type: 'CONTRE_APPEL', dossierId: b.dataset.contreAppel });
  } else if (b.dataset.cloturer) {
    api.dispatch({ type: 'CLOTURER_DOSSIER', dossierId: b.dataset.cloturer });
  } else if (b.dataset.liberer) {
    api.dispatch({ type: 'LIBERER_MOYEN', vehiculeId: b.dataset.liberer });
  }
});

// Liste déroulante d'orientation : ne pas déclencher l'ouverture d'un dossier.
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest('select')) e.stopPropagation();
}, true);

// Colonnes du tableau des dossiers, selon l'onglet.
const COLONNES_COMMUNES = ['N° dossier', 'Ouvert à', 'Prio.', 'Motif', 'Adresse', 'Patient', 'Appelant', 'Moyens'];
const COLONNES_ONGLET = {
  actif: ['État', ''],
  attente_rm: ['Transféré à', 'Attente', ''],
  termine: ['Terminé à', 'Fin'],
  autres: ['Raccroché à', ''],
};

// Recherche de dossier : n° (les derniers chiffres suffisent), adresse,
// commune, moyen engagé (même libéré), patient, appelant.
const sansAccents = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function dossierCorrespond(d, recherche) {
  const q = sansAccents(recherche).trim();
  if (!q) return true;
  const chiffres = q.replace(/[^0-9]/g, '');
  if (chiffres && chiffres.length === q.replace(/[\s-]/g, '').length) {
    // « 0024 » ou « 24 » : numéro d'ordre du jour (après le tiret) ; un
    // numéro complet (date comprise) est comparé en entier.
    const [jour, ordre = ''] = String(d.numero || '').split('-');
    if (chiffres.length <= ordre.length) return ordre.endsWith(chiffres);
    return `${jour}${ordre}`.replace(/[^0-9]/g, '').endsWith(chiffres);
  }
  const c = d.circonstances || {};
  const texte = sansAccents([d.numero, c.adresse, c.commune, d.localisation && d.localisation.libelle,
    ...(d.moyens || []).map((m) => m.nom), d.patient && d.patient.nom, d.patient && d.patient.prenom,
    d.appelant && d.appelant.nom, d.appelant && d.appelant.telephone, d.regulation && d.regulation.motif].join(' | '));
  return q.split(/\s+/).every((mot) => texte.includes(mot));
}
const LIBELLES_ETAT = { actif: 'Actif', attente_rm: 'En attente RM', termine: 'Terminé', autres: 'Autres' };
document.getElementById('recherche-dossier').addEventListener('input', () => { if (dernierEtat) rendu(dernierEtat); });

function rendu(etat) {
  dernierEtat = etat;
  majFichePatient(etat);
  if (!carte) carte = creerCarte($('carte'), { onDossier: (id) => api.ouvrirDossier(id) });
  carte.maj(etat);
  const now = Date.now();
  const op = etat.operateurs[api.operateurId];
  const appelEnLigneId = op && op.appelActifId;
  const occupe = !!appelEnLigneId;
  const dossiersParId = new Map(etat.dossiers.map((d) => [d.id, d]));
  const vehiculesParId = new Map(etat.vehicules.map((v) => [v.id, v]));

  // ---- Onglets et dossiers ----
  const parStatut = { actif: [], attente_rm: [], termine: [], autres: [] };
  // Appels raccrochés sans secours ni transfert RM : liste « Autres » (trace
  // gardée pour un contre-appel ou une aggravation).
  etat.dossiers.forEach((d) => {
    const cle = d.statut === 'termine' && d.classe === 'autres' ? 'autres' : d.statut;
    if (parStatut[cle]) parStatut[cle].push(d);
  });
  document.querySelectorAll('#onglets .onglet[data-onglet]').forEach((o) => {
    o.querySelector('span').textContent = `(${parStatut[o.dataset.onglet].length})`;
  });

  const recherche = $('recherche-dossier').value.trim();
  const colonnes = [...COLONNES_COMMUNES, ...(recherche ? ['État', ''] : COLONNES_ONGLET[ongletActif])];
  majHTML($('dossiers-entete'), `<tr>${colonnes.map((c) => `<th>${c}</th>`).join('')}</tr>`);

  const tri = ['termine', 'autres'].includes(ongletActif)
    ? (a, b) => b.termineA - a.termineA
    : (a, b) => b.creeA - a.creeA;
  // Une recherche porte sur tous les dossiers, quel que soit l'onglet.
  const dossiers = recherche
    ? etat.dossiers.filter((d) => dossierCorrespond(d, recherche)).sort((a, b) => b.creeA - a.creeA)
    : parStatut[ongletActif].slice().sort(tri);

  majHTML($('dossiers'), dossiers.length
    ? dossiers.map((d) => {
      const c = d.circonstances;
      const p = d.patient;
      const r = d.regulation;
      const adresse = [c.adresse, c.commune].filter(Boolean).join(', ');
      const patient = [p.nom, p.prenom].filter(Boolean).join(' ')
        + (p.age ? ` (${p.age} ${p.ageUnite})` : '');
      const appelant = [d.appelant.nom, d.appelant.prenom].filter(Boolean).join(' ') || d.appelant.telephone;
      const enLigne = etat.appels.some((a) => a.id === appelEnLigneId && a.dossierId === d.id);
      const moyens = d.moyens
        .filter((m) => !m.libereA)
        .map((m) => {
          const v = vehiculesParId.get(m.vehiculeId);
          return `${echapper(m.nom)}${v ? ` <i>(${libelleStatutVehicule(v).toLowerCase()})</i>` : ''}`;
        }).join(', ');

      let specifiques;
      const cleEtat = d.statut === 'termine' && d.classe === 'autres' ? 'autres' : d.statut;
      if (recherche) {
        specifiques = `<td>${enLigne ? '<b>EN LIGNE</b>' : echapper(LIBELLES_ETAT[cleEtat] || d.statut)}</td><td></td>`;
      } else if (ongletActif === 'actif') {
        specifiques = `<td>${enLigne ? '<b>EN LIGNE</b>' : 'En cours'}</td>
          <td class="cellule-action"><button class="btn btn-petit" data-cloturer="${d.id}" ${enLigne ? 'disabled title="Appel en cours"' : ''}>Clôturer</button></td>`;
      } else if (ongletActif === 'attente_rm') {
        // Le médecin régulateur prend l'appel en attente de son choix.
        const enRegulation = etat.appels.find((a) => a.dossierId === d.id && a.statut === 'regulation');
        const bouton = estMR(etat) && enRegulation
          ? `<button class="btn btn-petit btn-vert" data-reguler="${enRegulation.id}" ${occupe ? 'title="L\'appel en cours sera mis en attente"' : ''}>Réguler</button>`
          : '';
        specifiques = `<td>${formatHeure(d.transfertRmA, true)}</td>
          <td class="${now - d.transfertRmA > 120000 ? 'alerte' : ''}">${formatDuree(now - d.transfertRmA)}</td>
          <td class="cellule-action">${bouton}</td>`;
      } else if (ongletActif === 'autres') {
        specifiques = `<td>${formatHeure(d.termineA, true)}</td>
          <td class="cellule-action"><button class="btn btn-petit" data-contre-appel="${d.id}" ${occupe ? 'disabled title="Appel en cours"' : 'title="Rappeler le requérant (le dossier est rouvert)"'}>Contre-appel</button></td>`;
      } else {
        specifiques = `<td>${formatHeure(d.termineA, true)}</td><td>${echapper(d.fin)}</td>`;
      }

      return `<tr class="cliquable ${enLigne ? 'selection' : ''}" data-dossier="${d.id}" title="Ouvrir le dossier">
        <td class="mono">${echapper(d.numero)}</td>
        <td class="mono">${formatHeure(d.creeA, true)}</td>
        <td>${r.priorite ? `<span class="pastille priorite-${r.priorite}">${r.priorite}</span>` : '—'}</td>
        <td class="coupe">${echapper(r.motif) || '—'}</td>
        <td>${echapper(adresse) || '—'}</td>
        <td>${echapper(patient) || '—'}</td>
        <td>${echapper(appelant)}</td>
        <td>${moyens || '—'}</td>
        ${specifiques}
      </tr>`;
    }).join('')
    : `<tr><td colspan="${colonnes.length}" class="vide">${recherche ? `Aucun dossier ne correspond à « ${echapper(recherche)} ».` : "Aucun dossier."}</td></tr>`);

  // ---- Bilans ----
  const ouverts = etat.dossiers.filter((d) => d.statut !== 'termine').sort((a, b) => a.creeA - b.creeA);
  majHTMLOrientation($('bilans'), htmlBilans(ouverts, etat, { avecDossier: true, resume: true }));

  // ---- Moyens ----
  const vehicules = etat.vehicules.filter((v) => {
    if (filtreVehicules === 'engages') return !!v.dossierId || v.statut === 'retour';
    if (filtreVehicules) return familleMoyen(v.type) === filtreVehicules && v.statut !== 'hors_garde';
    return true;
  });
  majHTML($('vehicules'), vehicules.map((v) => {
    const dossier = v.dossierId && dossiersParId.get(v.dossierId);
    const libre = !v.dossierId;
    const file = v.file || [];
    // File d'attente de l'ASSU, dépliée d'un clic sur la ligne.
    const detail = v.type === 'ASSU' && filesOuvertes.has(v.id) ? `<tr class="file-assu"><td colspan="7">${file.length
      ? `<b>File d'attente de ${echapper(v.nom)}</b> (départ dans l'ordre : priorité puis ancienneté)<table class="table-file"><tbody>${file
        .map((x) => ({ x, d: dossiersParId.get(x.dossierId) }))
        .filter(({ d }) => d)
        .sort((a, b) => (rangP(a.d) - rangP(b.d)) || a.x.a - b.x.a)
        .map(({ x, d }, i) => `<tr><td>${i + 1}.</td><td class="mono"><a class="lien-dossier" data-dossier="${d.id}">${echapper(d.numero)}</a></td>
          <td>${d.regulation.priorite ? `<span class="pastille priorite-${d.regulation.priorite}">${d.regulation.priorite}</span>` : '—'}</td>
          <td class="coupe">${echapper(d.regulation.motif || '—')}</td><td>${echapper(d.circonstances.commune || '—')}</td>
          <td class="mono">attend depuis ${formatDuree(now - x.a)}</td>
          <td><button class="btn btn-petit" data-retirer-file="${v.id}" data-dossier="${d.id}">Retirer</button></td></tr>`).join('')}</tbody></table>`
      : `Aucun appel en attente pour ${echapper(v.nom)}.`}</td></tr>` : '';
    return `<tr data-vehicule="${v.id}" class="cliquable ${v.type === 'ASSU' ? 'ligne-assu' : ''}" ${v.type === 'ASSU' ? 'title="Cliquer pour voir sa file d\'attente"' : ''}>
      <td>${echapper(v.nom)}</td>
      <td>${echapper(v.type)}</td>
      <td>${echapper(v.base)}</td>
      <td><span class="statut-vehicule ${v.statut}" title="${echapper(v.raison || '')}">${libelleStatutVehicule(v)}${v.raison && v.statut === 'indisponible' ? ` — ${echapper(v.raison)}` : ''}</span></td>
      <td class="mono">${!libre && v.depuisA ? formatDuree(now - v.depuisA) : '—'}</td>
      <td class="mono">${dossier ? echapper(dossier.numero) : '—'}${file.length ? ` <span class="badge-file" title="Appels en file d'attente">⏳ ${file.length}</span>` : ''}</td>
      <td class="cellule-action">${libre ? '' : `<button class="btn btn-petit" data-radio="${v.id}" title="Appel radio : « Où en êtes-vous ? »">📻</button> <button class="btn btn-petit" data-liberer="${v.id}" title="Désengager : le moyen rentre à sa base">Libérer</button>`}</td>
    </tr>${detail}`;
  }).join('') || '<tr><td colspan="7" class="vide">Aucun moyen.</td></tr>');

  // ---- Fil des appels : en cours d'abord, puis les 10 derniers terminés ----
  const enCours = etat.appels.filter((a) => a.statut !== 'termine').sort((a, b) => b.recuA - a.recuA);
  const termines = etat.appels.filter((a) => a.statut === 'termine')
    .sort((a, b) => b.termineA - a.termineA).slice(0, 10);
  const lignes = [...enCours, ...termines];
  majHTML($('fil'), lignes.length
    ? lignes.map((a) => {
      const dossier = a.dossierId && dossiersParId.get(a.dossierId);
      const fin = a.termineA || now;
      const debut = {
        entrant: a.recuA,
        regulation: a.transfereRmA,
      }[a.statut] || a.decrocheA || a.recuA;
      const mr = estMR(etat);
      let action = '';
      if (a.statut === 'en_attente') {
        action = `<button class="btn btn-petit" data-reprendre="${a.id}" ${occupe ? 'title="L\'appel en cours sera mis en attente"' : ''}>Reprendre</button>`;
      } else if (a.statut === 'entrant' && !mr) {
        // Décrocher cet appel-là en priorité (ligne police, appel qui sonne depuis longtemps…).
        action = `<button class="btn btn-petit btn-vert" data-prendre-appel="${a.id}" ${occupe ? 'title="L\'appel en cours sera mis en attente"' : 'title="Prendre cet appel en priorité (ou clic droit)"'}>Prendre</button>`;
      }
      return `<tr ${dossier ? `data-dossier="${dossier.id}"` : ''} ${a.statut === 'entrant' ? `data-appel-entrant="${a.id}"` : ''} class="statut-${a.statut} ${a.id === appelEnLigneId ? 'selection' : ''} ${dossier ? 'cliquable' : ''}">
        <td class="mono">${formatHeure(a.recuA, true)}</td>
        <td class="mono">${echapper(a.telephone)}</td>
        <td>${LIBELLES_TYPE_APPEL[a.type]}</td>
        <td><span class="statut-appel ${a.statut} ${a.perdu ? 'perdu' : ''}">${libelleStatutAppel(a)}</span>${a.ligne ? ` <span class="badge-ligne">${echapper(a.ligne)}</span>` : ''}</td>
        <td class="mono">${formatDuree(fin - debut)}</td>
        <td class="mono">${dossier ? echapper(dossier.numero) : '—'}</td>
        <td class="cellule-action">${action}</td>
      </tr>`;
    }).join('')
    : '<tr><td colspan="7" class="vide">Aucun appel.</td></tr>');

  renduRadio(etat);

  // Main courante : dernier mouvement de moyens (prise de garde, indisponibilité…).
  const mc = etat.mainCourante || [];
  const derniere = mc[mc.length - 1];
  majHTML($('main-courante'), derniere ? `${formatHeure(derniere.a)} ${echapper(derniere.texte)}` : '');
  $('main-courante').title = mc.slice(-12).reverse().map((l) => `${formatHeure(l.a)}  ${l.texte}`).join('\n')
    || 'Main courante';

  const nbRm = parStatut.attente_rm.length;
  const nbBilans = ouverts.reduce((n, d) => n + d.bilans.filter((b) => !b.traite && !b.masque).length, 0);
  $('etat-message').textContent = [
    nbRm ? `${nbRm} dossier(s) en attente de régulation médicale` : '',
    nbBilans ? `${nbBilans} bilan(s) à traiter` : '',
  ].filter(Boolean).join(' — ') || 'Prêt';
}

/** Canal radio : messages des équipes et appels du CRRA. */
function renduRadio(etat) {
  const radio = etat.radio || [];
  // Fil radio toujours affiché : on compte les messages reçus.
  const recus = radio.filter((r) => r.sens === 'recu').length;
  $('compteur-radio').textContent = recus ? `(${recus})` : '';
  const select = $('radio-moyen');
  const engages = etat.vehicules.filter((v) => v.dossierId || v.statut === 'retour');
  const valeur = select.value;
  if (document.activeElement !== select) {
    majHTML(select, engages.length
      ? engages.map((v) => `<option value="${v.id}">${echapper(v.nom)} — ${libelleStatutVehicule(v)}</option>`).join('')
      : '<option value="">Aucun moyen en mission</option>');
    if (engages.some((v) => v.id === valeur)) select.value = valeur;
  }
  majHTML($('radio-messages'), radio.slice().reverse().map((r) => `<div class="msg-radio ${r.sens} ${r.urgent ? 'urgent' : ''}">
    <span class="horodatage">[${formatHeure(r.a, true)}]</span> ${r.sens === 'emis' ? '📡' : '📻'} ${echapper(r.texte)}
    ${r.dossierId ? ` <a class="lien-dossier" data-dossier="${r.dossierId}">${echapper(r.dossier || '')}</a>` : ''}
  </div>`).join('') || '<p class="vide">Aucun message radio.</p>');
}

abonner(rendu);
