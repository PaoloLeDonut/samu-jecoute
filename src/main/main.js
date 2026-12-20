// Processus principal Electron : écran de connexion, puis fenêtres de jeu
// reliées à une session :
//   - solo : moteur de jeu dans ce processus ;
//   - héberger : idem, et un serveur WebSocket pour les autres joueurs ;
//   - rejoindre : connexion au serveur d'une autre machine.
// Les fenêtres parlent toujours au processus principal par IPC ; elles ne
// savent pas si la partie est locale ou en réseau.
const { app, BrowserWindow, ipcMain, screen, net, dialog } = require('electron');
const dictee = require('./dictee');
const path = require('path');
const fs = require('fs');
const { GameEngine } = require('../shared/engine');
const { creerServiceIGN } = require('../shared/itineraire');
const { chercherAdresses } = require('./geocodage');
const { SessionLocale, SessionReseau } = require('./session');
const sauvegardes = require('./sauvegardes');
const pareFeu = require('./pare-feu');
const miseAJour = require('./mise-a-jour');
const { demarrerServeur, adressesLocales, PORT_PAR_DEFAUT } = require('../server/serveur');

// Les sons du jeu (sonnerie) doivent pouvoir jouer sans clic préalable.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Interphone (WebRTC) : vraies adresses IP dans les candidats ICE, sinon
// les noms mDNS ne se résolvent pas à travers Hamachi.
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');

// Affichage, choisi sur l'écran de connexion (pris en compte au démarrage) :
//   - 'gpu' (défaut) : carte graphique, accélération matérielle ;
//   - 'integre' : demande à Chromium la carte graphique basse consommation
//     (portables à deux cartes) ;
//   - 'logiciel' : sans accélération, si l'écran se brouille (restes
//     d'anciennes images superposés avec certains pilotes).
const MODES_AFFICHAGE = ['gpu', 'integre', 'logiciel'];
// Le jeu s'appelle « SAMU J'écoute » ; ses données (sauvegardes, réglages)
// restent dans le dossier d'origine, du temps où il s'appelait « SAMU Centre 15 ».
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'SAMU Centre 15'));

const fichierAffichage = () => path.join(app.getPath('userData'), 'affichage.json');
function lireAffichage() {
  try {
    const m = JSON.parse(fs.readFileSync(fichierAffichage(), 'utf8')).mode;
    return MODES_AFFICHAGE.includes(m) ? m : 'gpu';
  } catch { return 'gpu'; }
}
const modeAffichage = process.argv.includes('--sans-gpu') ? 'logiciel' : lireAffichage();
if (modeAffichage === 'logiciel') app.disableHardwareAcceleration();
else if (modeAffichage === 'integre') app.commandLine.appendSwitch('force_low_power_gpu');

const OPERATEUR_LOCAL = 'local';
let session = null; // SessionLocale ou SessionReseau, après la connexion
let serveur = null; // serveur WebSocket, si on héberge la partie
let infos = null; // mode de jeu, pour la barre de titre
let fenetreConnexion = null;
const principales = []; // fenêtres 1 et 2
const fenetresDossier = new Map(); // dossierId → fenêtre
const fenetresFiche = new Map(); // « dossierId|patient » → fenêtre BILAN / DÉCISION MÉDICALE
const fenetresModule = new Set(); // fenêtres supplémentaires (panneaux du tableau de suivi)
const fenetresOutil = new Map(); // « glossaire » | « dossiers » → fenêtre outil
const dossierSauvegardes = () => path.join(app.getPath('userData'), 'sauvegardes');
let emplacementCourant = null; // emplacement de sauvegarde de la partie en cours (sauvegarde auto)
const SAUVEGARDE_AUTO_MS = 2 * 60 * 1000;

/** Résumé affiché dans la liste des sauvegardes. */
function infosSauvegarde(engine) {
  const etat = engine.state;
  const op = etat.operateurs[OPERATEUR_LOCAL] || {};
  return {
    nom: [op.prenom, op.nom].filter(Boolean).join(' '),
    fonction: op.fonction,
    mode: infos && infos.mode,
    heureJeu: engine.dateJeu().getTime(),
    dossiers: etat.dossiers.length,
    actifs: etat.dossiers.filter((d) => d.statut !== 'termine').length,
  };
}

