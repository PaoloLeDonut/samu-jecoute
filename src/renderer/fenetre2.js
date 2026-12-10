// Fenêtre 2 : suivi (dossiers en cours, véhicules, fil des appels).
/* global window, document, abonner, echapper, majHTML, formatHeure, formatDuree,
   LIBELLES_STATUT_APPEL, LIBELLES_TYPE_APPEL, LIBELLES_STATUT_VEHICULE */

const api = window.samu;
const $ = (id) => document.getElementById(id);

$('fil').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-reprendre]');
  if (b) api.dispatch({ type: 'REPRENDRE_APPEL', appelId: b.dataset.reprendre });
});

function rendu(etat) {
  const op = etat.operateurs[api.operateurId];
  const occupe = !!(op && op.appelActifId);
  const dossiersParId = new Map(etat.dossiers.map((d) => [d.id, d]));

  // Dossiers en cours, les plus récents en haut.
  const dossiers = etat.dossiers.filter((d) => d.statut === 'ouvert').sort((a, b) => b.creeA - a.creeA);
  $('nb-dossiers').textContent = dossiers.length || '';
  majHTML($('dossiers'), dossiers.length
    ? dossiers.map((d) => {
      const i = d.intervention;
      const adresse = [i.adresse, i.commune].filter(Boolean).join(', ');
      const patient = [i.patientNom, i.patientPrenom].filter(Boolean).join(' ')
        + (i.age ? ` (${i.age} ans)` : '');
      const appelant = [d.appelant.nom, d.appelant.prenom].filter(Boolean).join(' ') || d.appelant.telephone;
      const enLigne = op && etat.appels.some((a) => a.id === op.appelActifId && a.dossierId === d.id);
      return `<tr class="${enLigne ? 'actif' : ''}">
        <td>${echapper(d.numero)}</td>
        <td>${formatHeure(d.creeA)}</td>
        <td>${d.priorite ? `<span class="pastille priorite-${d.priorite}">${d.priorite}</span>` : '—'}</td>
        <td>${echapper(i.motif) || '—'}</td>
        <td>${echapper(adresse) || '—'}</td>
        <td>${echapper(patient) || '—'}</td>
        <td>${echapper(appelant)}</td>
        <td>${enLigne ? 'En ligne' : 'En cours'}</td>
      </tr>`;
    }).join('')
    : '<tr><td colspan="8" class="vide">Aucun dossier en cours.</td></tr>');

  // Véhicules.
  majHTML($('vehicules'), etat.vehicules.map((v) => {
    const dossier = v.dossierId && dossiersParId.get(v.dossierId);
    return `<tr>
      <td>${echapper(v.nom)}</td>
      <td>${echapper(v.type)}</td>
      <td>${echapper(v.base)}</td>
      <td><span class="statut-vehicule ${v.statut}">${LIBELLES_STATUT_VEHICULE[v.statut]}</span></td>
      <td>${dossier ? echapper(dossier.numero) : '—'}</td>
    </tr>`;
  }).join(''));

  // Fil des appels : en cours d'abord, puis les 10 derniers terminés.
  const now = Date.now();
  const enCours = etat.appels.filter((a) => a.statut !== 'termine').sort((a, b) => b.recuA - a.recuA);
  const termines = etat.appels.filter((a) => a.statut === 'termine')
    .sort((a, b) => b.termineA - a.termineA).slice(0, 10);
  const lignes = [...enCours, ...termines];
  majHTML($('fil'), lignes.length
    ? lignes.map((a) => {
      const dossier = a.dossierId && dossiersParId.get(a.dossierId);
      const fin = a.termineA || now;
      const debut = a.statut === 'entrant' ? a.recuA : (a.decrocheA || a.recuA);
      const action = a.statut === 'en_attente'
        ? `<button class="btn btn-petit btn-vert" data-reprendre="${a.id}" ${occupe ? 'disabled title="Terminez ou mettez en attente l\'appel en cours"' : ''}>Reprendre</button>`
        : '';
      return `<tr class="statut-${a.statut}">
        <td>${formatHeure(a.recuA, true)}</td>
        <td>${echapper(a.telephone)}</td>
        <td>${LIBELLES_TYPE_APPEL[a.type]}</td>
        <td><span class="statut-appel ${a.statut}">${LIBELLES_STATUT_APPEL[a.statut]}</span></td>
        <td>${formatDuree(fin - debut)}</td>
        <td>${dossier ? echapper(dossier.numero) : '—'}</td>
        <td>${action}</td>
      </tr>`;
    }).join('')
    : '<tr><td colspan="7" class="vide">Aucun appel.</td></tr>');
}

abonner(rendu);
