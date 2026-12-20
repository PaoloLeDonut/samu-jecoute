// Barre de menus des fenêtres de jeu (module de régulation, tableau de suivi,
// fenêtres supplémentaires) : Fichier, Édition, Affichage, Dossiers, Outils,
// Fenêtres, ?. Avec les raccourcis clavier, le mode sombre, la disposition
// libre des panneaux, l'aide à l'appel et le guide.
/* global window, document, localStorage, BroadcastChannel, REGLAGES, ecrireReglages, echapper, etatImp,
   ouvrirImpression, imprimerRecap, ouvrirGlossaire, INFOS, formatHeure, appliquerModeSombre */

const MENU_MODULE = new URLSearchParams(window.location.search).get('module'); // fenêtre supplémentaire
const MENU_F1 = document.body.classList.contains('fenetre1');
if (MENU_MODULE) document.body.classList.add('fenetre-module');

// ---- Raccourcis clavier -------------------------------------------------------

/** [id, libellé, touche par défaut] */
const ACTIONS_RACCOURCIS = [
  ['appel_suivant', 'Appel suivant', 'F2'],
  ['attente', 'Mettre en attente / reprendre l\'appel', 'F3'],
  ['transfert_rm', 'Transférer au médecin régulateur', 'F4'],
  ['raccrocher', 'Raccrocher', 'F9'],
  ['fermer_dossier', 'Fermer le dossier', 'Ctrl+F9'],
  ['bilan', 'Ouvrir le bilan du dossier en cours', 'Ctrl+B'],
  ['engager_VSAV', 'Engager le VSAV le plus proche', 'F6'],
  ['engager_VL', 'Engager la VLSM / VLM la plus proche', 'F7'],
  ['engager_ASSU', 'Engager l\'ASSU la plus proche', 'F8'],
  ['engager_SMUR', 'Engager le SMUR (VLM, AR) le plus proche', ''],
  ['ouvrir_dossier', 'Ouvrir le dossier en cours dans une fenêtre', 'Ctrl+O'],
  ['imprimer', 'Imprimer le dossier en cours', 'Ctrl+P'],
  ['glossaire', 'Glossaire des abréviations', 'Ctrl+G'],
  ['aide_appel', 'Aide appel', 'F1'],
  ['sombre', 'Mode sombre', 'Ctrl+Maj+D'],
];
// Commandes exécutées par le module de régulation (là où sont l'appel et le dossier en cours).
const COMMANDES_MODULE_REGULATION = ['appel_suivant', 'attente', 'transfert_rm', 'raccrocher', 'fermer_dossier'];

function toucheRaccourci(id) {
  const perso = (REGLAGES.raccourcis || {})[id];
  if (perso !== undefined) return perso;
  const a = ACTIONS_RACCOURCIS.find((x) => x[0] === id);
  return a ? a[2] : '';
}

const NOMS_TOUCHES = {
  ' ': 'Espace', Enter: 'Entrée', End: 'Fin', Home: 'Début', Delete: 'Suppr', Insert: 'Inser', PageUp: 'PgPréc',
  PageDown: 'PgSuiv', ArrowUp: 'Haut', ArrowDown: 'Bas', ArrowLeft: 'Gauche', ArrowRight: 'Droite', Backspace: 'Retour', Tab: 'Tab',
};
/** « Ctrl+Maj+D », « F2 »… ou '' pour une touche seule de modification. */
function comboTouche(e) {
  if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'Dead', 'Unidentified'].includes(e.key)) return '';
  let nom = NOMS_TOUCHES[e.key] || e.key;
  if (/^Key[A-Z]$/.test(e.code)) nom = e.code.slice(3);
  else if (/^Digit\d$/.test(e.code)) nom = e.code.slice(5);
  else if (nom.length === 1) nom = nom.toUpperCase();
  return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Maj', nom].filter(Boolean).join('+');
}

/** Dossier « en cours » : celui affiché au module de régulation, sinon celui ouvert par ce joueur. */
function dossierCourantId() {
  const etat = etatImp();
  if (typeof dossierAffiche !== 'undefined' && dossierAffiche) return dossierAffiche; // eslint-disable-line no-undef
  const op = etat && etat.operateurs && etat.operateurs[window.samu.operateurId];
  if (!op) return null;
  if (op.dossierOuvertId) return op.dossierOuvertId;
  const appel = etat.appels.find((a) => a.id === op.appelActifId);
  return (appel && appel.dossierId) || null;
}

/** Petit message en bas à droite (même style que les notifications). */
function messageMenu(texte) {
  let zone = document.querySelector('.notifications');
  if (!zone) {
    zone = document.createElement('div');
    zone.className = 'notifications';
    document.body.appendChild(zone);
  }
  const el = document.createElement('div');
  el.className = 'notif notif-info';
  el.textContent = texte;
  zone.prepend(el);
  setTimeout(() => el.classList.add('sortie'), 4000);
  setTimeout(() => el.remove(), 4600);
}

const canalCommandes = typeof BroadcastChannel === 'function' ? new BroadcastChannel('regul15-commandes') : null;
if (canalCommandes) {
  canalCommandes.onmessage = ({ data }) => {
    if (MENU_F1 && data && data.operateur === window.samu.operateurId && data.commande) executerCommande(data.commande, true);
  };
}

function cliquer(id) {
  const b = document.getElementById(id);
  if (b && !b.disabled && !b.hidden) { b.click(); return true; }
  return false;
}

