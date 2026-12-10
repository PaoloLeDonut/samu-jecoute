// Fenêtre 1 : prise d'appel (dialogue, dossier, interrogatoire, moyens).
/* global window, document, abonner, echapper, majHTML, formatHeure, formatDuree,
   LIBELLES_STATUT_VEHICULE */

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
  formulaire: $('formulaire'),
  priorites: $('priorites'),
  qEssentielles: $('q-essentielles'),
  qCategories: $('q-categories'),
  qListe: $('q-liste'),
  moyens: $('moyens'),
  etatMessage: $('etat-message'),
};

let etat = null;
let dossierAffiche = null; // id du dossier dont le formulaire est rempli
let nbLignesDialogue = -1;
let dernierAppelEntrant = 0;
let categorieActive = null;
let initialise = false;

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

// ---- Éléments fixes (construits une seule fois) ------------------------

function boutonQuestion(q, classe = '') {
  return `<button type="button" class="btn btn-question ${classe}" data-question="${q.id}"
    title="${echapper(q.texte)}">${echapper(q.label)}</button>`;
}

function initialiser(catalog) {
  document.querySelectorAll('select[data-liste]').forEach((sel) => {
    const options = catalog[sel.dataset.liste] || [];
    sel.innerHTML = '<option value=""></option>'
      + options.map((o) => `<option>${echapper(o)}</option>`).join('');
  });

  ui.priorites.innerHTML = catalog.PRIORITES.map((p) => `
    <label class="priorite priorite-${p.id}" title="${echapper(p.label)}">
      <input type="radio" name="priorite" value="${p.id}" data-champ="priorite">
      <span>${p.id}</span>
    </label>`).join('')
    + '<div id="libelle-priorite" class="libelle-priorite"></div>';

  // Interrogatoire : 3 questions essentielles + catégories.
  ui.qEssentielles.innerHTML = catalog.QUESTIONS_ESSENTIELLES
    .map((q) => boutonQuestion(q, 'essentielle')).join('');
  ui.qCategories.innerHTML = catalog.CATEGORIES_QUESTIONS.map((c) => `
    <button type="button" class="btn btn-categorie" data-categorie="${c.id}">${echapper(c.label)}</button>`).join('');
  choisirCategorie(catalog.CATEGORIES_QUESTIONS[0].id);

  ui.qCategories.addEventListener('click', (e) => {
    const b = e.target.closest('[data-categorie]');
    if (b) choisirCategorie(b.dataset.categorie);
  });
  document.querySelector('.questions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-question]');
    if (b) envoyer({ type: 'POSER_QUESTION', questionId: b.dataset.question });
  });

  ui.moyens.addEventListener('click', (e) => {
    const engager = e.target.closest('[data-engager]');
    const liberer = e.target.closest('[data-liberer]');
    if (engager) envoyer({ type: 'ENGAGER_MOYEN', vehiculeId: engager.dataset.engager });
    if (liberer) envoyer({ type: 'LIBERER_MOYEN', vehiculeId: liberer.dataset.liberer });
  });

  // Saisie du formulaire → envoi au moteur (avec un léger délai).
  const minuteries = new Map();
  ui.formulaire.addEventListener('input', (e) => {
    const champ = e.target.dataset.champ;
    if (!champ || !dossierAffiche) return;
    const dossierId = dossierAffiche;
    const valeur = e.target.value;
    clearTimeout(minuteries.get(champ));
    const maj = () => envoyer({ type: 'MAJ_DOSSIER', dossierId, champ, valeur });
    if (e.target.type === 'radio' || e.target.tagName === 'SELECT') maj();
    else minuteries.set(champ, setTimeout(maj, 250));
  });
  ui.formulaire.addEventListener('submit', (e) => e.preventDefault());
}

