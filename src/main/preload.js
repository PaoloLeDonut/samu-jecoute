// Pont sécurisé entre les interfaces et le moteur de jeu.
// Les interfaces n'ont accès qu'à ces fonctions.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('samu', {
  operateurId: 'local',
  /** Envoie une action au moteur, ex. { type: 'APPEL_SUIVANT' }. */
  dispatch: (action) => ipcRenderer.send('jeu:action', action),
  /** Récupère l'état courant du jeu. */
  getEtat: () => ipcRenderer.invoke('jeu:etat'),
  /** Ouvre (ou met au premier plan) la fenêtre d'un dossier. */
  ouvrirDossier: (dossierId) => ipcRenderer.send('fenetre:dossier', dossierId),
  /** Appelle cb(etat) à chaque changement de l'état. */
  onEtat: (cb) => {
    const h = (_e, etat) => cb(etat);
    ipcRenderer.on('jeu:etat', h);
    return () => ipcRenderer.removeListener('jeu:etat', h);
  },
});