/** Exécute une commande de menu ou de raccourci. */
function executerCommande(id, relayee = false) {
  if (id === 'glossaire') { if (typeof ouvrirGlossaire === 'function') ouvrirGlossaire(); return; }
  if (id === 'sombre') { basculerModeSombre(); return; }
  if (id === 'aide_appel') { ouvrirAideAppel(); return; }
  if (COMMANDES_MODULE_REGULATION.includes(id) && !MENU_F1) {
    // Le module de régulation (autre fenêtre) s'en charge.
    if (canalCommandes && !relayee) canalCommandes.postMessage({ operateur: window.samu.operateurId, commande: id });
    return;
  }
  const boutons = { appel_suivant: 'btn-suivant', attente: 'btn-attente', transfert_rm: 'btn-rm', raccrocher: 'btn-raccrocher', fermer_dossier: 'btn-fermer' };
  if (boutons[id]) { cliquer(boutons[id]); return; }
  const dossierId = dossierCourantId();
  if (!dossierId) { messageMenu('Aucun dossier en cours.'); return; }
  if (id.startsWith('engager_')) window.samu.dispatch({ type: 'ENGAGER_PLUS_PROCHE', dossierId, famille: id.slice(8) });
  else if (id === 'ouvrir_dossier') window.samu.ouvrirDossier(dossierId);
  else if (id === 'imprimer') ouvrirImpression(dossierId);
  else if (id === 'bilan') {
    const d = etatImp() && etatImp().dossiers.find((x) => x.id === dossierId);
    if (!d || !(d.bilans || []).length) { messageMenu('Aucun bilan reçu pour ce dossier.'); return; }
    const dernier = d.bilans[d.bilans.length - 1];
    window.samu.ouvrirFiche(dossierId, dernier.victimeId || 'V1', 'bilan');
  }
}

let captureRaccourci = null; // [id, bouton] pendant la saisie d'un nouveau raccourci
document.addEventListener('keydown', (e) => {
  if (captureRaccourci) {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') { finirCapture(null); return; }
    const combo = comboTouche(e);
    if (combo) finirCapture(combo);
    return;
  }
  const combo = comboTouche(e);
  if (!combo || e.key === 'Escape') return;
  // En saisie, seules les touches F et les combinaisons avec Ctrl/Alt comptent.
  const saisie = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
  if (saisie && !/^F\d+$/.test(combo) && !/(Ctrl|Alt)\+/.test(combo)) return;
  const action = ACTIONS_RACCOURCIS.find(([id]) => toucheRaccourci(id) === combo);
  if (!action) return;
  e.preventDefault();
  e.stopPropagation();
  fermerMenus();
  executerCommande(action[0]);
}, true);

function finirCapture(combo) {
  const [id] = captureRaccourci;
  captureRaccourci = null;
  if (combo !== null) {
    // La touche ne sert qu'à une action : on la retire de l'ancienne.
    const raccourcis = { ...(REGLAGES.raccourcis || {}) };
    for (const [autre] of ACTIONS_RACCOURCIS) if (autre !== id && toucheRaccourci(autre) === combo) raccourcis[autre] = '';
    raccourcis[id] = combo;
    ecrireReglages({ raccourcis });
  }
  remplirRaccourcis();
}

let modaleRaccourcis = null;
function ouvrirRaccourcis() {
  if (!modaleRaccourcis) {
    modaleRaccourcis = creerModaleMenu('Raccourcis clavier', `<p class="aide-hrp">Cliquez sur « Modifier » puis appuyez sur la touche ou la combinaison voulue (Échap pour annuler).
      Les raccourcis marchent dans le module de régulation et le tableau de suivi.</p>
      <table class="table table-raccourcis"><thead><tr><th>Action</th><th>Touche</th><th></th></tr></thead><tbody></tbody></table>
      <div class="boutons-hrp"><button type="button" class="bouton-hrp petit" data-raccourcis-defaut>Rétablir les touches par défaut</button></div>`);
    modaleRaccourcis.addEventListener('click', (e) => {
      const b = e.target.closest('[data-modifier-raccourci], [data-effacer-raccourci], [data-raccourcis-defaut]');
      if (!b) return;
      if (b.dataset.raccourcisDefaut !== undefined) { ecrireReglages({ raccourcis: {} }); remplirRaccourcis(); return; }
      if (b.dataset.effacerRaccourci) {
        ecrireReglages({ raccourcis: { ...(REGLAGES.raccourcis || {}), [b.dataset.effacerRaccourci]: '' } });
        remplirRaccourcis();
        return;
      }
      captureRaccourci = [b.dataset.modifierRaccourci, b];
      b.textContent = 'Appuyez sur une touche…';
      b.classList.add('capture');
    });
  }
  remplirRaccourcis();
  modaleRaccourcis.hidden = false;
}
function remplirRaccourcis() {
  if (!modaleRaccourcis) return;
  modaleRaccourcis.querySelector('tbody').innerHTML = ACTIONS_RACCOURCIS.map(([id, libelle]) => `<tr><td>${echapper(libelle)}</td>
    <td>${toucheRaccourci(id) ? `<kbd>${echapper(toucheRaccourci(id))}</kbd>` : '<span class="sans-touche">Aucune</span>'}</td>
    <td class="cellule-action"><button type="button" class="btn btn-petit" data-modifier-raccourci="${id}">Modifier</button>
    <button type="button" class="btn btn-petit" data-effacer-raccourci="${id}" title="Ne plus associer de touche à cette action">Retirer</button></td></tr>`).join('');
}

// ---- Modales simples (raccourcis, aide, guide, dossiers) -----------------------

function creerModaleMenu(titre, corps, classe = '') {
  const m = document.createElement('div');
  m.className = `modale-hrp modale-menu ${classe}`;
  m.innerHTML = `<div class="carte-hrp" role="dialog" aria-label="${echapper(titre)}">
    <div class="entete-hrp"><h2>${echapper(titre)}</h2><button type="button" class="fermer-hrp" data-fermer-hrp title="Fermer (Échap)">Fermer</button></div>
    <div class="corps-hrp">${corps}</div></div>`;
  m.hidden = true;
  document.body.appendChild(m);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-fermer-hrp]')) m.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden && !captureRaccourci) m.hidden = true; });
  return m;
}

// ---- Aide appel -----------------------------------------------------------------

