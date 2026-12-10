// Fenêtre 1 : prise d'appel (dialogue, dossier, interrogatoire, moyens).
/* global window, document, abonner, echapper, majHTML, formatHeure, formatDuree,
   htmlDialogue, creerFormulaire, creerQuestions, syntheseDossier,
   LIBELLES_STATUT_VEHICULE, LIBELLES_STATUT_DOSSIER */

const api = window.samu;
const $ = (id) => document.getElementById(id);

const ui = {
  suivant: $('btn-suivant'),
  attente: $('btn-attente'),
  rm: $('btn-rm'),
  raccrocher: $('btn-raccrocher'),
  compteur: $('compteur'),
  infoAppel: $('info-appel'),
  dialogue: $('dialogue'),
  numDossier: $('num-dossier'),
  moyens: $('moyens'),
  etatMessage: $('etat-message'),
};

let etat = null;
let formulaire = null;
let questions = null;
let dossierAffiche = null; // id du dossier affiché dans le formulaire
let nbLignesDialogue = -1;
let dernierAppelEntrant = 0;

const envoyer = (action) => api.dispatch(action);

// ---- Barre d'outils ----------------------------------------------------

ui.suivant.addEventListener('click', () => envoyer({ type: 'APPEL_SUIVANT' }));
ui.attente.addEventListener('click', () => envoyer({ type: 'METTRE_EN_ATTENTE' }));
ui.rm.addEventListener('click', () => envoyer({ type: 'TRANSFERER_RM' }));
ui.raccrocher.addEventListener('click', () => envoyer({ type: 'RACCROCHER' }));

// F8 : simule un appel entrant immédiatement (pratique pour tester).
document.addEventListener('keydown', (e) => {
  if (e.key === 'F8') envoyer({ type: 'SIMULER_APPEL' });
});

ui.moyens.addEventListener('click', (e) => {
  const engager = e.target.closest('[data-engager]');
  const liberer = e.target.closest('[data-liberer]');
  if (engager) envoyer({ type: 'ENGAGER_MOYEN', vehiculeId: engager.dataset.engager });
  if (liberer) envoyer({ type: 'LIBERER_MOYEN', vehiculeId: liberer.dataset.liberer });
});

// ---- Construction (une fois le catalogue reçu) ---------------------------

function initialiser(catalog) {
  // Saisie dans le formulaire → envoi au moteur (avec un léger délai).
  const minuteries = new Map();
  formulaire = creerFormulaire($('formulaire'), catalog, {
    onSaisie(champ, valeur, immediat) {
      if (!dossierAffiche) return;
      const dossierId = dossierAffiche;
      clearTimeout(minuteries.get(champ));
      const maj = () => envoyer({ type: 'MAJ_DOSSIER', dossierId, champ, valeur });
      if (immediat) maj();
      else minuteries.set(champ, setTimeout(maj, 250));
    },
  });
  $('formulaire').addEventListener('submit', (e) => e.preventDefault());

  questions = creerQuestions($('questions'), catalog, (questionId) => {
    envoyer({ type: 'POSER_QUESTION', questionId });
  });
}

// ---- Rendu ---------------------------------------------------------------

function appelEnCours() {
  const op = etat && etat.operateurs[api.operateurId];
  return op ? etat.appels.find((a) => a.id === op.appelActifId) : null;
}

function rendu(nouvelEtat) {
  etat = nouvelEtat;
  if (!formulaire) initialiser(etat.catalog);
  const appel = appelEnCours();
  const dossier = appel && etat.dossiers.find((d) => d.id === appel.dossierId);

  renduBarre(appel);
  renduDialogue(appel);
  renduFormulaire(dossier);
  renduMoyens(dossier);
  questions.maj(appel);
  ui.etatMessage.textContent = appel
    ? `Communication en cours — ${appel.telephone} — Dossier ${dossier ? dossier.numero : '?'}`
    : 'Prêt';
}

