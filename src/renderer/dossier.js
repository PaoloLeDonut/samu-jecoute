// Fenêtre « dossier » : fiche complète d'un dossier, ouverte depuis le
// tableau de suivi. Lecture seule par défaut, bouton « Modifier » pour
// éditer ; contre-appel, clôture et réouverture.
/* global ouvrirFichePatient, libelleStatutVehicule, window, document, abonner, echapper, majHTML, formatHeure, formatDuree,
   htmlDialogue, creerFormulaire, creerQuestions, syntheseDossier, creerCarte, REF,
   htmlBilans, majHTMLOrientation, gererClicBilan, htmlDecisions, estMR, libelleStatutAppel, delaiArriveeMs, STATUTS_ENGAGEABLES,
   LIBELLES_STATUT_DOSSIER, LIBELLES_STATUT_VEHICULE, LIBELLES_TYPE_APPEL, LIBELLES_STATUT_APPEL,
   htmlPartenaires, gererClicPartenaires, htmlFicheEtablissement, ouvrirImpression */

const api = window.samu;
const $ = (id) => document.getElementById(id);
const dossierId = new URLSearchParams(window.location.search).get('id');

let etat = null;
let formulaire = null;
let questions = null;
let ongletPatient = null;
let enEdition = false;
let modifie = false;
let nbLignes = -1;
let carte = null;
let lieuCentre = null;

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

// Barre de titre maison (fenêtre sans cadre) : réduire, agrandir, fermer.
document.querySelector('.controles-fenetre').addEventListener('click', (e) => {
  const b = e.target.closest('[data-fenetre]');
  if (b) api.controleFenetre(b.dataset.fenetre);
});
document.querySelector('.barre-titre-xp').addEventListener('dblclick', (e) => {
  if (!e.target.closest('.controles-fenetre')) api.controleFenetre('agrandir');
});
api.onFenetre((etatFenetre) => {
  const b = document.querySelector('[data-fenetre="agrandir"]');
  b.textContent = etatFenetre === 'agrandie' ? '❐' : '□';
  b.title = etatFenetre === 'agrandie' ? 'Restaurer' : 'Agrandir';
});
$('btn-modifier').addEventListener('click', () => passerEnEdition(true));
$('btn-annuler').addEventListener('click', () => passerEnEdition(false));
$('btn-enregistrer').addEventListener('click', () => {
  envoyer({ type: 'MAJ_DOSSIER_MULTI', dossierId, champs: formulaire.valeurs() });
  passerEnEdition(false);
  $('etat-message').textContent = 'Modifications enregistrées.';
});
$('btn-contre-appel').addEventListener('click', () => envoyer({ type: 'CONTRE_APPEL', dossierId }));
$('btn-raccrocher').addEventListener('click', () => envoyer({ type: 'RACCROCHER' }));
$('btn-imprimer').addEventListener('click', () => ouvrirImpression(dossierId));
$('btn-cloturer').addEventListener('click', () => envoyer({ type: 'CLOTURER_DOSSIER', dossierId }));
$('btn-reouvrir').addEventListener('click', () => envoyer({ type: 'REOUVRIR_DOSSIER', dossierId }));
$('moyens').addEventListener('click', (e) => {
  const b = e.target.closest('[data-liberer]');
  if (b) envoyer({ type: 'LIBERER_MOYEN', vehiculeId: b.dataset.liberer });
});
$('bilans').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button:not(:disabled)');
  if (b && b.dataset.ficheDossier) { ouvrirFichePatient(b.dataset.ficheDossier, b.dataset.fichePatient, b.dataset.vueFiche); return; }
  if (b) gererClicBilan(b);
});
$('decisions').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button:not(:disabled)');
  if (b) gererClicPartenaires(b);
});
$('partenaires').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button:not(:disabled)');
  if (b) gererClicPartenaires(b);
});
$('btn-engager').addEventListener('click', () => {
  const vehiculeId = $('choix-moyen').value;
  if (vehiculeId.startsWith('file:')) envoyer({ type: 'METTRE_EN_FILE', vehiculeId: vehiculeId.slice(5), dossierId });
  else if (vehiculeId) envoyer({ type: 'ENGAGER_MOYEN', vehiculeId, dossierId });
});