let modaleAide = null;
function appelEnCours() {
  const etat = etatImp();
  const op = etat && etat.operateurs[window.samu.operateurId];
  return op && etat.appels.find((a) => a.id === op.appelActifId);
}
function ouvrirAideAppel() {
  if (!appelEnCours()) { messageMenu('Aide appel : aucun appel en cours.'); return; }
  if (!modaleAide) {
    modaleAide = creerModaleMenu('Aide appel', `<p class="aide-hrp">Des pistes pour l'appel en cours, une de plus à chaque demande.
      Elles ne notent rien : à vous de juger avec ce que dit l'appelant.</p>
      <ol class="liste-aide" data-indices></ol>
      <div class="boutons-hrp"><button type="button" class="bouton-hrp petit" data-piste>Une piste de plus</button></div>`, 'modale-aide');
    modaleAide.querySelector('[data-piste]').addEventListener('click', () => window.samu.dispatch({ type: 'AIDE_APPEL' }));
  }
  const appel = appelEnCours();
  if (!appel.aide) window.samu.dispatch({ type: 'AIDE_APPEL' });
  majAideAppel();
  modaleAide.hidden = false;
}
function majAideAppel() {
  if (!modaleAide) return;
  const appel = appelEnCours();
  const aide = appel && appel.aide;
  const liste = modaleAide.querySelector('[data-indices]');
  const html = aide ? aide.indices.map((t) => `<li>${echapper(t)}</li>`).join('') : `<li>${appel ? 'Chargement…' : 'Plus d\'appel en cours.'}</li>`;
  if (liste.innerHTML !== html) liste.innerHTML = html;
  modaleAide.querySelector('[data-piste]').disabled = !appel || (aide && aide.niveau >= 3);
}

// ---- Guide ------------------------------------------------------------------------

const GUIDE = [
  ['appel', 'Prendre un appel', `<p><b>Appel suivant</b> décroche le plus ancien appel en attente. Le <b>dialogue</b> s'affiche en haut à gauche : tout ce qui est dit y est écrit.</p>
    <p>L'<b>interrogatoire</b> regroupe les questions par catégorie (situation, conscience, respiration…). Un clic pose la question ; l'appelant répond comme il peut : il peut se tromper, paniquer, ne pas savoir.</p>
    <p>Pendant l'appel, renseignez le <b>dossier de régulation</b> au centre : adresse, motif, priorité, patient. <b>Mettre en attente</b> libère la ligne ; <b>Raccrocher</b> termine l'appel ; <b>Fermer dossier</b> vide l'écran pour l'appel suivant.</p>`],
  ['lieu', 'Localiser', `<p>Tapez l'adresse dans le dossier : des propositions de la Base Adresse Nationale apparaissent (lieux publics compris : gares, plages, stades…).</p>
    <p>Sur un portable, la <b>géolocalisation</b> arrive d'abord en zone approximative (± 500 m), puis précise au bout d'un moment. On peut localiser sur la zone en attendant.</p>
    <p>Un lieu non localisé empêche d'engager des moyens et de calculer les délais d'arrivée.</p>`],
  ['priorite', 'Motif et priorité', `<p>Le <b>motif de recours</b> classe l'appel ; la <b>priorité</b> dit le degré d'urgence :</p>
    <ul><li><b>P0</b> : détresse vitale : départ réflexe SMUR, puis information du médecin.</li>
    <li><b>P1</b> : urgence : réponse rapide, avis du médecin régulateur.</li>
    <li><b>P2</b> : urgence relative : secours ou ambulance, avis médical.</li>
    <li><b>P3</b> : pas d'urgence : conseil, orientation, médecin de garde.</li></ul>`],
  ['moyens', 'Engager des moyens', `<p>La liste <b>Moyens engageables</b> classe les véhicules disponibles par délai d'arrivée sur le lieu localisé. Filtres : SMUR, pompiers, ambulances (ASSU), aérien.</p>
    <p>Raccourcis : clic droit sur un dossier du tableau de suivi → <b>Engager le plus proche</b>, ou les touches F6 (VSAV), F7 (VLSM / VLM), F8 (ASSU).</p>
    <p>Une ASSU déjà prise peut recevoir une <b>file d'attente</b> : elle partira à la fin de sa mission.</p>`],
  ['mr', 'Le médecin régulateur', `<p>L'ARM <b>transfère</b> au médecin régulateur (RM) avec une transmission courte. Le RM reprend l'appel, décide (conseil, médecin, SMUR, transport) et oriente le patient.</p>
    <p>Seul, des médecins simulés peuvent tenir ce rôle (Session hôte → Collègues simulés).</p>`],
  ['bilans', 'Bilans', `<p>Sur place, les équipes passent un <b>bilan flash</b> puis un <b>bilan complet</b>, visibles dans « Bilans des moyens sur place » et dans l'onglet Patient du dossier.</p>
    <p>La fiche <b>BILAN / DÉCISION MÉDICALE</b> permet de demander un renfort, de choisir l'hôpital puis le service. Ctrl+B ouvre le dernier bilan du dossier en cours.</p>`],
  ['partenaires', 'Partenaires', `<p>Boutons du haut : <b>Prévenir PN/GN</b> (police, gendarmerie), <b>Prévenir SP</b> (pompiers), <b>conférence à trois</b> (CAP, SP, FDO).</p>
    <p>En mer au-delà des 300 m, c'est le <b>CROSS (196)</b> qui organise les secours ; sur la plage ou dans la bande des 300 m, ce sont les secours terrestres.</p>`],
  ['suivi', 'Tableau de suivi', `<p>Onglets <b>Actifs</b>, <b>En attente RM</b>, <b>Terminé</b>, <b>Autres</b>, et la recherche (n°, adresse, moyen, patient).</p>
    <p><b>Clic droit sur un dossier</b> : ouvrir, imprimer, priorité, engager le plus proche, prévenir, contre-appeler, clôturer.</p>
    <p>Le menu <b>Dossiers</b> liste tous les dossiers de la partie, actifs ou terminés.</p>`],
  ['fenetres', 'Fenêtres et affichage', `<p><b>Fenêtres → Disposition libre</b> : chaque panneau se déplace par son titre et se redimensionne par son coin. La disposition est gardée d'une partie à l'autre ; « Réinitialiser » revient à l'origine.</p>
    <p><b>Fenêtres → Composer une fenêtre</b> : cochez les panneaux voulus (carte, bilans, radio, fil des appels, état des moyens, liste des dossiers) ; la fenêtre s'ouvre sur un 3ᵉ écran s'il y en a un, et le modèle reste dans <b>Nouvelle fenêtre</b>.</p>
    <p>Le <b>glossaire</b> (Outils) et la <b>recherche de dossiers</b> (Dossiers) sont de vraies fenêtres, à poser sur l'écran de votre choix.</p>
    <p><b>Affichage</b> : mode sombre, taille du texte. <b>Édition → Raccourcis clavier</b> pour choisir vos touches.</p>`],
  ['reseau', 'Jouer à plusieurs', `<p>Un joueur <b>héberge</b> la partie, les autres la <b>rejoignent</b> avec son adresse (port 8015). Chacun choisit sa fonction : ARM ou médecin régulateur.</p>
    <p>L'<b>interphone</b> relie les postes ; le transfert au RM passe l'appel d'un joueur à l'autre.</p>`],
];
let modaleGuide = null;
function ouvrirGuide(id = GUIDE[0][0]) {
  if (!modaleGuide) {
    modaleGuide = creerModaleMenu('Guide de PARS 15', `<div class="guide"><nav class="sommaire-guide">${GUIDE.map(([k, t]) => `<button type="button" data-guide="${k}">${echapper(t)}</button>`).join('')}</nav>
      <article class="texte-guide"></article></div>`, 'modale-guide');
    modaleGuide.addEventListener('click', (e) => { const b = e.target.closest('[data-guide]'); if (b) afficherGuide(b.dataset.guide); });
  }
  afficherGuide(id);
  modaleGuide.hidden = false;
}
function afficherGuide(id) {
  const g = GUIDE.find((x) => x[0] === id) || GUIDE[0];
  modaleGuide.querySelector('.texte-guide').innerHTML = `<h3>${echapper(g[1])}</h3>${g[2]}`;
  modaleGuide.querySelectorAll('[data-guide]').forEach((b) => b.classList.toggle('actif', b.dataset.guide === g[0]));
}

