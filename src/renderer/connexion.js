// Écran de connexion : identité de l'opérateur et choix de la partie.
const MEMOIRE = 'regul15.connexion';
const $ = (id) => document.getElementById(id);
const choisi = (nom) => document.querySelector(`input[name="${nom}"]:checked`).value;

const AIDES_FONCTION = {
  ARM: 'Vous décrochez les appels, créez les dossiers, engagez les moyens et transférez au médecin régulateur.',
  MR: 'Vous ne recevez que les appels transférés en régulation, et choisissez vous-même lequel prendre.',
};
let defaut = { port: 8015, adresses: [] };

function majAides() {
  $('aide-fonction').textContent = AIDES_FONCTION[choisi('fonction')];
  const mode = choisi('mode');
  document.querySelectorAll('[data-pour]').forEach((el) => {
    el.hidden = !el.dataset.pour.split(' ').includes(mode);
  });
  $('aide-mode').textContent = {
    solo: 'Partie locale, sans réseau.',
    heberger: `Les autres joueurs se connectent à : ${defaut.adresses.map((a) => `${a}:${$('port').value || defaut.port}`).join(' ou ') || 'l\'adresse IP de ce PC'}.`,
    rejoindre: 'Adresse IP (et port) du PC qui héberge la partie.',
  }[mode];
}

// On retrouve les valeurs de la dernière connexion.
try {
  const m = JSON.parse(localStorage.getItem(MEMOIRE) || '{}');
  if (m.nom) $('nom').value = m.nom;
  if (m.prenom) $('prenom').value = m.prenom;
  if (m.adresse) $('adresse').value = m.adresse;
  if (m.port) $('port').value = m.port;
  for (const nom of ['fonction', 'mode']) {
    const r = m[nom] && document.querySelector(`input[name="${nom}"][value="${m[nom]}"]`);
    if (r) r.checked = true;
  }
} catch { /* mémoire illisible : valeurs par défaut */ }

const AIDES_AFFICHAGE = {
  gpu: 'Accélération par la carte graphique.',
  integre: 'Demande la carte graphique basse consommation, si l\'écran se brouille sur un portable.',
  logiciel: 'Sans accélération graphique : le plus sûr si des images restent superposées.',
};
$('affichage').addEventListener('change', async () => {
  const mode = $('affichage').value;
  if (mode === defaut.affichage) { $('aide-affichage').textContent = AIDES_AFFICHAGE[mode]; return; }
  $('aide-affichage').textContent = 'Le jeu redémarre pour appliquer l\'affichage…';
  await window.samu.changerAffichage(mode);
});

window.samu.connexionDefaut().then((d) => {
  defaut = d;
  if (d.affichage) $('affichage').value = d.affichage;
  $('aide-affichage').textContent = AIDES_AFFICHAGE[$('affichage').value];
  if (!$('port').value) $('port').value = d.port;
  majAides();
});
document.addEventListener('change', majAides);
$('port').addEventListener('input', majAides);
majAides();
demarrerHorloge();

// ---- Accueil : nouvelle partie ou reprise d'une sauvegarde ----
let reprise = null; // emplacement de la sauvegarde à reprendre

function afficherFormulaire(sauvegarde) {
  reprise = sauvegarde ? sauvegarde.n : null;
  $('accueil').hidden = true;
  $('form').hidden = false;
  // On entre dans le logiciel du CRRA (thème du jeu).
  document.body.classList.remove('hrp');
  document.title = 'PARS 15 — Identification';
  const bandeau = $('bandeau-reprise');
  bandeau.hidden = !reprise;
  document.querySelector('[data-sauf-reprise]').hidden = !!reprise;
  if (reprise) {
    bandeau.textContent = `Reprise de la partie sauvegardée — emplacement ${reprise} (${resumeSauvegarde(sauvegarde)})`;
    if (choisi('mode') === 'rejoindre') document.querySelector('input[name="mode"][value="solo"]').checked = true;
    const f = sauvegarde.infos.fonction && document.querySelector(`input[name="fonction"][value="${sauvegarde.infos.fonction}"]`);
    if (f) f.checked = true;
  }
  $('valider').textContent = reprise ? 'Reprendre la partie' : 'Se connecter';
  majAides();
  $('nom').focus();
}

