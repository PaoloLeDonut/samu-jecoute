// Poste de prise d'appel : raccourcis clavier, transmission ARM → MR,
// voix des appelants (synthèse vocale), ambiance sonore de la salle,
// question libre (tapée ou dictée).
/* global window, document, REF, REGLAGES, etat, appelEnCours, envoyer, ui, $, estMR,
   STATUTS_ENGAGEABLES, delaiArriveeMs, AudioContext */

// ---- Raccourcis clavier --------------------------------------------------------
//
// F1 à F4 : priorité P0 à P3 du dossier en cours.
// F5 : engage le VSAV le plus proche, ou l'ASSU de garde si elle arrive plus
// vite et que l'intervention a lieu dans une maison particulière ou que le
// dossier est en P0 (urgence vitale : le premier arrivé, quel que soit le lieu).

// Message du poste (raccourcis, question libre) : affiché quelques secondes
// dans la barre d'état, par-dessus le message habituel.
let messageLocal = null;
function messagePoste(texte) {
  messageLocal = { texte, a: Date.now(), jusquA: Date.now() + 5000 };
  afficherMessageLocal();
}
function afficherMessageLocal() {
  // Un message plus récent du moteur (transmission évaluée…) passe devant.
  const op = etat && etat.operateurs[window.samu.operateurId];
  if (messageLocal && op && op.message && op.message.a > messageLocal.a) messageLocal = null;
  if (!messageLocal || Date.now() > messageLocal.jusquA) { messageLocal = null; return; }
  ui.etatMessage.textContent = messageLocal.texte;
  ui.etatMessage.classList.add('alerte');
}

function dossierEnCours() {
  const appel = appelEnCours();
  return appel && etat ? etat.dossiers.find((d) => d.id === appel.dossierId) : null;
}

function engagerPlusProche() {
  const dossier = dossierEnCours();
  if (!dossier) return messagePoste('F5 : aucun appel en cours.');
  const lieu = dossier.localisation;
  if (!lieu) return messagePoste('F5 : localisez d\'abord l\'intervention (adresse ou commune).');
  const now = Date.now();
  const plusProche = (type) => etat.vehicules
    .filter((v) => v.type === type && STATUTS_ENGAGEABLES.includes(v.statut))
    .map((v) => ({ v, delai: delaiArriveeMs(v, lieu, now) }))
    .sort((a, b) => a.delai - b.delai)[0];
  const vsav = plusProche('VSAV');
  const assu = plusProche('ASSU');
  const maison = /^Maison particuli/i.test((dossier.circonstances && dossier.circonstances.typeLieu) || '');
  const p0 = dossier.regulation && dossier.regulation.priorite === 'P0';
  const choix = (maison || p0) && assu && (!vsav || assu.delai < vsav.delai) ? assu : vsav;
  if (!choix) return messagePoste('F5 : aucun VSAV ni ASSU disponible.');
  envoyer({ type: 'ENGAGER_MOYEN', vehiculeId: choix.v.id, dossierId: dossier.id });
  const pourquoi = choix !== assu ? '' : maison ? ' — ASSU plus proche pour une maison particulière' : ' — ASSU plus proche, P0 : premier arrivé';
  return messagePoste(`F5 : ${choix.v.nom} engagé (arrivée dans ${Math.round(choix.delai / 60000)} min)${pourquoi}.`);
}

document.addEventListener('keydown', (e) => {
  const prio = { F1: 'P0', F2: 'P1', F3: 'P2', F4: 'P3' }[e.key];
  if (prio) {
    e.preventDefault();
    const dossier = dossierEnCours();
    if (!dossier) return messagePoste(`${e.key} : aucun appel en cours.`);
    envoyer({ type: 'MAJ_DOSSIER', dossierId: dossier.id, champ: 'regulation.priorite', valeur: prio });
    return messagePoste(`Priorité ${prio} (${e.key}).`);
  }
  if (e.key === 'F5') {
    e.preventDefault();
    if (!estMR(etat) || dossierEnCours()) engagerPlusProche();
  }
  return undefined;
});

