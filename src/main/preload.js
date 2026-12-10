// Pont sécurisé entre les interfaces et le moteur de jeu.
// Les interfaces n'ont accès qu'à ces fonctions.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('samu', {
  operateurId: 'local',
  /** Envoie une action au moteur, ex. { type: 'APPEL_SUIVANT' }. */
  dispatch: (action) => ipcRenderer.send('jeu:action', action),
  /** Récupère l'état courant du jeu. */
  getEtat: () => ipcRenderer.invoke('jeu:etat'),
  /** Données fixes : listes, communes, hôpitaux, types de moyens. */
  getReferentiel: () => ipcRenderer.invoke('jeu:referentiel'),
  /** Propositions d'adresses dans l'Hérault (nécessite Internet). */
  chercherAdresses: (texte) => ipcRenderer.invoke('geo:adresses', texte),
  /** Ouvre (ou met au premier plan) la fenêtre d'un dossier. */
  ouvrirDossier: (dossierId) => ipcRenderer.send('fenetre:dossier', dossierId),
  /** Appelle cb(etat, evenement) à chaque changement de l'état. */
  onEtat: (cb) => {
    const h = (_e, etat, evenement) => cb(etat, evenement);
    ipcRenderer.on('jeu:etat', h);
    return () => ipcRenderer.removeListener('jeu:etat', h);
  },
});