function initialiser() {
  const { catalog } = REF;
  formulaire = creerFormulaire($('formulaire'), catalog, {
    onSaisie() { modifie = true; },
    communes: REF.communes,
    chercherAdresses: api.chercherAdresses,
    onLocaliser(lieu) { envoyer({ type: 'LOCALISER', dossierId, ...lieu }); },
  });
  $('formulaire').addEventListener('submit', (e) => e.preventDefault());
  ongletPatient = brancherOngletPatient($('formulaire'), formulaire);
  questions = creerQuestions(
    $('questions'),
    catalog,
    (questionId) => envoyer({ type: 'POSER_QUESTION', questionId }),
    (consigneId) => envoyer({ type: 'DONNER_CONSIGNE', consigneId }),
    { consignesDans: $('consignes'), orienterDans: $('orienter'), reflexesDans: $('reflexes') },
  );
  carte = creerCarte($('carte'));
  passerEnEdition(false);
}

function rendu(nouvelEtat) {
  etat = nouvelEtat;
  if (!formulaire) initialiser();
  const dossier = leDossier();
  if (!dossier) {
    $('titre-dossier').textContent = 'Dossier introuvable';
    return;
  }
  const appel = appelEnLigne();
  const op = etat.operateurs[api.operateurId];
  const occupe = !!(op && op.appelActifId);
  const termine = dossier.statut === 'termine';

  document.title = `PARS 15 - Dossier ${dossier.numero}`;
  $('titre-dossier').textContent = `Dossier N° ${dossier.numero}`;
  $('statut-dossier').textContent = `Statut : ${LIBELLES_STATUT_DOSSIER[dossier.statut]}${dossier.fin ? ` (${dossier.fin})` : ''}`;
  $('statut-dossier').className = `statut-dossier ${dossier.statut}`;

  // Boutons
  // Un dossier « Autres » (raccroché sans secours) se rouvre au contre-appel.
  const autres = termine && dossier.classe === 'autres';
  $('btn-contre-appel').disabled = occupe || (termine && !autres);
  $('btn-contre-appel').title = termine && !autres
    ? 'Réouvrez le dossier pour contre-appeler'
    : occupe ? 'Un appel est déjà en cours' : 'Rappeler l\'appelant';
  $('btn-raccrocher').disabled = !appel;
  $('btn-cloturer').disabled = termine || !!appel;
  $('btn-reouvrir').disabled = !termine;
  majHTML($('partenaires'), htmlPartenaires(dossier, !termine));
  $('decisions').hidden = !estMR(etat);
  majHTML($('decisions'), htmlDecisions(dossier, etat, !termine));

  // Fiche : suit l'état tant qu'on n'est pas en train de la modifier.
  if (!enEdition) formulaire.remplir(dossier);
  formulaire.synthese(syntheseDossier(dossier, etat, { formatHeure, LIBELLES_STATUT_DOSSIER }));
  ongletPatient.maj(dossier, etat);
  majFichePatient(etat);

  // Interrogatoire : seulement pendant un appel en ligne sur ce dossier.
  questions.modeMR(estMR(etat));
  questions.maj(appel);
  $('info-questions').textContent = appel ? `— en ligne avec ${appel.telephone}` : '— contre-appelez pour poser des questions';

  renduAppels(dossier);
  renduSuivi(dossier);
  renduEngagement(dossier);
  carte.maj(etat, { dossier });
  const loc = dossier.localisation;
  const cle = loc ? `${loc.lat}|${loc.lon}` : null;
  if (cle && cle !== lieuCentre) {
    carte.centrer(loc, 12);
    lieuCentre = cle;
  }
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
      — <i>${libelleStatutAppel(a)}</i></div>
    ${htmlDialogue(a.dialogue)}`).join('');
  el.scrollTop = el.scrollHeight;
}

function renduSuivi(dossier) {
  majHTMLOrientation($('bilans'), dossier.bilans.length ? htmlBilans([dossier], etat, { tous: true, compact: true }) : '');
  majHTML($('moyens'), dossier.moyens.length
    ? dossier.moyens.slice().reverse().map((m) => {
      const v = etat.vehicules.find((x) => x.id === m.vehiculeId);
      const actif = !m.libereA && v && v.dossierId === dossier.id;
      const arrivee = m.surPlaceA ? `${formatHeure(m.surPlaceA, true)}` : `~${formatHeure(m.arriveeA)}`;
      return `<tr class="${actif ? '' : 'grise'}">
        <td>${echapper(m.nom)}</td>
        <td class="mono">${formatHeure(m.engageA, true)}</td>
        <td class="mono">${arrivee}</td>
        <td>${actif ? `<span class="statut-vehicule ${v.statut}">${libelleStatutVehicule(v)}</span>` : `Libéré à ${formatHeure(m.libereA, true)}`}</td>
        <td>${echapper(m.hopital || '')}</td>
        <td class="cellule-action">${actif ? `<button class="btn btn-petit" data-liberer="${v.id}">Désengager</button>` : ''}</td>
      </tr>`;
    }).join('')
    : '<tr><td colspan="6" class="vide">Aucun moyen engagé.</td></tr>');
  const t = dossier.transmission;
  const blocs = [
    dossier.etablissement ? htmlFicheEtablissement(dossier.etablissement) : '',
    t ? `<div class="bloc-transmission"><b>Transmission ARM → MR</b> (${echapper(t.par)}, ${formatHeure(t.a, true)})
      <div>« ${echapper(t.texte)} »</div></div>` : '',
  ].join('');
  majHTML($('journal'), `${blocs}<div class="titre-journal">Journal du dossier</div>${dossier.journal.slice().reverse().map((j) => `
    <div class="ligne-journal"><span class="mono">${formatHeure(j.a, true)}</span> ${echapper(j.texte)}</div>`).join('')}`);
}

/** Liste des moyens engageables, du plus rapide au plus lent. */
function renduEngagement(dossier) {
  const select = $('choix-moyen');
  const lieu = dossier.localisation;
  const possible = !!lieu && dossier.statut !== 'termine';
  $('btn-engager').disabled = !possible;
  if (!possible) {
    majHTML(select, `<option value="">${lieu ? 'Dossier terminé' : 'Lieu non localisé'}</option>`);
    return;
  }
  const now = Date.now();
  const options = etat.vehicules
    .filter((v) => STATUTS_ENGAGEABLES.includes(v.statut))
    .map((v) => ({ v, delai: delaiArriveeMs(v, lieu, now) }))
    .sort((a, b) => a.delai - b.delai)
    .slice(0, 40)
    // Arrondi à la minute : la liste ne change pas à chaque seconde.
    .map(({ v, delai }) => `<option value="${v.id}">${echapper(v.nom)} (${v.type}) — ${Math.round(delai / 60000)} min — ${echapper(v.base)}</option>`);
  // ASSU occupées : mise en file d'attente (elles partent dès la fin de leur mission).
  const enFile = etat.vehicules
    .filter((v) => v.type === 'ASSU' && !STATUTS_ENGAGEABLES.includes(v.statut) && !['indisponible', 'hors_garde'].includes(v.statut)
      && v.dossierId !== dossier.id && !(v.file || []).some((x) => x.dossierId === dossier.id))
    .sort((a, b) => (a.file || []).length - (b.file || []).length)
    .slice(0, 20)
    .map((v) => `<option value="file:${v.id}">⏳ ${echapper(v.nom)} (ASSU occupée) — ${(v.file || []).length} en attente — mettre en file</option>`);
  if (enFile.length) options.push(`<optgroup label="ASSU occupées : file d'attente">${enFile.join('')}</optgroup>`);
  const choix = select.value;
  majHTML(select, options.join(''));
  if (choix && [...select.options].some((o) => o.value === choix)) select.value = choix;
}

abonner(rendu);
