// Processus principal Electron : crée les fenêtres et relie les
// interfaces au moteur de jeu.
//
// Transport actuel : IPC Electron (local). Pour le multijoueur, le moteur
// ira sur un serveur et ce fichier remplacera l'IPC par une connexion
// réseau (WebSocket) — les interfaces, elles, ne changeront pas.
const { app, BrowserWindow, ipcMain, screen, net } = require('electron');
const path = require('path');
const { GameEngine } = require('../shared/engine');
const { chercherAdresses } = require('./geocodage');

// Les sons du jeu (sonnerie) doivent pouvoir jouer sans clic préalable.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const OPERATEUR_LOCAL = 'local';
const engine = new GameEngine();
const principales = []; // fenêtres 1 et 2
const fenetresDossier = new Map(); // dossierId → fenêtre

function creerFenetre(fichier, titre, bounds, options = {}) {
  const win = new BrowserWindow({
    ...bounds,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#d4d0c8',
    title: titre,
    autoHideMenuBar: true,
    ...options,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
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
  if (!engine.trouverDossier(dossierId)) return;
  const existante = fenetresDossier.get(dossierId);
  if (existante && !existante.isDestroyed()) {
    if (existante.isMinimized()) existante.restore();
    existante.focus();
    return;
  }
  const suivi = principales[0];
  const zone = screen.getDisplayMatching(suivi.getBounds()).workArea;
  const decalage = 30 * (fenetresDossier.size % 6);
  const win = creerFenetre('dossier.html', 'REGUL15 - Dossier', {
    x: zone.x + 80 + decalage,
    y: zone.y + 60 + decalage,
    width: Math.min(1200, zone.width - 100),
    height: Math.min(780, zone.height - 80),
  }, {
    // Rattachée au tableau de suivi : elle reste au-dessus de lui.
    parent: suivi,
    query: { id: dossierId },
  });
  fenetresDossier.set(dossierId, win);
  win.on('closed', () => fenetresDossier.delete(dossierId));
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

function diffuser(evenement) {
  const etat = engine.getState();
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send('jeu:etat', etat, evenement || null);
  }
}

app.whenReady().then(() => {
  ipcMain.handle('jeu:etat', () => engine.getState());
  ipcMain.handle('jeu:referentiel', () => engine.getReferentiel());
  ipcMain.handle('geo:adresses', (_e, texte) => chercherAdresses(texte, net.fetch.bind(net)));
  ipcMain.on('jeu:action', (_e, action) => engine.dispatch(OPERATEUR_LOCAL, action));
  ipcMain.on('fenetre:dossier', (_e, dossierId) => ouvrirDossier(dossierId));
  engine.on('change', diffuser);

  const [pos1, pos2] = positions();
  creerPrincipale('fenetre2.html', 'REGUL15 - Tableau de suivi', pos2);
  const f1 = creerPrincipale('fenetre1.html', 'REGUL15 - Module ARM', pos1);
  f1.focus();

  engine.start();
});

app.on('window-all-closed', () => app.quit());
