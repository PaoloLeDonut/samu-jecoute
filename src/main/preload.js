// Pont sécurisé entre l'interface (renderer) et le processus principal.
// Les futures API (envoi d'actions de jeu, réception d'état) seront
// exposées ici via contextBridge.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('samu', {
  version: '0.0.1',
});