// ---- Transmission ARM → MR ----------------------------------------------------------

const modale = document.createElement('div');
modale.className = 'modale-fond';
modale.hidden = true;
modale.innerHTML = `<div class="modale fenetre-xp">
  <div class="titre-modale">Transmission au médecin régulateur</div>
  <div class="corps-modale">
    <p>Rédigez le résumé que vous donnez oralement au médecin régulateur avant de lui passer l'appel.</p>
    <textarea id="texte-transmission" data-saisie-libre rows="6" placeholder="Ex. : Homme de 65 ans à Lunel, douleur thoracique depuis 30 min, conscient, respire, antécédent d'infarctus, a pris sa trinitrine…"></textarea>
    <p class="aide-modale">Éléments attendus : âge et sexe, plainte principale, conscience, respiration, lieu, terrain (antécédents, traitements), ce qui a été fait.</p>
  </div>
  <div class="boutons-modale">
    <button type="button" class="btn btn-bleu" data-modale="transferer">Transférer au MR</button>
    <button type="button" class="btn" data-modale="annuler">Annuler</button>
  </div>
</div>`;
document.body.appendChild(modale);

function ouvrirTransmission() {
  if (!appelEnCours()) return;
  modale.hidden = false;
  const t = $('texte-transmission');
  t.value = '';
  setTimeout(() => t.focus(), 0);
}

modale.addEventListener('click', (e) => {
  const b = e.target.closest('[data-modale]');
  if (!b) return;
  if (b.dataset.modale === 'transferer') {
    const texte = $('texte-transmission').value.trim();
    if (!texte) {
      $('texte-transmission').classList.add('erreur');
      setTimeout(() => $('texte-transmission').classList.remove('erreur'), 800);
      return;
    }
    envoyer({ type: 'TRANSFERER_RM', transmission: texte });
  }
  modale.hidden = true;
});
modale.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') modale.hidden = true;
  if (e.key === 'Enter' && e.ctrlKey) modale.querySelector('[data-modale="transferer"]').click();
});

// ---- Voix des appelants (synthèse vocale du navigateur, hors ligne) -----------------------

let voixFr = [];
// Voix de meilleure qualité d'abord (voix « naturelles » ou neuronales si
// Windows en a), puis le français de France avant les autres accents.
const qualiteVoix = (v) => (/natural|naturel|neural|online|premium|enhanced|wavenet/i.test(v.name) ? 4 : 0)
  + (/^fr[-_]FR/i.test(v.lang) ? 2 : 0) + (v.localService === false ? 0 : 0.5);
function chargerVoix() {
  try {
    voixFr = window.speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang))
      .sort((a, b) => qualiteVoix(b) - qualiteVoix(a));
  } catch {
    voixFr = [];
  }
}
if (window.speechSynthesis) {
  chargerVoix();
  window.speechSynthesis.addEventListener('voiceschanged', chargerVoix);
}

/** Voix « féminine » ou « masculine » d'après le nom de la voix système. */
const FEMININES = /female|femme|hortense|julie|amelie|amélie|audrey|aurelie|aurélie|marie|celine|céline|virginie|denise|elise|élise|eloise|éloïse|lea|léa|sylvie|claire|chantal|caroline|vivienne|brigitte|josephine|joséphine|coralie|jacqueline|yvette|charline|ariane|sylvie|manon|alice|juliette|amandine|helene|hélène|caroline|ines|inès/i;
const MASCULINES = /\bmale|homme|paul|thomas|nicolas|henri|claude|guillaume|antoine|daniel|jerome|jérôme|remy|rémy|alain|mathieu|gerard|gérard|olivier|sebastien|sébastien|bernard|fabrice|gerard|jean|alain|maxime|yves|eloi|antoine|lucien|frederic|frédéric|louis|jacques/i;
const sexeVoix = (v) => (/female|femme/i.test(v.name) || (FEMININES.test(v.name) && !/\bmale\b/i.test(v.name)) ? 'F'
  : MASCULINES.test(v.name) ? 'H' : null);

