// Mise à jour automatique depuis les Releases GitHub (electron-updater) :
// dès le lancement, le jeu installé regarde s'il existe une version plus
// récente. S'il y en a une, le joueur choisit : la faire maintenant
// (téléchargement, puis redémarrage sur la nouvelle version) ou « demander au
// prochain lancement » (rien n'est téléchargé ni installé d'ici là).
// Rien ne se passe quand le jeu tourne depuis les sources (npm start).
const { app } = require('electron');

let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch { /* module absent : pas de mise à jour */ }

// phase : 'inactive' | 'verification' | 'disponible' (choix du joueur) | 'telechargement' | 'prete' | 'a-jour' | 'erreur'
let etat = { phase: 'inactive', actuelle: app.getVersion() };
let diffuser = () => {};

function changer(nouvel) {
  etat = { ...etat, ...nouvel };
  diffuser(etat);
}

function actif() { return !!autoUpdater && app.isPackaged; }

function verifier() {
  if (!actif()) return Promise.resolve(etat);
  if (['verification', 'disponible', 'telechargement', 'prete'].includes(etat.phase)) return Promise.resolve(etat);
  changer({ phase: 'verification', erreur: null });
  return autoUpdater.checkForUpdates().then(() => etat).catch((e) => {
    changer({ phase: 'erreur', erreur: messageErreur(e) });
    return etat;
  });
}

function messageErreur(e) {
  const t = String((e && e.message) || e || '');
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|net::ERR|getaddrinfo/i.test(t)) return 'Pas de connexion à GitHub.';
  if (/404|latest\.yml/i.test(t)) return 'Aucune version téléchargeable pour le moment.';
  return 'Vérification impossible.';
}

/**
 * @param {(etat: object) => void} envoyer appelé à chaque changement (pour prévenir les fenêtres)
 */
function demarrer(envoyer) {
  diffuser = envoyer || diffuser;
  if (!actif()) return;
  // Rien sans l'accord du joueur : ni téléchargement, ni installation à la fermeture.
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.logger = null;
  autoUpdater.on('update-available', (info) => changer({ phase: 'disponible', version: info.version, pourcent: 0 }));
  autoUpdater.on('update-not-available', () => changer({ phase: 'a-jour' }));
  autoUpdater.on('download-progress', (p) => changer({ phase: 'telechargement', pourcent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', (info) => {
    changer({ phase: 'prete', version: info.version, pourcent: 100 });
    // Le joueur a demandé « maintenant » : on redémarre tout de suite sur la nouvelle version.
    setTimeout(installer, 1200);
  });
  autoUpdater.on('error', (e) => { if (etat.phase !== 'prete') changer({ phase: 'erreur', erreur: messageErreur(e) }); });
  // Dès le lancement : le message s'affiche par-dessus l'accueil.
  verifier();
}

/** « Mettre à jour maintenant » : télécharge la nouvelle version puis redémarre dessus. */
function telecharger() {
  if (!actif() || etat.phase !== 'disponible') return Promise.resolve(etat);
  changer({ phase: 'telechargement', pourcent: 0 });
  return autoUpdater.downloadUpdate().then(() => etat).catch((e) => {
    changer({ phase: 'erreur', erreur: messageErreur(e) });
    return etat;
  });
}

/** Redémarre le jeu sur la nouvelle version (installation silencieuse). */
function installer() {
  if (!actif() || etat.phase !== 'prete') return false;
  setImmediate(() => autoUpdater.quitAndInstall(true, true));
  return true;
}

module.exports = { demarrer, verifier, telecharger, installer, etat: () => etat };