/** Enregistre la partie locale (solo ou hébergée) dans l'emplacement n. */
function sauvegarder(n) {
  const engine = session && session.engine;
  if (!engine) return { erreur: 'Seul l\'hôte de la partie peut la sauvegarder.' };
  try {
    sauvegardes.ecrire(dossierSauvegardes(), n, engine.exporterSauvegarde(infosSauvegarde(engine)));
  } catch (e) {
    return { erreur: e.message };
  }
  emplacementCourant = Number(n);
  return { ok: true, emplacement: emplacementCourant, liste: sauvegardes.lister(dossierSauvegardes()) };
}

const ICONE = path.join(__dirname, '..', 'renderer', 'img', process.platform === 'win32' ? 'icone.ico' : 'icone.png');

function creerFenetre(fichier, titre, bounds, options = {}) {
  const win = new BrowserWindow({
    ...bounds,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#d4d0c8',
    title: titre,
    // Icône du jeu (fenêtres et barre des tâches).
    icon: ICONE,
    autoHideMenuBar: true,
    ...options,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      additionalArguments: [`--operateur=${session ? session.operateurId : ''}`],
    },
  });
  win.loadFile(path.join(__dirname, '..', 'renderer', fichier), options.query ? { query: options.query } : undefined);
  return win;
}

function creerPrincipale(fichier, titre, bounds) {
  const win = creerFenetre(fichier, titre, bounds);
  // Fermer l'une des deux fenêtres principales quitte le jeu.
  win.on('closed', () => app.quit());
  // Cliquer sur l'une remonte aussi l'autre au premier plan.
  win.on('focus', () => {
    for (const autre of principales) {
      if (autre !== win && !autre.isDestroyed() && !autre.isMinimized()) autre.moveTop();
    }
    win.moveTop();
  });
  principales.push(win);
  return win;
}

function ouvrirDossier(dossierId) {
  const etat = session && session.getEtat();
  if (!etat || !etat.dossiers.some((d) => d.id === dossierId)) return;
  const existante = fenetresDossier.get(dossierId);
  if (existante && !existante.isDestroyed()) {
    if (existante.isMinimized()) existante.restore();
    existante.focus();
    return;
  }
  const suivi = principales[0];
  const zone = screen.getDisplayMatching(suivi.getBounds()).workArea;
  const decalage = 30 * (fenetresDossier.size % 6);
  const win = creerFenetre('dossier.html', 'PARS 15 - Dossier', {
    x: zone.x + 80 + decalage,
    y: zone.y + 60 + decalage,
    width: Math.min(1200, zone.width - 100),
    height: Math.min(780, zone.height - 80),
  }, {
    // Rattachée au tableau de suivi : elle reste au-dessus de lui.
    parent: suivi,
    query: { id: dossierId },
    // Pas de cadre Windows : la page dessine sa propre barre de titre (style ancien Windows).
    frame: false,
    minWidth: 760,
    minHeight: 480,
  });
  // Tout un peu plus petit, pour garder la disposition sans plein écran.
  win.webContents.on('did-finish-load', () => win.webContents.setZoomFactor(0.88));
  win.on('maximize', () => win.webContents.send('fenetre:etat', 'agrandie'));
  win.on('unmaximize', () => win.webContents.send('fenetre:etat', 'normale'));
  fenetresDossier.set(dossierId, win);
  win.on('closed', () => fenetresDossier.delete(dossierId));
}

/**
 * Fenêtre supplémentaire (menu Fenêtres / Outils) : une copie du tableau de
 * suivi qui n'affiche que les panneaux choisis (carte, bilans, fil radio…),
 * à poser sur un troisième écran. La fermer ne quitte pas le jeu.
 */
