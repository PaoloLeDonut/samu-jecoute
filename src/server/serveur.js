// Serveur multijoueur : un seul moteur de jeu, partagé par tous les
// joueurs connectés en WebSocket. Chaque joueur reçoit un identifiant
// d'opérateur ; ses actions passent par engine.dispatch(sonId, action),
// exactement comme en solo.
//
// Protocole (messages JSON) :
//   client → serveur  { t: 'bonjour', nom, prenom, fonction, motDePasse?, version, jeton? }
//                     { t: 'action', action: { type, ... } }
//                     { t: 'signal', a, donnees }    (interphone : relayé à l'opérateur a)
//   serveur → client  { t: 'bienvenue', operateurId, jeton, referentiel, etat }
//                     { t: 'refus', raison }
//                     { t: 'etat', etat }            (au plus toutes les 200 ms)
//                     { t: 'evenement', evenement }  (bilan reçu, etc.)
//                     { t: 'signal', de, donnees }   (interphone : appel, SDP, ICE…)
//
// Reconnexion : le client garde le jeton reçu ; s'il revient avec (coupure
// réseau), il retrouve le même poste, son appel en cours et ses dossiers.
// Sans retour au bout de GRACE_MS, le joueur est déconnecté pour de bon.

const os = require('os');
const crypto = require('crypto');
const http = require('http');
const { WebSocketServer } = require('ws');
const { version: VERSION } = require('../../package.json');

const PORT_PAR_DEFAUT = 8015;
const GRACE_MS = 90000;

/**
 * @param {import('../shared/engine').GameEngine} engine
 * @param {object} [o]
 * @param {number} [o.port]
 * @param {string} [o.motDePasse]  si renseigné, exigé des joueurs
 * @param {number} [o.intervalleMs] délai minimal entre deux envois de l'état
 * @param {(texte: string) => void} [o.journal]
 * @param {string} [o.hoteId]  opérateur de l'hôte (joué dans ce processus)
 * @param {(de: string, donnees: object) => void} [o.versHote]  signal d'interphone pour l'hôte
 * @returns {Promise<{ port: number, fermer: () => Promise<void>, joueurs: () => Array }>}
 */
