// Fenêtre 1 : prise d'appel (dialogue, dossier, questions, moyens).
/* global window, document, abonner, echapper, majHTML, formatDuree, LIBELLES_STATUT_VEHICULE */

const api = window.samu;
const $ = (id) => document.getElementById(id);

const ui = {
  suivant: $('btn-suivant'),
  attente: $('btn-attente'),
  raccrocher: $('btn-raccrocher'),
  compteur: $('compteur'),
  infoAppel: $('info-appel'),
  dialogue: $('dialogue'),
  numDossier: $('num-dossier'),
  formulaire: $('formulaire'),
  priorites: $('priorites'),
  questions: $('questions'),
  moyens: $('moyens'),
};

let etat = null;
let dossierAffiche = null; // id du dossier dont le formulaire est rempli
let nbLignesDialogue = -1;
let dernierAppelEntrant = 0;
let initialise = false;

// ---- Boutons de la barre d'outils -------------------------------------

ui.suivant.addEventListener('click', () => api.dispatch({ type: 'APPEL_SUIVANT' }));
ui.attente.addEventListener('click', () => api.dispatch({ type: 'METTRE_EN_ATTENTE' }));
ui.raccrocher.addEventListener('click', () => api.dispatch({ type: 'RACCROCHER' }));

// F8 : simule un appel entrant immédiatement (pratique pour tester).
document.addEventListener('keydown', (e) => {
  if (e.key === 'F8') api.dispatch({ type: 'SIMULER_APPEL' });
});

// ---- Construction des éléments fixes (une seule fois) ------------------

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

  ui.questions.innerHTML = catalog.QUESTIONS.map((q) => `
    <button type="button" class="btn btn-question" data-question="${q.id}" title="${echapper(q.texte)}">
      ${echapper(q.label)}
    </button>`).join('');
  ui.questions.addEventListener('click', (e) => {
    const b = e.target.closest('[data-question]');
    if (b) api.dispatch({ type: 'POSER_QUESTION', questionId: b.dataset.question });
  });

  // Saisie du formulaire → envoi au moteur (avec un léger délai).
  const minuteries = new Map();
  ui.formulaire.addEventListener('input', (e) => {
    const champ = e.target.dataset.champ;
    if (!champ || !dossierAffiche) return;
    const dossierId = dossierAffiche;
    const valeur = e.target.value;
    clearTimeout(minuteries.get(champ));
    const envoyer = () => api.dispatch({ type: 'MAJ_DOSSIER', dossierId, champ, valeur });
    if (e.target.type === 'radio' || e.target.tagName === 'SELECT') envoyer();
    else minuteries.set(champ, setTimeout(envoyer, 250));
  });
  ui.formulaire.addEventListener('submit', (e) => e.preventDefault());
}

// ---- Rendu ---------------------------------------------------------------

function rendu(nouvelEtat) {
  etat = nouvelEtat;
  if (!initialise) {
    initialiser(etat.catalog);
    initialise = true;
  }
  const op = etat.operateurs[api.operateurId];
  const appel = op && etat.appels.find((a) => a.id === op.appelActifId);
  const dossier = appel && etat.dossiers.find((d) => d.id === appel.dossierId);

  renduBarre(appel);
  renduDialogue(appel);
  renduFormulaire(dossier);
  renduMoyens();
  ui.questions.querySelectorAll('button').forEach((b) => { b.disabled = !appel; });
}

function renduBarre(appel) {
  const entrants = etat.appels.filter((a) => a.statut === 'entrant');
  const n = entrants.length;
  ui.compteur.textContent = `${n} appel${n > 1 ? 's' : ''} en attente`;
  ui.compteur.classList.toggle('sonne', n > 0);
  ui.suivant.disabled = !!appel || n === 0;
  ui.attente.disabled = !appel;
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
  const duree = formatDuree(Date.now() - appel.decrocheA);
  ui.infoAppel.textContent = `— ${appel.telephone} — ${duree}`;
  if (appel.dialogue.length === nbLignesDialogue && ui.dialogue.dataset.appel === appel.id) return;

  ui.dialogue.dataset.appel = appel.id;
  nbLignesDialogue = appel.dialogue.length;
  ui.dialogue.innerHTML = appel.dialogue.map((l) => (l.qui === 'SYSTEME'
    ? `<p class="ligne systeme">— ${echapper(l.texte)} —</p>`
    : `<p class="ligne ${l.qui.toLowerCase()}"><b>${l.qui} :</b> ${echapper(l.texte)}</p>`)).join('');
  ui.dialogue.scrollTop = ui.dialogue.scrollHeight;
}

function renduFormulaire(dossier) {
  const champs = ui.formulaire.querySelectorAll('[data-champ]');
  const changement = (dossier && dossier.id) !== dossierAffiche;
  dossierAffiche = dossier ? dossier.id : null;
  ui.numDossier.textContent = dossier ? `n° ${dossier.numero}` : '';
  ui.formulaire.classList.toggle('inactif', !dossier);

  champs.forEach((el) => {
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
  const libelle = document.getElementById('libelle-priorite');
  if (libelle) libelle.textContent = p ? p.label : 'Non définie';
}

function renduMoyens() {
  const dispo = etat.vehicules.filter((v) => v.statut === 'disponible');
  majHTML(ui.moyens, dispo.length
    ? dispo.map((v) => `
      <div class="moyen">
        <span class="moyen-type type-${echapper(v.type).toLowerCase()}">${echapper(v.type)}</span>
        <span class="moyen-nom">${echapper(v.nom)}</span>
        <span class="moyen-statut">${LIBELLES_STATUT_VEHICULE[v.statut]}</span>
        <button class="btn btn-petit" disabled title="Bientôt disponible">Engager</button>
      </div>`).join('')
    : '<p class="vide">Aucun moyen disponible.</p>');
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
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, t + decalage);
      gain.gain.exponentialRampToValueAtTime(0.15, t + decalage + 0.02);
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
