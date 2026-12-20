// Interphone entre postes (partie en réseau) : on choisit un collègue
// connecté, son poste sonne, il décroche, et on se parle au micro comme sur
// un téléphone fixe (bande 300–3400 Hz, léger grain). La voix passe en
// WebRTC d'un PC à l'autre ; le serveur de jeu ne relaie que la mise en
// relation (appel, SDP, candidats ICE).
/* global window, document, navigator, RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, AudioContext, Audio, MediaStream, echapper, REGLAGES */

(() => {
  const api = window.samu;
  if (!api || !api.interphone) return;
  const moi = api.operateurId;
  const SONNERIE_MAX_MS = 30000;

  let etatJeu = null;
  // Communication : { pair, role: 'appelant' | 'appele', phase: 'sonne' | 'attente' | 'en_ligne', pc, micro, audio, minuteur, ice: [] }
  // (phase « attente » : côté appelant, notre appel a été mis en attente par le collègue.)
  let com = null;
  // (com.urgent : appel passé en « APPELER (URGENT) », vers un médecin régulateur.)
  // Appels reçus mis en attente (par nous) : [{ pair, depuis, urgent }]. Ils ne sonnent plus ;
  // l'appelant entend le prédécroché en boucle jusqu'à ce qu'on le reprenne.
  const attente = [];
  const ATTENTE_MAX_MS = 10 * 60000;

  // ---- Interface --------------------------------------------------------------------------

  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.id = 'btn-interphone';
  bouton.className = 'btn btn-interphone';
  bouton.textContent = '☎ Interphone';
  bouton.title = 'Appeler un autre poste (ARM ou médecin régulateur) au micro';
  bouton.hidden = true;
  const outils = document.querySelector('.barre-outils');
  if (outils) outils.insertBefore(bouton, outils.querySelector('.compteur-cadre'));

  const panneau = document.createElement('div');
  panneau.className = 'interphone-panneau';
  panneau.hidden = true;
  document.body.appendChild(panneau);

  const bandeau = document.createElement('div');
  bandeau.className = 'interphone-bandeau';
  bandeau.hidden = true;
  document.body.appendChild(bandeau);

  const nomDe = (id) => {
    const op = etatJeu && etatJeu.operateurs[id];
    if (!op) return 'Poste inconnu';
    return `${op.prenom} ${op.nom} (${op.fonction === 'MR' ? 'médecin régulateur' : 'ARM'})`.trim();
  };

  const collegues = () => (etatJeu ? Object.values(etatJeu.operateurs).filter((o) => o.id !== moi && o.connecte && !o.bot) : []);

  function majPanneau() {
    const liste = collegues();
    panneau.innerHTML = `<div class="interphone-titre">☎ Interphone — postes occupés
      <button type="button" class="btn btn-petit" data-ip="fermer" title="Fermer">✕</button></div>
      ${liste.length ? liste.map((o) => `<div class="interphone-ligne">
        <span class="pastille-poste ${o.fonction === 'MR' ? 'mr' : 'arm'}">${o.fonction}</span>
        <span class="interphone-nom">${echapper(`${o.prenom} ${o.nom}`)}</span>
        <span class="interphone-etat">${o.appelActifId ? 'en communication' : 'disponible'}</span>
        <button type="button" class="btn btn-petit btn-vert" data-ip="appeler" data-cible="${o.id}" ${com ? 'disabled' : ''}>Appeler</button>
        ${o.fonction === 'MR' ? `<button type="button" class="btn btn-petit btn-urgent" data-ip="appeler-urgent" data-cible="${o.id}" ${com ? 'disabled' : ''}
          title="Le poste du médecin sonne en alarme et l'appel passe devant ceux en attente">APPELER (URGENT)</button>` : ''}
      </div>`).join('') : '<div class="interphone-vide">Aucun autre poste connecté.</div>'}`;
  }

  /** Liste d'attente : les collègues qu'on a mis en attente, à reprendre un par un. */
  function htmlAttente() {
    if (!attente.length) return '';
    return `<div class="interphone-attente"><b>En attente (${attente.length}) :</b>
      ${attente.map((a) => `<span class="interphone-attente-ligne${a.urgent ? ' urgent' : ''}">${a.urgent ? '<b>URGENT</b> ' : ''}${echapper(nomDe(a.pair))}
        <small>depuis ${new Date(a.depuis).toLocaleTimeString('fr-FR')}</small>
        <button type="button" class="btn btn-petit btn-vert" data-ip="reprendre" data-cible="${a.pair}" ${com ? 'disabled title="Terminez d\'abord la communication en cours"' : ''}>Reprendre</button>
        <button type="button" class="btn btn-petit btn-rouge" data-ip="rejeter" data-cible="${a.pair}" title="Raccrocher sans prendre l'appel">✕</button></span>`).join('')}</div>`;
  }

  let dernierBandeau = '';
  /** Ne refait le bandeau que s'il a changé (un clic en cours n'est pas perdu). */
  function poser(html) {
    if (html === dernierBandeau && bandeau.innerHTML) return;
    dernierBandeau = html;
    bandeau.innerHTML = html;
  }

  function majBandeau() {
    if (!com && !attente.length) { bandeau.hidden = true; return; }
    bandeau.hidden = false;
    if (!com) {
      bandeau.className = 'interphone-bandeau attente';
      poser(htmlAttente());
      return;
    }
    const nom = echapper(nomDe(com.pair));
    const u = com.urgent ? ' urgent' : '';
    if (com.phase === 'sonne' && com.role === 'appele') {
      bandeau.className = `interphone-bandeau sonne${u}`;
      poser(`<div class="interphone-appel">${com.urgent ? `☎ <b>APPEL URGENT</b> de <b>${nom}</b>` : `☎ <b>${nom}</b> vous appelle à l'interphone`}</div>
        <button type="button" class="btn btn-vert" data-ip="decrocher">Décrocher</button>
        <button type="button" class="btn" data-ip="attente" title="Arrête la sonnerie : le collègue entend le prédécroché jusqu'à ce que vous le repreniez">Mettre en attente</button>
        <button type="button" class="btn btn-rouge" data-ip="refuser">Refuser</button>${htmlAttente()}`);
    } else if (com.phase === 'attente') {
      bandeau.className = `interphone-bandeau mis-en-attente${u}`;
      poser(`<div class="interphone-appel">☎ <b>${com.urgent ? 'APPEL URGENT ' : 'APPEL '}MIS EN ATTENTE</b> par ${nom}… patientez</div>
        <button type="button" class="btn btn-rouge" data-ip="raccrocher">Raccrocher</button>`);
    } else if (com.phase === 'sonne') {
      bandeau.className = `interphone-bandeau${u}`;
      poser(`<div class="interphone-appel">☎ ${com.urgent ? '<b>Appel urgent</b> à' : 'Appel de'} <b>${nom}</b>… ça sonne</div>
        <button type="button" class="btn btn-rouge" data-ip="raccrocher">Raccrocher</button>`);
    } else {
      bandeau.className = `interphone-bandeau en-ligne${u}`;
      poser(`<div class="interphone-appel">☎ En ligne avec <b>${nom}</b>${com.urgent ? ' <b>(appel urgent)</b>' : ''}${com.sansMicro ? ' <i>(pas de micro : vous écoutez seulement)</i>' : ''}</div>
        <button type="button" class="btn btn-rouge" data-ip="raccrocher">Raccrocher</button>${htmlAttente()}`);
    }
  }

  function info(texte) {
    const barre = document.getElementById('etat-message');
    if (barre) { barre.textContent = texte; barre.classList.add('alerte'); }
  }

  // ---- Sons : sonnerie de poste fixe et tonalité de retour d'appel ------------------------

  let ctxSon = null;
  let boucleSon = null;
  const contexte = () => { if (!ctxSon) ctxSon = new AudioContext(); return ctxSon; };

  /** Sonnerie (appelé) : deux trilles rapides ; sonnerie urgente : bips aigus serrés, sans pause longue ;
   * retour d'appel (appelant) : 440 Hz, 1,5 s / 3,5 s. */
  function jouerTonalite(type) {
    arreterTonalite();
    const ctx = contexte();
    const motif = () => {
      const t0 = ctx.currentTime + 0.02;
      if (type === 'urgence') {
        for (let k = 0; k < 4; k++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'square';
          o.frequency.value = k % 2 ? 1400 : 1750;
          g.gain.setValueAtTime(0.018, t0 + k * 0.22);
          g.gain.setValueAtTime(0, t0 + k * 0.22 + 0.16);
          o.connect(g).connect(ctx.destination);
          o.start(t0 + k * 0.22); o.stop(t0 + k * 0.22 + 0.17);
        }
      } else if (type === 'sonnerie') {
        for (const debut of [0, 0.45]) {
          const g = ctx.createGain();
          g.gain.value = 0;
          g.connect(ctx.destination);
          for (const f of [1000, 1250]) {
            const o = ctx.createOscillator();
            o.type = 'triangle';
            o.frequency.value = f;
            const lfo = ctx.createOscillator();
            const lg = ctx.createGain();
            lfo.frequency.value = 22;
            // Profondeur du trémolo : faible, sinon il s'ajoute au volume et
            // la sonnerie devient assourdissante.
            lg.gain.value = 0.012;
            lfo.connect(lg).connect(g.gain);
            o.connect(g);
            o.start(t0 + debut); o.stop(t0 + debut + 0.35);
            lfo.start(t0 + debut); lfo.stop(t0 + debut + 0.35);
          }
          g.gain.setValueAtTime(0.02, t0 + debut);
        }
      } else {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = 440;
        g.gain.setValueAtTime(0.06, t0);
        g.gain.setValueAtTime(0, t0 + 1.5);
        o.connect(g).connect(ctx.destination);
        o.start(t0); o.stop(t0 + 1.55);
      }
    };
    motif();
    boucleSon = setInterval(motif, type === 'urgence' ? 1300 : type === 'sonnerie' ? 2500 : 5000);
  }
  function arreterTonalite() { clearInterval(boucleSon); boucleSon = null; arreterPredecroche(); }

  /** Appel mis en attente par le collègue : prédécroché en boucle. */
  let predecroche = null;
  function jouerPredecroche() {
    if (!predecroche) {
      predecroche = new Audio('sons/predecroche.ogg');
      predecroche.loop = true;
      predecroche.volume = 0.6;
    }
    if (predecroche.paused) predecroche.play().catch(() => {});
  }
  function arreterPredecroche() {
    if (predecroche && !predecroche.paused) { predecroche.pause(); predecroche.currentTime = 0; }
  }

  /** Appel urgent arrivé pendant une communication : deux bips courts, sans couper la voix. */
  function bipUrgent() {
    const ctx = contexte();
    const t0 = ctx.currentTime + 0.02;
    for (let k = 0; k < 2; k++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 1750;
      g.gain.setValueAtTime(0.03, t0 + k * 0.25);
      g.gain.setValueAtTime(0, t0 + k * 0.25 + 0.12);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + k * 0.25); o.stop(t0 + k * 0.25 + 0.13);
    }
  }

  /** Petit « clic » de combiné décroché / raccroché. */
  function clic() {
    const ctx = contexte();
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * 0.3;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start();
  }

  // ---- Voix : WebRTC et effet « téléphone fixe » -----------------------------------------

  /** Voix du collègue : bande téléphonique 300–3400 Hz, légère saturation, compression. */
  function brancherVoix(flux) {
    // Chromium ne fait circuler un flux WebRTC distant dans WebAudio que s'il
    // est aussi attaché à un élément audio (muet).
    const element = new Audio();
    element.muted = true;
    element.srcObject = flux;
    element.play().catch(() => {});
    const ctx = contexte();
    const source = ctx.createMediaStreamSource(flux);
    const passeHaut = ctx.createBiquadFilter();
    passeHaut.type = 'highpass'; passeHaut.frequency.value = 300; passeHaut.Q.value = 0.7;
    const passeBas = ctx.createBiquadFilter();
    passeBas.type = 'lowpass'; passeBas.frequency.value = 3400; passeBas.Q.value = 0.9;
    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking'; presence.frequency.value = 1800; presence.gain.value = 5; presence.Q.value = 1;
    const grain = ctx.createWaveShaper();
    const courbe = new Float32Array(1024);
    for (let i = 0; i < courbe.length; i++) {
      const x = (i / (courbe.length - 1)) * 2 - 1;
      courbe[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
    }
    grain.curve = courbe;
    const compresseur = ctx.createDynamicsCompressor();
    compresseur.threshold.value = -28; compresseur.ratio.value = 6;
    const volume = ctx.createGain();
    volume.gain.value = 1.3;
    source.connect(passeHaut).connect(passeBas).connect(presence).connect(grain).connect(compresseur).connect(volume).connect(ctx.destination);
    return { element, source, volume };
  }

  // Micro choisi dans les réglages (le même que pour la dictée), sinon celui par défaut.
  async function ouvrirMicro() {
    const base = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    const choisi = typeof REGLAGES !== 'undefined' && REGLAGES.micro;
    if (choisi) {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: { ...base, deviceId: { exact: choisi } }, video: false });
      } catch {
        info('Interphone : le micro choisi dans les réglages est introuvable, micro par défaut utilisé.');
      }
    }
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: base, video: false });
    } catch {
      return null;
    }
  }

  function creerConnexion() {
    // Réseau local ou Hamachi : les adresses directes suffisent (pas de STUN).
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.onicecandidate = (e) => { if (e.candidate && com) api.interphone(com.pair, { type: 'ice', candidat: e.candidate.toJSON() }); };
    pc.ontrack = (e) => { if (com && !com.audio) com.audio = brancherVoix(e.streams[0] || new MediaStream([e.track])); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        info('Interphone : la liaison audio n\'a pas pu s\'établir. Le pare-feu de Windows bloque peut-être le jeu : Réglages → Réseau et interphone (chez vous et chez votre collègue).');
        terminer(true);
      }
    };
    return pc;
  }

  async function preparerAudio() {
    com.micro = await ouvrirMicro();
    if (!com) return;
    com.pc = creerConnexion();
    if (com.micro) com.micro.getTracks().forEach((t) => com.pc.addTrack(t, com.micro));
    else {
      com.sansMicro = true;
      com.pc.addTransceiver('audio', { direction: 'recvonly' });
    }
  }

  async function viderIce() {
    if (!com || !com.pc || !com.pc.remoteDescription) return;
    for (const c of com.ice.splice(0)) {
      try { await com.pc.addIceCandidate(new RTCIceCandidate(c)); } catch { /* candidat périmé */ }
    }
  }

  // ---- Déroulé d'un appel -----------------------------------------------------------------

  function appeler(cible, urgent = false) {
    if (com) return;
    com = { pair: cible, role: 'appelant', phase: 'sonne', ice: [], urgent: !!urgent };
    api.interphone(cible, { type: 'sonner', urgent: !!urgent });
    jouerTonalite('retour');
    com.minuteur = setTimeout(() => {
      info(`Interphone : ${nomDe(cible)} ne répond pas.`);
      terminer(true);
    }, SONNERIE_MAX_MS);
    panneau.hidden = true;
    majBandeau();
  }

  async function decrocher() {
    if (!com || com.role !== 'appele' || com.phase !== 'sonne') return;
    clearTimeout(com.minuteur);
    arreterTonalite();
    clic();
    com.phase = 'en_ligne';
    majBandeau();
    await preparerAudio();
    if (com) api.interphone(com.pair, { type: 'decroche' });
    majBandeau();
  }

  /** Appel qui sonne chez nous : on le met en attente (la sonnerie s'arrête). */
  function mettreEnAttente() {
    if (!com || com.role !== 'appele' || com.phase !== 'sonne') return;
    const { pair, urgent } = com;
    clearTimeout(com.minuteur);
    arreterTonalite();
    com = null;
    ajouterAttente(pair, urgent);
  }

  function ajouterAttente(pair, urgent = false) {
    if (attente.some((a) => a.pair === pair)) return;
    const a = { pair, depuis: Date.now(), urgent: !!urgent };
    // Au bout d'un long moment, l'appel en attente est abandonné.
    a.minuteur = setTimeout(() => retirerAttente(pair, true), ATTENTE_MAX_MS);
    // Un appel urgent passe devant les appels normaux (mais derrière les urgents déjà là).
    if (a.urgent) {
      const i = attente.findIndex((x) => !x.urgent);
      attente.splice(i < 0 ? attente.length : i, 0, a);
    } else attente.push(a);
    api.interphone(pair, { type: 'attente' });
    majBandeau();
    majPanneau();
  }

  function retirerAttente(pair, prevenir) {
    const i = attente.findIndex((a) => a.pair === pair);
    if (i < 0) return false;
    clearTimeout(attente[i].minuteur);
    attente.splice(i, 1);
    if (prevenir) api.interphone(pair, { type: 'raccroche' });
    majBandeau();
    return true;
  }

  /** Reprend un collègue mis en attente : on est en ligne avec lui. */
  async function reprendre(pair) {
    const a = attente.find((x) => x.pair === pair);
    const urgent = !!(a && a.urgent);
    if (com || !retirerAttente(pair, false)) return;
    com = { pair, role: 'appele', phase: 'en_ligne', ice: [], urgent };
    clic();
    majBandeau();
    await preparerAudio();
    if (com) api.interphone(com.pair, { type: 'decroche' });
    majBandeau();
  }

  function terminer(prevenir) {
    if (!com) return;
    const c = com;
    com = null;
    if (prevenir) api.interphone(c.pair, { type: 'raccroche' });
    clearTimeout(c.minuteur);
    arreterTonalite();
    if (c.phase === 'en_ligne') clic();
    if (c.micro) c.micro.getTracks().forEach((t) => t.stop());
    if (c.audio) { try { c.audio.source.disconnect(); } catch { /* déjà débranché */ } c.audio.element.srcObject = null; }
    if (c.pc) c.pc.close();
    majBandeau();
    majPanneau();
  }

  async function recevoir(de, d) {
    if (!d || typeof d.type !== 'string') return;
    // L'appelant qu'on avait mis en attente a raccroché.
    if (d.type === 'raccroche' && attente.some((a) => a.pair === de)) {
      retirerAttente(de, false);
      info(`Interphone : ${nomDe(de)} a raccroché pendant l'attente.`);
      return;
    }
    if (d.type === 'sonner') {
      if (attente.some((a) => a.pair === de)) return;
      // Déjà en ligne : le nouvel appel part directement en attente (pas de sonnerie).
      if (com) {
        if (com.phase === 'en_ligne' || com.role === 'appele') {
          ajouterAttente(de, d.urgent);
          if (d.urgent) { bipUrgent(); info(`Interphone : APPEL URGENT de ${nomDe(de)}, en attente. Reprenez-le dès que possible.`); } else info(`Interphone : ${nomDe(de)} vous appelle, mis en attente.`);
        } else api.interphone(de, { type: 'occupe' });
        return;
      }
      com = { pair: de, role: 'appele', phase: 'sonne', ice: [], urgent: !!d.urgent };
      jouerTonalite(com.urgent ? 'urgence' : 'sonnerie');
      com.minuteur = setTimeout(() => terminer(false), SONNERIE_MAX_MS + 2000);
      majBandeau();
      return;
    }
    if (!com || com.pair !== de) return;
    switch (d.type) {
      case 'attente':
        // Le collègue nous a mis en attente : prédécroché, plus de délai de sonnerie court.
        if (com.role !== 'appelant') return;
        clearTimeout(com.minuteur);
        arreterTonalite();
        com.phase = 'attente';
        jouerPredecroche();
        com.minuteur = setTimeout(() => { info(`Interphone : ${nomDe(de)} ne vous a pas repris.`); terminer(true); }, ATTENTE_MAX_MS + 5000);
        majBandeau();
        break;
      case 'decroche': {
        if (com.role !== 'appelant') return;
        clearTimeout(com.minuteur);
        arreterTonalite();
        clic();
        com.phase = 'en_ligne';
        majBandeau();
        await preparerAudio();
        if (!com) return;
        const offre = await com.pc.createOffer();
        await com.pc.setLocalDescription(offre);
        api.interphone(de, { type: 'sdp', sdp: com.pc.localDescription.toJSON() });
        majBandeau();
        break;
      }
      case 'sdp': {
        if (!com.pc) return;
        await com.pc.setRemoteDescription(new RTCSessionDescription(d.sdp));
        if (d.sdp.type === 'offer' && com) {
          const reponse = await com.pc.createAnswer();
          await com.pc.setLocalDescription(reponse);
          api.interphone(de, { type: 'sdp', sdp: com.pc.localDescription.toJSON() });
        }
        await viderIce();
        break;
      }
      case 'ice':
        com.ice.push(d.candidat);
        await viderIce();
        break;
      case 'refus':
        info(`Interphone : ${nomDe(de)} ne peut pas répondre pour l'instant.`);
        terminer(false);
        break;
      case 'occupe':
        info(`Interphone : ${nomDe(de)} est déjà en ligne à l'interphone.`);
        terminer(false);
        break;
      case 'raccroche':
        if (com.phase === 'sonne' && com.role === 'appele') info(`Interphone : appel manqué de ${nomDe(de)}.`);
        terminer(false);
        break;
      default:
    }
  }

  // ---- Événements -------------------------------------------------------------------------

  bouton.addEventListener('click', () => {
    panneau.hidden = !panneau.hidden;
    if (!panneau.hidden) majPanneau();
  });
  const actions = (e) => {
    const b = e.target.closest('[data-ip]');
    if (!b || b.disabled) return;
    const a = b.dataset.ip;
    if (a === 'fermer') panneau.hidden = true;
    else if (a === 'appeler') appeler(b.dataset.cible);
    else if (a === 'appeler-urgent') appeler(b.dataset.cible, true);
    else if (a === 'decrocher') decrocher();
    else if (a === 'refuser') { if (com) api.interphone(com.pair, { type: 'refus' }); terminer(false); }
    else if (a === 'attente') mettreEnAttente();
    else if (a === 'reprendre') reprendre(b.dataset.cible);
    else if (a === 'rejeter') retirerAttente(b.dataset.cible, true);
    else if (a === 'raccrocher') terminer(true);
  };
  panneau.addEventListener('click', actions);
  bandeau.addEventListener('click', actions);

  api.onInterphone((de, d) => { recevoir(de, d).catch(() => terminer(true)); });

  const majEtat = (e) => {
    etatJeu = e;
    if (!e) return;
    bouton.hidden = collegues().length === 0 && !com;
    if (!panneau.hidden) majPanneau();
    // Le collègue s'est déconnecté pendant la communication.
    if (com && !(e.operateurs[com.pair] && e.operateurs[com.pair].connecte)) {
      info('Interphone : votre correspondant s\'est déconnecté.');
      terminer(false);
    }
    // Un collègue en attente s'est déconnecté.
    for (const a of attente.slice()) if (!(e.operateurs[a.pair] && e.operateurs[a.pair].connecte)) retirerAttente(a.pair, false);
    if (com || attente.length) majBandeau();
  };
  api.onEtat((e) => majEtat(e));
  api.getEtat().then(majEtat).catch(() => {});
  window.addEventListener('beforeunload', () => { terminer(true); attente.slice().forEach((a) => retirerAttente(a.pair, true)); });

  /** Octets audio reçus (diagnostic). */
  async function octetsRecus() {
    if (!com || !com.pc) return 0;
    let n = 0;
    (await com.pc.getStats()).forEach((r) => { if (r.type === 'inbound-rtp' && r.kind === 'audio') n += r.bytesReceived || 0; });
    return n;
  }

  window.INTERPHONE = {
    appeler, decrocher, raccrocher: () => terminer(true), octetsRecus, mettreEnAttente, reprendre,
    attente: () => attente.map((a) => ({ pair: a.pair, urgent: a.urgent })),
    etat: () => com && { pair: com.pair, role: com.role, phase: com.phase, urgent: !!com.urgent, sansMicro: !!com.sansMicro, connexion: com.pc ? com.pc.connectionState : null },
  };
})();