// ---- Liste des dossiers -------------------------------------------------------------

function ouvrirListeDossiers() { window.samu.ouvrirOutil('dossiers'); }

// ---- Affichage : mode sombre, taille du texte -------------------------------------------

function basculerModeSombre() { ecrireReglages({ sombre: !REGLAGES.sombre }); appliquerModeSombre(); }

const CLE_FENETRE = MENU_MODULE ? `module-${MENU_MODULE}` : MENU_F1 ? 'f1' : 'f2';
function zoomFenetre() { return Number(localStorage.getItem(`regul15.zoom.${CLE_FENETRE}`)) || 100; }
function choisirZoom(p) {
  localStorage.setItem(`regul15.zoom.${CLE_FENETRE}`, String(p));
  if (window.samu.zoom) window.samu.zoom(p / 100);
  setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
}
if (window.samu.zoom && zoomFenetre() !== 100) window.samu.zoom(zoomFenetre() / 100);

// ---- Fenêtres : disposition libre des panneaux ----------------------------------------

const DISPO_CLE = `regul15.dispo.${CLE_FENETRE}`;
const grille = document.querySelector('main');
function panneauxFenetre() {
  return [...(grille ? grille.children : [])].filter((p) => p.matches('section.panneau')).map((p) => ({
    el: p,
    id: [...p.classList].find((c) => c.startsWith('zone-')),
    titre: ((p.querySelector('h2') || {}).firstChild || {}).textContent || '',
  })).filter((p) => p.id);
}
function lireDispo() {
  try { return JSON.parse(localStorage.getItem(DISPO_CLE) || 'null'); } catch { return null; }
}
let dispo = lireDispo();
if (!dispo && MENU_MODULE) {
  // Fenêtre supplémentaire : seulement les panneaux demandés, en mosaïque.
  const voulus = MENU_MODULE.split(',').map((x) => `zone-${x}`);
  const ps = panneauxFenetre().filter((p) => voulus.includes(p.id));
  const cols = Math.ceil(Math.sqrt(ps.length)) || 1;
  const rangs = Math.ceil(ps.length / cols) || 1;
  dispo = {
    libre: true,
    masques: panneauxFenetre().filter((p) => !voulus.includes(p.id)).map((p) => p.id),
    // La dernière rangée, si elle est incomplète, s'étire sur toute la largeur.
    rects: Object.fromEntries(ps.map((p, i) => {
      const rang = Math.floor(i / cols);
      const n = rang === rangs - 1 ? ps.length - rang * cols : cols;
      return [p.id, { x: (i - rang * cols) * (100 / n), y: rang * (100 / rangs), w: 100 / n, h: 100 / rangs }];
    })),
  };
}
dispo = dispo || { libre: false, masques: [], rects: {} };
let editionDispo = false;

function ecrireDispo() { try { localStorage.setItem(DISPO_CLE, JSON.stringify(dispo)); } catch { /* stockage indisponible */ } }
function signalerRedimension() { clearTimeout(signalerRedimension.t); signalerRedimension.t = setTimeout(() => window.dispatchEvent(new Event('resize')), 60); }

function appliquerDispo() {
  if (!grille) return;
  grille.classList.toggle('dispo-libre', !!dispo.libre);
  grille.classList.toggle('dispo-edition', !!(dispo.libre && editionDispo));
  for (const p of panneauxFenetre()) {
    p.el.hidden = dispo.masques.includes(p.id);
    const r = dispo.rects[p.id];
    if (dispo.libre && r) {
      Object.assign(p.el.style, { left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, zIndex: String(r.z || 1) });
    } else {
      Object.assign(p.el.style, { left: '', top: '', width: '', height: '', zIndex: '' });
    }
    let poignee = p.el.querySelector(':scope > .poignee-redim');
    if (dispo.libre && editionDispo && !poignee) {
      poignee = document.createElement('div');
      poignee.className = 'poignee-redim';
      poignee.title = 'Redimensionner';
      p.el.appendChild(poignee);
    } else if (poignee && !(dispo.libre && editionDispo)) poignee.remove();
  }
  let barre = document.querySelector('.barre-disposition');
  if (dispo.libre && editionDispo && !barre) {
    barre = document.createElement('div');
    barre.className = 'barre-disposition';
    barre.innerHTML = `<span>Disposition : glissez un panneau par son titre, redimensionnez-le par son coin ◢.</span>
      <button type="button" class="btn btn-petit" data-fin-dispo>Terminer</button>
      <button type="button" class="btn btn-petit" data-reinit-dispo>Réinitialiser</button>`;
    barre.addEventListener('click', (e) => {
      if (e.target.closest('[data-fin-dispo]')) { editionDispo = false; appliquerDispo(); }
      if (e.target.closest('[data-reinit-dispo]')) reinitDispo();
    });
    document.body.appendChild(barre);
  } else if (barre && !(dispo.libre && editionDispo)) barre.remove();
  signalerRedimension();
}