function ouvrirModule(source, panneaux, titre) {
  const liste = String(panneaux || '').split(',').filter((p) => /^[a-z-]+$/.test(p));
  if (!session || !liste.length) return;
  const ecrans = screen.getAllDisplays();
  const occupes = new Set(principales.filter((w) => !w.isDestroyed()).map((w) => screen.getDisplayMatching(w.getBounds()).id));
  // Un écran libre s'il y en a un, sinon celui de la fenêtre qui demande.
  const libre = ecrans.find((d) => !occupes.has(d.id));
  const zone = (libre || screen.getDisplayMatching((source || principales[0]).getBounds())).workArea;
  const decalage = libre ? 0 : 40 + 30 * (fenetresModule.size % 5);
  const win = creerFenetre('fenetre2.html', `PARS 15 - ${String(titre || 'Module').slice(0, 60)}`, {
    x: zone.x + decalage, y: zone.y + decalage,
    width: libre ? zone.width : Math.min(900, zone.width - 80),
    height: libre ? zone.height : Math.min(700, zone.height - 80),
  }, { query: { module: liste.join(',') }, minWidth: 360, minHeight: 260 });
  fenetresModule.add(win);
  win.on('closed', () => fenetresModule.delete(win));
}

/**
 * Fiche patient (BILAN / DÉCISION MÉDICALE) : une vraie fenêtre, comme celle
 * d'un dossier, ouverte sur l'écran de la fenêtre qui la demande.
 */
function ouvrirFiche(source, dossierId, vid, vue) {
  const etat = session && session.getEtat();
  if (!etat || !etat.dossiers.some((d) => d.id === dossierId)) return;
  const patient = /^V\d{1,2}$/.test(String(vid)) ? vid : 'V1';
  const vueOk = vue === 'decision' ? 'decision' : 'bilan';
  const cle = `${dossierId}|${patient}`;
  const existante = fenetresFiche.get(cle);
  if (existante && !existante.isDestroyed()) {
    if (existante.isMinimized()) existante.restore();
    existante.webContents.send('fiche:vue', vueOk);
    existante.focus();
    return;
  }
  // Rattachée à la fenêtre principale d'où elle vient : elle reste au-dessus d'elle.
  let parent = source && !source.isDestroyed() ? source : principales[0];
  while (parent && parent.getParentWindow()) parent = parent.getParentWindow();
  if (!parent || !principales.includes(parent)) parent = principales[0];
  const zone = screen.getDisplayMatching((source || parent).getBounds()).workArea;
  const largeur = Math.min(940, zone.width - 60);
  const hauteur = Math.min(820, zone.height - 40);
  const decalage = 26 * (fenetresFiche.size % 6);
  const win = creerFenetre('patient.html', 'PARS 15 - Fiche patient', {
    x: zone.x + Math.round((zone.width - largeur) / 2) + decalage,
    y: zone.y + Math.round((zone.height - hauteur) / 2) + decalage,
    width: largeur,
    height: hauteur,
  }, {
    parent,
    query: { id: dossierId, patient, vue: vueOk },
    frame: false,
    minWidth: 620,
    minHeight: 420,
  });
  win.on('maximize', () => win.webContents.send('fenetre:etat', 'agrandie'));
  win.on('unmaximize', () => win.webContents.send('fenetre:etat', 'normale'));
  fenetresFiche.set(cle, win);
  win.on('closed', () => fenetresFiche.delete(cle));
}

/**
 * Fenêtre outil (glossaire des abréviations, recherche de dossiers) : une
 * vraie fenêtre au style du logiciel, comme une fiche patient, qu'on pose
 * sur l'écran de son choix.
 */
const OUTILS = { glossaire: ['Abréviations', 460, 640], dossiers: ['Recherche de dossiers', 980, 620] };
function ouvrirOutil(source, outil) {
  if (!session || !OUTILS[outil]) return;
  const existante = fenetresOutil.get(outil);
  if (existante && !existante.isDestroyed()) {
    if (existante.isMinimized()) existante.restore();
    existante.focus();
    return;
  }
  let parent = source && !source.isDestroyed() ? source : principales[0];
  while (parent && parent.getParentWindow()) parent = parent.getParentWindow();
  if (!parent || !principales.includes(parent)) parent = principales[0];
  const zone = screen.getDisplayMatching((source || parent).getBounds()).workArea;
  const [titre, l, h] = OUTILS[outil];
  const largeur = Math.min(l, zone.width - 40);
  const hauteur = Math.min(h, zone.height - 40);
  const win = creerFenetre('outil.html', `PARS 15 - ${titre}`, {
    x: outil === 'glossaire' ? zone.x + zone.width - largeur - 20 : zone.x + Math.round((zone.width - largeur) / 2),
    y: zone.y + Math.round((zone.height - hauteur) / 2),
    width: largeur,
    height: hauteur,
  }, { parent, query: { outil }, frame: false, minWidth: 320, minHeight: 240 });
  win.on('maximize', () => win.webContents.send('fenetre:etat', 'agrandie'));
  win.on('unmaximize', () => win.webContents.send('fenetre:etat', 'normale'));
  fenetresOutil.set(outil, win);
  win.on('closed', () => fenetresOutil.delete(outil));
}