function demarrerServeur(engine, o = {}) {
  const intervalleMs = o.intervalleMs ?? 200;
  const journal = o.journal || (() => {});
  // Serveur HTTP : il porte le WebSocket et répond aussi aux navigateurs,
  // pour vérifier qu'un PC joint bien l'hôte (ouvrir http://IP:8015).
  const serveurHttp = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Serveur SAMU J'écoute joignable (version ${VERSION}), ${joueurs.size} joueur(s) connecté(s).\n`
      + 'Vous pouvez rejoindre la partie depuis le jeu avec cette adresse.\n');
  });
  const wss = new WebSocketServer({ server: serveurHttp, maxPayload: 256 * 1024 });
  const joueurs = new Set();
  const graceMs = o.graceMs ?? GRACE_MS;
  // jeton → { operateurId, ws, minuteur } : un joueur, même déconnecté un moment.
  const sessions = new Map();
  let seq = 0;
  let minuteur = null;
  let arrete = false; // serveur en cours d'arrêt : plus de délai de reconnexion

  const envoyer = (ws, msg) => { if (ws.readyState === 1) ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); };
  const diffuser = (msg) => { const texte = JSON.stringify(msg); for (const ws of joueurs) envoyer(ws, texte); };
  // Interphone : le serveur ne fait que relayer les messages entre deux postes.
  const relayer = (de, a, donnees) => {
    if (typeof a !== 'string' || !donnees || typeof donnees !== 'object') return;
    if (o.hoteId && a === o.hoteId) { if (o.versHote) o.versHote(de, donnees); return; }
    for (const ws of joueurs) if (ws.operateurId === a) envoyer(ws, { t: 'signal', de, donnees });
  };

  const surChangement = (evenement) => {
    if (evenement && evenement.type) diffuser({ t: 'evenement', evenement });
    if (!minuteur) {
      minuteur = setTimeout(() => {
        minuteur = null;
        diffuser({ t: 'etat', etat: engine.getState() });
      }, intervalleMs);
    }
  };
  engine.on('change', surChangement);

  wss.on('connection', (ws, req) => {
    const ip = req.socket.remoteAddress;
    ws.vivant = true;
    ws.on('pong', () => { ws.vivant = true; });
    ws.on('message', (donnees) => {
      let msg;
      try { msg = JSON.parse(donnees); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'bonjour' && !ws.operateurId) {
        if (msg.version && msg.version !== VERSION) {
          envoyer(ws, { t: 'refus', raison: `Versions différentes : l'hôte a la version ${VERSION}, vous la ${msg.version}. Relancez le jeu le plus ancien pour qu'il se mette à jour (menu ? → Rechercher une mise à jour), ou installez la même version.` });
          ws.close();
          return;
        }
        if (o.motDePasse && msg.motDePasse !== o.motDePasse) {
          envoyer(ws, { t: 'refus', raison: 'Mot de passe incorrect.' });
          ws.close();
          return;
        }
        const ancienne = typeof msg.jeton === 'string' ? sessions.get(msg.jeton) : null;
        let jeton = msg.jeton;
        if (ancienne) {
          // Retour après une coupure : même opérateur, rien n'est perdu.
          clearTimeout(ancienne.minuteur);
          if (ancienne.ws && ancienne.ws !== ws) {
            ancienne.ws.remplace = true;
            joueurs.delete(ancienne.ws);
            ancienne.ws.terminate();
          }
          ws.operateurId = ancienne.operateurId;
        } else {
          ws.operateurId = `J${++seq}`;
          jeton = crypto.randomBytes(16).toString('hex');
        }
        ws.jeton = jeton;
        sessions.set(jeton, { operateurId: ws.operateurId, ws, minuteur: null });
        joueurs.add(ws);
        engine.dispatch(ws.operateurId, {
          type: 'CONNEXION', nom: msg.nom, prenom: msg.prenom, fonction: msg.fonction,
        });
        envoyer(ws, {
          t: 'bienvenue', operateurId: ws.operateurId, jeton, referentiel: engine.getReferentiel(), etat: engine.getState(),
        });
        journal(`${msg.prenom || ''} ${msg.nom || ''} (${msg.fonction}) ${ancienne ? 'reconnecté' : 'connecté'} depuis ${ip}`);
      } else if (msg.t === 'au_revoir' && ws.operateurId) {
        ws.depart = true; // départ volontaire : pas d'attente de reconnexion
      } else if (msg.t === 'action' && ws.operateurId && msg.action && typeof msg.action.type === 'string') {
        // Un joueur n'agit qu'en son nom : l'identifiant vient de la connexion.
        engine.dispatch(ws.operateurId, msg.action);
      } else if (msg.t === 'signal' && ws.operateurId) {
        relayer(ws.operateurId, msg.a, msg.donnees);
      }
    });
    ws.on('close', () => {
      if (!ws.operateurId || ws.remplace) return;
      joueurs.delete(ws);
      if (arrete) return;
      const session = sessions.get(ws.jeton);
      if (!session || session.ws !== ws) return;
      if (ws.depart) {
        sessions.delete(ws.jeton);
        engine.dispatch(ws.operateurId, { type: 'DECONNEXION' });
        journal(`${ws.operateurId} déconnecté`);
        return;
      }
      // Coupure : on garde le poste un moment, le joueur va sans doute revenir.
      session.ws = null;
      engine.dispatch(ws.operateurId, { type: 'PERTE_CONNEXION' });
      session.minuteur = setTimeout(() => {
        engine.dispatch(ws.operateurId, { type: 'DECONNEXION' });
        journal(`${ws.operateurId} déconnecté`);
      }, graceMs);
      journal(`${ws.operateurId} : connexion perdue`);
    });
    ws.on('error', () => {});
  });

  // Détecte les joueurs partis sans prévenir (coupure réseau).
  const battement = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.vivant) { ws.terminate(); continue; }
      ws.vivant = false;
      ws.ping();
    }
  }, 15000);

  return new Promise((resolve, reject) => {
    serveurHttp.once('error', reject);
    serveurHttp.listen(o.port ?? PORT_PAR_DEFAUT, () => {
      resolve({
        port: serveurHttp.address().port,
        joueurs: () => [...joueurs].map((ws) => ws.operateurId),
        /** L'hôte envoie un signal d'interphone à un joueur. */
        signal: (de, a, donnees) => relayer(de, a, donnees),
        fermer: () => new Promise((fin) => {
          arrete = true;
          clearInterval(battement);
          clearTimeout(minuteur);
          for (const x of sessions.values()) clearTimeout(x.minuteur);
          engine.off('change', surChangement);
          for (const ws of wss.clients) ws.terminate();
          wss.close(() => serveurHttp.close(() => fin()));
        }),
      });
    });
  });
}

/** Adresses IPv4 de cette machine sur le réseau local. */
function adressesLocales() {
  return Object.values(os.networkInterfaces()).flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal)
    .map((a) => a.address);
}

module.exports = { demarrerServeur, adressesLocales, PORT_PAR_DEFAUT };