/** Passe en disposition libre en partant de la place actuelle des panneaux. */
function figerPositions() {
  const zone = grille.getBoundingClientRect();
  for (const p of panneauxFenetre()) {
    if (dispo.rects[p.id] || p.el.hidden) continue;
    const r = p.el.getBoundingClientRect();
    if (!r.width) continue;
    dispo.rects[p.id] = {
      x: ((r.left - zone.left) / zone.width) * 100, y: ((r.top - zone.top) / zone.height) * 100,
      w: (r.width / zone.width) * 100, h: (r.height / zone.height) * 100,
    };
  }
}
function basculerLibre() {
  if (!dispo.libre) { figerPositions(); dispo.libre = true; editionDispo = true; } else { dispo.libre = false; editionDispo = false; }
  ecrireDispo();
  appliquerDispo();
}
function basculerEdition() {
  if (!dispo.libre) { basculerLibre(); return; }
  editionDispo = !editionDispo;
  appliquerDispo();
}
function reinitDispo() {
  localStorage.removeItem(DISPO_CLE);
  dispo = MENU_MODULE ? null : { libre: false, masques: [], rects: {} };
  if (!dispo) { window.location.reload(); return; }
  editionDispo = false;
  appliquerDispo();
}
function basculerPanneau(id) {
  const i = dispo.masques.indexOf(id);
  if (i >= 0) {
    dispo.masques.splice(i, 1);
    if (dispo.libre && !dispo.rects[id]) dispo.rects[id] = { x: 10, y: 10, w: 40, h: 40, z: 9 };
  } else dispo.masques.push(id);
  ecrireDispo();
  appliquerDispo();
}

// Glisser (titre) et redimensionner (coin) en mode édition. Pas de 0,5 %.
if (grille) {
  grille.addEventListener('pointerdown', (e) => {
    if (!dispo.libre || !editionDispo) return;
    const panneau = e.target.closest('main > section.panneau');
    if (!panneau) return;
    const id = [...panneau.classList].find((c) => c.startsWith('zone-'));
    const redim = e.target.closest('.poignee-redim');
    const titre = e.target.closest('h2');
    if (!redim && (!titre || e.target.closest('button, input, select, a'))) return;
    e.preventDefault();
    const zone = grille.getBoundingClientRect();
    const r = { ...dispo.rects[id] };
    const z = 1 + Math.max(0, ...Object.values(dispo.rects).map((x) => x.z || 1));
    dispo.rects[id] = { ...r, z };
    const x0 = e.clientX; const y0 = e.clientY;
    const pas = (v) => Math.round(v * 2) / 2;
    const bouger = (m) => {
      const dx = ((m.clientX - x0) / zone.width) * 100;
      const dy = ((m.clientY - y0) / zone.height) * 100;
      const n = dispo.rects[id];
      if (redim) {
        n.w = Math.max(8, Math.min(100 - r.x, pas(r.w + dx)));
        n.h = Math.max(8, Math.min(100 - r.y, pas(r.h + dy)));
      } else {
        n.x = Math.max(0, Math.min(100 - r.w, pas(r.x + dx)));
        n.y = Math.max(0, Math.min(100 - r.h, pas(r.y + dy)));
      }
      Object.assign(panneau.style, { left: `${n.x}%`, top: `${n.y}%`, width: `${n.w}%`, height: `${n.h}%`, zIndex: String(n.z) });
      if (redim) signalerRedimension();
    };
    const finir = () => {
      document.removeEventListener('pointermove', bouger);
      document.removeEventListener('pointerup', finir);
      ecrireDispo();
      signalerRedimension();
    };
    document.addEventListener('pointermove', bouger);
    document.addEventListener('pointerup', finir);
  });
}

const PANNEAUX_SUIVI = [
  ['carte', 'Carte des moyens'], ['bilans', 'Bilans des moyens sur place'], ['radio', 'Fil radio'], ['fil', 'Fil des appels'],
  ['vehicules', 'État des moyens'], ['dossiers', 'Liste générale des dossiers'],
];

// ---- Composer une fenêtre de A à Z (panneaux au choix, modèles enregistrés) ----------------

const CLE_MODELES = 'regul15.modeles-fenetres';
function modelesFenetres() {
  try { return (JSON.parse(localStorage.getItem(CLE_MODELES) || '[]') || []).filter((m) => m && m.nom && Array.isArray(m.panneaux) && m.panneaux.length); } catch { return []; }
}
function ecrireModeles(liste) { try { localStorage.setItem(CLE_MODELES, JSON.stringify(liste)); } catch { /* stockage indisponible */ } }
function ouvrirModele(m) { window.samu.ouvrirModule(m.panneaux.join(','), m.nom); }