/** Petit hachage stable : même appel → même voix, même timbre. */
function hachage(cle) {
  let h = 7;
  for (const c of String(cle)) h = (h * 31 + c.charCodeAt(0)) % 100003;
  return h;
}

/** Voix du bon sexe si possible (la meilleure qualité d'abord), et si elle colle au sexe voulu. */
function choisirVoix(sexe, cle) {
  if (!voixFr.length) return { voix: null, colle: false };
  const meme = voixFr.filter((v) => sexeVoix(v) === sexe);
  const liste = meme.length ? meme : voixFr;
  // Les meilleures voix d'abord : on varie seulement entre voix de même qualité.
  const top = liste.filter((v) => qualiteVoix(v) >= qualiteVoix(liste[0]) - 1);
  return { voix: top[hachage(cle) % top.length], colle: meme.length > 0 || sexeVoix(liste[0]) === null };
}

/** Texte prononcé : sans didascalies (« (le téléphone tombe) ») ni grésillements. */
function textePrononce(t) {
  return String(t)
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\*[^*]*\*/g, ' ')
    .replace(/crr…/gi, ' ')
    .replace(/«|»|"/g, ' ')
    .replace(/\bSAMU\b/g, 'Samu').replace(/\bSMUR\b/g, 'Smur').replace(/\bSOS\b/g, 'S O S')
    .replace(/(\d+) ?h ?(\d\d)\b/g, '$1 heures $2').replace(/(\d+) ?h\b/g, '$1 heures')
    .replace(/…/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Découpe en phrases : une pause naturelle entre chaque, et un ton propre à chacune. */
const decouperPhrases = (t) => (String(t).match(/[^.!?]+[.!?]*/g) || [t]).map((x) => x.trim()).filter((x) => /[a-zà-ÿ0-9]/i.test(x));

let dernierParle = { appel: null, n: 0 };

/** Timbre de l'appelant : voix, hauteur et débit, stables pour tout l'appel. */
function timbre(appel, ligne) {
  const voix = appel.voix || { sexe: 'H', age: 'adulte' };
  const cle = `${appel.id}|${ligne.nom || appel.interlocuteur || ''}`;
  const sexeVoulu = voix.age === 'enfant' ? 'F' : voix.sexe;
  const { voix: v, colle } = choisirVoix(sexeVoulu, cle);
  const h = hachage(cle);
  // Une voix du bon sexe garde sa hauteur naturelle (± un peu, pour que deux
  // appelants ne se ressemblent pas) : la déformer la rend métallique.
  let pitch = 1 + ((h % 17) - 8) / 100;
  let rate = 1 + (((h >> 4) % 13) - 6) / 100;
  if (!colle) pitch += voix.sexe === 'F' ? 0.22 : -0.2;
  if (voix.age === 'enfant') pitch = 1.38 + (h % 9) / 100;
  if (voix.age === 'age') { pitch -= 0.08; rate -= 0.12; }
  if (appel.humeur === 'panique') { rate += 0.18; pitch += 0.06; } else if (appel.humeur === 'agace') rate += 0.08;
  else if (appel.humeur === 'calme') rate -= 0.04;
  return { v, pitch, rate, voix };
}

function parler(appel, ligne) {
  if (!window.speechSynthesis || !REGLAGES.voix || !(Number(REGLAGES.volumeVoix) > 0)) return;
  const texte = textePrononce(ligne.texte);
  if (!texte) return;
  try {
    const t = timbre(appel, ligne);
    let volume = Math.min(1, (Number(REGLAGES.volumeVoix) || 0) / 100);
    const chuchote = t.voix.chuchote || /chuchot/i.test(ligne.texte);
    if (chuchote) volume *= 0.35;
    for (const phrase of decouperPhrases(texte)) {
      const u = new window.SpeechSynthesisUtterance(phrase);
      u.lang = (t.v && t.v.lang) || 'fr-FR';
      if (t.v) u.voice = t.v;
      let { pitch, rate } = t;
      // Ton de la phrase : on presse et on monte quand ça crie, on ralentit quand ça hésite.
      if (ligne.urgent || /!/.test(phrase)) { rate += 0.12; pitch += 0.05; }
      if (/\?$/.test(phrase)) pitch += 0.03;
      if (/^(euh|ben|bah|heu)\b/i.test(phrase)) rate -= 0.08;
      if (chuchote) { rate = Math.min(rate, 0.92); pitch -= 0.1; }
      u.pitch = Math.max(0.5, Math.min(1.9, pitch));
      u.rate = Math.max(0.6, Math.min(1.6, rate));
      u.volume = volume;
      u.onend = () => { finParole = Date.now(); };
      window.speechSynthesis.speak(u);
    }
  } catch {
    // synthèse vocale indisponible
  }
}

/** Appelé après chaque rendu de la fenêtre : prononce les nouvelles répliques de l'appelant. */
function voixApresRendu(appel) {
  if (!appel) {
    if (dernierParle.appel && window.speechSynthesis) window.speechSynthesis.cancel();
    dernierParle = { appel: null, n: 0 };
    return;
  }
  if (dernierParle.appel !== appel.id) {
    // Nouvel appel : on ne relit pas l'historique, seulement la dernière réplique.
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    dernierParle = { appel: appel.id, n: Math.max(0, appel.dialogue.length - 1) };
  }
  const nouvelles = appel.dialogue.slice(dernierParle.n);
  dernierParle.n = appel.dialogue.length;
  for (const l of nouvelles) if (l.qui === 'APPELANT') parler(appel, l);
}

// ---- Ambiance de la salle de régulation ------------------------------------------------
//
// Fond sonore discret et ponctuel, synthétisé : téléphones qui sonnent au
// loin, pas dans la salle, conversations à voix basse, claviers des
// collègues qui tapent quelques postes plus loin. Pas de souffle
// continu : entre deux bruits, le silence.

let ambiance = null;

function volumeAmbiance() {
  return Math.max(0, Math.min(2, (Number(REGLAGES.volumeAmbiance) || 0) / 100));
}

function demarrerAmbiance() {
  if (ambiance || volumeAmbiance() <= 0) return;
  try {
    const ctx = new AudioContext();
    const maitre = ctx.createGain();
    maitre.gain.value = 0.25 * volumeAmbiance();
    maitre.connect(ctx.destination);
    // Tampon de bruit (jamais joué en boucle) : matière des pas et des voix.
    const tampon = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = tampon.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ambiance = { ctx, maitre, minuteries: [] };
    const plusTard = (fn, min, max) => {
      const id = setTimeout(() => { fn(); plusTard(fn, min, max); }, min + Math.random() * (max - min));
      ambiance.minuteries.push(id);
    };
    plusTard(() => sonnerieLointaine(ctx, maitre), 15000, 45000);
    plusTard(() => pasDansLaSalle(ctx, maitre, tampon), 20000, 60000);
    plusTard(() => voixLointaines(ctx, maitre, tampon), 25000, 70000);
    plusTard(() => clavierLointain(ctx, maitre, tampon), 6000, 20000);
  } catch {
    ambiance = null;
  }
}

function arreterAmbiance() {
  if (!ambiance) return;
  ambiance.minuteries.forEach(clearTimeout);
  try { ambiance.ctx.close(); } catch { /* déjà fermé */ }
  ambiance = null;
}

function sonnerieLointaine(ctx, sortie) {
  const t = ctx.currentTime;
  const f = 700 + Math.random() * 300;
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 2; i++) {
      const debut = t + r * 1.6 + i * 0.32;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, debut);
      g.gain.exponentialRampToValueAtTime(0.05, debut + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, debut + 0.28);
      osc.connect(g).connect(sortie);
      osc.start(debut);
      osc.stop(debut + 0.3);
    }
  }
}

