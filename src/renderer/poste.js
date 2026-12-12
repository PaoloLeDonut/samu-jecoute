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
function chargerVoix() {
  try {
    voixFr = window.speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang));
  } catch {
    voixFr = [];
  }
}
if (window.speechSynthesis) {
  chargerVoix();
  window.speechSynthesis.addEventListener('voiceschanged', chargerVoix);
}

/** Voix « féminine » ou « masculine » d'après le nom de la voix système. */
const FEMININES = /female|femme|hortense|julie|amelie|amélie|audrey|aurelie|aurélie|marie|celine|céline|virginie|denise|elise|élise|lea|léa|sylvie|claire|chantal|caroline|eloise|eloïse|vivienne|brigitte|josephine/i;
const MASCULINES = /male|homme|paul|thomas|nicolas|henri|claude|guillaume|antoine|daniel|jerome|jérôme|remy|rémy|alain|mathieu|gerard|gérard|olivier|sebastien|sébastien|bernard/i;

function choisirVoix(sexe, cle) {
  if (!voixFr.length) return null;
  const feminines = voixFr.filter((v) => FEMININES.test(v.name) && !/\bmale\b/i.test(v.name.replace(/female/i, '')));
  const masculines = voixFr.filter((v) => MASCULINES.test(v.name) && !FEMININES.test(v.name));
  const liste = (sexe === 'F' ? feminines : masculines).length ? (sexe === 'F' ? feminines : masculines) : voixFr;
  // Même appel → même voix ; appels différents → voix différentes si possible.
  let h = 0;
  for (const c of String(cle)) h = (h * 31 + c.charCodeAt(0)) % 997;
  return liste[h % liste.length];
}