let modaleCompose = null;
function ouvrirComposeFenetre() {
  if (!modaleCompose) {
    modaleCompose = creerModaleMenu('Composer une fenêtre', `<p class="aide-hrp">Cochez les panneaux à mettre dans la nouvelle fenêtre. Elle s'ouvre sur un autre écran s'il y en a un libre ;
      ensuite, Fenêtres → Déplacer / redimensionner les panneaux pour les placer comme vous voulez (la disposition est gardée).</p>
      <div class="compose-fenetre">${PANNEAUX_SUIVI.map(([id, t]) => `<label><input type="checkbox" data-panneau-compose="${id}"> ${echapper(t)}</label>`).join('')}</div>
      <div class="modele-fenetre"><span>Nom :</span><input type="text" data-nom-compose maxlength="40" placeholder="ex. Écran 3, carte et radio"></div>
      <label class="garder-compose"><input type="checkbox" data-garder-compose checked> Garder ce modèle dans le menu Fenêtres → Nouvelle fenêtre</label>
      <div class="boutons-hrp"><button type="button" class="bouton-hrp petit actif" data-ouvrir-compose>Ouvrir la fenêtre</button></div>
      <p class="aide-hrp" data-info-compose></p>
      <ul class="modeles-enregistres" data-modeles></ul>`, 'modale-compose');
    modaleCompose.addEventListener('click', (e) => {
      const ouvrir = e.target.closest('[data-ouvrir-compose]');
      const suppr = e.target.closest('[data-suppr-modele]');
      const lancer = e.target.closest('[data-lancer-modele]');
      if (suppr) { ecrireModeles(modelesFenetres().filter((_m, i) => i !== Number(suppr.dataset.supprModele))); remplirModeles(); return; }
      if (lancer) { const m = modelesFenetres()[Number(lancer.dataset.lancerModele)]; if (m) { ouvrirModele(m); modaleCompose.hidden = true; } return; }
      if (!ouvrir) return;
      const panneaux = [...modaleCompose.querySelectorAll('[data-panneau-compose]:checked')].map((c) => c.dataset.panneauCompose);
      const info = modaleCompose.querySelector('[data-info-compose]');
      if (!panneaux.length) { info.textContent = 'Cochez au moins un panneau.'; return; }
      const nom = modaleCompose.querySelector('[data-nom-compose]').value.trim()
        || panneaux.map((id) => PANNEAUX_SUIVI.find((p) => p[0] === id)[1]).join(', ');
      const m = { nom: nom.slice(0, 40), panneaux };
      if (modaleCompose.querySelector('[data-garder-compose]').checked) {
        ecrireModeles([...modelesFenetres().filter((x) => x.nom !== m.nom), m].slice(-10));
      }
      ouvrirModele(m);
      modaleCompose.hidden = true;
    });
  }
  modaleCompose.querySelectorAll('[data-panneau-compose]').forEach((c) => { c.checked = false; });
  modaleCompose.querySelector('[data-nom-compose]').value = '';
  modaleCompose.querySelector('[data-info-compose]').textContent = '';
  remplirModeles();
  modaleCompose.hidden = false;
}
function remplirModeles() {
  const liste = modelesFenetres();
  modaleCompose.querySelector('[data-modeles]').innerHTML = liste.length ? `<li><b>Modèles enregistrés</b></li>${liste.map((m, i) => `<li><span>${echapper(m.nom)}</span>
    <button type="button" class="btn btn-petit" data-lancer-modele="${i}">Ouvrir</button>
    <button type="button" class="btn btn-petit" data-suppr-modele="${i}" title="Supprimer ce modèle">✕</button></li>`).join('')}` : '';
}

// ---- Définition des menus ----------------------------------------------------------------

const estHote = () => typeof INFOS !== 'undefined' && INFOS && ['solo', 'heberger'].includes(INFOS.mode);
let sauvegardesConnues = null;
function sauvegarderEmplacement(n) {
  const s = sauvegardesConnues && sauvegardesConnues.liste.find((x) => x.n === n);
  if (s && !s.vide && !window.confirm(`Remplacer la sauvegarde de l'emplacement ${n} ?`)) return;
  window.samu.sauvegarder(n).then((r) => {
    if (r && r.erreur) { messageMenu(r.erreur); return; }
    sauvegardesConnues = r;
    messageMenu(`Partie sauvegardée dans l'emplacement ${n}. Sauvegarde automatique toutes les 2 min dans cet emplacement.`);
  });
}
function ouvrirPanneauEntete(selecteur) {
  const entree = document.querySelector(selecteur);
  if (entree) entree.click();
}
function libelleDossierMenu(d) {
  return `${d.numero} — ${d.regulation.priorite || '··'} ${String(d.regulation.motif || 'motif ?').replace(/^[A-Z]+\d*\s*-\s*/, '').slice(0, 32)}${d.circonstances.commune ? ` — ${d.circonstances.commune}` : ''}`;
}
function sousMenuDossiers(liste) {
  return liste.length ? liste.slice(0, 15).map((d) => ({ label: libelleDossierMenu(d), action: () => window.samu.ouvrirDossier(d.id) }))
    : [{ label: 'Aucun', disabled: true }];
}

/** Édition → Fonction : passer d'ARM à médecin régulateur (ou l'inverse) pour la partie en cours. */
function menuFonction(etat) {
  const op = etat && moi(etat);
  if (!op) return { label: 'Fonction', disabled: true };
  const enAppel = !!op.appelActifId;
  const choix = (fonction, label) => ({
    label, coche: op.fonction === fonction, disabled: enAppel && op.fonction !== fonction,
    action: () => { if (op.fonction !== fonction) window.samu.dispatch({ type: 'CHANGER_FONCTION', fonction }); },
  });
  return {
    label: `Fonction : ${op.fonction === 'MR' ? 'médecin régulateur' : 'ARM'}`,
    titre: enAppel ? 'Terminez ou mettez en attente l\'appel en cours pour changer de fonction' : 'Pour la partie en cours',
    sous: [choix('ARM', 'ARM'), choix('MR', 'Médecin régulateur')],
  };
}