/** Quelqu'un traverse la salle : 4 à 9 pas feutrés, de plus en plus proches puis lointains. */
function pasDansLaSalle(ctx, sortie, tampon) {
  const t0 = ctx.currentTime;
  const n = 4 + Math.floor(Math.random() * 6);
  const cadence = 0.48 + Math.random() * 0.12;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * cadence + Math.random() * 0.04;
    const src = ctx.createBufferSource();
    src.buffer = tampon;
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 260 + Math.random() * 120;
    const g = ctx.createGain();
    const fort = 0.35 * Math.sin(Math.PI * (i + 0.5) / n) + 0.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(fort, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    src.connect(filtre).connect(g).connect(sortie);
    src.start(t, Math.random() * 2.5);
    src.stop(t + 0.13);
  }
}

/** Deux collègues qui se parlent à voix basse, au loin (inintelligible). */
function voixLointaines(ctx, sortie, tampon) {
  let t = ctx.currentTime;
  const repliques = 2 + Math.floor(Math.random() * 3);
  for (let r = 0; r < repliques; r++) {
    // Une voix plus grave, une plus aiguë : formant principal différent.
    const formant = r % 2 ? 520 + Math.random() * 80 : 380 + Math.random() * 60;
    const duree = 0.9 + Math.random() * 1.6;
    const src = ctx.createBufferSource();
    src.buffer = tampon;
    const bande = ctx.createBiquadFilter();
    bande.type = 'bandpass';
    bande.frequency.value = formant;
    bande.Q.value = 3;
    const passeBas = ctx.createBiquadFilter();
    passeBas.type = 'lowpass';
    passeBas.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    // Syllabes : enveloppe hachée, très basse.
    for (let x = t + 0.05; x < t + duree; x += 0.11 + Math.random() * 0.09) {
      g.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.12, x);
      g.gain.linearRampToValueAtTime(0.01, x + 0.06);
    }
    g.gain.linearRampToValueAtTime(0.0001, t + duree + 0.05);
    src.connect(bande).connect(passeBas).connect(g).connect(sortie);
    src.start(t, Math.random() * 1.2);
    src.stop(t + duree + 0.1);
    t += duree + 0.3 + Math.random() * 0.8;
  }
}