function afficherAccueil() {
  reprise = null;
  $('form').hidden = true;
  $('accueil').hidden = false;
  document.body.classList.add('hrp');
  document.title = 'SAMU J\'écoute';
  $('menu-accueil').hidden = false;
  $('figure-carte').hidden = false;
  $('liste-sauvegardes').hidden = true;
  $('accueil').classList.remove('liste');
}

const deuxChiffres = (n) => String(n).padStart(2, '0');
function dateCourte(ms) {
  const d = new Date(ms);
  return `${deuxChiffres(d.getDate())}/${deuxChiffres(d.getMonth() + 1)}/${d.getFullYear()} ${deuxChiffres(d.getHours())}:${deuxChiffres(d.getMinutes())}`;
}
function resumeSauvegarde(s) {
  const i = s.infos || {};
  // Hors jeu : le nom s'affiche avec ses vrais accents (pas ceux « cassés » du logiciel).
  const nom = i.nom && reparerAccents(i.nom).toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase());
  return [nom && `${nom}${i.fonction ? ` (${i.fonction})` : ''}`,
    i.heureJeu && `heure de jeu ${dateCourte(i.heureJeu)}`,
    i.dossiers !== undefined && `${i.dossiers} dossier(s), ${i.actifs || 0} en cours`].filter(Boolean).join(' · ');
}

let emplacements = [];
function afficherSauvegardes(liste) {
  emplacements = liste;
  majDetailSauvegardes(liste);
  $('emplacements').innerHTML = liste.map((s) => `<div class="emplacement-hrp${s.vide ? ' libre' : ''}">
    <div class="numero-emplacement">Emplacement ${s.n}</div>
    <div class="resume-emplacement">${s.vide ? '<span class="vide-hrp">Libre</span>' : `<b>${echapper(resumeSauvegarde(s))}</b><small>Enregistrée le ${dateCourte(s.enregistreeA)}</small>`}</div>
    ${s.vide ? '' : `<button type="button" class="bouton-hrp principal petit" data-reprendre="${s.n}">Reprendre</button>
    <button type="button" class="bouton-hrp petit danger" data-effacer="${s.n}">Effacer</button>`}</div>`).join('');
}

// Carte de l'Hérault (générée par scripts/carte-accueil.js à partir des données du jeu).
if (typeof CARTE_HERAULT !== 'undefined') {
  $('carte-accueil').innerHTML = CARTE_HERAULT.svg;
  $('legende-carte').innerHTML = `Le secteur couvert : ${CARTE_HERAULT.communes} communes. <span class="cle-urgences"></span>${CARTE_HERAULT.urgences} hôpitaux avec urgences.`;
}

$('nouvelle-partie').addEventListener('click', () => afficherFormulaire(null));
$('voir-sauvegardes').addEventListener('click', async () => {
  $('menu-accueil').hidden = true;
  $('figure-carte').hidden = true;
  $('liste-sauvegardes').hidden = false;
  $('accueil').classList.add('liste');
  afficherSauvegardes((await window.samu.listerSauvegardes()).liste);
});
$('retour-accueil').addEventListener('click', afficherAccueil);
$('vers-accueil').addEventListener('click', afficherAccueil);
$('emplacements').addEventListener('click', async (e) => {
  const r = e.target.closest('[data-reprendre]');
  if (r) { afficherFormulaire(emplacements.find((s) => s.n === Number(r.dataset.reprendre))); return; }
  const x = e.target.closest('[data-effacer]');
  if (x && window.confirm(`Effacer la sauvegarde de l'emplacement ${x.dataset.effacer} ?`)) {
    afficherSauvegardes((await window.samu.supprimerSauvegarde(Number(x.dataset.effacer))).liste);
  }
});
$('nouvelle-partie').focus();
window.samu.connexionDefaut().then((i) => { if (i && i.version) $('version-accueil').textContent = `Version ${i.version}`; }).catch(() => {});
// Sous « Parties sauvegardées » : la plus récente, s'il y en a une.
function majDetailSauvegardes(liste) {
  const pleines = (liste || []).filter((s) => !s.vide).sort((a, b) => b.enregistreeA - a.enregistreeA);
  $('detail-sauvegardes').textContent = pleines.length
    ? `Dernière : emplacement ${pleines[0].n}, enregistrée le ${dateCourte(pleines[0].enregistreeA)}.`
    : 'Aucune partie enregistrée pour l\'instant.';
}
window.samu.listerSauvegardes().then((r) => majDetailSauvegardes(r.liste)).catch(() => {});