function MENUS() {
  const etat = etatImp();
  const dossiers = etat ? [...etat.dossiers].sort((a, b) => (b.creeA || 0) - (a.creeA || 0)) : [];
  const courant = dossierCourantId();
  const rac = toucheRaccourci;
  const panneaux = panneauxFenetre();
  return [
    ['fichier', 'F', 'ichier', [
      { label: 'Sauvegarder la partie', disabled: !estHote(), titre: estHote() ? '' : 'Réservé à l\'hôte de la partie',
        sous: [1, 2, 3].map((n) => {
          const s = sauvegardesConnues && sauvegardesConnues.liste.find((x) => x.n === n);
          const info = s && !s.vide ? ` (${new Date(s.enregistreeA).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })})` : ' (vide)';
          return { label: `Emplacement ${n}${sauvegardesConnues ? info : ''}`, coche: sauvegardesConnues && sauvegardesConnues.emplacement === n, action: () => sauvegarderEmplacement(n) };
        }) },
      'sep',
      { label: 'Imprimer le dossier en cours…', raccourci: rac('imprimer'), disabled: !courant, action: () => executerCommande('imprimer') },
      { label: 'Imprimer le récapitulatif de la partie…', action: () => imprimerRecap() },
      'sep',
      MENU_MODULE ? { label: 'Fermer cette fenêtre', action: () => window.samu.controleFenetre('fermer') }
        : { label: 'Quitter le jeu', action: () => { if (window.confirm('Quitter la partie ?')) window.samu.controleFenetre('fermer'); } },
    ]],
    ['edition', 'É', 'dition', [
      menuFonction(etat),
      'sep',
      { label: 'Réglages du poste…', action: () => ouvrirPanneauEntete('.menu-reglages') },
      { label: 'Paramètres de la session (hôte)…', disabled: !document.querySelector('.menu-hote'), titre: 'Rythme des appels, collègues simulés, heure, météo, scénarios', action: () => ouvrirPanneauEntete('.menu-hote') },
      'sep',
      { label: 'Raccourcis clavier…', action: ouvrirRaccourcis },
    ]],
    ['affichage', 'A', 'ffichage', [
      { label: 'Mode sombre', coche: !!REGLAGES.sombre, raccourci: rac('sombre'), action: basculerModeSombre },
      { label: 'Taille du texte', sous: [80, 90, 100, 110, 125].map((p) => ({ label: `${p} %`, coche: zoomFenetre() === p, action: () => choisirZoom(p) })) },
    ]],
    ['dossiers', 'D', 'ossiers', [
      { label: 'Ouvrir le dossier en cours', raccourci: rac('ouvrir_dossier'), disabled: !courant, action: () => executerCommande('ouvrir_dossier') },
      { label: 'Consulter / rechercher les dossiers…', action: ouvrirListeDossiers },
      'sep',
      { label: `Actifs (${dossiers.filter((d) => d.statut === 'actif').length})`, sous: sousMenuDossiers(dossiers.filter((d) => d.statut === 'actif')) },
      { label: `En attente RM (${dossiers.filter((d) => d.statut === 'attente_rm').length})`, sous: sousMenuDossiers(dossiers.filter((d) => d.statut === 'attente_rm')) },
      { label: 'Terminés récents', sous: sousMenuDossiers(dossiers.filter((d) => d.statut === 'termine')) },
    ]],
    ['outils', 'O', 'utils', [
      { label: 'Glossaire des abréviations', raccourci: rac('glossaire'), action: () => executerCommande('glossaire') },
      { label: 'Carte en fenêtre détachée', action: () => window.samu.ouvrirModule('carte', 'Carte des moyens') },
    ]],
    ['fenetres', 'Fe', 'nêtres', [
      { label: 'Disposition libre des panneaux', coche: !!dispo.libre, action: basculerLibre },
      { label: 'Déplacer / redimensionner les panneaux', coche: editionDispo, action: basculerEdition },
      { label: 'Panneaux affichés', sous: panneaux.map((p) => ({ label: p.titre, coche: !dispo.masques.includes(p.id), action: () => basculerPanneau(p.id) })) },
      { label: 'Réinitialiser la disposition', action: reinitDispo },
      'sep',
      { label: 'Composer une fenêtre…', action: ouvrirComposeFenetre },
      { label: 'Nouvelle fenêtre (autre écran)', sous: [
        ...modelesFenetres().map((m) => ({ label: m.nom, action: () => ouvrirModele(m) })),
        ...(modelesFenetres().length ? ['sep'] : []),
        ...PANNEAUX_SUIVI.map(([id, t]) => ({ label: t, action: () => window.samu.ouvrirModule(id, t) })),
        'sep',
        { label: 'Carte + bilans + fil radio', action: () => window.samu.ouvrirModule('carte,bilans,radio', 'Carte, bilans et radio') },
        { label: 'Tableau de suivi complet', action: () => window.samu.ouvrirModule(PANNEAUX_SUIVI.map((p) => p[0]).join(','), 'Tableau de suivi') },
      ] },
    ]],
    ['aide', '?', '', [
      { label: 'Aide appel', raccourci: rac('aide_appel'), disabled: !appelEnCours(), action: ouvrirAideAppel },
      { label: 'Guide', sous: GUIDE.map(([id, t]) => ({ label: t, action: () => ouvrirGuide(id) })) },
      'sep',
      majConnue && majConnue.phase === 'disponible'
        ? { label: `Mettre à jour vers la version ${majConnue.version} (redémarre le jeu)…`, action: installerMaj }
        : { label: majConnue && ['telechargement', 'prete'].includes(majConnue.phase) ? `Mise à jour : téléchargement ${majConnue.pourcent || 0} %` : 'Rechercher une mise à jour',
          disabled: !window.samu.maj || (majConnue && ['verification', 'telechargement', 'prete'].includes(majConnue.phase)), action: rechercherMaj },
      { label: 'À propos de PARS 15…', action: aPropos },
    ]],
  ];
}

// ---- Mise à jour automatique ----------------------------------------------------------------

let majConnue = null;
let majDemandee = false; // recherche lancée depuis le menu : on dit aussi « déjà à jour »
function rechercherMaj() {
  majDemandee = true;
  messageMenu('Recherche d\'une mise à jour…');
  window.samu.maj.verifier().then(suivreMaj).catch(() => {});
}
function installerMaj() {
  if (!window.confirm(`Télécharger et installer la version ${majConnue.version} maintenant ? Le jeu redémarrera à la fin du téléchargement${estHote() ? ' (la partie est sauvegardée si elle a un emplacement)' : ''}.`)) return;
  messageMenu(`Téléchargement de la version ${majConnue.version}…`);
  window.samu.maj.telecharger();
}
function suivreMaj(m) {
  const avant = majConnue;
  majConnue = m;
  if (!m) return;
  if (m.phase === 'prete' && (!avant || avant.phase !== 'prete')) {
    messageMenu(`Version ${m.version} téléchargée : le jeu redémarre pour l'installer.`);
  } else if (majDemandee && m.phase === 'disponible') {
    majDemandee = false;
    messageMenu(`La version ${m.version} est disponible : menu ?, Mettre à jour.`);
  } else if (majDemandee && m.phase === 'a-jour') {
    majDemandee = false;
    messageMenu(`Le jeu est à jour (version ${m.actuelle}).`);
  } else if (majDemandee && m.phase === 'erreur') {
    majDemandee = false;
    messageMenu(`Mise à jour : ${m.erreur || 'vérification impossible.'}`);
  } else if (!window.samu.maj || (majDemandee && m.phase === 'inactive')) {
    majDemandee = false;
    messageMenu('Mise à jour automatique : seulement dans le jeu installé.');
  }
}
if (window.samu.maj) {
  window.samu.maj.etat().then(suivreMaj).catch(() => {});
  window.samu.maj.onEtat(suivreMaj);
}

