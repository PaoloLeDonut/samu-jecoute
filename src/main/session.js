// Session de jeu vue depuis le processus principal : soit un moteur local
// (solo, ou hôte d'une partie en réseau), soit une connexion à un serveur.
// Les fenêtres ne voient pas la différence : elles reçoivent l'état et
// envoient des actions.

const { EventEmitter } = require('events');
const WebSocket = require('ws');
const { version: VERSION } = require('../../package.json');

/** Message d'erreur de connexion compréhensible, avec les pistes à vérifier. */
function expliquer(e, adresse) {
  const code = e.code || '';
  const texte = String(e.message || '');
  const test = `Test : sur ce PC, ouvrez http://${adresse} dans un navigateur. Si la page « Serveur SAMU, j'écoute joignable » ne s'affiche pas, le problème vient du réseau, pas du jeu.`;
  if (code === 'ECONNREFUSED') {
    return `Le PC ${adresse} répond, mais aucune partie n'est hébergée sur ce port. Vérifiez que l'hôte a lancé « Héberger » et le numéro de port.`;
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return `Adresse introuvable : ${adresse}. Vérifiez l'adresse IP.`;
  if (/handshake has timed out/i.test(texte) || ['ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH', 'DELAI'].includes(code)) {
    return `Le PC hôte (${adresse}) ne répond pas. À vérifier :\n`
      + '• l\'adresse : avec Hamachi, celle de l\'hôte commence par 25. (pas 192.168…) ;\n'
      + '• Hamachi : l\'hôte doit apparaître en vert chez vous (pas jaune ni rouge) ;\n'
      + '• le pare-feu Windows de l\'hôte : autoriser « SAMU Centre 15 » sur les réseaux publics ET privés ;\n'
      + '• un antivirus (Avast, Norton…) chez l\'hôte ou chez vous peut bloquer aussi.\n'
      + test;
  }
  return `Connexion impossible (${code || texte}). ${test}`;
}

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

  /** Interphone : message vers un autre poste (via le serveur, si on héberge). */
  signal(a, donnees) { if (this.serveur) this.serveur.signal(this.operateurId, a, donnees); }

  fermer() { this.engine.stop(); }
}

/** Joueur connecté au serveur d'une partie en réseau. */
class SessionReseau extends EventEmitter {
  /**
   * @param {string} adresse  « 192.168.1.20 », « 192.168.1.20:8015 » ou « ws://… »
   * @param {object} identite { nom, prenom, fonction, motDePasse }
   * @param {number} [delaiMs]
   * @param {object} [o] { reessaiMs, reconnexionMaxMs } : reconnexion automatique
   */
  static async connecter(adresse, identite, delaiMs = 15000, o = {}) {
    let url = String(adresse || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (!/^wss?:\/\//.test(url)) url = `ws://${url}`;
    if (!/:\d+(\/|$)/.test(url.replace(/^wss?:\/\//, ''))) url += ':8015';
    const session = new SessionReseau(url, identite, delaiMs, o);
    await session.ouvrir();
    return session;
  }

  constructor(url, identite, delaiMs, o = {}) {
    super();
    this.url = url;
    this.identite = identite;
    this.delaiMs = delaiMs;
    this.reessaiMs = o.reessaiMs ?? 3000;
    this.reconnexionMaxMs = o.reconnexionMaxMs ?? 300000;
    this.ws = null;
    this.jeton = null;
    this.etat = null;
    this.referentiel = null;
    this.ferme = false;
  }

  /** Ouvre la connexion (première fois ou reconnexion avec le jeton). */
  ouvrir() {
    const lisible = this.url.replace(/^wss?:\/\//, '');
    return new Promise((resolve, reject) => {
      let fini = false;
      let ws;
      const echec = (e) => { if (!fini) { fini = true; clearTimeout(minuteur); reject(new Error(expliquer(e, lisible))); } };
      try { ws = new WebSocket(this.url, { handshakeTimeout: this.delaiMs }); } catch (e) { reject(new Error(`Adresse invalide : ${lisible}`)); return; }
      const minuteur = setTimeout(() => { ws.terminate(); echec({ code: 'DELAI' }); }, this.delaiMs + 1000);
      ws.on('open', () => ws.send(JSON.stringify({ t: 'bonjour', version: VERSION, ...this.identite, ...(this.jeton ? { jeton: this.jeton } : {}) })));
      ws.on('error', echec);
      ws.on('message', (donnees) => {
        let msg;
        try { msg = JSON.parse(donnees); } catch { return; }
        if (msg.t === 'bienvenue') {
          fini = true;
          clearTimeout(minuteur);
          Object.assign(this, { ws, operateurId: msg.operateurId, jeton: msg.jeton || this.jeton, referentiel: msg.referentiel, etat: msg.etat });
          ws.on('close', () => this.coupure(ws));
          resolve(this);
          this.emit('etat', msg.etat, null);
        } else if (msg.t === 'refus') {
          fini = true;
          clearTimeout(minuteur);
          reject(new Error(msg.raison));
        } else if (msg.t === 'etat') {
          this.etat = msg.etat;
          this.emit('etat', msg.etat, null);
        } else if (msg.t === 'evenement' && this.etat) {
          this.emit('etat', this.etat, msg.evenement);
        } else if (msg.t === 'signal') {
          this.emit('signal', msg.de, msg.donnees);
        }
      });
    });
  }

  /** Connexion coupée sans le vouloir : on réessaie un moment. */
  async coupure(ws) {
    if (this.ferme || ws !== this.ws) return;
    this.ws = null;
    this.emit('reseau', { etat: 'perdu' });
    const debut = Date.now();
    while (!this.ferme && Date.now() - debut < this.reconnexionMaxMs) {
      await new Promise((ok) => setTimeout(ok, this.reessaiMs));
      if (this.ferme) return;
      try {
        await this.ouvrir();
        this.emit('reseau', { etat: 'retabli' });
        return;
      } catch (e) {
        // Refus définitif (version, mot de passe) : inutile d'insister.
        if (/Versions différentes|Mot de passe/.test(e.message)) break;
        this.emit('reseau', { etat: 'perdu', tentativeDepuisMs: Date.now() - debut });
      }
    }
    if (!this.ferme) this.emit('deconnecte');
  }

  dispatch(action) {
    // Changement de fonction : la reconnexion éventuelle doit garder la nouvelle.
    if (action && action.type === 'CHANGER_FONCTION') this.identite.fonction = action.fonction === 'MR' ? 'MR' : 'ARM';
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ t: 'action', action }));
  }

  /** Interphone : message vers un autre poste, relayé par le serveur. */
  signal(a, donnees) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ t: 'signal', a, donnees }));
  }

  getEtat() { return this.etat; }

  getReferentiel() { return this.referentiel; }

  fermer() {
    this.ferme = true;
    if (this.ws) {
      if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ t: 'au_revoir' }));
      this.ws.close();
    }
  }
}

module.exports = { SessionLocale, SessionReseau };