/** Texte prononcé : sans didascalies (« (le téléphone tombe) ») ni grésillements. */
function textePrononce(t) {
  return String(t)
    .replace(/\([^)]*\)/g, ' ')
    .replace(/crr…/gi, ' ')
    .replace(/…/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

let dernierParle = { appel: null, n: 0 };

function parler(appel, ligne) {
  if (!window.speechSynthesis || !REGLAGES.voix || !(Number(REGLAGES.volumeVoix) > 0)) return;
  const texte = textePrononce(ligne.texte);
  if (!texte) return;
  try {
    const u = new window.SpeechSynthesisUtterance(texte);
    const voix = appel.voix || { sexe: 'H', age: 'adulte' };
    u.lang = 'fr-FR';
    const v = choisirVoix(voix.sexe, `${appel.id}|${ligne.nom || ''}`);
    if (v) u.voice = v;
    let pitch = voix.sexe === 'F' ? 1.2 : 0.85;
    let rate = 1;
    if (voix.age === 'enfant') pitch = 1.75;
    if (voix.age === 'age') { pitch -= 0.15; rate = 0.85; }
    if (appel.humeur === 'panique' || ligne.urgent) rate = 1.3;
    else if (appel.humeur === 'agace') rate = 1.12;
    else if (appel.humeur === 'calme') rate = Math.min(rate, 0.95);
    let volume = Math.min(1, (Number(REGLAGES.volumeVoix) || 0) / 100);
    if (voix.chuchote || /chuchot/i.test(ligne.texte)) { volume *= 0.35; rate = 0.9; pitch = Math.max(0.5, pitch - 0.2); }
    u.pitch = Math.max(0, Math.min(2, pitch));
    u.rate = Math.max(0.5, Math.min(2, rate));
    u.volume = volume;
    window.speechSynthesis.speak(u);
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

// ---- Question libre (tapée ou dictée) ----------------------------------------------------

const MOTS_VIDES = new Set(('le la les un une des de du d l est ce c qu que qui il elle on vous votre vos t ce cette '
  + 'et ou a au aux en y se s ne n pas plus est-ce est-il est-elle-ce quoi comment quel quelle quels quelles '
  + 'il-y a-t-il t-il t-elle je j me m mon ma mes son sa ses').split(/\s+/));

const normaliserQuestion = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9 ]+/g, ' ');
const racine = (m) => m.replace(/(ement|ements|ation|ations|ait|aient|ez|er|es|e|s|x)$/, '').slice(0, 7);
const mots = (t) => normaliserQuestion(t).split(/\s+/).filter((m) => m.length > 1 && !MOTS_VIDES.has(m)).map(racine);

/** Question du catalogue (ou de « situation précise ») la plus proche d'une phrase libre. */
function questionProche(phrase, appel) {
  const cible = new Set(mots(phrase));
  if (!cible.size) return null;
  const candidates = [...REF.catalog.QUESTIONS, ...((appel && appel.precisions) || [])];
  let meilleure = null;
  for (const q of candidates) {
    const m = new Set([...mots(q.texte), ...mots(q.label)]);
    let commun = 0;
    for (const x of cible) if (m.has(x)) commun += 1;
    if (!commun) continue;
    const score = commun / Math.sqrt(cible.size * m.size) + commun * 0.05;
    if (!meilleure || score > meilleure.score) meilleure = { q, score };
  }
  return meilleure && meilleure.score >= 0.3 ? meilleure.q : null;
}

// Bouton de dictée dans le bandeau « Interrogatoire » (plus de zone de saisie).
const boutonDicter = document.createElement('button');
boutonDicter.type = 'button';
boutonDicter.id = 'dicter';
boutonDicter.className = 'btn btn-petit btn-dicter';
boutonDicter.textContent = '🎤 Dicter';
boutonDicter.title = 'Dicter une question au micro (reconnaissance vocale de Windows, hors ligne)';
document.querySelector('.zone-questions > h2').appendChild(boutonDicter);

/** Pose la question du catalogue la plus proche du texte dicté. */
function poserLibre(texte) {
  const appel = appelEnCours();
  if (!appel) return messagePoste('Aucun appel en cours.');
  const q = questionProche(texte, appel);
  if (!q) return messagePoste(`Question non reconnue : « ${texte} ». Redites-la ou choisissez dans la liste.`);
  envoyer({ type: 'POSER_QUESTION', questionId: q.id });
  return messagePoste(`Question reconnue : « ${q.texte} »`);
}

// Dictée : reconnaissance vocale de Windows, hors ligne (processus principal).
const ERREURS_DICTEE = {
  systeme: 'Dictée vocale indisponible : elle utilise la reconnaissance vocale de Windows. Tapez la question.',
  francais: 'Dictée : la reconnaissance vocale française n\'est pas installée sur Windows (Paramètres › Heure et langue › Langue › Français › Options › Reconnaissance vocale). Tapez la question.',
  micro: 'Dictée : aucun micro détecté. Branchez un micro (ou un casque), ou tapez la question.',
  rien: 'Dictée : je n\'ai rien compris. Recliquez sur 🎤 et parlez distinctement, ou tapez la question.',
};
let dicteeEnCours = false;
if (window.samu.onDictee) {
  window.samu.onDictee((e) => { if (e === 'pret' && dicteeEnCours) messagePoste('🎤 Parlez maintenant : posez votre question…'); });
}
$('dicter').addEventListener('click', async () => {
  if (!window.samu.dicter) return messagePoste(ERREURS_DICTEE.systeme);
  if (dicteeEnCours) { window.samu.annulerDictee(); return undefined; }
  dicteeEnCours = true;
  $('dicter').classList.add('ecoute');
  messagePoste('🎤 Préparation du micro…');
  const appel = appelEnCours();
  const precisions = ((appel && appel.precisions) || []).map((p) => ({ label: p.label, texte: p.texte }));
  let r;
  try { r = await window.samu.dicter(precisions); } catch { r = { erreur: 'systeme' }; }
  dicteeEnCours = false;
  $('dicter').classList.remove('ecoute');
  if (r && r.texte) {
    poserLibre(r.texte);
  } else if (r && r.erreur !== 'annule') {
    messagePoste(ERREURS_DICTEE[r.erreur] || ERREURS_DICTEE.systeme);
  } else {
    messagePoste('Dictée annulée.');
  }
  return undefined;
});

/** Appelé par la fenêtre après chaque rendu. */
// eslint-disable-next-line no-unused-vars
function apresRendu(appel) {
  voixApresRendu(appel);
  afficherMessageLocal();
  if (!dicteeEnCours) $('dicter').disabled = !appel;
  if (!appel) modale.hidden = true;
}

// eslint-disable-next-line no-unused-vars
const POSTE = { ouvrirTransmission, questionProche, textePrononce };
