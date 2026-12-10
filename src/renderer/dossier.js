// Fenêtre « dossier » : fiche complète d'un dossier, ouverte depuis le
// tableau de suivi. Lecture seule par défaut, bouton « Modifier » pour
// éditer ; contre-appel, clôture et réouverture.
/* global window, document, abonner, echapper, majHTML, formatHeure, formatDuree,
   htmlDialogue, creerFormulaire, creerQuestions, syntheseDossier,
   LIBELLES_STATUT_DOSSIER, LIBELLES_STATUT_VEHICULE, LIBELLES_TYPE_APPEL, LIBELLES_STATUT_APPEL */

const api = window.samu;
const $ = (id) => document.getElementById(id);
const dossierId = new URLSearchParams(window.location.search).get('id');

let etat = null;
let formulaire = null;
let questions = null;
let enEdition = false;
let modifie = false;
let nbLignes = -1;

const envoyer = (action) => api.dispatch(action);
const leDossier = () => etat && etat.dossiers.find((d) => d.id === dossierId);
const appelEnLigne = () => {
  const op = etat.operateurs[api.operateurId];
  const appel = op && etat.appels.find((a) => a.id === op.appelActifId);
  return appel && appel.dossierId === dossierId ? appel : null;
};

function passerEnEdition(oui) {
  enEdition = oui;
  modifie = false;
  $('btn-modifier').hidden = oui;
  $('btn-enregistrer').hidden = !oui;
  $('btn-annuler').hidden = !oui;
  $('mode-edition').textContent = oui ? '— MODIFICATION EN COURS' : '— lecture seule';
  formulaire.activer(oui);
  formulaire.remplir(leDossier(), { force: true });
}

$('btn-modifier').addEventListener('click', () => passerEnEdition(true));
$('btn-annuler').addEventListener('click', () => passerEnEdition(false));
$('btn-enregistrer').addEventListener('click', () => {
  envoyer({ type: 'MAJ_DOSSIER_MULTI', dossierId, champs: formulaire.valeurs() });
  passerEnEdition(false);
  $('etat-message').textContent = 'Modifications enregistrées.';
});
$('btn-contre-appel').addEventListener('click', () => envoyer({ type: 'CONTRE_APPEL', dossierId }));
$('btn-raccrocher').addEventListener('click', () => envoyer({ type: 'RACCROCHER' }));
$('btn-cloturer').addEventListener('click', () => envoyer({ type: 'CLOTURER_DOSSIER', dossierId }));
$('btn-reouvrir').addEventListener('click', () => envoyer({ type: 'REOUVRIR_DOSSIER', dossierId }));
$('moyens').addEventListener('click', (e) => {
  const b = e.target.closest('[data-liberer]');
  if (b) envoyer({ type: 'LIBERER_MOYEN', vehiculeId: b.dataset.liberer });
});

function initialiser(catalog) {
  formulaire = creerFormulaire($('formulaire'), catalog, {
    onSaisie() { modifie = true; },
  });
  $('formulaire').addEventListener('submit', (e) => e.preventDefault());
  questions = creerQuestions($('questions'), catalog, (questionId) => {
    envoyer({ type: 'POSER_QUESTION', questionId });
  });
  passerEnEdition(false);
}

function rendu(nouvelEtat) {
  etat = nouvelEtat;
  if (!formulaire) initialiser(etat.catalog);
  const dossier = leDossier();
  if (!dossier) {
    $('titre-dossier').textContent = 'Dossier introuvable';
    return;
  }
  const appel = appelEnLigne();
  const op = etat.operateurs[api.operateurId];
  const occupe = !!(op && op.appelActifId);
  const termine = dossier.statut === 'termine';

  document.title = `REGUL15 - Dossier ${dossier.numero}`;
  $('titre-dossier').textContent = `Dossier N° ${dossier.numero}`;
  $('statut-dossier').textContent = `Statut : ${LIBELLES_STATUT_DOSSIER[dossier.statut]}${dossier.fin ? ` (${dossier.fin})` : ''}`;
  $('statut-dossier').className = `statut-dossier ${dossier.statut}`;

  // Boutons
  $('btn-contre-appel').disabled = occupe || termine;
  $('btn-contre-appel').title = termine
    ? 'Réouvrez le dossier pour contre-appeler'
    : occupe ? 'Un appel est déjà en cours' : 'Rappeler l\'appelant';
  $('btn-raccrocher').disabled = !appel;
  $('btn-cloturer').disabled = termine || !!appel;
  $('btn-reouvrir').disabled = !termine;

  // Fiche : suit l'état tant qu'on n'est pas en train de la modifier.
  if (!enEdition) formulaire.remplir(dossier);
  formulaire.synthese(syntheseDossier(dossier, etat, { formatHeure, LIBELLES_STATUT_DOSSIER }));

  // Interrogatoire : seulement pendant un appel en ligne sur ce dossier.
  questions.maj(appel);
  $('info-questions').textContent = appel ? `— en ligne avec ${appel.telephone}` : '— contre-appelez pour poser des questions';

  renduAppels(dossier);
  renduSuivi(dossier);
  if (appel) $('etat-message').textContent = `Communication en cours — ${appel.telephone}`;
}

function renduAppels(dossier) {
  const appels = dossier.appelIds.map((id) => etat.appels.find((a) => a.id === id)).filter(Boolean);
  const total = appels.reduce((n, a) => n + a.dialogue.length, 0);
  if (total === nbLignes) return;
  nbLignes = total;
  const el = $('appels');
  el.innerHTML = appels.map((a) => `
    <div class="entete-appel">${LIBELLES_TYPE_APPEL[a.type]} — ${echapper(a.telephone)} — reçu à ${formatHeure(a.recuA, true)}
      — <i>${LIBELLES_STATUT_APPEL[a.statut]}</i></div>
    ${htmlDialogue(a.dialogue)}`).join('');
  el.scrollTop = el.scrollHeight;
}

function renduSuivi(dossier) {
  majHTML($('moyens'), dossier.moyens.length
    ? dossier.moyens.slice().reverse().map((m) => {
      const v = etat.vehicules.find((x) => x.id === m.vehiculeId);
      const actif = !m.libereA && v && v.dossierId === dossier.id;
      return `<tr class="${actif ? '' : 'grise'}">
        <td>${echapper(m.nom)}</td>
        <td class="mono">${formatHeure(m.engageA, true)}</td>
        <td>${actif ? `<span class="statut-vehicule ${v.statut}">${LIBELLES_STATUT_VEHICULE[v.statut]}</span>` : `Libéré à ${formatHeure(m.libereA, true)}`}</td>
        <td class="cellule-action">${actif ? `<button class="btn btn-petit" data-liberer="${v.id}">Libérer</button>` : ''}</td>
      </tr>`;
    }).join('')
    : '<tr><td colspan="4" class="vide">Aucun moyen engagé.</td></tr>');
  majHTML($('journal'), `<div class="titre-journal">Journal du dossier</div>${dossier.journal.slice().reverse().map((j) => `
    <div class="ligne-journal"><span class="mono">${formatHeure(j.a, true)}</span> ${echapper(j.texte)}</div>`).join('')}`);
}

abonner(rendu);