/**
 * Un collègue tape au clavier, quelques postes plus loin : rafales de
 * frappes irrégulières (mots, espaces, parfois Entrée), étouffées par la
 * distance.
 */
function clavierLointain(ctx, sortie, tampon) {
  let t = ctx.currentTime + 0.05;
  const fin = t + 2.5 + Math.random() * 6;
  // Chaque collègue a son clavier et sa place dans la salle (plus ou moins loin).
  const timbre = 1800 + Math.random() * 1600;
  const loin = 0.35 + Math.random() * 0.5;
  const touche = (quand, freq, fort, duree) => {
    const src = ctx.createBufferSource();
    src.buffer = tampon;
    const bande = ctx.createBiquadFilter();
    bande.type = 'bandpass';
    bande.frequency.value = freq;
    bande.Q.value = 2.5;
    const distance = ctx.createBiquadFilter();
    distance.type = 'lowpass';
    distance.frequency.value = 2600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, quand);
    g.gain.exponentialRampToValueAtTime(fort * loin, quand + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, quand + duree);
    src.connect(bande).connect(distance).connect(g).connect(sortie);
    src.start(quand, Math.random() * 2.8);
    src.stop(quand + duree + 0.02);
  };
  while (t < fin) {
    const lettres = 2 + Math.floor(Math.random() * 7);
    for (let i = 0; i < lettres && t < fin; i++) {
      touche(t, timbre * (0.85 + Math.random() * 0.3), 0.1 + Math.random() * 0.08, 0.035);
      t += 0.07 + Math.random() * 0.11;
    }
    const r = Math.random();
    if (r < 0.12) {
      // Entrée : frappe plus appuyée, puis on relit l'écran.
      touche(t, timbre * 0.6, 0.2, 0.06);
      t += 0.6 + Math.random() * 1.4;
    } else {
      // Barre d'espace : plus sourde.
      touche(t, timbre * 0.45, 0.14, 0.05);
      t += r < 0.3 ? 0.4 + Math.random() * 0.8 : 0.1 + Math.random() * 0.12;
    }
  }
}

