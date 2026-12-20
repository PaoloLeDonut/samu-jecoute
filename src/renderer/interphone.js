// Interphone entre postes (partie en réseau) : on choisit un collègue
// connecté, son poste sonne, il décroche, et on se parle au micro comme sur
// un téléphone fixe (bande 300–3400 Hz, léger grain). La voix passe en
// WebRTC d'un PC à l'autre ; le serveur de jeu ne relaie que la mise en
// relation (appel, SDP, candidats ICE).
//
// Conférence à trois : en ligne, on peut ajouter un troisième poste. Chaque
// participant garde une liaison audio directe avec chacun des deux autres.
// Demande de rappel : quand un collègue ne répond pas, on lui laisse un motif
// court ; il la retrouve dans ses notifications.
// Annonce à toute la salle : message écrit (médecin régulateur ou hôte), affiché
// sur tous les postes avec un carillon, et accusé de lecture.
/* global window, document, navigator, RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, AudioContext, Audio, MediaStream, echapper, REGLAGES */

(() => {
  const api = window.samu;
  if (!api || !api.interphone) return;
  const moi = api.operateurId;
  const SONNERIE_MAX_MS = 30000;
  const ATTENTE_MAX_MS = 10 * 60000;
  const MAX_CONFERENCE = 3; // postes, nous compris

  const MOTIFS_RAPPEL = ['Avis médical', 'Bilan à passer', 'Décision d\'orientation', 'Demande de moyens',
    'Appel à vous transférer', 'Question sur un dossier', 'Autre'];
  const ANNONCES_TYPES = [
    'Afflux de victimes en cours : accident sur l\'A9, plusieurs véhicules.',
    'Plan blanc déclenché au CHU de Montpellier.',
    'Plan NOVI déclenché : toutes les équipes en renfort.',
    'Urgences de Béziers saturées : orienter vers un autre établissement si possible.',
    'Panne téléphonique en cours : basculer sur les lignes de secours.',
    'Fin de l\'alerte, retour au fonctionnement normal.',
  ];

  let etatJeu = null;
  // Communication en cours :
  // { pair, role: 'appelant' | 'appele', phase: 'sonne' | 'attente' | 'en_ligne', urgent,
  //   micro, sansMicro, minuteur,
  //   liens: Map(pair → { pc, audio }),   liaisons audio ouvertes (2 en conférence)
  //   ice: Map(pair → [candidats]),        candidats reçus avant la liaison
  //   attendus: Set(pair),                 postes autorisés à se relier à nous (conférence)
  //   ajout: { pair, minuteur } | null }   invitation en cours d'un 3e poste
  // (phase « attente » : côté appelant, notre appel a été mis en attente par le collègue.)
  let com = null;
  // Appels reçus mis en attente (par nous) : [{ pair, depuis, urgent }]. Ils ne sonnent plus ;
  // l'appelant entend le prédécroché en boucle jusqu'à ce qu'on le reprenne.
  const attente = [];
  // Après un appel sans réponse : proposer de laisser une demande de rappel.
  let proposerRappel = null; // { pair, raison }
  // Mode du panneau : 'appeler' ou 'ajouter' (conférence).
  let modePanneau = 'appeler';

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
  const nomCourt = (id) => {
    const op = etatJeu && etatJeu.operateurs[id];
    return op ? `${op.prenom} ${op.nom}`.trim() : 'Poste inconnu';
  };

  const collegues = () => (etatJeu ? Object.values(etatJeu.operateurs).filter((o) => o.id !== moi && o.connecte && !o.bot) : []);
  const membres = () => (com ? [...com.liens.keys()] : []);
  const enLigne = () => !!com && com.phase === 'en_ligne';
  const peutAjouter = () => enLigne() && !com.ajout && com.liens.size >= 1 && com.liens.size + 1 < MAX_CONFERENCE;
  const peutAnnoncer = () => {
    const op = etatJeu && etatJeu.operateurs[moi];
    return !!op && (op.fonction === 'MR' || etatJeu.hoteId === moi);
  };

  const optionsMotifs = () => MOTIFS_RAPPEL.map((m) => `<option>${echapper(m)}</option>`).join('');

  function htmlAnnonce() {
    if (!peutAnnoncer()) return '';
    const derniere = etatJeu && [...(etatJeu.notifications || [])].reverse().find((n) => n.type === 'annonce' && n.de === moi);
    let suivi = '';
    if (derniere) {
      const lus = (derniere.lus || []).filter((id) => etatJeu.operateurs[id] && !etatJeu.operateurs[id].bot);
      const total = collegues().length;
      suivi = `<p class="interphone-suivi">Dernière annonce : lue par ${lus.length} poste${lus.length > 1 ? 's' : ''} sur ${total}${lus.length ? ` (${lus.map((id) => echapper(nomCourt(id))).join(', ')})` : ''}.</p>`;
    }
    return `<div class="interphone-annonce">
      <label for="ip-annonce"><b>Annonce à toute la salle</b> (s'affiche sur tous les postes, avec un carillon)</label>
      <div class="interphone-annonce-saisie">
        <input id="ip-annonce" type="text" maxlength="200" list="ip-annonces-types" placeholder="Votre message, ou choisissez un modèle" data-ip-texte-annonce>
        <datalist id="ip-annonces-types">${ANNONCES_TYPES.map((t) => `<option value="${echapper(t)}">`).join('')}</datalist>
        <button type="button" class="btn btn-petit btn-urgent" data-ip="annoncer">Annoncer</button>
      </div>${suivi}</div>`;
  }

  function majPanneau() {
    if (modePanneau === 'ajouter' && !peutAjouter()) modePanneau = 'appeler';
    const dans = new Set(membres());
    if (com && com.ajout) dans.add(com.ajout.pair);
    const liste = collegues().filter((o) => modePanneau !== 'ajouter' || !dans.has(o.id));
    const ligne = (o) => {
      const boutons = modePanneau === 'ajouter'
        ? `<button type="button" class="btn btn-petit btn-vert" data-ip="ajouter" data-cible="${o.id}">Ajouter à la conférence</button>`
        : `<button type="button" class="btn btn-petit btn-vert" data-ip="appeler" data-cible="${o.id}" ${com ? 'disabled' : ''}>Appeler</button>
        ${o.fonction === 'MR' ? `<button type="button" class="btn btn-petit btn-urgent" data-ip="appeler-urgent" data-cible="${o.id}" ${com ? 'disabled' : ''}
          title="Le poste du médecin sonne en alarme et l'appel passe devant ceux en attente">APPELER (URGENT)</button>` : ''}
        <button type="button" class="btn btn-petit" data-ip="proposer-rappel" data-cible="${o.id}" title="Laisser une demande de rappel, sans faire sonner son poste">Rappel</button>`;
      return `<div class="interphone-ligne">
        <span class="pastille-poste ${o.fonction === 'MR' ? 'mr' : 'arm'}">${o.fonction}</span>
        <span class="interphone-nom">${echapper(`${o.prenom} ${o.nom}`)}</span>
        <span class="interphone-etat">${o.appelActifId ? 'en communication' : 'disponible'}</span>
        ${boutons}
      </div>`;
    };
    panneau.innerHTML = `<div class="interphone-titre">☎ Interphone : ${modePanneau === 'ajouter' ? 'ajouter un poste à la conférence' : 'postes occupés'}
      <button type="button" class="btn btn-petit" data-ip="fermer" title="Fermer">✕</button></div>
      ${liste.length ? liste.map(ligne).join('') : `<div class="interphone-vide">${modePanneau === 'ajouter' ? 'Aucun autre poste à ajouter.' : 'Aucun autre poste connecté.'}</div>`}
      ${modePanneau === 'ajouter' ? '' : htmlAnnonce()}`;    placerPanneau();
  }

  /** Le panneau s'ouvre sous le bandeau d'appel s'il est affiché (sinon il serait caché dessous). */
  function placerPanneau() {
    if (panneau.hidden) return;
    const r = bandeau.hidden ? null : bandeau.getBoundingClientRect();
    panneau.style.top = r && r.height ? `${Math.round(r.bottom + 6)}px` : '';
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

  /** Formulaire de demande de rappel (après un appel sans réponse, ou depuis la liste). */
  function htmlRappel(pair, raison) {
    return `<div class="interphone-rappel">${raison ? `<div>${echapper(raison)}</div>` : ''}
      <label>Laisser une demande de rappel à <b>${echapper(nomCourt(pair))}</b> :
        <select data-ip-motif>${optionsMotifs()}</select></label>
      <button type="button" class="btn btn-petit btn-vert" data-ip="envoyer-rappel" data-cible="${pair}">Envoyer</button>
      <button type="button" class="btn btn-petit" data-ip="fermer-rappel">Fermer</button></div>`;
  }

  let dernierBandeau = '';
  /** Ne refait le bandeau que s'il a changé (un clic ou un choix en cours n'est pas perdu). */
  function poser(html) {
    if (html === dernierBandeau && bandeau.innerHTML) return;
    dernierBandeau = html;
    bandeau.innerHTML = html;
    placerPanneau();
  }

  function majBandeau() {
    if (!com && !attente.length && !proposerRappel) { bandeau.hidden = true; placerPanneau(); return; }
    bandeau.hidden = false;
    if (!com) {
      bandeau.className = `interphone-bandeau ${proposerRappel ? 'rappel' : 'attente'}`;
      poser((proposerRappel ? htmlRappel(proposerRappel.pair, proposerRappel.raison) : '') + htmlAttente());
      return;
    }
    const nom = echapper(nomDe(com.pair));
    const u = com.urgent ? ' urgent' : '';
    const conf = com.attendus.size ? ` en conférence avec ${[...com.attendus].map((id) => `<b>${echapper(nomCourt(id))}</b>`).join(' et ')}` : '';
    if (com.phase === 'sonne' && com.role === 'appele') {
      bandeau.className = `interphone-bandeau sonne${u}`;
      const titre = com.urgent ? `☎ <b>APPEL URGENT</b> de <b>${nom}</b>${conf}`
        : conf ? `☎ <b>${nom}</b> vous invite${conf}` : `☎ <b>${nom}</b> vous appelle à l'interphone`;
      poser(`<div class="interphone-appel">${titre}</div>
        <button type="button" class="btn btn-vert" data-ip="decrocher">Décrocher</button>
        ${conf ? '' : '<button type="button" class="btn" data-ip="attente" title="Arrête la sonnerie : le collègue entend le prédécroché jusqu\'à ce que vous le repreniez">Mettre en attente</button>'}
        <button type="button" class="btn btn-rouge" data-ip="refuser">Refuser</button>${htmlAttente()}`);
    } else if (com.phase === 'attente') {
      bandeau.className = `interphone-bandeau mis-en-attente${u}`;
      poser(`<div class="interphone-appel">☎ <b>${com.urgent ? 'APPEL URGENT ' : 'APPEL '}MIS EN ATTENTE</b> par ${nom}… patientez</div>
        <button type="button" class="btn" data-ip="rappel-raccrocher" title="Raccroche et laisse une demande de rappel">Laisser un rappel</button>
        <button type="button" class="btn btn-rouge" data-ip="raccrocher">Raccrocher</button>`);
    } else if (com.phase === 'sonne') {
      bandeau.className = `interphone-bandeau${u}`;
      poser(`<div class="interphone-appel">☎ ${com.urgent ? '<b>Appel urgent</b> à' : 'Appel de'} <b>${nom}</b>… ça sonne</div>
        <button type="button" class="btn" data-ip="rappel-raccrocher" title="Raccroche et laisse une demande de rappel">Laisser un rappel</button>
        <button type="button" class="btn btn-rouge" data-ip="raccrocher">Raccrocher</button>`);
    } else {
      bandeau.className = `interphone-bandeau en-ligne${u}${com.liens.size > 1 ? ' conference' : ''}`;
      const qui = membres().length ? membres() : [com.pair];
      const liste = qui.map((id) => `<b>${echapper(nomDe(id))}</b>`).join(' et ');
      const ajout = com.ajout ? `<div class="interphone-ajout">Ajout de <b>${echapper(nomCourt(com.ajout.pair))}</b>… ça sonne
        <button type="button" class="btn btn-petit" data-ip="annuler-ajout">Annuler</button></div>` : '';
      poser(`<div class="interphone-appel">☎ ${com.liens.size > 1 ? 'Conférence avec' : 'En ligne avec'} ${liste}${com.urgent ? ' <b>(appel urgent)</b>' : ''}${com.sansMicro ? ' <i>(pas de micro : vous écoutez seulement)</i>' : ''}</div>
        ${peutAjouter() ? '<button type="button" class="btn" data-ip="panneau-ajout" title="Faire entrer un troisième poste dans la communication">Ajouter un poste</button>' : ''}
        <button type="button" class="btn btn-rouge" data-ip="raccrocher">${com.liens.size > 1 ? 'Quitter' : 'Raccrocher'}</button>${ajout}${htmlAttente()}`);
    }
  }

  function info(texte) {
    const barre = document.getElementById('etat-message');
    if (barre) { barre.textContent = texte; barre.classList.add('alerte'); }
  }

  /** Appel sans réponse : on propose une demande de rappel. */
  function offrirRappel(pair, raison) {
    proposerRappel = { pair, raison };
    majBandeau();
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


  /** Liaison audio avec un poste (une par participant). */
  function creerLien(pair) {
    // Réseau local ou Hamachi : les adresses directes suffisent (pas de STUN).
    const pc = new RTCPeerConnection({ iceServers: [] });
    const lien = { pc, audio: null };
    pc.onicecandidate = (e) => { if (e.candidate) api.interphone(pair, { type: 'ice', candidat: e.candidate.toJSON() }); };
    pc.ontrack = (e) => { if (!lien.audio) lien.audio = brancherVoix(e.streams[0] || new MediaStream([e.track])); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        info('Interphone : la liaison audio n\'a pas pu s\'établir. Le pare-feu de Windows bloque peut-être le jeu : Réglages → Réseau et interphone (chez vous et chez votre collègue).');
        fermerLien(pair, true);
      }
    };
    if (com.micro) com.micro.getTracks().forEach((t) => pc.addTrack(t, com.micro));
    else pc.addTransceiver('audio', { direction: 'recvonly' });
    com.liens.set(pair, lien);
    return lien;
  }

  /** Micro ouvert une seule fois par communication, partagé entre les liaisons. */
  function pretMicro() {
    if (!com.microPret) {
      const c = com;
      c.microPret = ouvrirMicro().then((m) => {
        if (com !== c) { if (m) m.getTracks().forEach((t) => t.stop()); return; }
        c.micro = m;
        if (!m) c.sansMicro = true;
      });
    }
    return com.microPret;
  }

  async function lienPour(pair) {
    if (!com) return null;
    await pretMicro();
    if (!com) return null;
    return com.liens.get(pair) || creerLien(pair);
  }

  /** On prend l'initiative de la liaison avec `pair` (offre SDP). */
  async function offrir(pair) {
    const l = await lienPour(pair);
    if (!l) return;
    const offre = await l.pc.createOffer();
    await l.pc.setLocalDescription(offre);
    api.interphone(pair, { type: 'sdp', sdp: l.pc.localDescription.toJSON() });
  }

  async function viderIce(pair) {
    const l = com && com.liens.get(pair);
    const file = com && com.ice.get(pair);
    if (!l || !l.pc.remoteDescription || !file) return;
    for (const c of file.splice(0)) {
      try { await l.pc.addIceCandidate(new RTCIceCandidate(c)); } catch { /* candidat périmé */ }
    }
  }

  function fermerAudio(l) {
    if (l.audio) { try { l.audio.source.disconnect(); } catch { /* déjà débranché */ } l.audio.element.srcObject = null; }
    l.pc.close();
  }

  /** Un participant quitte (ou on le quitte) : si plus personne, la communication s'arrête. */
  function fermerLien(pair, prevenir) {
    if (!com) return;
    const l = com.liens.get(pair);
    if (prevenir) api.interphone(pair, { type: 'raccroche' });
    if (l) { fermerAudio(l); com.liens.delete(pair); }
    com.attendus.delete(pair);
    com.ice.delete(pair);
    if (com.phase === 'en_ligne' && com.liens.size === 0 && !com.ajout) { terminer(false); return; }
    if (com.pair === pair && com.liens.size) com.pair = com.liens.keys().next().value;
    majBandeau();
  }

  const nouvelleCom = (pair, role, phase, urgent, attendus = []) => ({
    pair, role, phase, urgent: !!urgent, ice: new Map(), liens: new Map(), attendus: new Set(attendus), ajout: null,
  });

  // ---- Déroulé d'un appel -----------------------------------------------------------------

  function appeler(cible, urgent = false) {
    if (com) return;
    proposerRappel = null;
    com = nouvelleCom(cible, 'appelant', 'sonne', urgent);
    api.interphone(cible, { type: 'sonner', urgent: !!urgent });
    jouerTonalite('retour');
    com.minuteur = setTimeout(() => {
      info(`Interphone : ${nomDe(cible)} ne répond pas.`);
      terminer(true);
      offrirRappel(cible, `${nomCourt(cible)} ne répond pas.`);
    }, SONNERIE_MAX_MS);
    panneau.hidden = true;
    majBandeau();
  }

  /** Conférence : on fait sonner un troisième poste. */
  function ajouter(cible) {
    if (!peutAjouter() || com.liens.has(cible)) return;
    com.ajout = { pair: cible };
    api.interphone(cible, { type: 'sonner', urgent: com.urgent, conference: membres() });
    com.ajout.minuteur = setTimeout(() => {
      if (!com || !com.ajout || com.ajout.pair !== cible) return;
      api.interphone(cible, { type: 'raccroche' });
      info(`Interphone : ${nomDe(cible)} ne répond pas.`);
      com.ajout = null;
      majBandeau();
    }, SONNERIE_MAX_MS);
    modePanneau = 'appeler';
    panneau.hidden = true;
    majBandeau();
  }

  function annulerAjout(prevenir) {
    if (!com || !com.ajout) return;
    clearTimeout(com.ajout.minuteur);
    if (prevenir) api.interphone(com.ajout.pair, { type: 'raccroche' });
    com.ajout = null;
    if (com.phase === 'en_ligne' && com.liens.size === 0) { terminer(false); return; }
    majBandeau();
  }

  async function decrocher() {
    if (!com || com.role !== 'appele' || com.phase !== 'sonne') return;
    clearTimeout(com.minuteur);
    arreterTonalite();
    clic();
    com.phase = 'en_ligne';
    majBandeau();
    await pretMicro();
    if (com) api.interphone(com.pair, { type: 'decroche' });
    majBandeau();
  }

  /** Appel qui sonne chez nous : on le met en attente (la sonnerie s'arrête). */
  function mettreEnAttente() {
    if (!com || com.role !== 'appele' || com.phase !== 'sonne' || com.attendus.size) return;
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
    com = nouvelleCom(pair, 'appele', 'en_ligne', urgent);
    clic();
    majBandeau();
    await pretMicro();
    if (com) api.interphone(com.pair, { type: 'decroche' });
    majBandeau();
  }

  function terminer(prevenir) {
    if (!com) return;
    const c = com;
    com = null;
    if (prevenir) {
      const a = new Set([c.pair, ...c.liens.keys()]);
      for (const p of a) api.interphone(p, { type: 'raccroche' });
    }
    if (c.ajout) { clearTimeout(c.ajout.minuteur); api.interphone(c.ajout.pair, { type: 'raccroche' }); }
    clearTimeout(c.minuteur);
    arreterTonalite();
    if (c.phase === 'en_ligne') clic();
    if (c.micro) c.micro.getTracks().forEach((t) => t.stop());
    for (const l of c.liens.values()) fermerAudio(l);
    majBandeau();
    majPanneau();
  }

  function envoyerRappel(pair, motif) {
    api.dispatch({ type: 'DEMANDE_RAPPEL', a: pair, motif });
    proposerRappel = null;
    majBandeau();
  }

  /** Le message vient-il d'un poste qui participe (ou va participer) à notre communication ? */
  const concerne = (de) => !!com && (com.pair === de || com.liens.has(de) || com.attendus.has(de) || (com.ajout && com.ajout.pair === de));

  async function recevoir(de, d) {
    if (!d || typeof d.type !== 'string') return;
    // L'appelant qu'on avait mis en attente a raccroché.
    if (d.type === 'raccroche' && attente.some((a) => a.pair === de)) {
      retirerAttente(de, false);
      info(`Interphone : ${nomDe(de)} a raccroché pendant l'attente.`);
      return;
    }
    if (d.type === 'sonner') {
      if (attente.some((a) => a.pair === de) || concerne(de)) return;
      const conference = Array.isArray(d.conference) ? d.conference.filter((id) => typeof id === 'string' && id !== moi) : [];
      // Déjà en ligne : le nouvel appel part en attente (pas de sonnerie). Une invitation
      // en conférence, elle, est déclinée : le poste est occupé.
      if (com) {
        if (!conference.length && (com.phase === 'en_ligne' || com.role === 'appele')) {
          ajouterAttente(de, d.urgent);
          if (d.urgent) { bipUrgent(); info(`Interphone : APPEL URGENT de ${nomDe(de)}, en attente. Reprenez-le dès que possible.`); } else info(`Interphone : ${nomDe(de)} vous appelle, mis en attente.`);
        } else api.interphone(de, { type: 'occupe' });
        return;
      }
      proposerRappel = null;
      com = nouvelleCom(de, 'appele', 'sonne', d.urgent, conference);
      jouerTonalite(com.urgent ? 'urgence' : 'sonnerie');
      com.minuteur = setTimeout(() => terminer(false), SONNERIE_MAX_MS + 2000);
      majBandeau();
      return;
    }
    if (!concerne(de)) return;
    const ajoute = com.ajout && com.ajout.pair === de;
    switch (d.type) {
      case 'attente':
        // Le collègue nous a mis en attente : prédécroché, plus de délai de sonnerie court.
        if (com.role !== 'appelant' || com.phase !== 'sonne' || de !== com.pair) return;
        clearTimeout(com.minuteur);
        arreterTonalite();
        com.phase = 'attente';
        jouerPredecroche();
        com.minuteur = setTimeout(() => { info(`Interphone : ${nomDe(de)} ne vous a pas repris.`); terminer(true); }, ATTENTE_MAX_MS + 5000);
        majBandeau();
        break;
      case 'decroche': {
        if (ajoute) {
          // Le troisième poste a décroché : on se relie à lui, et on présente les autres.
          clearTimeout(com.ajout.minuteur);
          const autres = membres();
          com.ajout = null;
          clic();
          majBandeau();
          await offrir(de);
          for (const m of autres) api.interphone(m, { type: 'conf-ajout', pair: de });
          majBandeau();
          return;
        }
        if (com.role !== 'appelant' || com.phase === 'en_ligne' || de !== com.pair) return;
        clearTimeout(com.minuteur);
        arreterTonalite();
        clic();
        com.phase = 'en_ligne';
        majBandeau();
        await offrir(de);
        majBandeau();
        break;
      }
      case 'conf-ajout':
        // Un participant a fait entrer un nouveau poste : on se relie à lui.
        if (!enLigne() || !com.liens.has(de) || typeof d.pair !== 'string' || d.pair === moi || com.liens.has(d.pair)) return;
        if (com.liens.size >= MAX_CONFERENCE - 1) return;
        com.attendus.add(d.pair);
        await offrir(d.pair);
        majBandeau();
        break;
      case 'sdp': {
        if (!d.sdp || (d.sdp.type === 'offer' && com.phase !== 'en_ligne')) return;
        const l = d.sdp.type === 'offer' ? await lienPour(de) : com.liens.get(de);
        if (!l || !com) return;
        await l.pc.setRemoteDescription(new RTCSessionDescription(d.sdp));
        if (d.sdp.type === 'offer' && com) {
          const reponse = await l.pc.createAnswer();
          await l.pc.setLocalDescription(reponse);
          api.interphone(de, { type: 'sdp', sdp: l.pc.localDescription.toJSON() });
        }
        await viderIce(de);
        majBandeau();
        break;
      }
      case 'ice':
        if (!com.ice.has(de)) com.ice.set(de, []);
        com.ice.get(de).push(d.candidat);
        await viderIce(de);
        break;
      case 'refus':
        info(`Interphone : ${nomDe(de)} ne peut pas répondre pour l'instant.`);
        if (ajoute) { annulerAjout(false); offrirRappelPlusTard(de); } else { terminer(false); offrirRappel(de, `${nomCourt(de)} ne peut pas répondre pour l'instant.`); }
        break;
      case 'occupe':
        info(`Interphone : ${nomDe(de)} est déjà en ligne à l'interphone.`);
        if (ajoute) { annulerAjout(false); offrirRappelPlusTard(de); } else { terminer(false); offrirRappel(de, `${nomCourt(de)} est déjà en ligne.`); }
        break;
      case 'raccroche':
        if (ajoute) { annulerAjout(false); break; }
        if (com.phase === 'sonne' && com.role === 'appele') info(`Interphone : appel manqué de ${nomDe(de)}.`);
        if (com.phase !== 'en_ligne' || (com.liens.size <= 1 && !com.attendus.size)) { terminer(false); break; }
        if (com.liens.has(de) && com.liens.size > 1) info(`Interphone : ${nomDe(de)} a quitté la conférence.`);
        fermerLien(de, false);
        break;
      default:
    }
  }

  /** En conférence, le refus du 3e poste ne coupe rien : on retient juste de proposer un rappel. */
  function offrirRappelPlusTard(pair) { proposerRappel = { pair, raison: `${nomCourt(pair)} n'a pas pu rejoindre la conférence.` }; majBandeau(); }

  // ---- Événements -------------------------------------------------------------------------

  bouton.addEventListener('click', () => {
    panneau.hidden = !panneau.hidden;
    modePanneau = 'appeler';
    if (!panneau.hidden) majPanneau();
  });
  const actions = (e) => {
    const b = e.target.closest('[data-ip]');
    if (!b || b.disabled) return;
    const a = b.dataset.ip;
    const motif = () => { const s = b.parentElement.closest('.interphone-rappel'); const sel = s && s.querySelector('[data-ip-motif]'); return sel ? sel.value : ''; };
    if (a === 'fermer') panneau.hidden = true;
    else if (a === 'appeler') appeler(b.dataset.cible);
    else if (a === 'appeler-urgent') appeler(b.dataset.cible, true);
    else if (a === 'ajouter') ajouter(b.dataset.cible);
    else if (a === 'panneau-ajout') { modePanneau = 'ajouter'; panneau.hidden = false; majPanneau(); }
    else if (a === 'annuler-ajout') annulerAjout(true);
    else if (a === 'decrocher') decrocher();
    else if (a === 'refuser') { if (com) api.interphone(com.pair, { type: 'refus' }); terminer(false); }
    else if (a === 'attente') mettreEnAttente();
    else if (a === 'reprendre') reprendre(b.dataset.cible);
    else if (a === 'rejeter') retirerAttente(b.dataset.cible, true);
    else if (a === 'raccrocher') terminer(true);
    else if (a === 'rappel-raccrocher') { const p = com && com.pair; terminer(true); if (p) offrirRappel(p, ''); }
    else if (a === 'proposer-rappel') { panneau.hidden = true; offrirRappel(b.dataset.cible, ''); }
    else if (a === 'envoyer-rappel') envoyerRappel(b.dataset.cible, motif());
    else if (a === 'fermer-rappel') { proposerRappel = null; majBandeau(); }
    else if (a === 'annoncer') {
      const champ = panneau.querySelector('[data-ip-texte-annonce]');
      const texte = champ && champ.value.trim();
      if (!texte) { if (champ) champ.focus(); return; }
      api.dispatch({ type: 'ANNONCE_SALLE', texte });
      champ.value = '';
    }
  };
  panneau.addEventListener('click', actions);
  bandeau.addEventListener('click', actions);
  // Suivi de lecture de l'annonce : mis à jour dès qu'on quitte le champ de saisie.
  panneau.addEventListener('focusout', (e) => {
    if (e.target.matches('[data-ip-texte-annonce]')) setTimeout(() => { if (!panneau.hidden) majPanneau(); }, 0);
  });
  panneau.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-ip-texte-annonce]')) {
      e.preventDefault();
      panneau.querySelector('[data-ip="annoncer"]').click();
    }
  });

  api.onInterphone((de, d) => { recevoir(de, d).catch(() => terminer(true)); });

  const majEtat = (e) => {
    etatJeu = e;
    if (!e) return;
    bouton.hidden = collegues().length === 0 && !com;
    // Le panneau n'est pas refait pendant qu'on tape une annonce.
    const saisie = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-ip-texte-annonce]');
    if (!panneau.hidden && !saisie) majPanneau();
    if (com) {
      const parti = (id) => !(e.operateurs[id] && e.operateurs[id].connecte);
      if (com.ajout && parti(com.ajout.pair)) annulerAjout(false);
      if (com && com.phase !== 'en_ligne' && parti(com.pair)) {
        info('Interphone : votre correspondant s\'est déconnecté.');
        terminer(false);
      }
      for (const id of com ? [...com.liens.keys()] : []) {
        if (com && parti(id)) { info(`Interphone : ${nomDe(id)} s'est déconnecté.`); fermerLien(id, false); }
      }
    }
    // Un collègue en attente s'est déconnecté.
    for (const a of attente.slice()) if (!(e.operateurs[a.pair] && e.operateurs[a.pair].connecte)) retirerAttente(a.pair, false);
    if (proposerRappel && !e.operateurs[proposerRappel.pair]) proposerRappel = null;
    if (com || attente.length || proposerRappel) majBandeau();
  };
  api.onEtat((e) => majEtat(e));
  api.getEtat().then(majEtat).catch(() => {});
  window.addEventListener('beforeunload', () => { terminer(true); attente.slice().forEach((a) => retirerAttente(a.pair, true)); });

  /** Octets audio reçus, toutes liaisons confondues (diagnostic). */
  async function octetsRecus() {
    if (!com) return 0;
    let n = 0;
    for (const l of com.liens.values()) {
      (await l.pc.getStats()).forEach((r) => { if (r.type === 'inbound-rtp' && r.kind === 'audio') n += r.bytesReceived || 0; });
    }
    return n;
  }

  window.INTERPHONE = {
    appeler, decrocher, raccrocher: () => terminer(true), octetsRecus, mettreEnAttente, reprendre, ajouter,
    attente: () => attente.map((a) => ({ pair: a.pair, urgent: a.urgent })),
    etat: () => com && {
      pair: com.pair, role: com.role, phase: com.phase, urgent: !!com.urgent, sansMicro: !!com.sansMicro,
      membres: membres(), ajout: com.ajout ? com.ajout.pair : null,
      connexions: Object.fromEntries([...com.liens].map(([p, l]) => [p, l.pc.connectionState])),
    },
  };
})();