function renduBarre(appel) {
  const entrants = etat.appels.filter((a) => a.statut === 'entrant');
  const n = entrants.length;
  ui.compteur.textContent = `${n} APPEL${n > 1 ? 'S' : ''} EN ATTENTE`;
  ui.compteur.classList.toggle('sonne', n > 0);
  ui.suivant.disabled = !!appel || n === 0;
  ui.attente.disabled = !appel;
  ui.rm.disabled = !appel;
  ui.raccrocher.disabled = !appel;

  const plusRecent = entrants.reduce((m, a) => Math.max(m, a.recuA), 0);
  if (plusRecent > dernierAppelEntrant) {
    sonnerie();
    dernierAppelEntrant = plusRecent;
  }
}

function renduDialogue(appel) {
  if (!appel) {
    ui.infoAppel.textContent = '';
    if (nbLignesDialogue !== -1) {
      ui.dialogue.innerHTML = '<p class="vide">Aucun appel en cours.</p>';
      nbLignesDialogue = -1;
    }
    return;
  }
  const type = appel.type === 'contre_appel' ? 'CONTRE-APPEL — ' : '';
  ui.infoAppel.textContent = `— ${type}${appel.telephone} — ${formatDuree(Date.now() - appel.decrocheA)}`;
  if (appel.dialogue.length === nbLignesDialogue && ui.dialogue.dataset.appel === appel.id) return;
  ui.dialogue.dataset.appel = appel.id;
  nbLignesDialogue = appel.dialogue.length;
  ui.dialogue.innerHTML = htmlDialogue(appel.dialogue);
  ui.dialogue.scrollTop = ui.dialogue.scrollHeight;
}

function renduFormulaire(dossier) {
  const change = (dossier && dossier.id) !== dossierAffiche;
  dossierAffiche = dossier ? dossier.id : null;
  ui.numDossier.textContent = dossier ? `N° ${dossier.numero}` : '';
  formulaire.activer(!!dossier);
  formulaire.remplir(dossier, { force: change });
  if (change && dossier) formulaire.afficherOnglet('recap');
  formulaire.synthese(syntheseDossier(dossier, etat, { formatHeure, LIBELLES_STATUT_DOSSIER }));
}

function renduMoyens(dossier) {
  const numeros = new Map(etat.dossiers.map((d) => [d.id, d.numero]));
  majHTML(ui.moyens, etat.vehicules.map((v) => {
    let action = '';
    let statut = LIBELLES_STATUT_VEHICULE[v.statut];
    const ici = dossier && v.dossierId === dossier.id;
    if (v.statut === 'disponible') {
      action = `<button class="btn btn-petit" data-engager="${v.id}" ${dossier ? '' : 'disabled'}>Engager</button>`;
    } else if (ici) {
      action = `<button class="btn btn-petit" data-liberer="${v.id}" title="Annuler l'engagement">Annuler</button>`;
      statut += ' (CE DOSSIER)';
    } else {
      statut += ` — ${echapper(numeros.get(v.dossierId) || '')}`;
    }
    return `<tr class="${ici ? 'selection' : ''} ${v.statut !== 'disponible' && !ici ? 'grise' : ''}">
      <td>${echapper(v.nom)}</td>
      <td>${echapper(v.type)}</td>
      <td><span class="statut-vehicule ${v.statut}">${statut}</span></td>
      <td class="cellule-action">${action}</td>
    </tr>`;
  }).join(''));
}

// ---- Son ---------------------------------------------------------------

let audio = null;
function sonnerie() {
  try {
    audio = audio || new AudioContext();
    const t = audio.currentTime;
    [0, 0.25].forEach((decalage) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'square'; // bip "vieux PC"
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, t + decalage);
      gain.gain.exponentialRampToValueAtTime(0.06, t + decalage + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + decalage + 0.2);
      osc.connect(gain).connect(audio.destination);
      osc.start(t + decalage);
      osc.stop(t + decalage + 0.22);
    });
  } catch {
    // pas de son disponible : on ignore
  }
}

abonner(rendu);