function majAmbiance() {
  const v = volumeAmbiance();
  if (v <= 0) return arreterAmbiance();
  if (!ambiance) return demarrerAmbiance();
  ambiance.maitre.gain.value = 0.25 * v;
  if (ambiance.ctx.state === 'suspended') ambiance.ctx.resume().catch(() => {});
  return undefined;
}

// L'audio ne démarre qu'après une action de l'utilisateur (politique du navigateur).
document.addEventListener('pointerdown', majAmbiance);
window.addEventListener('storage', (e) => { if (e.key === 'regul15.reglages') setTimeout(majAmbiance, 0); });
setInterval(majAmbiance, 3000);

// ---- Question libre (dictée) ------------------------------------------------------------

/** Questions possibles pour cet appel : catalogue et « situation précise ». */
const questionsPossibles = (appel) => [...REF.catalog.QUESTIONS, ...((appel && appel.precisions) || [])];

/** Question du catalogue (ou de « situation précise ») la plus proche d'une phrase dite. */
function questionProche(phrase, appel) {
  const r = RECONNAISSANCE.questionProche(phrase, questionsPossibles(appel), REF.catalog.QUESTIONS_VOUS || {});
  return r ? r.q : null;
}

// Bouton de dictée dans le bandeau « Interrogatoire » : un clic allume le micro,
// qui reste à l'écoute de toutes les questions jusqu'au clic suivant ou à la
// fin de l'appel.
const boutonDicter = document.createElement('button');
boutonDicter.type = 'button';
boutonDicter.id = 'dicter';
boutonDicter.className = 'btn btn-petit btn-dicter';
document.querySelector('.zone-questions > h2').appendChild(boutonDicter);

const ERREURS_DICTEE = {
  systeme: 'Dictée vocale indisponible : elle utilise la reconnaissance vocale de Windows. Choisissez la question dans la liste.',
  francais: 'Dictée : la reconnaissance vocale française n\'est pas installée sur Windows (Paramètres › Heure et langue › Langue › Français › Options › Reconnaissance vocale).',
  micro: 'Dictée : aucun micro détecté. Branchez un micro (ou un casque).',
};

// Écoute : null (micro coupé), sinon { appel, pret, precisions }.
let dictee = null;
const precisionsDictee = (appel) => ((appel && appel.precisions) || []).map((p) => ({ label: p.label, texte: p.texte }));
const clePrecisions = (appel) => ((appel && appel.precisions) || []).map((p) => p.id).join('|');

function majBoutonDicter() {
  const b = $('dicter');
  b.classList.toggle('ecoute', Boolean(dictee));
  b.textContent = dictee ? (dictee.pret ? '🎤 À l\'écoute' : '🎤 Micro…') : '🎤 Dicter';
  b.title = dictee
    ? 'Micro allumé : posez vos questions à voix haute, il reste à l\'écoute jusqu\'à la fin de l\'appel. Cliquez pour couper.'
    : 'Allumer le micro pour poser les questions à voix haute (reconnaissance vocale de Windows, hors ligne). Il reste allumé jusqu\'à la fin de l\'appel.';
}