function choisirCategorie(id) {
  categorieActive = id;
  const categorie = etat.catalog.CATEGORIES_QUESTIONS.find((c) => c.id === id);
  ui.qCategories.querySelectorAll('[data-categorie]').forEach((b) => {
    b.classList.toggle('enfonce-btn', b.dataset.categorie === id);
  });
  ui.qListe.innerHTML = categorie.questions.map((q) => boutonQuestion(q)).join('');
  majBoutonsQuestions();
}

function majBoutonsQuestions() {
  const enLigne = !!appelEnCours();
  document.querySelectorAll('[data-question]').forEach((b) => { b.disabled = !enLigne; });
}

// ---- Rendu ---------------------------------------------------------------

function appelEnCours() {
  const op = etat && etat.operateurs[api.operateurId];
  return op ? etat.appels.find((a) => a.id === op.appelActifId) : null;
}

function rendu(nouvelEtat) {
  etat = nouvelEtat;
  if (!initialise) {
    initialiser(etat.catalog);
    initialise = true;
  }
  const appel = appelEnCours();
  const dossier = appel && etat.dossiers.find((d) => d.id === appel.dossierId);

  renduBarre(appel);
  renduDialogue(appel);
  renduFormulaire(dossier);
  renduMoyens(dossier);
  majBoutonsQuestions();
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
  ui.infoAppel.textContent = `— ${appel.telephone} — ${formatDuree(Date.now() - appel.decrocheA)}`;
  if (appel.dialogue.length === nbLignesDialogue && ui.dialogue.dataset.appel === appel.id) return;

  ui.dialogue.dataset.appel = appel.id;
  nbLignesDialogue = appel.dialogue.length;
  ui.dialogue.innerHTML = appel.dialogue.map((l) => {
    const h = `<span class="horodatage">[${formatHeure(l.a, true)}]</span>`;
    return l.qui === 'SYSTEME'
      ? `<p class="ligne systeme">${h} *** ${echapper(l.texte)} ***</p>`
      : `<p class="ligne ${l.qui.toLowerCase()}">${h} <b>${l.qui} :</b> ${echapper(l.texte)}</p>`;
  }).join('');
  ui.dialogue.scrollTop = ui.dialogue.scrollHeight;
}

function renduFormulaire(dossier) {
  const changement = (dossier && dossier.id) !== dossierAffiche;
  dossierAffiche = dossier ? dossier.id : null;
  ui.numDossier.textContent = dossier ? `N° ${dossier.numero}` : '';
  ui.formulaire.classList.toggle('inactif', !dossier);

  ui.formulaire.querySelectorAll('[data-champ]').forEach((el) => {
    el.disabled = !dossier;
    const [a, b] = el.dataset.champ.split('.');
    const valeur = dossier ? (b ? dossier[a][b] : dossier[a]) ?? '' : '';
    if (el.type === 'radio') {
      el.checked = el.value === valeur;
    } else if (changement || (document.activeElement !== el && el.value !== valeur)) {
      // On ne touche pas au champ que l'utilisateur est en train de taper.
      el.value = valeur;
    }
  });

  const p = dossier && etat.catalog.PRIORITES.find((x) => x.id === dossier.priorite);
  const libelle = $('libelle-priorite');
  if (libelle) libelle.textContent = p ? p.label : 'NON DÉFINIE';
}

function renduMoyens(dossier) {
  const numeros = new Map(etat.dossiers.map((d) => [d.id, d.numero]));
  majHTML(ui.moyens, etat.vehicules.map((v) => {
    let action = '';
    let statut = LIBELLES_STATUT_VEHICULE[v.statut];
    if (v.statut === 'disponible') {
      action = `<button class="btn btn-petit" data-engager="${v.id}" ${dossier ? '' : 'disabled'}>Engager</button>`;
    } else if (dossier && v.dossierId === dossier.id) {
      action = `<button class="btn btn-petit" data-liberer="${v.id}" title="Annuler l'engagement">Annuler</button>`;
      statut += ' (CE DOSSIER)';
    } else {
      statut += ` — ${echapper(numeros.get(v.dossierId) || '')}`;
    }
    const ici = dossier && v.dossierId === dossier.id;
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
