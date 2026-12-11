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
$('nom').focus();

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
  };
  if (choix.mode === 'rejoindre' && !choix.adresse) {
    $('erreur').textContent = 'Indiquez l\'adresse du serveur.';
    $('erreur').hidden = false;
    return;
  }
  const { motDePasse, ...aRetenir } = choix;
  localStorage.setItem(MEMOIRE, JSON.stringify(aRetenir));
  $('valider').disabled = true;
  $('valider').textContent = choix.mode === 'rejoindre' ? 'Connexion…' : 'Démarrage…';
  $('erreur').hidden = true;
  const r = await window.samu.demarrer(choix);
  if (r && r.erreur) {
    $('erreur').textContent = r.erreur;
    $('erreur').hidden = false;
    $('valider').disabled = false;
    $('valider').textContent = 'Se connecter';
  }
});
