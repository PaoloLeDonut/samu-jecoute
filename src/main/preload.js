// Pont sécurisé entre les interfaces et le moteur de jeu.
// Les interfaces n'ont accès qu'à ces fonctions.
const { contextBridge, ipcRenderer, webFrame } = require('electron');

// Identifiant de ce joueur auprès du moteur (donné par le processus principal).
const arg = process.argv.find((a) => a.startsWith('--operateur='));
const operateurId = arg ? arg.slice('--operateur='.length) : '';

contextBridge.exposeInMainWorld('samu', {
  operateurId,
  /** Écran de connexion : lance la partie ({ nom, prenom, fonction, mode, adresse, port, motDePasse }). */
  demarrer: (choix) => ipcRenderer.invoke('connexion:demarrer', choix),
  /** Écran de connexion : port par défaut et adresses de cette machine. */
  connexionDefaut: () => ipcRenderer.invoke('connexion:defaut'),
  /** Écran de connexion : change le mode d'affichage ('gpu', 'integre', 'logiciel') et redémarre le jeu. */
  changerAffichage: (mode) => ipcRenderer.invoke('affichage:changer', mode),
  /** Sauvegardes : { liste: [{ n, infos, enregistreeA } | { n, vide }], emplacement }. */
  listerSauvegardes: () => ipcRenderer.invoke('sauvegarde:liste'),
  /** Enregistre la partie en cours dans l'emplacement n (1 à 3). */
  sauvegarder: (n) => ipcRenderer.invoke('sauvegarde:enregistrer', n),
  /** Écran d'accueil : efface l'emplacement n. */
  supprimerSauvegarde: (n) => ipcRenderer.invoke('sauvegarde:supprimer', n),
  /** Mode de jeu (solo, hébergement, réseau). */
  getInfos: () => ipcRenderer.invoke('jeu:infos'),
  /** Envoie une action au moteur, ex. { type: 'APPEL_SUIVANT' }. */
  dispatch: (action) => ipcRenderer.send('jeu:action', action),
  /** Récupère l'état courant du jeu. */
  getEtat: () => ipcRenderer.invoke('jeu:etat'),
  /** Données fixes : listes, communes, hôpitaux, types de moyens. */
  getReferentiel: () => ipcRenderer.invoke('jeu:referentiel'),
  /** Propositions d'adresses dans l'Hérault (nécessite Internet). */
  chercherAdresses: (texte, options) => ipcRenderer.invoke('geo:adresses', texte, options),
  /** Ouvre (ou met au premier plan) la fenêtre d'un dossier. */
  ouvrirDossier: (dossierId) => ipcRenderer.send('fenetre:dossier', dossierId),
  /** Ouvre (ou met au premier plan) la fenêtre BILAN / DÉCISION MÉDICALE d'un patient. */
  ouvrirFiche: (dossierId, vid, vue) => ipcRenderer.send('fenetre:fiche', dossierId, vid, vue),
  /** Fenêtre fiche déjà ouverte : cb('bilan' | 'decision') quand on redemande un onglet. */
  onFicheVue: (cb) => {
    const h = (_e, vue) => cb(vue);
    ipcRenderer.on('fiche:vue', h);
    return () => ipcRenderer.removeListener('fiche:vue', h);
  },
  /** Taille du texte de cette fenêtre (1 = 100 %). */
  zoom: (facteur) => webFrame.setZoomFactor(Math.max(0.6, Math.min(1.6, Number(facteur) || 1))),
  /** Fenêtre supplémentaire (autre écran) avec les panneaux choisis du tableau de suivi. */
  ouvrirModule: (panneaux, titre) => ipcRenderer.send('fenetre:module', panneaux, titre),
  /** Mise à jour automatique (jeu installé) : état, vérification, installation (redémarre le jeu). */
  maj: {
    etat: () => ipcRenderer.invoke('maj:etat'),
    verifier: () => ipcRenderer.invoke('maj:verifier'),
    installer: () => ipcRenderer.invoke('maj:installer'),
    telecharger: () => ipcRenderer.invoke('maj:telecharger'),
    onEtat: (cb) => {
      const h = (_e, etat) => cb(etat);
      ipcRenderer.on('maj:etat', h);
      return () => ipcRenderer.removeListener('maj:etat', h);
    },
  },
  /** Pare-feu Windows (interphone, partie en réseau) : état des règles, et autorisation (UAC). */
  pareFeu: { etat: () => ipcRenderer.invoke('parefeu:etat'), autoriser: () => ipcRenderer.invoke('parefeu:autoriser') },
  /** Fenêtre outil au style du logiciel : 'glossaire' ou 'dossiers'. */
  ouvrirOutil: (outil) => ipcRenderer.send('fenetre:outil', outil),
  /** Barre de titre maison : 'reduire', 'agrandir' (bascule) ou 'fermer' la fenêtre. */
  controleFenetre: (commande) => ipcRenderer.send('fenetre:controle', commande),
  /** Accueil : demande une fenêtre assez haute pour tout afficher sans défilement. */
  hauteurContenu: (hauteur, visible) => ipcRenderer.send('fenetre:hauteurContenu', hauteur, visible),
  /** Appelle cb('agrandie' | 'normale') quand la fenêtre change de taille. */
  onFenetre: (cb) => {
    const h = (_e, etat) => cb(etat);
    ipcRenderer.on('fenetre:etat', h);
    return () => ipcRenderer.removeListener('fenetre:etat', h);
  },
  /**
   * Dictée vocale hors ligne (Windows), en continu jusqu'à dicteeArreter().
   * autres = questions en plus ({ label, texte }), mises à jour par dicteePhrases().
   */
  dicteeDemarrer: (autres, options) => ipcRenderer.send('dictee:demarrer', autres || [], options || {}),
  dicteeAudio: (octets) => ipcRenderer.send('dictee:audio', octets),
  dicteePhrases: (autres) => ipcRenderer.send('dictee:phrases', autres || []),
  dicteeArreter: () => ipcRenderer.send('dictee:arreter'),
  /** Appelle cb({ etat: 'pret' }), cb({ texte, alternatives, confiance, grammaire }) à chaque phrase, puis cb({ etat: 'fin', erreur? }). */
  onDictee: (cb) => {
    const h = (_e, ev) => cb(ev);
    ipcRenderer.on('dictee:evenement', h);
    return () => ipcRenderer.removeListener('dictee:evenement', h);
  },
  /** Appelle cb({ etat: 'perdu' | 'retabli' }) quand la connexion à l'hôte change. */
  onReseau: (cb) => {
    const h = (_e, r) => cb(r);
    ipcRenderer.on('jeu:reseau', h);
    return () => ipcRenderer.removeListener('jeu:reseau', h);
  },
  /** Interphone entre postes : envoie un message (appel, SDP, ICE…) à l'opérateur a. */
  interphone: (a, donnees) => ipcRenderer.send('interphone:signal', a, donnees),
  /** Appelle cb(de, donnees) quand un autre poste nous envoie un message d'interphone. */
  onInterphone: (cb) => {
    const h = (_e, de, donnees) => cb(de, donnees);
    ipcRenderer.on('interphone:signal', h);
    return () => ipcRenderer.removeListener('interphone:signal', h);
  },
  /** Appelle cb(etat, evenement) à chaque changement de l'état. */
  onEtat: (cb) => {
    const h = (_e, etat, evenement) => cb(etat, evenement);
    ipcRenderer.on('jeu:etat', h);
    return () => ipcRenderer.removeListener('jeu:etat', h);
  },
});