function positions() {
  const ecrans = screen.getAllDisplays();
  const principal = screen.getPrimaryDisplay();
  const second = ecrans.find((e) => e.id !== principal.id);
  const taille = (zone) => ({
    width: Math.min(1400, zone.width),
    height: Math.min(860, zone.height),
  });
  const p = principal.workArea;
  if (second) {
    // Deux écrans : une fenêtre par écran, comme en salle de régulation.
    const s = second.workArea;
    return [
      { x: p.x, y: p.y, ...taille(p) },
      { x: s.x, y: s.y, ...taille(s) },
    ];
  }
  return [
    { x: p.x + 20, y: p.y + 20, ...taille(p) },
    { x: p.x + 60, y: p.y + 60, ...taille(p) },
  ];
}

function diffuser(etat, evenement) {
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed() && w !== fenetreConnexion) w.webContents.send('jeu:etat', etat, evenement || null);
  }
}

/** Démarre la partie choisie sur l'écran de connexion. */
async function demarrer(choix) {
  const identite = {
    nom: String(choix.nom || '').trim(),
    prenom: String(choix.prenom || '').trim(),
    fonction: choix.fonction === 'MR' ? 'MR' : 'ARM',
  };
  if (!identite.nom || !identite.prenom) return { erreur: 'Indiquez votre nom et votre prénom.' };
  try {
    if (choix.mode === 'rejoindre') {
      session = await SessionReseau.connecter(choix.adresse, { ...identite, motDePasse: choix.motDePasse || '' });
      // Coupure : reconnexion automatique (bandeau dans les fenêtres) ;
      // on n'abandonne qu'après plusieurs minutes sans réponse de l'hôte.
      session.on('reseau', (r) => {
        for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('jeu:reseau', r);
      });
      session.on('deconnecte', () => {
        dialog.showMessageBoxSync({ type: 'warning', title: 'SAMU J\'écoute', message: 'La connexion au serveur de jeu a été perdue et n\'a pas pu être rétablie.' });
        app.quit();
      });
      infos = { mode: 'rejoindre', adresse: choix.adresse };
    } else {
      const engine = new GameEngine({ hoteId: OPERATEUR_LOCAL, itineraire: creerServiceIGN() });
      // Reprise d'une partie sauvegardée (avant que les joueurs se connectent).
      if (choix.sauvegarde) {
        engine.restaurerSauvegarde(sauvegardes.lire(dossierSauvegardes(), choix.sauvegarde));
        emplacementCourant = Number(choix.sauvegarde);
      }
      if (choix.mode === 'heberger') {
        const port = Number(choix.port) || PORT_PAR_DEFAUT;
        serveur = await demarrerServeur(engine, {
          port, motDePasse: choix.motDePasse || '', hoteId: OPERATEUR_LOCAL,
          versHote: (de, donnees) => session && session.emit('signal', de, donnees),
        });
        infos = { mode: 'heberger', port: serveur.port, adresses: adressesLocales() };
      } else {
        infos = { mode: 'solo' };
      }
      session = new SessionLocale(engine, OPERATEUR_LOCAL);
      session.serveur = serveur;
      engine.dispatch(OPERATEUR_LOCAL, { type: 'CONNEXION', ...identite });
      engine.start();
      infos.emplacement = emplacementCourant;
      // Sauvegarde automatique dans l'emplacement choisi (s'il y en a un).
      setInterval(() => { if (emplacementCourant) sauvegarder(emplacementCourant); }, SAUVEGARDE_AUTO_MS);
    }
  } catch (e) {
    session = null;
    const message = e.code === 'EADDRINUSE' ? 'Ce port est déjà utilisé sur cette machine.' : e.message;
    return { erreur: message };
  }
  session.on('etat', diffuser);
  // Interphone : les messages d'un autre poste vont aux fenêtres principales.
  session.on('signal', (de, donnees) => {
    for (const w of principales) {
      if (w.isDestroyed()) continue;
      w.webContents.send('interphone:signal', de, donnees);
      if (donnees && donnees.type === 'sonner' && !w.isFocused()) w.flashFrame(true);
    }
  });
  ouvrirFenetresJeu();
  fenetreConnexion.close();
  return { ok: true };
}

