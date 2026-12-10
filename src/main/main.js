// Processus principal Electron : crée les deux fenêtres et relie les
// interfaces au moteur de jeu.
//
// Transport actuel : IPC Electron (local). Pour le multijoueur, le moteur
// ira sur un serveur et ce fichier remplacera l'IPC par une connexion
// réseau (WebSocket) — les interfaces, elles, ne changeront pas.
const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { GameEngine } = require('../shared/engine');

// Les sons du jeu (sonnerie) doivent pouvoir jouer sans clic préalable.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const OPERATEUR_LOCAL = 'local';
const engine = new GameEngine();
const fenetres = [];

function creerFenetre(fichier, titre, bounds) {
  const win = new BrowserWindow({
    ...bounds,
    minWidth: 1000,
    minHeight: 650,
    backgroundColor: '#ffffff',
    title: titre,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'renderer', fichier));
  // Fermer l'une des deux fenêtres quitte le jeu.
  win.on('closed', () => app.quit());
  fenetres.push(win);
  return win;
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

function diffuser() {
  const etat = engine.getState();
  for (const w of fenetres) {
    if (!w.isDestroyed()) w.webContents.send('jeu:etat', etat);
  }
}

app.whenReady().then(() => {
  ipcMain.handle('jeu:etat', () => engine.getState());
  ipcMain.on('jeu:action', (_e, action) => engine.dispatch(OPERATEUR_LOCAL, action));
  engine.on('change', diffuser);

  const [pos1, pos2] = positions();
  creerFenetre('fenetre2.html', 'SAMU Centre 15 — Suivi', pos2);
  const f1 = creerFenetre('fenetre1.html', 'SAMU Centre 15 — Prise d\'appel', pos1);
  f1.focus();

  engine.start();
});

app.on('window-all-closed', () => app.quit());