// Mise à jour (jeu installé) : dès le lancement, un message par-dessus l'accueil.
// Rien de nouveau : le message disparaît. Une version plus récente : le joueur
// choisit de la faire maintenant ou d'être redemandé au prochain lancement.
let majReportee = false;
function afficherMaj(m) {
  const bloc = $('maj-accueil');
  if (!m || !bloc) return;
  const textes = {
    verification: 'Recherche d\'une mise à jour…',
    disponible: `La version ${m.version} est disponible. Vous avez la version ${m.actuelle}.`,
    telechargement: `Téléchargement de la version ${m.version}… ${m.pourcent || 0} %`,
    prete: `Version ${m.version} téléchargée. Le jeu redémarre pour l'installer…`,
  };
  const etaitCache = bloc.hidden;
  bloc.hidden = majReportee || !textes[m.phase];
  if (bloc.hidden) return;
  bloc.querySelector('[data-texte-maj]').textContent = textes[m.phase];
  const choix = bloc.querySelector('[data-choix-maj]');
  choix.hidden = m.phase !== 'disponible';
  const barre = bloc.querySelector('[data-barre-maj]');
  barre.hidden = !['telechargement', 'prete'].includes(m.phase);
  barre.firstElementChild.style.width = `${m.phase === 'prete' ? 100 : m.pourcent || 0}%`;
  if (m.phase === 'disponible' && (etaitCache || choix.dataset.vu !== m.version)) {
    choix.dataset.vu = m.version;
    bloc.querySelector('[data-maj-maintenant]').focus();
  }
}
if (window.samu.maj) {
  window.samu.maj.etat().then(afficherMaj).catch(() => {});
  window.samu.maj.onEtat(afficherMaj);
  $('maj-accueil').querySelector('[data-maj-maintenant]').addEventListener('click', () => {
    window.samu.maj.telecharger();
  });
  $('maj-accueil').querySelector('[data-maj-plus-tard]').addEventListener('click', () => {
    majReportee = true;
    $('maj-accueil').hidden = true;
    $('nouvelle-partie').focus();
  });
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const choix = {
    nom: $('nom').value.trim(),
    prenom: $('prenom').value.trim(),
    fonction: choisi('fonction'),
    mode: choisi('mode'),
    adresse: $('adresse').value.trim(),
    port: Number($('port').value) || defaut.port,
    motDePasse: $('mdp').value,
    sauvegarde: reprise,
  };
  if (choix.mode === 'rejoindre' && !choix.adresse) {
    $('erreur').textContent = 'Indiquez l\'adresse du serveur.';
    $('erreur').hidden = false;
    return;
  }
  const { motDePasse, sauvegarde, ...aRetenir } = choix;
  localStorage.setItem(MEMOIRE, JSON.stringify(aRetenir));
  $('valider').disabled = true;
  $('valider').textContent = choix.mode === 'rejoindre' ? 'Connexion…' : 'Démarrage…';
  $('erreur').hidden = true;
  const r = await window.samu.demarrer(choix);
  if (r && r.erreur) {
    $('erreur').textContent = r.erreur;
    $('erreur').hidden = false;
    $('valider').disabled = false;
    $('valider').textContent = reprise ? 'Reprendre la partie' : 'Se connecter';
  }
});

// La fenêtre s'ajuste à ce qu'elle affiche (accueil, sauvegardes, formulaire
// selon le mode choisi) : jamais de barre de défilement.
let ajustement = 0;
function ajusterFenetre() {
  cancelAnimationFrame(ajustement);
  ajustement = requestAnimationFrame(() => {
    const vue = [$('accueil'), $('form')].find((el) => el && !el.hidden);
    if (!vue || !window.samu.hauteurContenu) return;
    const manque = vue.scrollHeight - vue.clientHeight;
    // Accueil : contenu souple (pied de page en bas) ; on n'agrandit que s'il déborde.
    if (manque > 0) window.samu.hauteurContenu(window.innerHeight + manque, window.innerHeight);
  });
}
new MutationObserver(ajusterFenetre).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'], characterData: true });
if (document.fonts) document.fonts.ready.then(ajusterFenetre);
window.addEventListener('load', ajusterFenetre);