function ouvrirFenetresJeu() {
  const [pos1, pos2] = positions();
  creerPrincipale('fenetre2.html', 'PARS 15 - Tableau de suivi', pos2);
  const f1 = creerPrincipale('fenetre1.html', 'PARS 15 - Module de régulation', pos1);
  f1.focus();
}

app.whenReady().then(() => {
  const local = (fn) => (...args) => (session ? fn(...args) : null);
  ipcMain.handle('jeu:etat', local(() => session.getEtat()));
  ipcMain.handle('jeu:referentiel', local(() => session.getReferentiel()));
  ipcMain.handle('jeu:infos', () => infos);
  ipcMain.handle('parefeu:etat', () => pareFeu.etat());
  ipcMain.handle('parefeu:autoriser', () => pareFeu.autoriser());
  ipcMain.handle('geo:adresses', (_e, texte, options) => chercherAdresses(texte, net.fetch.bind(net), options || {}));
  ipcMain.on('jeu:action', (_e, action) => session && session.dispatch(action));
  ipcMain.on('interphone:signal', (_e, a, donnees) => session && session.signal(a, donnees));
  ipcMain.on('fenetre:dossier', (_e, dossierId) => ouvrirDossier(dossierId));
  ipcMain.on('fenetre:module', (e, panneaux, titre) => ouvrirModule(BrowserWindow.fromWebContents(e.sender), panneaux, titre));
  // Accueil et connexion : la fenêtre prend la hauteur de son contenu (pas de
  // barre de défilement), dans la limite de l'écran.
  // `hauteur` et `visible` sont en pixels de la page (le zoom peut les éloigner
  // de ceux de la fenêtre) : on garde la proportion.
  ipcMain.on('fenetre:hauteurContenu', (e, hauteur, visible) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    if (!win || win.isDestroyed() || !Number.isFinite(hauteur) || !(visible > 0)) return;
    const zone = screen.getDisplayMatching(win.getBounds()).workArea;
    const [largeur, actuelle] = win.getContentSize();
    const cadre = win.getSize()[1] - actuelle;
    const cible = Math.max(600, Math.min(Math.ceil((hauteur * actuelle) / visible), zone.height - cadre));
    if (Math.abs(cible - actuelle) < 2) return;
    win.setContentSize(largeur, cible);
    const b = win.getBounds();
    if (b.y + b.height > zone.y + zone.height) win.setPosition(b.x, Math.max(zone.y, zone.y + zone.height - b.height));
  });
  ipcMain.on('fenetre:outil', (e, outil) => ouvrirOutil(BrowserWindow.fromWebContents(e.sender), outil));
  ipcMain.on('fenetre:fiche', (e, dossierId, vid, vue) => ouvrirFiche(BrowserWindow.fromWebContents(e.sender), dossierId, vid, vue));
  ipcMain.handle('sauvegarde:liste', () => ({ liste: sauvegardes.lister(dossierSauvegardes()), emplacement: emplacementCourant }));
  ipcMain.handle('sauvegarde:enregistrer', (_e, n) => sauvegarder(n));
  ipcMain.handle('sauvegarde:supprimer', (_e, n) => {
    if (session) return { erreur: 'Impossible pendant une partie.' };
    sauvegardes.supprimer(dossierSauvegardes(), n);
    return { ok: true, liste: sauvegardes.lister(dossierSauvegardes()) };
  });
  ipcMain.on('fenetre:controle', (e, commande) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    if (!win) return;
    if (commande === 'reduire') win.minimize();
    else if (commande === 'agrandir') { if (win.isMaximized()) win.unmaximize(); else win.maximize(); }
    else if (commande === 'fermer') win.close();
  });
  // Dictée vocale hors ligne (reconnaissance vocale de Windows), en continu.
  const phrasesDictee = (autres) => {
    const { QUESTIONS, QUESTIONS_VOUS } = require('../shared/catalog');
    const extra = Array.isArray(autres) ? autres.filter((x) => x && typeof x === 'object').slice(0, 40) : [];
    return dictee.phrasesQuestions([...QUESTIONS, ...extra], QUESTIONS_VOUS);
  };
  let dicteeFenetre = null;
  ipcMain.on('dictee:demarrer', (e, autres, options) => {
    // Une seule écoute à la fois : l'autre fenêtre est prévenue qu'elle s'arrête.
    if (dicteeFenetre && dicteeFenetre !== e.sender && !dicteeFenetre.isDestroyed()) dicteeFenetre.send('dictee:evenement', { etat: 'fin' });
    dicteeFenetre = e.sender;
    const fenetre = e.sender;
    dictee.demarrer(phrasesDictee(autres), (ev) => {
      if (!fenetre.isDestroyed()) fenetre.send('dictee:evenement', ev);
      if (ev.etat === 'fin' && dicteeFenetre === fenetre) dicteeFenetre = null;
    }, { flux: Boolean(options && options.flux) });
    if (!fenetre.dicteeSurveillee) {
      fenetre.dicteeSurveillee = true;
      fenetre.once('destroyed', () => { if (dicteeFenetre === fenetre) dictee.arreter(); });
    }
  });
  ipcMain.on('dictee:phrases', (e, autres) => { if (dicteeFenetre === e.sender) dictee.majPhrases(phrasesDictee(autres)); });
  ipcMain.on('dictee:audio', (e, octets) => { if (dicteeFenetre === e.sender && octets) dictee.audio(octets); });
  ipcMain.on('dictee:arreter', (e) => { if (dicteeFenetre === e.sender) dictee.arreter(); });
  ipcMain.handle('connexion:demarrer', (_e, choix) => demarrer(choix || {}));
  ipcMain.handle('connexion:defaut', () => ({ port: PORT_PAR_DEFAUT, adresses: adressesLocales(), affichage: modeAffichage, version: app.getVersion() }));
  // Nouveau mode d'affichage : enregistré, puis le jeu redémarre pour l'appliquer.
  ipcMain.handle('affichage:changer', (_e, mode) => {
    if (!MODES_AFFICHAGE.includes(mode) || mode === modeAffichage) return false;
    fs.mkdirSync(path.dirname(fichierAffichage()), { recursive: true });
    fs.writeFileSync(fichierAffichage(), JSON.stringify({ mode }));
    app.relaunch({ args: process.argv.slice(1).filter((a) => a !== '--sans-gpu') });
    app.exit(0);
    return true;
  });

  // Mise à jour automatique : l'état est envoyé à toutes les fenêtres.
  ipcMain.handle('maj:etat', () => miseAJour.etat());
  ipcMain.handle('maj:verifier', () => miseAJour.verifier());
  ipcMain.handle('maj:installer', () => miseAJour.installer());
  ipcMain.handle('maj:telecharger', () => miseAJour.telecharger());
  miseAJour.demarrer((etat) => {
    for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('maj:etat', etat);
  });

  // Taille du contenu (sans la barre de titre de Windows) ; la page demande
  // ensuite la hauteur exacte qu'il lui faut (fenetre:hauteurContenu).
  fenetreConnexion = creerFenetre('connexion.html', 'SAMU J\'écoute', { width: 520, height: 660 }, {
    minWidth: 520, minHeight: 600, resizable: false, useContentSize: true,
  });
  fenetreConnexion.on('closed', () => {
    fenetreConnexion = null;
    if (!session) app.quit();
  });
});

app.on('before-quit', () => {
  dictee.arreter();
  // Dernière sauvegarde automatique avant de quitter.
  if (emplacementCourant && session && session.engine) sauvegarder(emplacementCourant);
  if (session) session.fermer();
  if (serveur) serveur.fermer();
});

app.on('window-all-closed', () => app.quit());
