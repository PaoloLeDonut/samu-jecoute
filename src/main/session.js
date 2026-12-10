// Session de jeu vue depuis le processus principal : soit un moteur local
// (solo, ou hôte d'une partie en réseau), soit une connexion à un serveur.
// Les fenêtres ne voient pas la différence : elles reçoivent l'état et
// envoient des actions.

const { EventEmitter } = require('events');
const WebSocket = require('ws');

/** Moteur dans ce processus (solo ou hôte). */
class SessionLocale extends EventEmitter {
  constructor(engine, operateurId) {
    super();
    this.engine = engine;
    this.operateurId = operateurId;
    engine.on('change', (evenement) => this.emit('etat', engine.getState(), evenement || null));
  }

  dispatch(action) { this.engine.dispatch(this.operateurId, action); }

  getEtat() { return this.engine.getState(); }

  getReferentiel() { return this.engine.getReferentiel(); }

  fermer() { this.engine.stop(); }
}

/** Joueur connecté au serveur d'une partie en réseau. */
class SessionReseau extends EventEmitter {
  /**
   * @param {string} adresse  « 192.168.1.20 », « 192.168.1.20:8015 » ou « ws://… »
   * @param {object} identite { nom, prenom, fonction, motDePasse }
   * @param {number} [delaiMs]
   */
  static connecter(adresse, identite, delaiMs = 6000) {
    return new Promise((resolve, reject) => {
      let url = String(adresse || '').trim();
      if (!/^wss?:\/\//.test(url)) url = `ws://${url}`;
      if (!/:\d+(\/|$)/.test(url.replace(/^wss?:\/\//, ''))) url += ':8015';
      let ws;
      try { ws = new WebSocket(url, { handshakeTimeout: delaiMs }); } catch (e) { reject(new Error('Adresse invalide.')); return; }
      const session = new SessionReseau(ws);
      const minuteur = setTimeout(() => { ws.terminate(); reject(new Error('Le serveur ne répond pas.')); }, delaiMs);
      ws.on('open', () => ws.send(JSON.stringify({ t: 'bonjour', ...identite })));
      ws.on('error', (e) => { clearTimeout(minuteur); reject(new Error(`Connexion impossible (${e.code || e.message}).`)); });
      ws.on('message', (donnees) => {
        let msg;
        try { msg = JSON.parse(donnees); } catch { return; }
        if (msg.t === 'bienvenue') {
          clearTimeout(minuteur);
          Object.assign(session, { operateurId: msg.operateurId, referentiel: msg.referentiel, etat: msg.etat });
          resolve(session);
        } else if (msg.t === 'refus') {
          clearTimeout(minuteur);
          reject(new Error(msg.raison));
        } else if (msg.t === 'etat') {
          session.etat = msg.etat;
          session.emit('etat', msg.etat, null);
        } else if (msg.t === 'evenement' && session.etat) {
          session.emit('etat', session.etat, msg.evenement);
        }
      });
    });
  }

  constructor(ws) {
    super();
    this.ws = ws;
    this.etat = null;
    this.referentiel = null;
    ws.on('close', () => this.emit('deconnecte'));
  }

  dispatch(action) {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ t: 'action', action }));
  }

  getEtat() { return this.etat; }

  getReferentiel() { return this.referentiel; }

  fermer() { this.ws.close(); }
}

module.exports = { SessionLocale, SessionReseau };
