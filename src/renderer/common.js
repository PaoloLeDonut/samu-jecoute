// Outils communs aux deux fenêtres : horloge, formatage, abonnement à l'état.
/* global BroadcastChannel, saisieProgiciel, window, document, HORAIRES, imprimerRecap */

// États de géolocalisation de l'appelant où une position est connue (AML, réseau ; 'bornage' et 'approx' : anciennes sauvegardes).
const GEOLOC_RECUE = ['precise', 'reseau', 'bornage', 'approx'];

const pad2 = (n) => String(n).padStart(2, '0');
// Heure de jeu = heure réelle + décalage choisi par l'hôte (début de nuit…).
let DECALAGE = 0;

function formatHeure(ms, avecSecondes = false) {
  const d = new Date(ms + DECALAGE);
  const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return avecSecondes ? `${hm}:${pad2(d.getSeconds())}` : hm;
}

function formatDate(ms) {
  const d = new Date(ms + DECALAGE);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatDuree(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${pad2(s % 60)}`;
}

function echapper(texte) {
  return String(texte ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const LIBELLES_STATUT_APPEL = {
  entrant: 'Appel entrant',
  prise_en_charge: 'Prise en charge',
  en_attente: 'Mis en attente',
  regulation: 'Attente RM',
  termine: 'Terminé',
};
/** Statut affiché d'un appel (un appel perdu : l'appelant a raccroché). */
const libelleStatutAppel = (a) => (a.perdu ? 'Raccroché' : LIBELLES_STATUT_APPEL[a.statut]);

const LIBELLES_TYPE_APPEL = { initial: 'Appel initial', rappel: 'Rappel', contre_appel: 'Contre-appel' };

const LIBELLES_STATUT_VEHICULE = {
  disponible: 'DISPO',
  hors_garde: 'HORS GARDE',
  indisponible: 'INDISPO',
  alerte: 'DÉCLENCHÉ',
  en_route: 'EN ROUTE',
  sur_place: 'SUR PLACE',
  bilan: 'BILAN — À ORIENTER',
  transport: 'TRANSPORT',
  hopital: 'À L\'HÔPITAL',
  retour: 'RETOUR BASE',
};
// Libellé du statut d'un moyen (équipage bloqué faute de brancard aux urgences).
const libelleStatutVehicule = (v) => (v.statut === 'hopital' && v.mission && v.mission.brancard
  ? 'BLOQUÉ — BRANCARD' : LIBELLES_STATUT_VEHICULE[v.statut]);
const STATUTS_ENGAGEABLES = ['disponible', 'retour'];
const STATUTS_EN_MOUVEMENT = ['en_route', 'transport', 'retour'];

const LIBELLES_STATUT_DOSSIER = {
  actif: 'Actif',
  attente_rm: 'En attente RM',
  termine: 'Terminé',
};

// Horloge de la barre du haut (toutes les fenêtres).
function demarrerHorloge() {
  const maj = () => {
    const now = Date.now();
    document.querySelectorAll('[data-horloge]').forEach((el) => {
      el.textContent = `${formatHeure(now, true)}  ${formatDate(now)}`;
    });
  };
  maj();
  setInterval(maj, 250);
}

/**
 * Abonne `rendu(etat)` à l'état du jeu. `rendu` est aussi rappelé chaque
 * seconde avec le dernier état, pour les compteurs de durée.
 */
let REF = null; // référentiel (listes, communes, hôpitaux…), chargé une fois
let INFOS = null; // mode de jeu (solo, hébergement, réseau)

/** Opérateur de cette fenêtre (nom, fonction…). */
function moi(etat) {
  return (etat && etat.operateurs[window.samu.operateurId]) || null;
}
const estMR = (etat) => { const op = moi(etat); return !!op && op.fonction === 'MR'; };
/** Notification destinée à ce poste : tous, les MR, ou un poste précis (demande de rappel). */
function notifPourMoi(n, etat) {
  if (n.pour === 'MR') return estMR(etat);
  if (n.pour && n.pour !== 'tous') return n.pour === window.samu.operateurId;
  return true;
}

// ---- Clavier : son des touches et saisie « progiciel » ----

// Réglages du poste (volume des touches et des notifications), communs à
// toutes les fenêtres du jeu (stockés dans le navigateur de l'application).
const REGLAGES_DEFAUT = {
  volumeClavier: 100,
  volumeNotifs: 100,
  voix: true, // voix de synthèse des appelants
  volumeVoix: 100,
  volumeAmbiance: 40, // fond sonore de la salle de régulation
  bugs: true, // petits « bugs » du vieux progiciel (bouton qui colle, erreur de clé…)
  micro: '', // micro de la dictée ('' = micro par défaut de Windows)
  abreviations: false, // résumés de l'ARM abrégés (DLR THO, ATCD, TTT…)
  masquerIp: false, // ne pas afficher l'adresse IP dans la barre du haut (stream, capture d'écran)
  sombre: false, // mode sombre (menu Affichage)
  raccourcis: {}, // touches choisies par le joueur (menu Édition → Raccourcis clavier)
};
/** Abréviations médicales (DLR, THO, ATCD, TTT…) si le réglage du poste est coché. */
function abregerSiDemande(texte) {
  return REGLAGES.abreviations && window.RESUME_ARM ? window.RESUME_ARM.abreger(texte) : texte;
}
function lireReglages() {
  try {
    return { ...REGLAGES_DEFAUT, ...JSON.parse(localStorage.getItem('regul15.reglages') || '{}') };
  } catch {
    return { ...REGLAGES_DEFAUT };
  }
}
let REGLAGES = lireReglages();
function ecrireReglages(modif) {
  REGLAGES = { ...REGLAGES, ...modif };
  try { localStorage.setItem('regul15.reglages', JSON.stringify(REGLAGES)); } catch { /* stockage indisponible */ }
}
// Un réglage changé dans une fenêtre s'applique aux autres.
window.addEventListener('storage', (e) => { if (e.key === 'regul15.reglages') REGLAGES = lireReglages(); });
/** Mode sombre (menu Affichage) : toutes les fenêtres du jeu suivent. */
function appliquerModeSombre() { document.documentElement.classList.toggle('sombre', !!REGLAGES.sombre); }
window.addEventListener('storage', (e) => { if (e.key === 'regul15.reglages') appliquerModeSombre(); });
appliquerModeSombre();

let audioClavier = null;
let sonsClavier = null;

/** Décode les enregistrements de touches (sons-clavier.js), une fois. */
function chargerSonsClavier(ctx) {
  const decoder = (b64) => {
    const binaire = atob(b64);
    const octets = new Uint8Array(binaire.length);
    for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
    return ctx.decodeAudioData(octets.buffer);
  };
  const sons = { touches: [], espace: [] };
  if (typeof SONS_CLAVIER === 'undefined') return sons;
  SONS_CLAVIER.touches.forEach((b64) => decoder(b64).then((b) => sons.touches.push(b)).catch(() => {}));
  decoder(SONS_CLAVIER.espace).then((b) => sons.espace.push(b)).catch(() => {});
  return sons;
}

const TOUCHES_GRAVES = [' ', 'Enter', 'Backspace', 'Tab', 'Delete'];

/** Joue le bruit d'une touche (enregistrement), au volume réglé (0 à 200 %). */
function sonTouche(touche = '') {
  const volume = (Number(REGLAGES.volumeClavier) || 0) / 100;
  if (volume <= 0) return;
  try {
    audioClavier = audioClavier || new AudioContext();
    const ctx = audioClavier;
    sonsClavier = sonsClavier || chargerSonsClavier(ctx);
    const grave = TOUCHES_GRAVES.includes(touche);
    const liste = grave && sonsClavier.espace.length ? sonsClavier.espace : sonsClavier.touches;
    if (!liste.length) return;
    const source = ctx.createBufferSource();
    source.buffer = liste[Math.floor(Math.random() * liste.length)];
    // Légère variation, pour ne pas entendre toujours exactement le même son.
    source.playbackRate.value = (grave && touche !== ' ' ? 0.92 : 0.97) + Math.random() * 0.06;
    const gain = ctx.createGain();
    gain.gain.value = 0.55 * volume * (0.88 + Math.random() * 0.24);
    source.connect(gain).connect(ctx.destination);
    source.start();
  } catch {
    // pas de son disponible : tant pis
  }
}
const MODIFICATEURS = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph'];
document.addEventListener('keydown', (e) => {
  if (e.repeat || MODIFICATEURS.includes(e.key)) return;
  sonTouche(e.key);
}, true);

/** Champs où l'on tape du texte (pas les mots de passe ni les nombres). */
// (data-saisie-libre : texte libre gardé tel quel — transmission, question libre)
const estChampTexte = (el) => !el.hasAttribute('data-saisie-libre') && (el.tagName === 'TEXTAREA'
  || (el.tagName === 'INPUT' && ['text', 'search', ''].includes(el.getAttribute('type') || '')));

// Tout ce qui est tapé passe en majuscules, accents « cassés » (BÃ‰ZIERS).
// En phase de capture : les autres écouteurs reçoivent déjà le texte converti.
document.addEventListener('input', (e) => {
  const el = e.target;
  if (!e.isTrusted || !estChampTexte(el) || e.isComposing) return;
  const v = el.value;
  const curseur = el.selectionStart ?? v.length;
  const avant = saisieProgiciel(v.slice(0, curseur));
  const apres = saisieProgiciel(v.slice(curseur));
  if (avant + apres === v) return;
  el.value = avant + apres;
  el.setSelectionRange(avant.length, avant.length);
}, true);

/** Barre du haut : « NOM Prénom - Fonction », mode de jeu et joueurs connectés. */
function majBarreTitre(etat) {
  const op = moi(etat);
  if (!op) return;
  const fonction = op.fonction === 'MR' ? 'Médecin régulateur' : 'ARM';
  const connectes = Object.values(etat.operateurs).filter((o) => o.connecte);
  let mode = '';
  const ip = !REGLAGES.masquerIp;
  if (INFOS && INFOS.mode === 'heberger') mode = ` — Hôte de la partie${ip ? ` (${(INFOS.adresses || []).map((a) => `${a}:${INFOS.port}`).join(', ')})` : ''}`;
  else if (INFOS && INFOS.mode === 'rejoindre') mode = ` — En réseau${ip ? ` (${INFOS.adresse})` : ''}`;
  const texte = `${(op.nom || '').toUpperCase()} ${op.prenom || ''} - ${fonction}${mode}`;
  const nb = (f) => connectes.filter((o) => o.fonction === f).length;
  const textes = {
    '.barre-titre .operateur': texte,
    '.barre-titre .effectifs': `${nb('ARM')} ARM - ${nb('MR')} MR`,
    '.barre-etat .poste': `Poste : ${op.poste || '—'}`,
  };
  for (const [sel, t] of Object.entries(textes)) {
    document.querySelectorAll(sel).forEach((el) => { if (el.textContent !== t) el.textContent = t; });
  }
  document.querySelectorAll('.barre-titre .effectifs').forEach((el) => {
    el.title = connectes.map((o) => `${o.poste || ''}  ${(o.nom || '').toUpperCase()} ${o.prenom || ''}`).join('\n');
  });
  document.body.classList.toggle('mode-mr', op.fonction === 'MR');
}

function abonner(rendu) {
  let dernier = null;
  const appliquer = (etat, evenement) => {
    dernier = etat;
    DECALAGE = (etat.horloge && etat.horloge.decalageMs) || 0;
    majBarreTitre(etat);
    majContexte(etat);
    majNotifications(etat);
    majSessionHote(etat);
    if (REF) rendu(etat, evenement || null);
  };
  // Réglage d'affichage changé (abréviations…) : on redessine tout de suite.
  const redessiner = () => { if (dernier && REF) rendu(dernier, null); };
  window.addEventListener('regul15-reglages', redessiner);
  window.addEventListener('storage', (e) => { if (e.key === 'regul15.reglages') setTimeout(redessiner, 0); });
  window.samu.getReferentiel().then((ref) => {
    REF = ref;
    if (dernier) rendu(dernier, null);
    else window.samu.getEtat().then((e) => appliquer(e));
  });
  window.samu.onEtat(appliquer);
  initReglages();
  initHistoriqueNotifs();
  window.samu.getInfos().then((i) => {
    INFOS = i;
    initSessionHote();
    if (dernier) majSessionHote(dernier);
  });
  setInterval(() => dernier && REF && rendu(dernier, null), 1000);
  if (window.samu.onReseau) window.samu.onReseau(majReseau);
}

/** Jour ou nuit, météo (les hélicoptères ne volent pas toujours). */
function majContexte(etat) {
  const barre = document.querySelector('.barre-titre');
  if (!barre || !etat.meteo) return;
  let el = barre.querySelector('.contexte-jeu');
  if (!el) {
    el = document.createElement('span');
    el.className = 'contexte-jeu';
    barre.insertBefore(el, barre.querySelector('.horloge'));
  }
  const texte = `${etat.nuit ? '☾ NUIT' : '☀ JOUR'} — ${etat.meteo.label}${etat.meteo.vol && !etat.nuit ? '' : ' — HÉLICOS AU SOL'}`;
  if (el.textContent !== texte) el.textContent = texte;
  el.classList.toggle('nuit', !!etat.nuit);
  el.classList.toggle('alerte-meteo', !etat.meteo.vol);
  el.title = etat.nuit ? 'Nuit : les hélicoptères ne volent pas, le médecin traitant et SOS Médecins sont moins joignables.'
    : etat.meteo.vol ? 'Hélicoptères disponibles' : 'Mauvais temps : hélicoptères au sol';
  document.body.classList.toggle('nuit', !!etat.nuit);
}

/** Bandeau « connexion perdue, reconnexion… » (partie en réseau). */
function majReseau(r) {
  let el = document.querySelector('.bandeau-reseau');
  if (!el) {
    el = document.createElement('div');
    el.className = 'bandeau-reseau';
    document.body.appendChild(el);
  }
  clearTimeout(majReseau.minuteur);
  if (r.etat === 'retabli') {
    el.textContent = 'Connexion à l\'hôte rétablie.';
    el.classList.add('retabli');
    majReseau.minuteur = setTimeout(() => { el.hidden = true; }, 3000);
  } else {
    el.hidden = false;
    el.classList.remove('retabli');
    const s = Math.round((r.tentativeDepuisMs || 0) / 1000);
    el.textContent = `Connexion à l'hôte perdue — reconnexion en cours${s ? ` (${s} s)` : ''}… Votre poste, votre appel et vos dossiers sont conservés.`;
  }
}

