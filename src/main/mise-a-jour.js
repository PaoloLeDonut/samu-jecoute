// Mise à jour automatique depuis les Releases GitHub (electron-updater) :
// au lancement, le jeu installé regarde s'il existe une version plus récente,
// la télécharge en arrière-plan, puis propose de redémarrer pour l'installer
// (sinon elle s'installe d'elle-même à la fermeture du jeu).
// Rien ne se passe quand le jeu tourne depuis les sources (npm start).
const { app } = require('electron');

let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch { /* module absent : pas de mise à jour */ }

// phase : 'inactive' | 'verification' | 'telechargement' | 'prete' | 'a-jour' | 'erreur'
let etat = { phase: 'inactive', actuelle: app.getVersion() };
let diffuser = () => {};

function changer(nouvel) {
  etat = { ...etat, ...nouvel };
  diffuser(etat);
}

function actif() { return !!autoUpdater && app.isPackaged; }

function verifier() {
  if (!actif()) return Promise.resolve(etat);
  if (['verification', 'telechargement', 'prete'].includes(etat.phase)) return Promise.resolve(etat);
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
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = null;
  autoUpdater.on('update-available', (info) => changer({ phase: 'telechargement', version: info.version, pourcent: 0 }));
  autoUpdater.on('update-not-available', () => changer({ phase: 'a-jour' }));
  autoUpdater.on('download-progress', (p) => changer({ phase: 'telechargement', pourcent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', (info) => changer({ phase: 'prete', version: info.version, pourcent: 100 }));
  autoUpdater.on('error', (e) => { if (etat.phase !== 'prete') changer({ phase: 'erreur', erreur: messageErreur(e) }); });
  // Un peu après le lancement, pour ne pas ralentir l'ouverture.
  setTimeout(verifier, 3000);
}

/** Redémarre le jeu sur la nouvelle version (installation silencieuse). */
function installer() {
  if (!actif() || etat.phase !== 'prete') return false;
  setImmediate(() => autoUpdater.quitAndInstall(true, true));
  return true;
}

module.exports = { demarrer, verifier, installer, etat: () => etat };