function aPropos() {
  const m = creerModaleMenu('À propos', `<p><b>PARS 15 v3.2.7</b> (<i>Paolo's Advanced Regulation Solution 15</i>), logiciel fictif de l'éditeur fictif Paolo's Solutions.</p>
    <p><b>SAMU J'écoute</b> <span data-version></span>, simulation de régulation médicale. Licence PolyForm Noncommercial 1.0.0.</p>
    <p class="aide-hrp">Données : Base Adresse Nationale et découpage Etalab (Licence Ouverte), fonds de carte IGN – Géoplateforme, Leaflet. Polices Barlow et Barlow Condensed (SIL Open Font License, textes dans le dossier polices).</p>`);
  if (window.samu.connexionDefaut) window.samu.connexionDefaut().then((d) => { const v = m.querySelector('[data-version]'); if (v && d && d.version) v.textContent = `version ${d.version}`; }).catch(() => {});
  m.hidden = false;
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-fermer-hrp]')) m.remove(); });
}

// ---- Rendu de la barre et des menus déroulants ----------------------------------------------

let menuOuvert = null; // id du menu ouvert
const deroulant = document.createElement('div');
deroulant.className = 'menu-contexte menu-deroulant';
deroulant.hidden = true;
document.body.appendChild(deroulant);
let actionsMenu = [];

function htmlItems(items) {
  return items.map((it) => {
    if (it === 'sep') return '<div class="separateur-menu"></div>';
    const n = actionsMenu.push(it) - 1;
    const libelle = `<span class="coche-menu">${it.coche ? '✔' : ''}</span><span class="libelle-menu">${echapper(it.label)}</span><span class="touche-menu">${it.raccourci ? echapper(it.raccourci) : it.sous ? '▸' : ''}</span>`;
    const titre = it.titre ? ` title="${echapper(it.titre)}"` : '';
    if (it.sous) {
      return `<div class="avec-sous-menu"><button type="button"${it.disabled ? ' disabled' : ''}${titre}>${libelle}</button>
        ${it.disabled ? '' : `<div class="sous-menu">${htmlItems(it.sous)}</div>`}</div>`;
    }
    return `<button type="button" data-item-menu="${n}"${it.disabled ? ' disabled' : ''}${titre}>${libelle}</button>`;
  }).join('');
}

function ouvrirMenu(id) {
  const racine = document.querySelector(`.barre-menu [data-menu-racine="${id}"]`);
  if (!racine) return;
  const def = MENUS().find((m) => m[0] === id);
  actionsMenu = [];
  deroulant.innerHTML = htmlItems(def[3]);
  const r = racine.getBoundingClientRect();
  deroulant.hidden = false;
  deroulant.style.left = `${Math.max(0, Math.min(r.left, window.innerWidth - deroulant.offsetWidth - 4))}px`;
  deroulant.style.top = `${r.bottom}px`;
  deroulant.classList.toggle('sous-menus-a-gauche', r.left + deroulant.offsetWidth + 220 > window.innerWidth);
  document.querySelectorAll('.barre-menu [data-menu-racine]').forEach((x) => x.classList.toggle('ouvert', x === racine));
  menuOuvert = id;
  if (id === 'fichier' && estHote() && window.samu.listerSauvegardes) {
    window.samu.listerSauvegardes().then((s) => {
      const change = JSON.stringify(s) !== JSON.stringify(sauvegardesConnues);
      sauvegardesConnues = s;
      if (change && menuOuvert === 'fichier') ouvrirMenu('fichier');
    }).catch(() => {});
  }
}
function fermerMenus() {
  deroulant.hidden = true;
  menuOuvert = null;
  document.querySelectorAll('.barre-menu [data-menu-racine]').forEach((x) => x.classList.remove('ouvert'));
}

deroulant.addEventListener('click', (e) => {
  const b = e.target.closest('[data-item-menu]');
  if (!b || b.disabled) return;
  const it = actionsMenu[Number(b.dataset.itemMenu)];
  fermerMenus();
  if (it && it.action) it.action();
});
document.addEventListener('pointerdown', (e) => {
  if (menuOuvert && !e.target.closest('.menu-deroulant') && !e.target.closest('[data-menu-racine]')) fermerMenus();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOuvert) fermerMenus(); });
window.addEventListener('blur', fermerMenus);

function installerBarreMenus() {
  const barre = document.querySelector('.barre-menu');
  if (!barre) return;
  // Les anciens intitulés (décoratifs) sont remplacés par les vrais menus.
  [...barre.children].filter((x) => !x.className).forEach((x) => x.remove());
  const html = MENUS().map(([id, lettre, reste]) => `<span data-menu-racine="${id}"><u>${lettre}</u>${reste}</span>`).join('');
  barre.insertAdjacentHTML('afterbegin', html);
  barre.addEventListener('pointerdown', (e) => {
    const r = e.target.closest('[data-menu-racine]');
    if (!r) return;
    e.preventDefault();
    if (menuOuvert === r.dataset.menuRacine) fermerMenus(); else ouvrirMenu(r.dataset.menuRacine);
  });
  barre.addEventListener('pointerover', (e) => {
    const r = e.target.closest('[data-menu-racine]');
    if (r && menuOuvert && menuOuvert !== r.dataset.menuRacine) ouvrirMenu(r.dataset.menuRacine);
  });
}

installerBarreMenus();
appliquerDispo();
// L'aide de l'appel suit l'état du jeu.
if (window.samu.onEtat) window.samu.onEtat(() => { if (modaleAide && !modaleAide.hidden) majAideAppel(); });