// ---- Géographie (mêmes calculs que le moteur, pour l'affichage) ----

function distanceKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return Infinity;
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Position du moyen maintenant (interpolée s'il roule). */
function positionVehicule(v, now = Date.now()) {
  const m = v.mission;
  if (m && STATUTS_EN_MOUVEMENT.includes(v.statut) && m.arriveeA > m.departA) {
    const f = Math.max(0, Math.min(1, (now - m.departA) / (m.arriveeA - m.departA)));
    const surRoute = m.trace && typeof ITINERAIRE !== 'undefined' && ITINERAIRE.pointSurTrace(m.trace, f);
    if (surRoute) return surRoute;
    return { lat: m.depart.lat + (m.arrivee.lat - m.depart.lat) * f, lon: m.depart.lon + (m.arrivee.lon - m.depart.lon) * f };
  }
  return v.position;
}

/** Délai estimé (ms) pour qu'un moyen engageable arrive sur un lieu. */
function delaiArriveeMs(v, lieu, now = Date.now()) {
  const t = REF.typesMoyens[v.type];
  const km = distanceKm(positionVehicule(v, now), lieu) * t.detour;
  const declenchement = v.statut === 'retour' ? 0 : t.declenchementS * 1000 * REF.echelleTrajets;
  const pos = positionVehicule(v, now);
  const trafic = REF.trafic === false || typeof HORAIRES === 'undefined' || (REF.familles.AERO || []).includes(v.type) ? 1
    : HORAIRES.facteurTrafic(new Date(now + DECALAGE), pos, lieu);
  return declenchement + Math.max(20000, (km / t.vitesseKmh) * 3600 * 1000 * REF.echelleTrajets * trafic);
}

/** Famille d'un type de moyen (SMUR, SP, ASSU, AERO). */
function familleMoyen(type) {
  return Object.keys(REF.familles).find((f) => REF.familles[f].includes(type)) || '';
}

document.addEventListener('DOMContentLoaded', demarrerHorloge);

/** Remplace le contenu HTML seulement s'il a changé (évite de perdre un clic). */
function majHTML(el, html) {
  if (el._html !== html) {
    el.innerHTML = html;
    el._html = html;
  }
}

/** Transcription d'un appel (lignes de dialogue horodatées). */
function htmlDialogue(lignes) {
  return lignes.map((l) => {
    const h = `<span class="horodatage">[${formatHeure(l.a, true)}]</span>`;
    if (l.qui === 'SYSTEME') return `<p class="ligne systeme">${h} *** ${echapper(l.texte)} ***</p>`;
    if (l.qui === 'FOND') return `<p class="ligne fond">${h} <i>${echapper(l.texte)}</i></p>`;
    const qui = l.nom ? `${echapper(l.nom.toUpperCase())}` : l.qui;
    return `<p class="ligne ${l.qui.toLowerCase()} ${l.urgent ? 'urgent' : ''} ${l.degrade ? 'degrade' : ''} ${l.bilan ? 'dictee' : ''}">${h} <b>${qui} :</b> ${echapper(l.texte)}</p>`;
  }).join('');
}

// ---- Bilans et orientation (fenêtre 2 et fenêtre dossier) ----

/** Hôpitaux classés par distance d'un point. */
function hopitauxProches(point) {
  return REF.hopitaux
    .map((h) => ({ h, km: distanceKm(point, h) }))
    .sort((a, b) => a.km - b.km);
}

/**
 * Orientation du patient d'un dossier : hôpital (transport) ou laissé sur
 * place. La décision vaut pour tous les moyens sur place : le moyen de
 * transport emmène le patient, l'équipe médicale l'accompagne, les autres
 * rentrent.
 */
/** Lits disponibles d'un établissement (USIC 2, UNV complet…). */
function texteLits(h, etat) {
  const l = etat && etat.lits && etat.lits[h.id];
  if (!l) return '';
  return Object.entries(l).map(([s, n]) => `${s} ${n > 0 ? n : 'complet'}`).join(', ');
}

/** Échange téléphonique avec le spécialiste de garde (avis, accord, lit). */
function htmlAvis(d) {
  const a = d.avis;
  const accord = d.accord ? `<div class="accord-avis">✔ Accord de ${echapper(REF.hopitaux.find((h) => h.id === d.accord.hopitalId)?.court || '')}${d.accord.filiere ? ` (${echapper(d.accord.filiere)})` : ''} — lit réservé</div>` : '';
  if (!a) return accord;
  const lignes = a.lignes.slice(-6).map((l) => `<div class="ligne-avis ${l.qui === 'SAMU' ? 'samu' : 'service'}"><b>${echapper(l.qui)} :</b> ${echapper(l.texte)}</div>`).join('');
  const choix = a.statut === 'en_cours' && a.choix
    ? `<div class="choix-avis">${a.choix.map((c) => `<button type="button" class="btn btn-petit" data-avis-choix="${echapper(c.id)}" data-dossier-avis="${d.id}">${echapper(c.texte)}</button>`).join('')}</div>`
    : '';
  const etat = { en_cours: 'en ligne…', accord: 'accord', refus: 'refus', attente: 'à rappeler' }[a.statut] || a.statut;
  return `<div class="avis avis-${a.statut}">
    <div class="entete-avis">☎ ${echapper(a.specialiste)} — ${echapper(a.hopital)} — <i>${echapper(etat)}</i></div>
    ${lignes}${choix}${accord}</div>`;
}

/** Texte d'un bilan : titre et intitulés de rubrique (« Conscience : ») en gras. */
function texteBilanHTML(texte) {
  return String(texte).split('\n').map((ligne) => {
    const t = echapper(ligne);
    if (/^BILAN [A-ZÉ ()]+$/.test(ligne)) return `<b>${t}</b>`;
    return t.replace(/^([A-ZÉÀ][\wÀ-ÿ'’ /°-]{1,40}) : /, '<b>$1 :</b> ');
  }).join('\n');
}

/** Options de la liste « service » d'un établissement (le service conseillé présélectionné). */
function optionsServices(h, conseille, etat) {
  if (!h) return '';
  const lits = (etat && etat.lits && etat.lits[h.id]) || {};
  const choix = h.services.includes(conseille) ? conseille : h.services.includes('SAU') ? 'SAU' : h.services[0];
  return h.services.map((sv) => {
    const n = lits[sv];
    const libre = n === undefined ? '' : n > 0 ? ` — ${n} lit${n > 1 ? 's' : ''}` : ' — complet';
    const appel = ['SAU', 'SAU_PED'].includes(sv) ? '' : ' (appeler avant)';
    return `<option value="${sv}" ${sv === choix ? 'selected' : ''}>${echapper(REF.services[sv] || sv)}${appel}${libre}</option>`;
  }).join('') || '<option value="">Urgences</option>';
}

/** Orientation plausible du patient (service dont il relève, critères). */
function htmlPlausible(d, victimeId) {
  const p = d.plausibles && d.plausibles[victimeId || 'V1'];
  if (!p) return '';
  return `<div class="orientation-plausible"><b>Orientation plausible :</b> ${echapper(p.libelle)}${p.criteres ? `<div class="criteres-plausible">${echapper(p.criteres)}</div>` : ''}</div>`;
}

/**
 * Orientation d'un patient : hôpital PUIS service, transport (sans blocage),
 * appel du service (conseillé pour un service spécialisé), ou laissé sur place.
 */
/** Moyen choisi pour une évacuation (« Évacuer par autre moyen ») encore attendu sur place. */
function vecteurAttendu(d, v) {
  return Object.values(d.orientationsEnAttente || {}).some((o) => o.vecteurId === v.id);
}

/** Choix « Évacuer par autre moyen » : AR, Dragon, hélicoptère SMUR (disponibles ou déjà engagés). */
function optionsEvacuation(d, etat, victimeId) {
  if (!etat || !etat.vehicules || !d.localisation) return '';
  const lieu = d.localisation;
  const candidats = etat.vehicules.filter((v) => ['AR', 'AR_PED', 'DRAGON', 'HELI'].includes(v.type)
    && (['disponible', 'retour'].includes(v.statut)
      || (v.dossierId === d.id && ['alerte', 'en_route'].includes(v.statut)
        && (!d.victimes || (v.mission && v.mission.victimeId) === victimeId))))
    .map((v) => ({ v, km: distanceKm(positionVehicule(v), lieu), engage: v.dossierId === d.id }))
    .sort((a, b) => b.engage - a.engage || a.km - b.km);
  const libelle = { AR: 'AR', AR_PED: 'AR pédiatrique', DRAGON: 'Dragon', HELI: 'Hélismur' };
  // Les plus proches de chaque type.
  const parType = {};
  const retenus = candidats.filter(({ v, engage }) => engage || (parType[v.type] = (parType[v.type] || 0) + 1) <= 3);
  return retenus.map(({ v, km, engage }) => `<option value="${v.id}">${echapper(v.nom)} (${echapper(libelle[v.type])})${engage ? ' (déjà engagé)' : ` — ${km.toFixed(0)} km`}</option>`).join('');
}

function htmlOrientation(d, vehicules, etat = null, victimeId = null, { refus = null } = {}) {
  const proches = hopitauxProches(positionVehicule(vehicules[0]));
  const conseille = (d.plausibles && d.plausibles[victimeId || 'V1'] || {}).service || 'SAU';
  const options = proches.filter(({ h }) => !refus || h.id !== refus.hopitalId).map(({ h, km }) => {
    const accord = d.accord && d.accord.hopitalId === h.id ? ' ✔ ACCORD' : '';
    const ok = h.services.includes(conseille) ? '' : ' (pas de ' + (REF.services[conseille] || conseille) + ')';
    return `<option value="${h.id}">${echapper(h.court)}${accord} — ${km.toFixed(0)} km${ok}</option>`;
  }).join('');
  const premier = (proches.find(({ h }) => (!refus || h.id !== refus.hopitalId)) || {}).h;
  const medicale = vehicules.some((v) => ['VLM', 'AR', 'AR_PED', 'HELI', 'DRAGON', 'VLSM'].includes(v.type));
  const victime = victimeId && d.victimes ? d.victimes.find((x) => x.id === victimeId) : null;
  const dv = victimeId ? ` data-victime="${victimeId}"` : '';
  return `<div class="orientation" data-orientation="${d.id}|${victimeId || ''}" data-conseille="${conseille}">
    ${refus ? `<div class="refus-admission">⛔ ${echapper(refus.hopital)} refuse le patient (${echapper(refus.raison)}) : choisissez un autre établissement.</div>` : ''}
    <b>${victime ? `Victime ${victimeId.slice(1)} (${echapper(victime.label)}) — ` : ''}${echapper(vehicules.map((v) => v.nom).join(' + '))} :</b>
    <div class="ligne-orientation">
      <label>Hôpital <select data-hopital>${options}</select></label>
      <label>Service <select data-service>${optionsServices(premier, conseille, etat)}</select></label>
    </div>
    <div class="ligne-orientation">
      ${!refus && (!victime || victime.principale) ? `<button type="button" class="btn btn-petit" data-appeler-service="${d.id}" title="Appeler le service / le spécialiste de garde de l'établissement choisi : son accord réserve un lit (inutile pour les urgences)">☎ Appeler le service</button>` : ''}
      <button type="button" class="btn btn-petit btn-vert" data-orienter="${d.id}"${dv}>${refus ? 'Réorienter' : 'Transporter'}</button>
      ${refus ? '' : `<button type="button" class="btn btn-petit" data-laisser="${d.id}"${dv}>Laisser sur place</button>`}
      ${medicale && !refus ? `<label class="option-transport" title="Décoché : l'équipe médicale fait retour base, seul le VSAV / l'ASSU transporte">
        <input type="checkbox" data-smur-transporte checked> SMUR / infirmier dans le transport</label>` : ''}
    </div>
    ${refus ? '' : (() => {
    const opts = optionsEvacuation(d, etat, victimeId);
    return opts ? `<div class="ligne-orientation evacuation-autre">
      <label title="Le moyen choisi est engagé et prend le patient en charge à son arrivée ; les moyens sur place sont alors désengagés">Évacuer par autre moyen <select data-evacuation data-garder="evac-${d.id}-${victimeId || ''}">${opts}</select></label>
      <button type="button" class="btn btn-petit" data-evacuer="${d.id}"${dv}>Évacuer</button>
    </div>` : '';
  })()}
    ${!victime || victime.principale ? htmlAvis(d) : ''}
  </div>`;
}

// Liste « service » : suit l'établissement choisi.
document.addEventListener('change', (e) => {
  const sel = e.target.closest && e.target.closest('[data-orientation] select[data-hopital]');
  if (!sel) return;
  const bloc = sel.closest('[data-orientation]');
  const h = REF.hopitaux.find((x) => x.id === sel.value);
  const service = bloc.querySelector('select[data-service]');
  if (service) service.innerHTML = optionsServices(h, bloc.dataset.conseille, window.__etatPatient || null);
});

/**
 * Bilans d'un ou plusieurs dossiers, avec les décisions à prendre.
 * @param {Array} dossiers
 * @param {object} etat
 * @param {boolean} [avecDossier] afficher le n° de dossier (vue globale)
 */
function htmlBilans(dossiers, etat, { avecDossier = false, tous = false, resume = false, compact = false } = {}) {
  const blocs = [];
  for (const d of dossiers) {
    if (d.novi && (tous || !d.novi.termineA)) {
      const restantes = d.novi.victimes.filter((x) => x.connueA && x.statut === 'sur_place').length;
      blocs.push(resume ? `<div class="bilan bilan-resume novi" data-dossier="${d.id}" title="Ouvrir le dossier">
        <div class="entete-bilan"><span>PLAN NOVI en cours — ${d.novi.victimes.length} victime(s)</span>
        <a class="lien-dossier" data-dossier="${d.id}">Voir le dossier ${echapper(d.numero)}</a></div></div>`
        : compact ? `<div class="bilan bilan-resume novi"><div class="entete-bilan"><span>PLAN NOVI en cours — ${restantes} victime(s) à prendre en charge :
          triez-les et évacuez-les dans l'onglet <b>TRIAGE</b> du dossier.</span></div></div>`
          : htmlNovi(d, etat, avecDossier));
    }
    if (d.effecteur && ['en_route', 'sur_place'].includes(d.effecteur.statut)) {
      const e = d.effecteur;
      blocs.push(`<div class="bilan effecteur-en-cours">
        <div class="entete-bilan"><span>${echapper(e.nom)} — ${e.statut === 'en_route' ? `visite à domicile, arrivée vers ${formatHeure(e.arriveeA)}` : 'sur place, examen en cours'}</span>
        ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}</div></div>`);
    }
    // Demandes de partenaires (sapeurs-pompiers, police / gendarmerie) faites
    // par les équipes sur place : encadré orange tant qu'elles ne sont pas suivies.
    if (d.statut !== 'termine') {
      for (const dem of (d.demandesPart || []).filter((x) => !x.ignoree && !(d.prevenus && d.prevenus[x.service]))) {
        const sp = dem.service === 'SP';
        const qui = sp ? 'SAPEURS-POMPIERS' : (dem.fdo || 'FORCES DE L\'ORDRE');
        blocs.push(`<div class="bilan demande-partenaire">
          <div class="entete-bilan">
            <span>${formatHeure(dem.a, true)} — DEMANDE ${qui} — ${echapper(dem.vehicule)}</span>
            ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}
            <button type="button" class="btn btn-petit btn-prevenir-demande" data-prevenir-demande="${dem.service}" data-dossier-demande="${d.id}">${sp ? 'Prévenir SP' : 'Prévenir PN/GN'}</button>
            <button type="button" class="btn btn-petit" data-ignorer-demande="${dem.id}" data-dossier-demande="${d.id}" title="Ne pas donner suite à la demande">Pas de suite</button>
          </div>
          <div class="texte-bilan">${echapper(dem.vehicule)} sur place demande ${sp ? 'l\'engagement des sapeurs-pompiers' : 'les forces de l\'ordre'} : ${echapper(dem.motif || '')}.</div>
        </div>`);
      }
    }
    // Bilan dicté au téléphone à l'ARM : visible une fois transmis au médecin.
    const bilans = d.bilans.filter((b) => !b.masque && (tous || !b.traite)).slice().reverse();
    // Une décision d'orientation par victime (une seule s'il n'y a qu'une
    // victime), sous son dernier bilan complet, et seulement quand aucun SMUR
    // engagé auprès d'elle n'est attendu.
    const orientations = new Map();
    for (const vid of d.victimes ? d.victimes.map((x) => x.id) : [null]) {
      const deLaVictime = (v) => v.dossierId === d.id && (!d.victimes || (v.mission && v.mission.victimeId) === vid);
      const sesBilans = d.victimes ? bilans.filter((b) => (b.victimeId || null) === vid) : bilans;
      const aOrienter = etat.vehicules.filter((v) => deLaVictime(v) && ['bilan', 'sur_place'].includes(v.statut));
      const smurAttendu = etat.vehicules.find((v) => deLaVictime(v) && BILANTEURS.includes(v.type) && !vecteurAttendu(d, v)
        && ['alerte', 'en_route', 'sur_place'].includes(v.statut));
      const flashEnAttente = d.bilans.some((b) => b.type === 'flash' && !b.traite && (!d.victimes || (b.victimeId || null) === vid));
      const aDecider = !smurAttendu && !flashEnAttente && sesBilans.find((b) => b.type === 'complet' && !b.traite);
      if (aDecider && aOrienter.some((v) => v.statut === 'bilan')) orientations.set(aDecider.id, htmlOrientation(d, aOrienter, etat, vid));
      // Patient refusé à l'arrivée : réorientation vers un autre établissement.
      const refuses = etat.vehicules.filter((v) => deLaVictime(v) && v.mission && v.mission.refus);
      if (refuses.length && !resume) {
        blocs.push(`<div class="bilan flash">${htmlOrientation(d, refuses, etat, vid, { refus: refuses[0].mission.refus })}</div>`);
      }
      // Secouristes sur place qui attendent l'équipe médicale.
      const attendent = aOrienter.filter((v) => !BILANTEURS.includes(v.type));
      if (!tous && smurAttendu && attendent.length && !flashEnAttente) {
        const victime = vid ? ` (victime ${vid.slice(1)})` : '';
        blocs.push(`<div class="bilan attente-smur">
          <div class="entete-bilan"><span>${echapper(attendent.map((v) => v.nom).join(' + '))} sur place${victime} — en attente du bilan de ${echapper(smurAttendu.nom)}</span>
          ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}</div>
        </div>`);
      }
    }
    // Fenêtre d'appel et fenêtre dossier : une ligne par bilan, avec l'accès à
    // la fiche BILAN (données) et à la DÉCISION MÉDICALE du patient.
    if (compact) {
      for (const b of bilans) {
        const vid = (d.victimes && b.victimeId) || (d.affectations && d.affectations[b.vehiculeId]) || 'V1';
        const genre = { flash: 'un bilan flash', complet: 'son bilan', novi: 'un bilan de reconnaissance', effecteur: 'son compte rendu de visite' }[b.type] || 'un bilan';
        // Bilan mis en suspens : un moyen supérieur (VLSM, SMUR) a été engagé et passera le sien.
        const traite = b.suspendu ? ` — ⏸ en suspens (${echapper(b.suite || 'renfort engagé')}, son bilan suivra)` : b.traite ? ' — traité' : ' — <b>NON LU</b>';
        blocs.push(`<div class="bilan bilan-resume ${b.type === 'flash' && !b.traite ? 'flash' : ''} ${b.suspendu ? 'suspendu' : b.traite ? 'traite' : 'non-lu'}">
          <div class="entete-bilan"><span>${formatHeure(b.a, true)} — ${echapper(b.vehicule)} ${b.telephone ? 'a dicté' : 'transmet'} ${genre}${vid !== 'V1' || d.victimes ? ` (patient ${vid.slice(1)})` : ''}${b.ecg && !b.ecg.lecture ? ' — ECG à lire' : ''}${traite}</span>
          <span class="boutons-bilan-compact">
            <button type="button" class="btn btn-petit" data-fiche-dossier="${d.id}" data-fiche-patient="${vid}" data-vue-fiche="bilan">BILAN</button>
            <button type="button" class="btn btn-petit btn-bleu" data-fiche-dossier="${d.id}" data-fiche-patient="${vid}" data-vue-fiche="decision">DÉCISION</button>
          </span></div>
        </div>`);
      }
      continue;
    }
    // Vue d'ensemble (fenêtre 2) : une ligne par bilan, le détail est dans le dossier.
    if (resume) {
      for (const b of bilans) {
        const genre = { flash: 'un bilan flash', complet: 'son bilan', novi: 'un bilan de reconnaissance', effecteur: 'son compte rendu de visite' }[b.type] || 'un bilan';
        blocs.push(`<div class="bilan bilan-resume ${b.type === 'flash' ? 'flash' : ''}" data-dossier="${d.id}" title="Ouvrir le dossier">
          <div class="entete-bilan"><span>${formatHeure(b.a, true)} — ${echapper(b.vehicule)} transmet ${genre}</span>
          <a class="lien-dossier" data-dossier="${d.id}">Voir le dossier ${echapper(d.numero)}</a></div>
        </div>`);
      }
      continue;
    }
    for (const b of bilans) {
      const flash = b.type === 'flash';
      const titre = { flash: 'BILAN FLASH', complet: 'BILAN COMPLET', novi: 'BILAN DE RECONNAISSANCE', effecteur: 'VISITE MÉDICALE' }[b.type] || 'BILAN';
      blocs.push(`<div class="bilan ${flash ? 'flash' : ''} ${b.type === 'novi' ? 'flash bilan-novi' : ''} ${b.niveau || ''} ${b.traite ? 'traite' : ''} ${b.suspendu ? 'suspendu' : ''}">
        <div class="entete-bilan">
          <span>${formatHeure(b.a, true)} — ${titre} — ${echapper(b.vehicule)}${b.niveau === 'medical' && b.type !== 'effecteur' ? ' (médical)' : b.niveau === 'infirmier' ? ' (infirmier)' : ''}${b.suspendu ? ` — ⏸ en suspens (${echapper(b.suite || 'renfort engagé')})` : ''}</span>
          ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}
          ${flash && !b.traite ? `<button type="button" class="btn btn-petit" data-acquitter="${b.id}" data-dossier-bilan="${d.id}" title="Le renfort n'est pas engagé : les secouristes poursuivent et passeront leur bilan complet">Pas de renfort ${/infirmier/.test(b.demande || '') ? 'infirmier' : 'SMUR'}</button>` : ''}
          ${['novi', 'effecteur'].includes(b.type) && !b.traite ? `<button type="button" class="btn btn-petit" data-acquitter="${b.id}" data-dossier-bilan="${d.id}">Pris en compte</button>` : ''}
        </div>
        <div class="texte-bilan">${b.telephone
    ? '<i>Bilan dicté au téléphone par le chef d\'agrès : voir la fiche BILAN du patient.</i>'
    : texteBilanHTML(b.texte)}</div>
        ${b.ecg ? htmlEcg(d, b, etat) : ''}
        ${flash && !b.traite ? (/infirmier/.test(b.demande || '')
    ? '<div class="consigne-bilan"><b>Demande de renfort infirmier :</b> engagez une VLSM (ou un SMUR si vous le jugez nécessaire) : c\'est l\'équipe qui demandera l\'orientation. Ou refusez le renfort.</div>'
    : '<div class="consigne-bilan"><b>Demande de renfort SMUR :</b> engagez un VLM, une AR ou un VLSM (le bilan disparaîtra et c\'est l\'équipe médicale qui demandera l\'orientation), ou refusez le renfort.</div>') : ''}
        ${b.suite ? `<div class="suite-bilan">→ ${echapper(b.suite)}</div>` : ''}
        ${orientations.get(b.id) || ''}
      </div>`);
    }
  }
  return blocs.join('') || '<div class="vide-bilans">Aucun bilan en attente.</div>';
}

// ---- ECG télétransmis -------------------------------------------------------

/** Petit générateur pseudo-aléatoire reproductible (même tracé à chaque rendu). */
function aleaEcg(graine) {
  let x = 0;
  for (const c of String(graine)) x = (x * 31 + c.charCodeAt(0)) % 2147483647;
  return () => ((x = (x * 16807) % 2147483647) / 2147483647);
}

/**
 * Tracé ECG en SVG : 4 dérivations (DII, aVF, V2, V4) sur 5 secondes.
 * @param {string} trace normal | st_ant | st_inf | bav | fa | tv
 */
function svgEcg(trace, graine = 'ecg') {
  const alea = aleaEcg(`${graine}${trace}`);
  const L = 520; const HT = 62; const PX_S = 100; const PX_MV = 22; const duree = L / PX_S;
  const g = (t, c, sd, a) => a * Math.exp(-((t - c) ** 2) / (2 * sd * sd));
  // Profil de chaque dérivation : amplitudes P, R, S, T et décalage ST (mV).
  const ST = {
    st_inf: { DII: 0.38, aVF: 0.45, V2: -0.2, V4: -0.05 },
    st_ant: { DII: 0, aVF: -0.12, V2: 0.5, V4: 0.42 },
  }[trace] || {};
  const DERIV = {
    DII: { r: 1.1, s: 0.2, t: 0.3, p: 0.15 }, aVF: { r: 0.8, s: 0.15, t: 0.22, p: 0.12 },
    V2: { r: 0.45, s: 1.1, t: 0.35, p: 0.08 }, V4: { r: 1.3, s: 0.35, t: 0.4, p: 0.1 },
  };
  // Instants des QRS et des ondes P selon le rythme.
  const qrs = []; const ondesP = [];
  if (trace === 'fa') {
    for (let t = 0.1; t < duree; t += 0.38 + alea() * 0.42) qrs.push(t);
  } else if (trace === 'tv') {
    for (let t = 0.05; t < duree; t += 0.32) qrs.push(t);
  } else if (trace === 'bav') {
    for (let t = 0.05; t < duree; t += 0.72) ondesP.push(t);
    for (let t = 0.5; t < duree; t += 1.55) qrs.push(t);
  } else {
    for (let t = 0.05; t < duree; t += 0.8) { ondesP.push(t); qrs.push(t + 0.16); }
  }
  const large = trace === 'tv' || trace === 'bav';
  const valeur = (d, t) => {
    const k = DERIV[d];
    let y = 0;
    for (const p of ondesP) y += g(t, p + 0.04, 0.022, k.p);
    for (const q of qrs) {
      const dt = t - q;
      if (dt < -0.1 || dt > 0.6) continue;
      if (trace === 'tv') {
        y += g(dt, 0.06, 0.035, k.r * 1.3) - g(dt, 0.16, 0.04, k.s * 1.2) - g(dt, 0.24, 0.05, k.t * 1.2);
        continue;
      }
      const l = large ? 1.8 : 1;
      y += g(dt, 0.01, 0.007 * l, -0.08) + g(dt, 0.03, 0.011 * l, k.r) + g(dt, 0.055 * l, 0.011 * l, -k.s);
      const st = ST[d] || 0;
      // Segment ST (plateau) puis onde T, d'autant plus ample que le ST est sus-décalé.
      if (dt > 0.062 * l && dt < 0.3) y += st * Math.min(1, (dt - 0.062 * l) / 0.015);
      y += g(dt, 0.3, 0.05, k.t + Math.max(0, st) * 0.8) + (dt >= 0.3 ? st * Math.exp(-((dt - 0.3) ** 2) / 0.004) : 0);
    }
    if (trace === 'fa') y += 0.05 * Math.sin(t * 2 * Math.PI * 6.3) + 0.03 * Math.sin(t * 2 * Math.PI * 8.9);
    return y;
  };
  const lignes = Object.keys(DERIV).map((d, i) => {
    const base = i * HT + HT * 0.62;
    const pts = [];
    for (let x = 0; x <= L; x += 1.5) pts.push(`${x.toFixed(1)},${(base - valeur(d, x / PX_S) * PX_MV).toFixed(1)}`);
    return `<text x="4" y="${i * HT + 12}" class="ecg-label">${d}</text><polyline points="${pts.join(' ')}" class="ecg-trace"/>`;
  }).join('');
  const H = HT * 4;
  // Identifiants propres à chaque tracé (un motif d'un autre tracé masqué ne s'afficherait pas).
  const id = `ecg-${String(graine).replace(/[^\w-]/g, '')}-${trace}`;
  return `<svg class="ecg-svg" viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" role="img" aria-label="ECG télétransmis">
    <defs><pattern id="${id}-p" width="4.4" height="4.4" patternUnits="userSpaceOnUse"><path d="M4.4 0V4.4H0" fill="none" class="ecg-grille-fine"/></pattern>
    <pattern id="${id}-g" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="url(#${id}-p)"/><path d="M22 0V22H0" fill="none" class="ecg-grille"/></pattern></defs>
    <rect width="${L}" height="${H}" fill="#fff8f8"/><rect width="${L}" height="${H}" fill="url(#${id}-g)" class="ecg-fond"/>${lignes}</svg>`;
}

/**
 * Un médecin régulateur décide (orientations, ECG) : un joueur MR, ou un
 * médecin simulé à qui l'hôte a confié les bilans.
 */
function mrDecideur(etat) {
  const bilansAuBot = !!(etat && etat.reglages && etat.reglages.bots && etat.reglages.bots.mrBilans);
  return Object.values((etat && etat.operateurs) || {}).some((o) => o.connecte && o.fonction === 'MR' && (!o.bot || bilansAuBot));
}

/** ECG joint à un bilan : tracé, et lecture par le médecin régulateur. */
function htmlEcg(d, b, etat = null) {
  const e = b.ecg;
  const LIB = { normal: 'ECG sans anomalie aiguë', st: 'Sus-décalage ST', rythme: 'Trouble du rythme / de la conduction' };
  // ARM avec un médecin régulateur connecté : c'est le MR qui lit l'ECG.
  const pourLeMR = etat && !estMR(etat) && mrDecideur(etat);
  const lecture = e.lecture
    ? `<div class="ecg-lecture ${e.juste ? 'juste' : 'fausse'}">Lu par ${echapper(e.luPar || '')} : <b>${LIB[e.lecture]}</b></div>`
    : pourLeMR ? '<div class="ecg-boutons"><i>À interpréter par le médecin régulateur : transférez-lui le bilan.</i></div>'
    : `<div class="ecg-boutons">Lecture du régulateur :
        ${['normal', 'st', 'rythme'].map((l) => `<button type="button" class="btn btn-petit" data-lire-ecg="${l}" data-ecg-bilan="${b.id}" data-ecg-dossier="${d.id}">${LIB[l]}</button>`).join('')}</div>`;
  return `<details class="ecg" ${e.lecture ? '' : 'open'}><summary>📈 ECG télétransmis (12 dérivations, 25 mm/s, 10 mm/mV)</summary>
    ${svgEcg(e.trace, b.id)}${lecture}</details>`;
}

/** Comme majHTML, mais conserve les hôpitaux déjà sélectionnés dans les listes. */
function majHTMLOrientation(el, html) {
  const choix = new Map([...el.querySelectorAll('[data-orientation]')].map((o) => {
    const c = o.querySelector('[data-smur-transporte]');
    const sv = o.querySelector('select[data-service]');
    return [o.dataset.orientation, { hopital: o.querySelector('select').value, service: sv ? sv.value : null, smur: c ? c.checked : null }];
  }));
  // Listes du tableau NOVI (moyen, accompagnant, hôpital de chaque victime).
  const garder = new Map([...el.querySelectorAll('select[data-garder]')].map((x) => [x.dataset.garder, x.value]));
  majHTML(el, html);
  el.querySelectorAll('select[data-garder]').forEach((x) => {
    const v = garder.get(x.dataset.garder);
    if (v && [...x.options].some((o) => o.value === v)) x.value = v;
  });
  el.querySelectorAll('[data-orientation]').forEach((o) => {
    const val = choix.get(o.dataset.orientation);
    if (!val) return;
    const sh = o.querySelector('select');
    if ([...sh.options].some((x) => x.value === val.hopital)) {
      const change = sh.value !== val.hopital;
      sh.value = val.hopital;
      const sv = o.querySelector('select[data-service]');
      if (sv && change) sv.innerHTML = optionsServices(REF.hopitaux.find((x) => x.id === val.hopital), o.dataset.conseille, window.__etatPatient || null);
      if (sv && val.service && [...sv.options].some((x) => x.value === val.service)) sv.value = val.service;
    }
    const c = o.querySelector('[data-smur-transporte]');
    if (c && val.smur !== null) c.checked = val.smur;
  });
}

/** Traite les clics sur les boutons d'orientation et de bilan. Renvoie true si traité. */
function gererClicBilan(b) {
  if (b.dataset.lireEcg) {
    window.samu.dispatch({ type: 'LIRE_ECG', dossierId: b.dataset.ecgDossier, bilanId: b.dataset.ecgBilan, lecture: b.dataset.lireEcg });
    return true;
  }
  if (b.dataset.orienter) {
    const bloc = b.closest('[data-orientation]');
    const option = bloc.querySelector('[data-smur-transporte]');
    window.samu.dispatch({
      type: 'ORIENTER',
      dossierId: b.dataset.orienter,
      victimeId: b.dataset.victime || null,
      hopitalId: bloc.querySelector('select').value,
      service: (bloc.querySelector('select[data-service]') || {}).value || null,
      smurTransporte: option ? option.checked : true,
    });
    return true;
  }
  if (b.dataset.evacuer && !b.dataset.dossierNovi) {
    const bloc = b.closest('[data-orientation]');
    if (!bloc) return true;
    const choix = bloc.querySelector('select[data-evacuation]');
    if (!choix || !choix.value) return true;
    window.samu.dispatch({
      type: 'ORIENTER',
      dossierId: b.dataset.evacuer,
      victimeId: b.dataset.victime || null,
      hopitalId: bloc.querySelector('select[data-hopital]').value,
      service: (bloc.querySelector('select[data-service]') || {}).value || null,
      smurTransporte: true,
      evacuationPar: choix.value,
    });
    return true;
  }
  if (b.dataset.laisser && !b.dataset.dossierNovi) {
    window.samu.dispatch({ type: 'ORIENTER', dossierId: b.dataset.laisser, victimeId: b.dataset.victime || null, hopitalId: null });
    return true;
  }
  if (b.dataset.appelerService) {
    const bloc = b.closest('[data-orientation]');
    window.samu.dispatch({
      type: 'APPELER_SERVICE',
      dossierId: b.dataset.appelerService,
      hopitalId: bloc.querySelector('select[data-hopital]').value,
      service: (bloc.querySelector('select[data-service]') || {}).value || null,
    });
    return true;
  }
  if (b.dataset.avisChoix) {
    window.samu.dispatch({ type: 'REPONDRE_AVIS', dossierId: b.dataset.dossierAvis, choixId: b.dataset.avisChoix });
    return true;
  }
  if (b.dataset.radio) {
    window.samu.dispatch({ type: 'RADIO_APPELER', vehiculeId: b.dataset.radio });
    return true;
  }
  if (b.dataset.prevenirDemande) {
    window.samu.dispatch({ type: 'PREVENIR', dossierId: b.dataset.dossierDemande, service: b.dataset.prevenirDemande });
    return true;
  }
  if (b.dataset.ignorerDemande) {
    window.samu.dispatch({ type: 'IGNORER_DEMANDE', dossierId: b.dataset.dossierDemande, demandeId: b.dataset.ignorerDemande });
    return true;
  }
  if (b.dataset.acquitter) {
    window.samu.dispatch({ type: 'REFUSER_SMUR', dossierId: b.dataset.dossierBilan, bilanId: b.dataset.acquitter });
    return true;
  }
  if (b.dataset.laisserImpliques) {
    window.samu.dispatch({ type: 'LAISSER_IMPLIQUES', dossierId: b.dataset.laisserImpliques });
    return true;
  }
  if (b.dataset.trier) {
    window.samu.dispatch({ type: 'TRIER_VICTIME', dossierId: b.dataset.dossierNovi, victimeId: b.dataset.victime, categorie: b.dataset.trier });
    return true;
  }
  if (b.dataset.evacuer || b.dataset.laisserVictime) {
    const ligne = b.closest('[data-ligne-victime]');
    const val = (k) => { const x = ligne && ligne.querySelector(`[data-novi-champ="${k}"]`); return x ? x.value : ''; };
    window.samu.dispatch({
      type: 'EVACUER_VICTIME',
      dossierId: b.dataset.dossierNovi,
      victimeId: b.dataset.victime,
      vehiculeId: b.dataset.evacuer ? val('vehicule') : null,
      accompagnantId: b.dataset.evacuer ? val('accompagnant') || null : null,
      hopitalId: b.dataset.evacuer ? val('hopital') : null,
    });
    return true;
  }
  if (b.dataset.decision) {
    window.samu.dispatch({ type: 'DECISION_MEDICALE', decision: b.dataset.decision, dossierId: b.dataset.dossierCible });
    return true;
  }
  if (b.dataset.effecteur !== undefined) {
    window.samu.dispatch({ type: 'REPONDRE_EFFECTEUR', accepter: b.dataset.effecteur === '1', dossierId: b.dataset.dossierCible });
    return true;
  }
  return gererClicPartenaires(b);
}

// ---- Plan NOVI : tableau des victimes ----

const LIBELLES_TRI = { UA: 'UA', UR: 'UR', IMP: 'Impl.', DCD: 'DCD' };
const TITRES_TRI = {
  UA: 'Urgence absolue : à évacuer en priorité, médicalisée', UR: 'Urgence relative : évacuation différée',
  IMP: 'Impliqué : indemne, pas d\'évacuation sanitaire', DCD: 'Décédé',
};

/** Tableau des victimes d'un afflux : tri et évacuation une par une. */
function htmlNovi(d, etat, avecDossier) {
  const n = d.novi;
  const lien = avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : '';
  const etatPlan = n.declareA ? `Plan NOVI déclenché à ${formatHeure(n.declareA)}${n.pmaPret ? ' — PMA opérationnel' : n.pmaA ? ' — PMA en cours de montage' : ''}`
    : 'Plan NOVI non déclenché';
  if (!n.reconnaissanceA) {
    return `<div class="bilan novi"><div class="entete-bilan"><span>AFFLUX DE VICTIMES — ${echapper(n.titre.split(' — ')[0])} — ${etatPlan}</span>${lien}</div>
      <div class="texte-bilan">Nombre de victimes inconnu : en attente du premier moyen sur place. Engagez plusieurs moyens et déclenchez le plan NOVI si besoin.</div></div>`;
  }
  const surPlace = etat.vehicules.filter((v) => v.dossierId === d.id && ['sur_place', 'bilan'].includes(v.statut));
  const transports = surPlace.filter((v) => REF.typesMoyens[v.type].transporte);
  const accompagnants = surPlace.filter((v) => !REF.typesMoyens[v.type].transporte && (REF.typesMoyens[v.type].medicalise || v.type === 'VLSM'));
  const hopitaux = d.localisation ? hopitauxProches(d.localisation).slice(0, 10) : [];
  const optHop = hopitaux.map(({ h, km }) => `<option value="${h.id}">${echapper(h.court)} — ${km.toFixed(0)} km</option>`).join('');
  const optTransport = transports.map((v) => `<option value="${v.id}">${echapper(v.nom)}${REF.typesMoyens[v.type].medicalise ? ' (médicalisé)' : ''}</option>`).join('');
  const optAcc = `<option value="">sans accompagnant</option>${accompagnants.map((v) => `<option value="${v.id}">+ ${echapper(v.nom)}</option>`).join('')}`;
  const connues = n.victimes.filter((x) => x.connueA);
  const restantes = connues.filter((x) => x.statut === 'sur_place').length;
  const enAttente = n.victimes.length - connues.length;
  const impTries = connues.filter((x) => x.statut === 'sur_place' && x.tri === 'IMP').length;
  const lignes = connues.map((x) => {
    const tri = CATEGORIES_TRI.map((c) => `<button type="button" class="btn btn-petit btn-tri tri-${c} ${x.tri === c ? 'actif' : ''}"
      data-trier="${c}" data-victime="${x.id}" data-dossier-novi="${d.id}" title="${TITRES_TRI[c]}" ${x.statut === 'sur_place' ? '' : 'disabled'}>${LIBELLES_TRI[c]}</button>`).join('');
    let action;
    if (x.statut === 'sur_place') {
      action = `<select data-novi-champ="vehicule" data-garder="${d.id}-${x.id}-v" ${optTransport ? '' : 'disabled'}>${optTransport || '<option value="">aucun moyen de transport sur place</option>'}</select>
        <select data-novi-champ="accompagnant" data-garder="${d.id}-${x.id}-a">${optAcc}</select>
        <select data-novi-champ="hopital" data-garder="${d.id}-${x.id}-h">${optHop}</select>
        <button type="button" class="btn btn-petit" data-evacuer="1" data-victime="${x.id}" data-dossier-novi="${d.id}" ${optTransport && x.tri ? '' : 'disabled'}>Évacuer</button>
        <button type="button" class="btn btn-petit" data-laisser-victime="1" data-victime="${x.id}" data-dossier-novi="${d.id}" ${x.tri ? '' : 'disabled'}
          title="Impliqué laissé sur place, ou décès constaté">${x.tri === 'DCD' ? 'Constater' : 'Laisser'}</button>`;
    } else {
      action = {
        evacuee: `Évacuée : ${echapper(x.vehicule)} → ${echapper(x.hopital)}`,
        laisse: 'Laissée sur place',
        decede: x.evitable ? '<b class="rouge">Décédée faute d\'évacuation</b>' : 'Décès constaté',
      }[x.statut];
    }
    return `<tr data-ligne-victime="${x.id}" class="${x.statut !== 'sur_place' ? 'grise' : ''}">
      <td class="mono">${x.id}</td><td class="desc-victime">${echapper(x.desc)}</td><td class="tri">${tri}</td><td class="action-victime">${action}</td></tr>`;
  }).join('');
  const ev = n.evaluation;
  const bilanFin = ev ? `<div class="suite-bilan">Bilan : tri correct ${ev.bienTriees}/${ev.victimes}, ${ev.deces} décès évitable(s), ${ev.uaSansMedical} UA sans médicalisation, ${ev.declare ? `plan déclenché après ${ev.delaiDeclarationMin} min` : 'plan NOVI jamais déclenché'}.</div>` : '';
  const a = n.annonce;
  const annonce = a ? `Premier bilan : ${a.UA} UA, ${a.UR} UR, ${a.IMP} impliqué(s)${a.DCD ? `, ${a.DCD} DCD` : ''} (environ ${a.total} au total).` : '';
  const attente = enAttente ? `<div class="novi-attente">⏳ ${enAttente} victime(s) en cours de bilan par les équipes…</div>` : '';
  const groupe = impTries ? `<button type="button" class="btn btn-petit" data-laisser-impliques="${d.id}">Laisser sur place les ${impTries} impliqué(s) trié(s)</button>` : '';
  return `<div class="bilan novi">
    <div class="entete-bilan"><span>PLAN NOVI — ${echapper(n.titre)} — ${etatPlan} — ${restantes} victime(s) à prendre en charge</span>${lien}</div>
    <div class="novi-annonce">${echapper(annonce)} ${groupe}</div>
    <table class="table table-novi"><tbody>${lignes}</tbody></table>${attente}${bilanFin}
  </div>`;
}
const CATEGORIES_TRI = ['UA', 'UR', 'IMP', 'DCD'];

// ---- Décision médicale sans moyen (médecin régulateur) ----

/** Boutons de décision du médecin régulateur : conseil, effecteurs libéraux. */
function htmlDecisions(d, etat, actif) {
  if (!estMR(etat) || typeof HORAIRES === 'undefined') return '';
  const date = new Date(Date.now() + DECALAGE);
  const commune = d ? ((d.localisation && d.localisation.commune) || d.circonstances.commune || '') : '';
  const ok = !!d && actif && d.statut !== 'termine';
  const boutons = Object.entries(HORAIRES.EFFECTEURS).map(([type, e]) => {
    const disp = HORAIRES.disponibilite(type, date, commune);
    const choisi = d && d.decision && d.decision.type === type;
    const refuse = !!(d && (d.refusEffecteurs || []).includes(type));
    const ouvert = disp.ouvert && !refuse;
    const raison = refuse ? 'a refusé pour ce dossier' : disp.raison;
    return `<button type="button" class="btn btn-petit btn-decision ${choisi ? 'fait' : ''} ${ouvert ? '' : 'ferme'}" data-decision="${type}"
      ${d ? `data-dossier-cible="${d.id}"` : ''} ${ok && ouvert ? '' : 'disabled'} title="${echapper(`${e.label}${raison ? ` — ${raison}` : ''}`)}">${echapper(e.court)}</button>`;
  }).join('');
  // Médecin de garde / SOS Médecins : contact en cours, ou délai à accepter.
  let effecteur = '';
  if (d && d.contactEffecteur) {
    effecteur = `<span class="effecteur-attente">☎ Contact de ${echapper(d.contactEffecteur.nom)} en cours…</span>`;
  } else if (d && d.propositionEffecteur) {
    const p = d.propositionEffecteur;
    const delai = `${Math.floor(p.delaiMin / 60)} h${p.delaiMin % 60 ? ` ${p.delaiMin % 60}` : ''}`;
    effecteur = `<span class="effecteur-proposition">${echapper(p.nom)} : ne peut passer que dans <b>${delai}</b>
      <button type="button" class="btn btn-petit" data-effecteur="1" data-dossier-cible="${d.id}" ${ok ? '' : 'disabled'}>Accepter le délai</button>
      <button type="button" class="btn btn-petit" data-effecteur="0" data-dossier-cible="${d.id}" ${ok ? '' : 'disabled'}>Autre solution</button></span>`;
  } else if (d && d.effecteur && d.effecteur.statut === 'differe') {
    effecteur = `<span class="effecteur-attente">${echapper(d.effecteur.nom)} : visite prévue dans ${Math.max(1, Math.round((d.effecteur.arriveeA - Date.now()) / 60000))} min</span>`;
  }
  return `<span class="titre-decisions">DÉCISION MÉDICALE :</span>${boutons}${effecteur}`;
}

const BILANTEURS = ['VLM', 'VLSM', 'AR', 'AR_PED', 'HELI', 'DRAGON'];

// ---- Partenaires et citoyens sauveteurs ----

const ETATS_CITOYENS = {
  recherche: 'SAUV Life : recherche…',
  en_route: 'SAUV Life : citoyen en route',
  sur_place: 'SAUV Life : citoyen sur place',
  aucun: 'SAUV Life : personne',
};

/**
 * Boutons « Prévenir PN/GN », « Prévenir SP » et « SAUV Life » d'un dossier.
 * @param {object|null} d dossier (null : boutons inactifs)
 * @param {boolean} [actif] boutons utilisables
 */
function htmlPartenaires(d, actif = true, appel = null) {
  const p = (d && d.prevenus) || {};
  const ok = !!d && actif && d.statut !== 'termine';
  const bouton = (service, libelle, fait) => `<button type="button" class="btn btn-partenaire ${fait ? 'fait' : ''}"
    data-prevenir="${service}" ${d ? `data-dossier-cible="${d.id}"` : ''} ${ok && !fait ? '' : 'disabled'}
    title="${fait ? echapper(`${fait.unite} — ${fait.repondu ? 'a accusé réception' : 'en attente de réponse'}`) : `Prévenir ${service === 'SP' ? 'les sapeurs-pompiers (CTA-CODIS)' : 'la police ou la gendarmerie (selon la commune)'}`}">${fait ? `${libelle} ✔` : `Prévenir ${libelle}`}</button>`;
  const c = d && d.citoyens;
  return `${bouton('FDO', 'PN/GN', p.FDO)}${bouton('SP', 'SP', p.SP)}
    <button type="button" class="btn btn-partenaire btn-citoyens ${c ? `fait ${c.statut}` : ''}" data-citoyens ${d ? `data-dossier-cible="${d.id}"` : ''}
      ${ok && !c ? '' : 'disabled'} title="Alerter les citoyens sauveteurs proches (application SAUV Life / Staying Alive) : utile en cas d'arrêt cardiaque">${c ? ETATS_CITOYENS[c.statut] : 'Alerter SAUV Life'}</button>
    <button type="button" class="btn btn-partenaire btn-novi ${d && d.noviDeclareA ? 'fait' : ''}" data-novi ${d ? `data-dossier-cible="${d.id}"` : ''}
      ${ok && !(d && d.noviDeclareA) ? '' : 'disabled'} title="Déclencher le plan NOVI (nombreuses victimes) : DSM, PMA, alerte des hôpitaux">${d && d.noviDeclareA ? 'NOVI ✔' : 'Plan NOVI'}</button>
    ${appel ? htmlConference(d, appel) : ''}`;
}

/** Conférence à trois : mettre l'appelant en ligne avec le CAP, les SP ou la police. */
function htmlConference(d, appel) {
  const faites = (d && d.conferences) || [];
  const enCours = appel.conference;
  const bouton = (p, libelle, titre) => `<button type="button" class="btn btn-partenaire btn-conference ${faites.includes(p) ? 'fait' : ''} ${enCours === p ? 'en-cours' : ''}"
    data-conference="${p}" ${enCours || faites.includes(p) || appel.statut !== 'prise_en_charge' ? 'disabled' : ''} title="${titre}">${libelle}${faites.includes(p) && enCours !== p ? ' ✔' : ''}</button>`;
  return `<span class="groupe-conference" title="Conférence à trois : l'appelant reste en ligne">☎ Conf. à 3 :
    ${bouton('CAP', 'CAP', 'Mettre l\'appelant en relation avec le centre antipoison')}
    ${bouton('SP', 'SP', 'Mettre l\'appelant en relation avec le CTA-CODIS (pompiers)')}
    ${bouton('FDO', 'PN/GN', 'Mettre l\'appelant en relation avec la police ou la gendarmerie')}</span>`;
}

function gererClicPartenaires(b) {
  if (b.dataset.conference) {
    window.samu.dispatch({ type: 'CONFERENCE', partenaire: b.dataset.conference });
    return true;
  }
  if (b.dataset.prevenir) {
    window.samu.dispatch({ type: 'PREVENIR', service: b.dataset.prevenir, dossierId: b.dataset.dossierCible });
    return true;
  }
  if (b.dataset.citoyens !== undefined) {
    window.samu.dispatch({ type: 'ALERTER_CITOYENS', dossierId: b.dataset.dossierCible });
    return true;
  }
  if (b.dataset.novi !== undefined) {
    window.samu.dispatch({ type: 'DECLENCHER_NOVI', dossierId: b.dataset.dossierCible });
    return true;
  }
  if (b.dataset.decision) {
    window.samu.dispatch({ type: 'DECISION_MEDICALE', decision: b.dataset.decision, dossierId: b.dataset.dossierCible });
    return true;
  }
  if (b.dataset.effecteur !== undefined) {
    window.samu.dispatch({ type: 'REPONDRE_EFFECTEUR', accepter: b.dataset.effecteur === '1', dossierId: b.dataset.dossierCible });
    return true;
  }
  return false;
}

// ---- Notifications (arrivée du SMUR, bilans, partenaires…) ----

let derniereNotif = null;
let audioNotif = null;
// Sons : suites de notes [fréquence, début (s), durée (s)] et timbre.
const SONS_NOTIF = {
  smur: { onde: 'sine', notes: [[660, 0, 0.18], [880, 0.18, 0.3]], volume: 0.12 },
  arrivee: { onde: 'sine', notes: [[620, 0, 0.15]], volume: 0.07 },
  bilan_flash: { onde: 'square', notes: [[1050, 0, 0.1], [1050, 0.15, 0.1], [1050, 0.3, 0.1]], volume: 0.06 },
  bilan: { onde: 'sine', notes: [[520, 0, 0.12], [780, 0.13, 0.2]], volume: 0.1 },
  hopital: { onde: 'triangle', notes: [[700, 0, 0.25]], volume: 0.12 },
  regulation: { onde: 'sine', notes: [[523, 0, 0.15], [659, 0.15, 0.15], [784, 0.3, 0.3]], volume: 0.12 },
  partenaire: { onde: 'triangle', notes: [[600, 0, 0.12], [750, 0.14, 0.18]], volume: 0.1 },
  demande: { onde: 'square', notes: [[880, 0, 0.12], [660, 0.16, 0.2]], volume: 0.05 },
  citoyen: { onde: 'sine', notes: [[740, 0, 0.12], [988, 0.13, 0.12], [740, 0.26, 0.2]], volume: 0.1 },
  cloture: { onde: 'sine', notes: [[440, 0, 0.2], [330, 0.2, 0.3]], volume: 0.07 },
  radio: { onde: 'square', notes: [[1750, 0, 0.08], [880, 0.12, 0.2]], volume: 0.05 },
  novi: { onde: 'square', notes: [[988, 0, 0.12], [740, 0.14, 0.12], [988, 0.28, 0.12], [740, 0.42, 0.12], [988, 0.56, 0.25]], volume: 0.06 },
  meteo: { onde: 'triangle', notes: [[330, 0, 0.3], [262, 0.3, 0.4]], volume: 0.08 },
  rappel: { onde: 'sine', notes: [[880, 0, 0.1], [880, 0.14, 0.1], [660, 0.3, 0.25]], volume: 0.1 },
  // Annonce de salle : carillon à trois tons, comme une sonorisation.
  annonce: { onde: 'sine', notes: [[784, 0, 0.45], [659, 0.45, 0.45], [523, 0.9, 0.8]], volume: 0.14 },
};

function jouerNotif(type) {
  const son = SONS_NOTIF[type];
  if (!son || !(Number(REGLAGES.volumeNotifs) > 0)) return;
  try {
    audioNotif = audioNotif || new AudioContext();
    const t = audioNotif.currentTime;
    for (const [f, debut, duree] of son.notes) {
      const osc = audioNotif.createOscillator();
      const gain = audioNotif.createGain();
      osc.type = son.onde;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t + debut);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, son.volume * ((Number(REGLAGES.volumeNotifs) || 0) / 100)), t + debut + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + debut + duree);
      osc.connect(gain).connect(audioNotif.destination);
      osc.start(t + debut);
      osc.stop(t + debut + duree + 0.02);
    }
  } catch {
    // pas de son disponible
  }
}

const TITRES_NOTIF = {
  smur: 'SMUR SUR PLACE', arrivee: 'SUR PLACE', bilan_flash: 'BILAN FLASH', bilan: 'BILAN', hopital: 'ARRIVÉE HÔPITAL',
  regulation: 'À RÉGULER', partenaire: 'PARTENAIRE', demande: 'DEMANDE', citoyen: 'SAUV LIFE', cloture: 'CLÔTURE',
  novi: 'PLAN NOVI', meteo: 'MÉTÉO', radio: 'RADIO', rappel: 'À RAPPELER', annonce: 'ANNONCE À LA SALLE',
};

// ---- Historique des notifications (bouton « Notifications ») ----

// Toutes les notifications reçues par ce poste depuis le début de la partie
// (le moteur n'en garde que les dernières).
const historiqueNotifs = new Map();
let notifsLues = 0;

function retenirNotifs(etat) {
  for (const n of etat.notifications || []) {
    if (!notifPourMoi(n, etat)) continue;
    if (!historiqueNotifs.has(n.id)) historiqueNotifs.set(n.id, n);
  }
  while (historiqueNotifs.size > 500) historiqueNotifs.delete(historiqueNotifs.keys().next().value);
  majHistoriqueNotifs();
}

// Notifications lues : partagées entre les fenêtres du jeu (fenêtre 1,
// fenêtre 2, dossiers), pour que le compteur « non lues » soit le même partout.
const canalNotifs = typeof BroadcastChannel === 'function' ? new BroadcastChannel('regul15-notifs-lues') : null;
function marquerNotifsLues(id) {
  if (!(id > notifsLues)) return;
  notifsLues = id;
  if (canalNotifs) canalNotifs.postMessage(id);
}
if (canalNotifs) {
  canalNotifs.onmessage = (e) => {
    if (typeof e.data === 'number' && e.data > notifsLues) { notifsLues = e.data; majHistoriqueNotifs(); }
  };
}

function initHistoriqueNotifs() {
  const menu = document.querySelector('.barre-menu');
  if (!menu || menu.querySelector('.menu-notifs')) return;
  const entree = document.createElement('span');
  entree.className = 'menu-notifs';
  entree.title = 'Toutes les notifications reçues';
  entree.innerHTML = '🔔 Notifications <span data-non-lues></span>';
  const reglages = menu.querySelector('.menu-reglages');
  if (reglages) menu.insertBefore(entree, reglages); else menu.appendChild(entree);
  const panneau = document.createElement('div');
  panneau.className = 'panneau-hote panneau-notifs';
  panneau.hidden = true;
  panneau.innerHTML = `<div class="entete-notifs"><b>Notifications reçues</b>
      <select data-filtre-notifs><option value="">Toutes</option>${Object.entries(TITRES_NOTIF).filter(([k]) => k !== 'debrief')
    .map(([k, t]) => `<option value="${k}">${echapper(t)}</option>`).join('')}</select>
      <button type="button" class="btn btn-petit" data-fermer-notifs>✕</button></div>
    <div class="liste-notifs" data-liste-notifs></div>`;
  document.body.appendChild(panneau);
  entree.addEventListener('click', () => {
    panneau.hidden = !panneau.hidden;
    if (!panneau.hidden) {
      marquerNotifsLues(Math.max(0, ...historiqueNotifs.keys()));
      const r = entree.getBoundingClientRect();
      panneau.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - 470))}px`;
      panneau.style.top = `${r.bottom + 2}px`;
    }
    majHistoriqueNotifs();
  });
  panneau.addEventListener('change', () => majHistoriqueNotifs());
  panneau.addEventListener('click', (e) => {
    if (e.target.closest('[data-fermer-notifs]')) { panneau.hidden = true; return; }
    const r = e.target.closest('[data-notif-rappel]');
    if (r) { rappelerCollegue(r.dataset.notifRappel); return; }
    const n = e.target.closest('[data-notif-dossier]');
    if (n && window.samu.ouvrirDossier) window.samu.ouvrirDossier(n.dataset.notifDossier);
  });
}

function majHistoriqueNotifs() {
  const entree = document.querySelector('.menu-notifs');
  const panneau = document.querySelector('.panneau-notifs');
  if (!entree || !panneau) return;
  const toutes = [...historiqueNotifs.values()].sort((a, b) => b.id - a.id);
  if (!panneau.hidden) marquerNotifsLues(toutes.length ? toutes[0].id : 0);
  const nonLues = toutes.filter((n) => n.id > notifsLues).length;
  const badge = entree.querySelector('[data-non-lues]');
  badge.textContent = nonLues ? `(${nonLues})` : '';
  entree.classList.toggle('a-lire', nonLues > 0);
  if (panneau.hidden) return;
  const filtre = panneau.querySelector('[data-filtre-notifs]').value;
  majHTML(panneau.querySelector('[data-liste-notifs]'), toutes.filter((n) => !filtre || n.type === filtre).map((n) => `
    <div class="ligne-notif notif-${n.type}" ${n.type === 'rappel' && n.de ? `data-notif-rappel="${echapper(n.de)}" title="Rappeler à l'interphone"`
    : n.dossierId ? `data-notif-dossier="${n.dossierId}" title="Ouvrir le dossier"` : ''}>
      <span class="mono">${formatHeure(n.a, true)}</span> <b>${echapper(TITRES_NOTIF[n.type] || 'INFO')}</b> ${echapper(n.texte)}</div>`).join('')
    || '<p class="vide">Aucune notification.</p>');
}

/** Affiche les nouvelles notifications (et les sonne dans la fenêtre principale). */
function majNotifications(etat) {
  const liste = etat.notifications || [];
  retenirNotifs(etat);
  const max = liste.reduce((m, n) => Math.max(m, n.id), 0);
  // Premier état reçu : on n'affiche pas l'historique.
  if (derniereNotif === null) { derniereNotif = max; notifsLues = max; majHistoriqueNotifs(); return; }
  // Annonce acquittée dans l'autre fenêtre : on retire aussi son bandeau ici.
  for (const el of document.querySelectorAll('[data-annonce-lue]')) {
    const n = liste.find((x) => x.id === Number(el.dataset.annonceLue));
    if (!n || (n.lus || []).includes(window.samu.operateurId)) el.closest('.annonce-salle').remove();
  }
  const toutes = liste.filter((n) => n.id > derniereNotif && notifPourMoi(n, etat));
  derniereNotif = Math.max(derniereNotif, max);
  // Annonce à la salle : grand bandeau à acquitter (pas chez son auteur).
  const annonces = toutes.filter((n) => n.type === 'annonce');
  const fenetrePrincipale = document.body.classList.contains('fenetre1') || document.body.classList.contains('fenetre2');
  if (fenetrePrincipale) for (const n of annonces) if (n.de !== window.samu.operateurId) afficherAnnonce(n, etat);
  const nouvelles = toutes.filter((n) => n.type !== 'annonce');
  if (annonces.some((n) => n.de !== window.samu.operateurId) && document.body.classList.contains('fenetre1')) jouerNotif('annonce');
  if (!nouvelles.length) return;
  let zone = document.querySelector('.notifications');
  if (!zone) {
    zone = document.createElement('div');
    zone.className = 'notifications';
    document.body.appendChild(zone);
    zone.addEventListener('pointerdown', (e) => {
      const n = e.target.closest('.notif');
      if (!n) return;
      if (n.dataset.rappel) rappelerCollegue(n.dataset.rappel);
      else if (n.dataset.dossier && window.samu.ouvrirDossier) window.samu.ouvrirDossier(n.dataset.dossier);
      n.remove();
    });
  }
  for (const n of nouvelles) {
    const el = document.createElement('div');
    el.className = `notif notif-${n.type}`;
    if (n.dossierId) el.dataset.dossier = n.dossierId;
    el.innerHTML = `<b>${formatHeure(n.a, true)} — ${echapper(TITRES_NOTIF[n.type] || 'INFO')}</b><br>${echapper(n.texte)}`;
    el.title = n.dossierId ? 'Cliquer pour ouvrir le dossier' : '';
    zone.prepend(el);
    // Demande de rappel : reste affichée jusqu'au clic (qui rappelle le collègue).
    if (n.type === 'rappel' && n.de) {
      el.dataset.rappel = n.de;
      el.title = window.INTERPHONE ? 'Cliquer pour rappeler à l\'interphone' : 'Rappel à faire depuis le module de régulation';
      el.innerHTML += '<br><u>Rappeler</u>';
      continue;
    }
    setTimeout(() => el.classList.add('sortie'), 8000);
    setTimeout(() => el.remove(), 8600);
  }
  while (zone.children.length > 5) zone.lastChild.remove();
  // Le son n'est joué que par la fenêtre principale (pas en double).
  if (document.body.classList.contains('fenetre1')) jouerNotif(nouvelles[nouvelles.length - 1].type);
}

/** Rappelle un collègue à l'interphone (fenêtre principale seulement). */
function rappelerCollegue(id) {
  if (window.INTERPHONE) window.INTERPHONE.appeler(id);
}

/** Annonce à toute la salle : bandeau au centre, à acquitter par « Lu ». */
function afficherAnnonce(n, etat) {
  let zone = document.querySelector('.annonces-salle');
  if (!zone) {
    zone = document.createElement('div');
    zone.className = 'annonces-salle';
    document.body.appendChild(zone);
    zone.addEventListener('click', (e) => {
      const b = e.target.closest('[data-annonce-lue]');
      if (!b) return;
      window.samu.dispatch({ type: 'ANNONCE_LUE', notifId: Number(b.dataset.annonceLue) });
      b.closest('.annonce-salle').remove();
    });
  }
  const auteur = etat.operateurs[n.de];
  const qui = auteur ? `${auteur.prenom} ${auteur.nom}`.trim() + (auteur.fonction === 'MR' ? ', médecin régulateur' : '') : 'la régulation';
  const el = document.createElement('div');
  el.className = 'annonce-salle';
  el.setAttribute('role', 'alertdialog');
  el.innerHTML = `<div class="annonce-entete">Annonce à toute la salle, ${formatHeure(n.a, true)}, de ${echapper(qui)}</div>
    <p class="annonce-texte">${echapper(n.texte)}</p>
    <button type="button" class="btn btn-vert" data-annonce-lue="${n.id}">Lu</button>`;
  zone.appendChild(el);
}

// ---- Session de l'hôte : rythme des appels (menu discret) ----

const RYTHMES = [
  [0.4, 'Très calme'], [0.7, 'Calme'], [1, 'Normal'], [1.6, 'Soutenu'], [2.5, 'Intense'], [4, 'Afflux massif'],
];

/** Ajoute « Session hôte » au menu, pour la partie hébergée sur ce PC. */
/** Fenêtre de réglages (hors simulation) : fermeture par le bouton Fermer, clic à côté ou Échap. */
function fermetureModaleHrp(panneau) {
  panneau.hidden = true;
  panneau.addEventListener('click', (e) => {
    if (e.target === panneau || e.target.closest('[data-fermer-hrp]')) panneau.hidden = true;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panneau.hidden) panneau.hidden = true; });
}

/**
 * Glossaire des abréviations : une vraie fenêtre au style du logiciel
 * (outil.html), qu'on pose sur l'écran de son choix.
 */
function ouvrirGlossaire() {
  if (window.samu && window.samu.ouvrirOutil) window.samu.ouvrirOutil('glossaire');
}
/** Fiche d'un établissement remarquable (EHPAD, école) : accès, personnel, astreinte, DAE… */
function htmlFicheEtablissement(id) {
  const e = window.ETABLISSEMENTS && window.ETABLISSEMENTS.ETABLISSEMENTS.find((x) => x.id === id);
  if (!e) return '';
  const ligne = (l, t) => (t ? `<tr><th>${l}</th><td>${echapper(t)}</td></tr>` : '');
  const ehpad = e.type === 'EHPAD';
  return `<div class="fiche-etab"><div class="titre-fiche-etab">${ehpad ? '🏠' : '🏫'} Établissement remarquable — ${echapper(e.nom)}</div>
    <table>${ligne('Adresse', `${e.adresse}, ${e.commune}`)}${ligne('Capacité', e.capacite)}${ligne('Accès', e.acces)}
      ${ligne('Personnel (jour)', e.jour)}${ligne(ehpad ? 'Personnel (nuit)' : 'Hors temps scolaire', e.nuit)}
      ${ligne(ehpad ? 'Astreinte' : 'Référent', e.astreinte)}${ligne(ehpad ? 'Médecin coordonnateur' : 'Santé scolaire', e.medecin)}
      ${ligne(ehpad ? 'Chariot d\'urgence' : 'Pharmacie', e.chariot)}${ligne('Défibrillateur', e.dae)}${ligne(ehpad ? 'Protocoles' : 'PAI', e.protocoles)}</table></div>`;
}

/** Ouvre ou ferme la fiche d'établissement flottante. */
function basculerFicheEtablissement(id) {
  let f = document.querySelector('.fiche-etab-flottante');
  if (f && f.dataset.id === id && !f.hidden) { f.hidden = true; return; }
  if (!f) {
    f = document.createElement('div');
    f.className = 'fiche-etab-flottante';
    f.addEventListener('click', (e) => { if (e.target.closest('[data-fermer-fiche]')) f.hidden = true; });
    document.body.appendChild(f);
  }
  f.dataset.id = id;
  f.innerHTML = `<button type="button" class="fermer-fiche" data-fermer-fiche title="Fermer">✕</button>${htmlFicheEtablissement(id)}`;
  f.hidden = false;
}

function initSessionHote() {
  if (!INFOS || !['solo', 'heberger'].includes(INFOS.mode)) return;
  const menu = document.querySelector('.barre-menu');
  if (!menu || menu.querySelector('.menu-hote')) return;
  const entree = document.createElement('span');
  entree.className = 'menu-hote';
  entree.textContent = 'Session hôte';
  entree.title = 'Réglages de la partie (hôte)';
  menu.appendChild(entree);
  const panneau = document.createElement('div');
  panneau.className = 'modale-hrp panneau-session';
  const solo = INFOS.mode === 'solo';
  panneau.innerHTML = `<div class="carte-hrp" role="dialog" aria-label="Session hôte">
    <div class="entete-hrp"><h2>Session hôte</h2><button type="button" class="fermer-hrp" data-fermer-hrp title="Fermer (Échap)">Fermer</button></div>
    <div class="corps-hrp">
      <section class="section-hrp"><h3>Appels</h3>
        <label class="champ-hrp">Arrivée des appels
          <select data-rythme>${RYTHMES.map(([r, l]) => `<option value="${r}">${l} (×${r})</option>`).join('')}</select></label>
        <label class="interrupteur-hrp"><input type="checkbox" data-pause><span></span> Mettre les appels en pause</label>
        <div class="champ-hrp" title="Part des appels qui sont des arrêts cardio-respiratoires">Arrêts cardiaques (% des appels)
          <span class="ligne-hrp gauche">Jour <input type="number" data-acr-jour min="0" max="50" step="0.5" class="champ-pourcent"> %
          <span class="espace-hrp"></span>Nuit <input type="number" data-acr-nuit min="0" max="50" step="0.5" class="champ-pourcent"> %</span></div>
      </section>
      ${solo ? `<section class="section-hrp"><h3>Collègues simulés</h3>
        <p class="aide-hrp">Ils décrochent les appels que vous laissez sonner, transfèrent au médecin et appliquent la conduite à tenir.</p>
        <div class="grille-hrp">
          <label class="champ-hrp">ARM simulés
            <select data-bots-arm>${[0, 1, 2, 3].map((n) => `<option value="${n}">${n ? `${n} ARM` : 'Aucun'}</option>`).join('')}</select></label>
          <label class="champ-hrp">Médecins régulateurs simulés
            <select data-bots-mr>${[0, 1, 2].map((n) => `<option value="${n}">${n ? `${n} médecin${n > 1 ? 's' : ''}` : 'Aucun'}</option>`).join('')}</select></label>
        </div>
        <label class="interrupteur-hrp"><input type="checkbox" data-bots-mrbilans><span></span> Le médecin simulé prend aussi les bilans et les appels des secours</label>
        <p class="aide-hrp">Décoché : c'est vous qui traitez les bilans (renfort, orientation) et les appels des pompiers.</p>
      </section>` : ''}
      <section class="section-hrp"><h3>Heure et météo</h3>
        <div class="champ-hrp">Date et heure de jeu (pour tous les joueurs)
          <span class="ligne-hrp gauche"><input type="date" data-date-jeu><input type="time" data-heure-jeu>
          <button type="button" class="bouton-hrp petit" data-appliquer-heure>Appliquer</button></span></div>
        <div class="boutons-hrp">${[8, 12, 20, 23, 3].map((h) => `<button type="button" class="bouton-hrp petit" data-heure-rapide="${h}"
          title="Passer à ${pad2(h)} h 00">${pad2(h)} h</button>`).join('')}
          <button type="button" class="bouton-hrp petit" data-heure-reelle title="Revenir à l'heure de l'ordinateur">Heure réelle</button></div>
        <label class="champ-hrp">Météo
          <select data-meteo><option value="">Inchangée</option><option value="clair">Temps clair</option>
          <option value="orage">Orages (hélicos au sol)</option><option value="brouillard">Brouillard (hélicos au sol)</option>
          <option value="vent">Vent violent (hélicos au sol)</option></select></label>
      </section>
      <section class="section-hrp"><h3>Entraînement</h3>
        <div class="boutons-hrp">
          <button type="button" class="bouton-hrp petit" data-appel-immediat>Faire sonner un appel</button>
          <button type="button" class="bouton-hrp petit" data-novi-immediat title="Accident de car, incendie d'immeuble, intoxication collective…">Afflux de victimes (NOVI)</button>
        </div>
        <div class="champ-hrp">Scénario au choix
          <input type="search" data-filtre-scenario placeholder="Chercher : noyade, AVC, plage, enfant…">
          <span class="ligne-hrp"><select data-scenario></select>
          <button type="button" class="bouton-hrp petit" data-lancer-scenario>Lancer</button></span>
          <span class="aide-hrp" data-info-scenario></span></div>
        <label class="champ-hrp">Cas pièges (le danger est caché)
          <span class="ligne-hrp"><select data-piege></select>
          <button type="button" class="bouton-hrp petit" data-lancer-piege>Lancer</button></span></label>
      </section>
    </div>
    <div class="pied-hrp info-hote"></div>
  </div>`;
  document.body.appendChild(panneau);
  entree.addEventListener('click', () => { panneau.hidden = !panneau.hidden; });
  fermetureModaleHrp(panneau);
  const choixBots = (sel, cle) => {
    const el = panneau.querySelector(sel);
    if (el) el.addEventListener('change', (e) => window.samu.dispatch({ type: 'REGLER_SESSION', [cle]: e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value) }));
  };
  choixBots('[data-bots-arm]', 'botsArm');
  choixBots('[data-bots-mr]', 'botsMr');
  choixBots('[data-bots-mrbilans]', 'botsMrBilans');
  panneau.querySelector('[data-rythme]').addEventListener('change', (e) => {
    window.samu.dispatch({ type: 'REGLER_SESSION', rythmeAppels: Number(e.target.value) });
  });
  panneau.querySelector('[data-pause]').addEventListener('change', (e) => {
    window.samu.dispatch({ type: 'REGLER_SESSION', pause: e.target.checked });
  });
  panneau.querySelector('[data-acr-jour]').addEventListener('change', (e) => {
    window.samu.dispatch({ type: 'REGLER_SESSION', acrJour: e.target.value });
  });
  panneau.querySelector('[data-acr-nuit]').addEventListener('change', (e) => {
    window.samu.dispatch({ type: 'REGLER_SESSION', acrNuit: e.target.value });
  });
  panneau.querySelector('[data-appel-immediat]').addEventListener('click', () => window.samu.dispatch({ type: 'SIMULER_APPEL' }));
  panneau.querySelector('[data-novi-immediat]').addEventListener('click', () => window.samu.dispatch({ type: 'SIMULER_NOVI' }));
  panneau.querySelector('[data-lancer-piege]').addEventListener('click', () => {
    const [scenarioId, varianteId] = (panneau.querySelector('[data-piege]').value || '').split('/');
    window.samu.dispatch({ type: 'SIMULER_PIEGE', scenarioId: scenarioId || null, varianteId: varianteId || null });
  });
  // Scénario au choix : filtre par mot, variante précise ou « au hasard » dans un scénario.
  const plat = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const remplirScenarios = () => {
    const select = panneau.querySelector('[data-scenario]');
    const q = plat(panneau.querySelector('[data-filtre-scenario]').value.trim());
    const mots = q.split(/\s+/).filter(Boolean);
    const garde = (t) => mots.every((m) => plat(t).includes(m));
    const liste = ((REF && REF.scenarios) || []).slice().sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
    let n = 0;
    const groupes = liste.map((sc) => {
      const vs = sc.variantes.filter((v) => garde(`${sc.titre} ${v.titre}`));
      if (!vs.length) return '';
      n += vs.length;
      return `<optgroup label="${echapper(sc.titre)}"><option value="${sc.id}/">${echapper(sc.titre)} (variante au hasard)</option>${vs.map((v) => `<option value="${sc.id}/${v.id}">${v.priorite ? `[${v.priorite}] ` : ''}${echapper(v.titre)}</option>`).join('')}</optgroup>`;
    }).join('');
    select.innerHTML = groupes || '<option value="">Aucun scénario ne correspond</option>';
    panneau.querySelector('[data-info-scenario]').textContent = `${n} situation${n > 1 ? 's' : ''}`;
  };
  panneau.querySelector('[data-filtre-scenario]').addEventListener('input', remplirScenarios);
  entree.addEventListener('click', () => { if (!panneau.querySelector('[data-scenario]').options.length) remplirScenarios(); });
  panneau.querySelector('[data-lancer-scenario]').addEventListener('click', () => {
    const [scenarioId, varianteId] = (panneau.querySelector('[data-scenario]').value || '').split('/');
    if (scenarioId) window.samu.dispatch({ type: 'SIMULER_SCENARIO', scenarioId, varianteId: varianteId || null });
  });
  // Liste des cas pièges (sans dévoiler le piège ni de score).
  const remplirPieges = () => {
    const select = panneau.querySelector('[data-piege]');
    const liste = (REF && REF.pieges) || [];
    select.innerHTML = `<option value="">Scénario au hasard</option>${liste.map((p, i) => {
      const debut = String(p.pitch).split(/\s+/).slice(0, 7).join(' ');
      return `<option value="${p.scenarioId}/${p.varianteId}">Cas ${i + 1} : « ${echapper(debut)}… »</option>`;
    }).join('')}`;
  };
  entree.addEventListener('click', remplirPieges);
  // Heure de jeu : pré-remplie avec l'heure actuelle de la partie.
  const remplirHeure = () => {
    const d = new Date(Date.now() + DECALAGE);
    panneau.querySelector('[data-date-jeu]').value = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    panneau.querySelector('[data-heure-jeu]').value = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  entree.addEventListener('click', remplirHeure);
  panneau.querySelector('[data-appliquer-heure]').addEventListener('click', () => {
    const dateJeu = panneau.querySelector('[data-date-jeu]').value;
    const heureJeu = panneau.querySelector('[data-heure-jeu]').value;
    if (dateJeu || heureJeu) window.samu.dispatch({ type: 'REGLER_SESSION', dateJeu, heureJeu });
  });
  panneau.addEventListener('click', (e) => {
    const rapide = e.target.closest('[data-heure-rapide]');
    if (rapide) window.samu.dispatch({ type: 'REGLER_SESSION', heureJeu: `${pad2(Number(rapide.dataset.heureRapide))}:00` });
    if (e.target.closest('[data-heure-reelle]')) window.samu.dispatch({ type: 'REGLER_SESSION', heureDebut: 'reelle' });
    if (rapide || e.target.closest('[data-heure-reelle]')) setTimeout(remplirHeure, 300);
  });
  panneau.querySelector('[data-meteo]').addEventListener('change', (e) => {
    if (e.target.value === '') return;
    window.samu.dispatch({ type: 'REGLER_SESSION', meteo: e.target.value });
    e.target.value = '';
  });

}

/**
 * Bouton « Réglages » en haut à droite (à côté de « Session hôte » pour
 * l'hôte) : volume des touches du clavier et des sons, de 0 à 200 %.
 */
function initReglages() {
  const menu = document.querySelector('.barre-menu');
  if (!menu || menu.querySelector('.menu-reglages')) return;
  const entree = document.createElement('span');
  entree.className = 'menu-reglages';
  entree.textContent = 'Réglages';
  entree.title = 'Réglages de votre poste (volume)';
  const hote = menu.querySelector('.menu-hote');
  if (hote) menu.insertBefore(entree, hote); else menu.appendChild(entree);
  const panneau = document.createElement('div');
  panneau.className = 'modale-hrp panneau-reglages';
  panneau.hidden = true;
  const curseur = (cle, libelle) => `<label class="champ-hrp"><span class="ligne-hrp">${libelle} <output data-sortie="${cle}"></output></span>
    <input type="range" min="0" max="200" step="5" data-reglage="${cle}"></label>`;
  const interrupteur = (cle, libelle) => `<label class="interrupteur-hrp"><input type="checkbox" data-reglage-case="${cle}"><span></span> ${libelle}</label>`;
  panneau.innerHTML = `<div class="carte-hrp" role="dialog" aria-label="Réglages">
    <div class="entete-hrp"><h2>Réglages</h2><button type="button" class="fermer-hrp" data-fermer-hrp title="Fermer (Échap)">Fermer</button></div>
    <div class="corps-hrp">
      <section class="section-hrp"><h3>Son</h3>
        ${curseur('volumeClavier', 'Volume des touches')}
        ${curseur('volumeNotifs', 'Sonneries et notifications')}
        ${curseur('volumeAmbiance', 'Ambiance de la salle (téléphones, pas, voix au loin)')}
        <div><button type="button" class="bouton-hrp petit" data-essai>Essayer le son des touches</button></div>
      </section>
      <section class="section-hrp"><h3>Voix et micro</h3>
        ${interrupteur('voix', 'Voix des appelants (synthèse vocale)')}
        ${curseur('volumeVoix', 'Volume des voix')}
        <label class="champ-hrp">Micro (dictée vocale et interphone)
          <select data-reglage-micro><option value="">Micro par défaut (Windows)</option></select></label>
        <div class="ligne-hrp"><button type="button" class="bouton-hrp petit" data-tester-micro>Tester le micro</button>
          <span class="vumetre" data-vumetre hidden><span></span></span></div>
        <p class="aide-hrp" data-info-micro></p>
      </section>
      <section class="section-hrp" data-section-parefeu><h3>Réseau et interphone</h3>
        <p class="aide-hrp">Les collègues sont connectés mais on ne s'entend pas à l'interphone ? Le pare-feu de Windows bloque peut-être le jeu
          (si « Annuler » a été cliqué à sa première alerte, Windows ne redemande plus).</p>
        <div class="ligne-hrp"><span data-etat-parefeu>Pare-feu : non vérifié</span>
          <span><button type="button" class="bouton-hrp petit" data-verifier-parefeu>Vérifier</button>
          <button type="button" class="bouton-hrp petit" data-autoriser-parefeu title="Retire les blocages et autorise le jeu (droits administrateur demandés)">Autoriser le jeu dans le pare-feu</button></span></div>
      </section>
      <section class="section-hrp"><h3>Affichage</h3>
        ${interrupteur('abreviations', 'Abréviations médicales dans les résumés de l\'ARM (DLR THO, ATCD, TTT…)')}
        <div><button type="button" class="bouton-hrp petit" data-ouvrir-glossaire>Glossaire des abréviations</button></div>
        ${interrupteur('bugs', 'Petits bugs du logiciel (réalisme)')}
        ${interrupteur('masquerIp', 'Masquer l\'adresse IP en haut de l\'écran')}
      </section>
    </div>
  </div>`;
  document.body.appendChild(panneau);
  const afficher = () => {
    for (const input of panneau.querySelectorAll('[data-reglage]')) {
      const cle = input.dataset.reglage;
      if (document.activeElement !== input) input.value = String(REGLAGES[cle]);
      panneau.querySelector(`[data-sortie="${cle}"]`).textContent = `${REGLAGES[cle]} %`;
    }
    for (const c of panneau.querySelectorAll('[data-reglage-case]')) c.checked = !!REGLAGES[c.dataset.reglageCase];
    const choix = panneau.querySelector('[data-reglage-micro]');
    if (document.activeElement !== choix) choix.value = [...choix.options].some((o) => o.value === REGLAGES.micro) ? REGLAGES.micro : '';
  };
  // Micros branchés sur le PC (les noms ne sont donnés qu'une fois l'accès au micro permis).
  const listerMicros = async () => {
    const choix = panneau.querySelector('[data-reglage-micro]');
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    let micros = [];
    try {
      micros = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
      if (micros.length && !micros.some((d) => d.label)) {
        const f = await navigator.mediaDevices.getUserMedia({ audio: true });
        f.getTracks().forEach((t) => t.stop());
        micros = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
      }
    } catch { /* micro refusé : seul le micro par défaut reste proposé */ }
    const options = [['', 'Micro par défaut (Windows)'],
      ...micros.filter((d) => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications')
        .map((d, i) => [d.deviceId, d.label || `Micro ${i + 1}`])];
    // Micro choisi mais débranché : il reste affiché pour qu'on le voie.
    if (REGLAGES.micro && !options.some(([id]) => id === REGLAGES.micro)) options.push([REGLAGES.micro, 'Micro choisi (débranché)']);
    choix.replaceChildren(...options.map(([id, nom]) => { const o = document.createElement('option'); o.value = id; o.textContent = nom; return o; }));
    afficher();
  };
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => { if (!panneau.hidden) listerMicros(); });
  afficher();
  entree.addEventListener('click', () => {
    panneau.hidden = !panneau.hidden;
    afficher();
    if (!panneau.hidden) listerMicros();
    // Première ouverture : état du pare-feu (section masquée hors Windows).
    if (!panneau.hidden && !panneau._pareFeuVu && window.samu.pareFeu) {
      panneau._pareFeuVu = true;
      panneau.querySelector('[data-verifier-parefeu]').click();
    }
  });
  fermetureModaleHrp(panneau);
  panneau.querySelector('[data-ouvrir-glossaire]').addEventListener('click', () => { panneau.hidden = true; ouvrirGlossaire(); });
  panneau.addEventListener('change', (e) => {
    const cle = e.target.dataset && e.target.dataset.reglageCase;
    if (cle) ecrireReglages({ [cle]: !!e.target.checked });
    if (e.target.matches('[data-reglage-micro]')) ecrireReglages({ micro: e.target.value });
    if (cle === 'masquerIp' && typeof etat !== 'undefined' && etat) majBarreTitre(etat);
    if (cle === 'abreviations') window.dispatchEvent(new Event('regul15-reglages'));
  });
  panneau.addEventListener('input', (e) => {
    const cle = e.target.dataset && e.target.dataset.reglage;
    if (!cle) return;
    ecrireReglages({ [cle]: Math.max(0, Math.min(200, Number(e.target.value) || 0)) });
    afficher();
  });
  panneau.addEventListener('change', (e) => {
    if (e.target.dataset && e.target.dataset.reglage === 'volumeClavier') sonTouche('a');
  });
  // ---- Test du micro : vumètre pendant 6 s ----
  panneau.querySelector('[data-tester-micro]').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    const info = panneau.querySelector('[data-info-micro]');
    const vu = panneau.querySelector('[data-vumetre]');
    b.disabled = true;
    let flux = null;
    try {
      const choisi = REGLAGES.micro;
      flux = await navigator.mediaDevices.getUserMedia({ audio: choisi ? { deviceId: { exact: choisi } } : true });
    } catch (err) {
      info.textContent = err && err.name === 'NotFoundError' ? 'Aucun micro trouvé (ou le micro choisi est débranché).'
        : 'Micro inaccessible : vérifiez Windows → Paramètres → Confidentialité → Microphone → « Autoriser les applications de bureau à accéder au microphone ».';
      b.disabled = false;
      return;
    }
    const ctx = new AudioContext();
    const analyse = ctx.createAnalyser();
    analyse.fftSize = 512;
    ctx.createMediaStreamSource(flux).connect(analyse);
    const donnees = new Uint8Array(analyse.fftSize);
    let max = 0;
    vu.hidden = false;
    info.textContent = 'Parlez : la barre doit bouger.';
    const fin = Date.now() + 6000;
    const boucle = () => {
      analyse.getByteTimeDomainData(donnees);
      let pic = 0;
      for (const v of donnees) pic = Math.max(pic, Math.abs(v - 128));
      max = Math.max(max, pic);
      vu.firstElementChild.style.width = `${Math.min(100, (pic / 90) * 100)}%`;
      if (Date.now() < fin) { requestAnimationFrame(boucle); return; }
      flux.getTracks().forEach((t) => t.stop());
      ctx.close();
      vu.hidden = true;
      b.disabled = false;
      info.textContent = max > 12 ? 'Le micro capte bien la voix.'
        : 'Le micro ne capte presque rien : vérifiez qu\'il n\'est pas coupé, son niveau dans Windows, ou choisissez-en un autre ci-dessus.';
    };
    boucle();
  });
  // ---- Pare-feu Windows ----
  const sectionPareFeu = panneau.querySelector('[data-section-parefeu]');
  const etatPareFeu = panneau.querySelector('[data-etat-parefeu]');
  const afficherPareFeu = (r) => {
    if (!r || r.disponible === false) { sectionPareFeu.hidden = true; return; }
    etatPareFeu.classList.toggle('alerte', !!r.bloque || !!r.erreur || !!r.echec);
    etatPareFeu.textContent = r.erreur ? `Pare-feu : ${r.erreur}`
      : r.echec ? `Pare-feu : toujours bloqué, ${r.echec} Ouvrez « Pare-feu Windows Defender », Paramètres avancés, Règles de trafic entrant, et supprimez les règles « SAMU J'écoute » marquées d'un sens interdit.`
        : r.bloque ? `Pare-feu : le jeu est bloqué (${r.bloque} règle${r.bloque > 1 ? 's' : ''}). Cliquez sur « Autoriser le jeu dans le pare-feu ».`
          : r.autorise ? 'Pare-feu : le jeu est autorisé.'
            : 'Pare-feu : aucune règle pour le jeu (Windows demandera à la prochaine partie en réseau).';
  };
  if (!window.samu.pareFeu) sectionPareFeu.hidden = true;
  panneau.querySelector('[data-verifier-parefeu]').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    etatPareFeu.textContent = 'Pare-feu : vérification…';
    afficherPareFeu(await window.samu.pareFeu.etat().catch(() => ({ disponible: true, erreur: 'vérification impossible.' })));
    b.disabled = false;
  });
  panneau.querySelector('[data-autoriser-parefeu]').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    etatPareFeu.textContent = 'Pare-feu : acceptez la demande de Windows (droits administrateur)…';
    const r = await window.samu.pareFeu.autoriser().catch(() => ({ erreur: 'opération impossible.' }));
    if (r.erreur && !r.disponible) { etatPareFeu.classList.add('alerte'); etatPareFeu.textContent = `Pare-feu : ${r.erreur}`; } else afficherPareFeu(r);
    if (r.ok) etatPareFeu.textContent += ' Relancez l\'appel interphone.';
    b.disabled = false;
  });

  panneau.querySelector('[data-essai]').addEventListener('click', () => {
    'REGUL 15'.split('').forEach((c, i) => setTimeout(() => sonTouche(c), i * 110));
  });
  window.addEventListener('storage', (e) => { if (e.key === 'regul15.reglages') afficher(); });

}

function majSessionHote(etat) {
  const panneau = document.querySelector('.panneau-session');
  const r = etat.reglages;
  const entree = document.querySelector('.menu-hote');
  if (entree && r) entree.classList.toggle('pause', !!r.pause);
  if (!panneau || !r) return;
  const select = panneau.querySelector('[data-rythme]');
  if (document.activeElement !== select) {
    const proche = RYTHMES.reduce((m, [x]) => (Math.abs(x - r.rythmeAppels) < Math.abs(m - r.rythmeAppels) ? x : m), 1);
    select.value = String(proche);
  }
  panneau.querySelector('[data-pause]').checked = !!r.pause;
  for (const [sel, cle] of [['[data-acr-jour]', 'acrJour'], ['[data-acr-nuit]', 'acrNuit']]) {
    const champ = panneau.querySelector(sel);
    if (champ && document.activeElement !== champ && r[cle] !== undefined) champ.value = String(r[cle]);
  }
  const b = r.bots || { arm: 0, mr: 0, mrBilans: false };
  for (const [sel, val] of [['[data-bots-arm]', b.arm], ['[data-bots-mr]', b.mr]]) {
    const el = panneau.querySelector(sel);
    if (el && document.activeElement !== el) el.value = String(val || 0);
  }
  const caseBilans = panneau.querySelector('[data-bots-mrbilans]');
  if (caseBilans) { caseBilans.checked = !!b.mrBilans; caseBilans.disabled = !b.mr; }
  const connectes = Object.values(etat.operateurs).filter((o) => o.connecte);
  const humains = connectes.filter((o) => !o.bot);
  const bots = connectes.filter((o) => o.bot);
  panneau.querySelector('.info-hote').textContent = `${humains.length} joueur(s) connecté(s) : ${humains.map((o) => o.poste).join(', ')}${bots.length ? `. Simulés : ${bots.map((o) => o.poste).join(', ')}` : ''}`;
}

// ---- Fenêtres modales déplaçables (glisser par la barre de titre) ----
// Une sous-fenêtre lâchée hors de sa fenêtre de jeu s'ouvre dans l'autre
// fenêtre (ou dans une fenêtre de dossier) située sous le pointeur, si elle
// sait l'accueillir. Chaque modale transférable porte :
//   modale._transfert() → description ({ type, … }) ou null,
//   modale._fermer()     → la ferme ici une fois accueillie ailleurs.
// Chaque fenêtre déclare ce qu'elle sait ouvrir dans accueilSousFenetres.
const accueilSousFenetres = {};
const canalSousFenetres = typeof BroadcastChannel === 'function' ? new BroadcastChannel('regul15-sous-fenetres') : null;
const transfertsEnAttente = new Map();

/** Position (pixels CSS de cette page) d'un point de l'écran, ou null s'il est hors de la fenêtre. */
function pointDansFenetre(sx, sy) {
  const k = window.outerWidth / window.innerWidth || 1;
  const x = (sx - window.screenX) / k;
  const y = (sy - window.screenY - (window.outerHeight - window.innerHeight * k)) / k;
  return x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight ? { x, y } : null;
}

if (canalSousFenetres) {
  canalSousFenetres.onmessage = ({ data }) => {
    if (!data) return;
    if (data.type === 'accueillie') {
      const t = transfertsEnAttente.get(data.id);
      if (t) { transfertsEnAttente.delete(data.id); clearTimeout(t.minuterie); t.modale._fermer(); }
      return;
    }
    if (data.type !== 'accueillir' || data.operateur !== window.samu.operateurId) return;
    const ouvrir = accueilSousFenetres[data.description.type];
    const p = pointDansFenetre(data.sx, data.sy);
    if (!ouvrir || !p || document.hidden) return;
    const modale = ouvrir(data.description);
    if (!modale) return;
    canalSousFenetres.postMessage({ type: 'accueillie', id: data.id });
    modale.classList.add('deplacee');
    if (data.largeur) modale.style.width = `${Math.min(data.largeur, window.innerWidth)}px`;
    modale.style.left = `${Math.max(0, Math.min(window.innerWidth - modale.offsetWidth, p.x - data.dx))}px`;
    modale.style.top = `${Math.max(0, Math.min(window.innerHeight - modale.offsetHeight, p.y - data.dy))}px`;
    window.focus();
  };
}

/** Propose la modale aux autres fenêtres : elle n'est fermée ici que si l'une l'accueille. */
function transfererModale(modale, ev, dx, dy) {
  const description = canalSousFenetres && modale._transfert && modale._transfert();
  if (!description) return;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  transfertsEnAttente.set(id, { modale, minuterie: setTimeout(() => transfertsEnAttente.delete(id), 1500) });
  canalSousFenetres.postMessage({
    type: 'accueillir', id, operateur: window.samu.operateurId, description,
    sx: ev.screenX, sy: ev.screenY, dx, dy, largeur: modale.offsetWidth,
  });
}

document.addEventListener('pointerdown', (e) => {
  const titre = e.target.closest('.modale .titre-modale');
  if (!titre || e.button !== 0 || e.target.closest('button, input, select')) return;
  const modale = titre.closest('.modale');
  const r = modale.getBoundingClientRect();
  const dx = e.clientX - r.left;
  const dy = e.clientY - r.top;
  modale.classList.add('deplacee');
  modale.style.width = `${r.width}px`;
  const dehors = (ev) => ev.clientX < 0 || ev.clientY < 0 || ev.clientX > window.innerWidth || ev.clientY > window.innerHeight;
  const placer = (x, y) => {
    // La fenêtre reste entière à l'écran (bouton de fermeture accessible).
    modale.style.left = `${Math.max(0, Math.min(window.innerWidth - modale.offsetWidth, x - dx))}px`;
    modale.style.top = `${Math.max(0, Math.min(window.innerHeight - modale.offsetHeight, y - dy))}px`;
  };
  placer(e.clientX, e.clientY);
  try { titre.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
  const bouger = (ev) => {
    placer(ev.clientX, ev.clientY);
    // Hors de la fenêtre : la sous-fenêtre partira vers celle qui est sous le pointeur.
    modale.classList.toggle('vers-autre-fenetre', !!modale._transfert && dehors(ev));
  };
  const lacher = (ev) => {
    document.removeEventListener('pointermove', bouger);
    document.removeEventListener('pointerup', lacher);
    document.body.classList.remove('glisse-modale');
    modale.classList.remove('vers-autre-fenetre');
    if (dehors(ev)) transfererModale(modale, ev, dx, dy);
  };
  document.body.classList.add('glisse-modale');
  document.addEventListener('pointermove', bouger);
  document.addEventListener('pointerup', lacher);
  e.preventDefault();
});