function demarrerDictee() {
  const appel = appelEnCours();
  if (!appel) return messagePoste('Aucun appel en cours.');
  if (!window.samu.dicteeDemarrer) return messagePoste(ERREURS_DICTEE.systeme);
  dictee = { appel: appel.id, pret: false, precisions: clePrecisions(appel) };
  majBoutonDicter();
  messagePoste('🎤 Préparation du micro…');
  const micro = REGLAGES.micro && window.samu.dicteeAudio ? REGLAGES.micro : '';
  window.samu.dicteeDemarrer(precisionsDictee(appel), { flux: Boolean(micro) });
  if (micro) demarrerCapture(micro, dictee);
  return undefined;
}

// ---- Micro choisi dans les réglages ----------------------------------------------------
//
// La reconnaissance de Windows n'écoute que le micro par défaut du système.
// Quand un autre micro est choisi, la fenêtre le capte elle-même et envoie
// son son (16 kHz, mono, 16 bits) à la reconnaissance.

let capture = null;

async function demarrerCapture(deviceId, session) {
  arreterCapture();
  try {
    const flux = await navigator.mediaDevices.getUserMedia({
      audio: { deviceId: { exact: deviceId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    if (dictee !== session) { flux.getTracks().forEach((t) => t.stop()); return; }
    const ctx = new AudioContext({ sampleRate: 16000 });
    const source = ctx.createMediaStreamSource(flux);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    proc.onaudioprocess = (ev) => {
      const entree = ev.inputBuffer.getChannelData(0);
      const pcm = new Int16Array(entree.length);
      for (let i = 0; i < entree.length; i++) {
        const v = Math.max(-1, Math.min(1, entree[i]));
        pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
      }
      window.samu.dicteeAudio(pcm.buffer);
    };
    // Sortie muette : le processeur doit être relié pour tourner.
    const muet = ctx.createGain();
    muet.gain.value = 0;
    source.connect(proc);
    proc.connect(muet);
    muet.connect(ctx.destination);
    capture = { flux, ctx };
  } catch {
    if (dictee === session) arreterDictee('🎤 Le micro choisi dans les réglages est introuvable ou refusé. Choisissez-en un autre (ou « Micro par défaut »).');
  }
}

function arreterCapture() {
  if (!capture) return;
  capture.flux.getTracks().forEach((t) => t.stop());
  try { capture.ctx.close(); } catch { /* déjà fermé */ }
  capture = null;
}

function arreterDictee(message) {
  if (!dictee) return;
  dictee = null;
  arreterCapture();
  if (window.samu.dicteeArreter) window.samu.dicteeArreter();
  majBoutonDicter();
  if (message) messagePoste(message);
}

// La voix de l'appelant sort des haut-parleurs : ce que le micro entend
// pendant qu'il parle (et juste après) est son écho, pas une question.
let finParole = 0;
const appelantParle = () => (window.speechSynthesis && window.speechSynthesis.speaking) || Date.now() - finParole < 350;

/** Phrase entendue au micro : on pose la question la plus proche. */
function phraseEntendue(e) {
  const appel = appelEnCours();
  if (!appel || !dictee) return;
  // « Oui », « non » : réponse à ce que l'appelant vient de demander.
  const on = RECONNAISSANCE.ouiNon(e.texte);
  if (on && !appelantParle() && (e.grammaire === 'questions' || e.confiance >= 0.4)) {
    envoyer({ type: 'REPONDRE_APPELANT', reponse: on });
    messagePoste(`🎤 « ${e.texte} » → réponse ${on.toUpperCase()} à l'appelant`);
    return;
  }
  const r = RECONNAISSANCE.questionProche(e.alternatives || [e.texte], questionsPossibles(appel), REF.catalog.QUESTIONS_VOUS || {});
  // Dictée libre peu sûre et rien de proche : bruit ou phrase hors sujet.
  const sur = r && (e.grammaire === 'questions' ? e.confiance >= 0.25 || r.score >= 1.5 : r.score >= 0.45 || e.confiance >= 0.5);
  if (appelantParle() && !(r && r.score >= 1.5 && e.confiance >= 0.6)) return;
  if (!sur) {
    if (e.confiance >= 0.3 || e.grammaire === 'questions') messagePoste(`🎤 Pas compris : « ${e.texte} ». Reformulez ou choisissez dans la liste.`);
    return;
  }
  envoyer({ type: 'POSER_QUESTION', questionId: r.q.id });
  messagePoste(`🎤 « ${e.texte} » → ${r.q.label || r.q.texte}`);
}

if (window.samu.onDictee) {
  window.samu.onDictee((e) => {
    if (!dictee) return;
    if (e.etat === 'pret') {
      dictee.pret = true;
      majBoutonDicter();
      messagePoste('🎤 Micro allumé : posez vos questions à voix haute. Recliquez sur le micro pour le couper.');
    } else if (e.etat === 'fin') {
      dictee = null;
      arreterCapture();
      majBoutonDicter();
      messagePoste(e.erreur ? (ERREURS_DICTEE[e.erreur] || ERREURS_DICTEE.systeme) : 'Micro coupé.');
    } else if (e.texte) {
      phraseEntendue(e);
    }
  });
}

boutonDicter.addEventListener('click', () => (dictee ? arreterDictee('Micro coupé.') : demarrerDictee()));
majBoutonDicter();

// Boutons OUI / NON dans le bandeau « Dialogue » : répondre à ce que demande
// l'appelant (« Vous envoyez quelqu'un ? », « Je continue ? »).
const zoneOuiNon = document.createElement('span');
zoneOuiNon.className = 'oui-non';
zoneOuiNon.innerHTML = 'Répondre : <button type="button" class="btn btn-petit" data-oui-non="oui" title="Répondre OUI à l\'appelant">Oui</button>'
  + '<button type="button" class="btn btn-petit" data-oui-non="non" title="Répondre NON à l\'appelant">Non</button>';
document.querySelector('.zone-dialogue > h2').appendChild(zoneOuiNon);
zoneOuiNon.addEventListener('click', (e) => {
  const b = e.target.closest('[data-oui-non]');
  if (b && !b.disabled) envoyer({ type: 'REPONDRE_APPELANT', reponse: b.dataset.ouiNon });
});

/** L'appelant attend-il une réponse (sa dernière réplique est une question) ? */
function appelantDemande(appel) {
  if (!appel) return false;
  let i = appel.dialogue.length - 1;
  while (i >= 0 && appel.dialogue[i].qui === 'SYSTEME') i -= 1;
  const l = appel.dialogue[i];
  return Boolean(l && l.qui === 'APPELANT' && /\?/.test(l.texte) && appel.reponduA !== i);
}

function majOuiNon(appel) {
  const attend = appelantDemande(appel);
  zoneOuiNon.classList.toggle('attend', attend);
  for (const b of zoneOuiNon.querySelectorAll('button')) b.disabled = !appel;
  zoneOuiNon.title = attend ? 'L\'appelant vous pose une question : répondez oui ou non.' : '';
}

/** Après chaque rendu : coupe le micro en fin d'appel, suit les questions de la situation. */
function suivreDictee(appel) {
  $('dicter').disabled = !appel && !dictee;
  if (!dictee) return;
  if (!appel || appel.id !== dictee.appel) { arreterDictee('Fin de l\'appel : micro coupé.'); return; }
  const cle = clePrecisions(appel);
  if (cle !== dictee.precisions && window.samu.dicteePhrases) {
    dictee.precisions = cle;
    window.samu.dicteePhrases(precisionsDictee(appel));
  }
}

/** Appelé par la fenêtre après chaque rendu. */
// eslint-disable-next-line no-unused-vars
function apresRendu(appel) {
  voixApresRendu(appel);
  afficherMessageLocal();
  suivreDictee(appel);
  majOuiNon(appel);
  if (!appel) modale.hidden = true;
}

// eslint-disable-next-line no-unused-vars
const POSTE = { ouvrirTransmission, questionProche, textePrononce };
