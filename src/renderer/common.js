// Outils communs aux deux fenêtres : horloge, formatage, abonnement à l'état.
/* global saisieProgiciel, window, document, HORAIRES */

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
const libelleStatutAppel = (a) => (a.perdu ? 'Perdu (raccroché)' : LIBELLES_STATUT_APPEL[a.statut]);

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

// ---- Clavier : son des touches et saisie « progiciel » ----

let audioClavier = null;
let sonsClavier = null;

/**
 * Sons de clavier mécanique, fabriqués une fois : l'enfoncement (clic de
 * l'interrupteur, choc de la touche en butée, résonance du boîtier) et le
 * relâchement, plus sourd et plus grave pour la barre d'espace et Entrée.
 */
function fabriquerSonsClavier(ctx) {
  const sr = ctx.sampleRate;
  const tampon = (dureeS, fn) => {
    const b = ctx.createBuffer(1, Math.floor(sr * dureeS), sr);
    const d = b.getChannelData(0);
    let bas = 0;
    let haut = 0;
    let precedent = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const bruit = Math.random() * 2 - 1;
      bas += (bruit - bas) * 0.08; // bruit filtré (grave)
      haut = bruit - precedent; // bruit dérivé (aigu, « clic »)
      precedent = bruit;
      d[i] = fn(t, bruit, bas, haut);
    }
    // Normalisation.
    let max = 0;
    for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
    if (max) for (let i = 0; i < d.length; i++) d[i] /= max;
    return b;
  };
  const env = (t, debut, tau) => (t < debut ? 0 : Math.exp(-(t - debut) / tau));
  const enfoncement = (grave) => {
    const f = (grave ? 120 : 190) + Math.random() * 50; // résonance du boîtier
    const choc = 0.006 + Math.random() * 0.004; // la touche touche le fond
    return tampon(0.09, (t, bruit, bas, haut) => 0.5 * haut * env(t, 0, 0.0012)
      + 0.9 * haut * env(t, choc, 0.0018)
      + (grave ? 1.6 : 1.1) * bas * env(t, choc, grave ? 0.014 : 0.008)
      + 0.45 * Math.sin(2 * Math.PI * f * t) * env(t, choc, grave ? 0.03 : 0.018)
      + (grave ? 0.25 * bruit * env(t, choc + 0.012, 0.006) : 0)); // cliquetis du stabilisateur
  };
  const relachement = (grave) => tampon(0.05, (t, bruit, bas, haut) => 0.6 * haut * env(t, 0, 0.0015)
    + 0.8 * bas * env(t, 0.001, grave ? 0.01 : 0.005)
    + 0.25 * Math.sin(2 * Math.PI * (grave ? 140 : 230) * t) * env(t, 0.001, 0.012));
  return {
    bas: Array.from({ length: 6 }, () => enfoncement(false)),
    haut: Array.from({ length: 4 }, () => relachement(false)),
    basGrave: Array.from({ length: 3 }, () => enfoncement(true)),
    hautGrave: Array.from({ length: 2 }, () => relachement(true)),
  };
}

const TOUCHES_GRAVES = [' ', 'Enter', 'Backspace', 'Tab', 'Delete'];

/** Joue un son de touche : `bas` (enfoncée) ou `haut` (relâchée). */
function sonTouche(sens = 'bas', touche = '') {
  try {
    audioClavier = audioClavier || new AudioContext();
    const ctx = audioClavier;
    sonsClavier = sonsClavier || fabriquerSonsClavier(ctx);
    const grave = TOUCHES_GRAVES.includes(touche);
    const liste = sonsClavier[`${sens}${grave ? 'Grave' : ''}`];
    const source = ctx.createBufferSource();
    source.buffer = liste[Math.floor(Math.random() * liste.length)];
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 5500 + Math.random() * 2500;
    const gain = ctx.createGain();
    gain.gain.value = (sens === 'bas' ? 0.32 : 0.13) * (grave ? 1.2 : 1) * (0.85 + Math.random() * 0.3);
    source.connect(filtre).connect(gain).connect(ctx.destination);
    source.start();
  } catch {
    // pas de son disponible : tant pis
  }
}
const MODIFICATEURS = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph'];
document.addEventListener('keydown', (e) => {
  if (e.repeat || MODIFICATEURS.includes(e.key)) return;
  sonTouche('bas', e.key);
}, true);
document.addEventListener('keyup', (e) => {
  if (MODIFICATEURS.includes(e.key)) return;
  sonTouche('haut', e.key);
}, true);

/** Champs où l'on tape du texte (pas les mots de passe ni les nombres). */
const estChampTexte = (el) => (el.tagName === 'TEXTAREA'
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
  if (INFOS && INFOS.mode === 'heberger') mode = ` — Hôte de la partie (${(INFOS.adresses || []).map((a) => `${a}:${INFOS.port}`).join(', ')})`;
  else if (INFOS && INFOS.mode === 'rejoindre') mode = ` — En réseau (${INFOS.adresse})`;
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
  window.samu.getReferentiel().then((ref) => {
    REF = ref;
    if (dernier) rendu(dernier, null);
    else window.samu.getEtat().then((e) => appliquer(e));
  });
  window.samu.onEtat(appliquer);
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
    return { lat: m.depart.lat + (m.arrivee.lat - m.depart.lat) * f, lon: m.depart.lon + (m.arrivee.lon - m.depart.lon) * f };
  }
  return v.position;
}

/** Délai estimé (ms) pour qu'un moyen engageable arrive sur un lieu. */
function delaiArriveeMs(v, lieu, now = Date.now()) {
  const t = REF.typesMoyens[v.type];
  const km = distanceKm(positionVehicule(v, now), lieu) * t.detour;
  const declenchement = v.statut === 'retour' ? 0 : t.declenchementS * 1000 * REF.echelleTrajets;
  return declenchement + Math.max(20000, (km / t.vitesseKmh) * 3600 * 1000 * REF.echelleTrajets);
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
    return l.qui === 'SYSTEME'
      ? `<p class="ligne systeme">${h} *** ${echapper(l.texte)} ***</p>`
      : `<p class="ligne ${l.qui.toLowerCase()} ${l.urgent ? 'urgent' : ''}">${h} <b>${l.qui} :</b> ${echapper(l.texte)}</p>`;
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
function htmlOrientation(d, vehicules) {
  const options = hopitauxProches(positionVehicule(vehicules[0])).map(({ h, km }) => {
    const services = h.services.map((s) => REF.services[s]).join(', ') || 'sans urgences vitales';
    return `<option value="${h.id}">${echapper(h.court)} — ${km.toFixed(0)} km — ${echapper(services)}</option>`;
  }).join('');
  // Une équipe médicale sur place : accompagne-t-elle le transport ?
  const medicale = vehicules.some((v) => ['VLM', 'AR', 'AR_PED', 'VLSM'].includes(v.type));
  return `<div class="orientation" data-orientation="${d.id}">
    <b>${echapper(vehicules.map((v) => v.nom).join(' + '))} :</b>
    <select>${options}</select>
    <button type="button" class="btn btn-petit" data-orienter="${d.id}">Transporter</button>
    <button type="button" class="btn btn-petit" data-laisser="${d.id}">Laisser sur place</button>
    ${medicale ? `<label class="option-transport" title="Décoché : l'équipe médicale fait retour base, seul le VSAV / l'ASSU transporte">
      <input type="checkbox" data-smur-transporte checked> SMUR / infirmier dans le transport</label>` : ''}
  </div>`;
}

/**
 * Bilans d'un ou plusieurs dossiers, avec les décisions à prendre.
 * @param {Array} dossiers
 * @param {object} etat
 * @param {boolean} [avecDossier] afficher le n° de dossier (vue globale)
 */
function htmlBilans(dossiers, etat, { avecDossier = false, tous = false } = {}) {
  const blocs = [];
  for (const d of dossiers) {
    if (d.novi && (tous || !d.novi.termineA)) blocs.push(htmlNovi(d, etat, avecDossier));
    if (d.effecteur && ['en_route', 'sur_place'].includes(d.effecteur.statut)) {
      const e = d.effecteur;
      blocs.push(`<div class="bilan effecteur-en-cours">
        <div class="entete-bilan"><span>${echapper(e.nom)} — ${e.statut === 'en_route' ? `visite à domicile, arrivée vers ${formatHeure(e.arriveeA)}` : 'sur place, examen en cours'}</span>
        ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}</div></div>`);
    }
    const aOrienter = etat.vehicules.filter((v) => v.dossierId === d.id && ['bilan', 'sur_place'].includes(v.statut));
    const bilans = d.bilans.filter((b) => tous || !b.traite).slice().reverse();
    // Une seule décision d'orientation par dossier, sous le dernier bilan
    // complet, et seulement quand aucun SMUR engagé n'est attendu.
    const smurAttendu = etat.vehicules.find((v) => v.dossierId === d.id && BILANTEURS.includes(v.type)
      && ['alerte', 'en_route', 'sur_place'].includes(v.statut));
    const flashEnAttente = d.bilans.some((b) => b.type === 'flash' && !b.traite);
    const aDecider = !smurAttendu && !flashEnAttente && bilans.find((b) => b.type === 'complet' && !b.traite);
    // Secouristes sur place qui attendent l'équipe médicale.
    const attendent = aOrienter.filter((v) => !BILANTEURS.includes(v.type));
    if (!tous && smurAttendu && attendent.length && !flashEnAttente) {
      blocs.push(`<div class="bilan attente-smur">
        <div class="entete-bilan"><span>${echapper(attendent.map((v) => v.nom).join(' + '))} sur place — en attente du bilan de ${echapper(smurAttendu.nom)}</span>
        ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}</div>
      </div>`);
    }
    for (const b of bilans) {
      const flash = b.type === 'flash';
      const titre = { flash: 'BILAN FLASH', complet: 'BILAN COMPLET', novi: 'BILAN DE RECONNAISSANCE', effecteur: 'VISITE MÉDICALE' }[b.type] || 'BILAN';
      blocs.push(`<div class="bilan ${flash ? 'flash' : ''} ${b.type === 'novi' ? 'flash bilan-novi' : ''} ${b.niveau || ''} ${b.traite ? 'traite' : ''}">
        <div class="entete-bilan">
          <span>${formatHeure(b.a, true)} — ${titre} — ${echapper(b.vehicule)}${b.niveau === 'medical' && b.type !== 'effecteur' ? ' (médical)' : b.niveau === 'infirmier' ? ' (infirmier)' : ''}</span>
          ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}
          ${flash && !b.traite ? `<button type="button" class="btn btn-petit" data-acquitter="${b.id}" data-dossier-bilan="${d.id}" title="Le renfort n'est pas engagé : les secouristes poursuivent et passeront leur bilan complet">Pas de renfort SMUR</button>` : ''}
          ${['novi', 'effecteur'].includes(b.type) && !b.traite ? `<button type="button" class="btn btn-petit" data-acquitter="${b.id}" data-dossier-bilan="${d.id}">Pris en compte</button>` : ''}
        </div>
        <div class="texte-bilan">${echapper(b.texte)}</div>
        ${flash && !b.traite ? '<div class="consigne-bilan"><b>Demande de renfort SMUR :</b> engagez un VLM, une AR ou un VLSM (le bilan disparaîtra et c\'est l\'équipe médicale qui demandera l\'orientation), ou refusez le renfort.</div>' : ''}
        ${b.suite ? `<div class="suite-bilan">→ ${echapper(b.suite)}</div>` : ''}
        ${b === aDecider && aOrienter.some((v) => v.statut === 'bilan') ? htmlOrientation(d, aOrienter) : ''}
      </div>`);
    }
  }
  return blocs.join('') || '<div class="vide-bilans">Aucun bilan en attente.</div>';
}

/** Comme majHTML, mais conserve les hôpitaux déjà sélectionnés dans les listes. */
function majHTMLOrientation(el, html) {
  const choix = new Map([...el.querySelectorAll('[data-orientation]')].map((o) => {
    const c = o.querySelector('[data-smur-transporte]');
    return [o.dataset.orientation, { hopital: o.querySelector('select').value, smur: c ? c.checked : null }];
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
    o.querySelector('select').value = val.hopital;
    const c = o.querySelector('[data-smur-transporte]');
    if (c && val.smur !== null) c.checked = val.smur;
  });
}

/** Traite les clics sur les boutons d'orientation et de bilan. Renvoie true si traité. */
function gererClicBilan(b) {
  if (b.dataset.orienter) {
    const bloc = b.closest('[data-orientation]');
    const option = bloc.querySelector('[data-smur-transporte]');
    window.samu.dispatch({
      type: 'ORIENTER',
      dossierId: b.dataset.orienter,
      hopitalId: bloc.querySelector('select').value,
      smurTransporte: option ? option.checked : true,
    });
    return true;
  }
  if (b.dataset.laisser) {
    window.samu.dispatch({ type: 'ORIENTER', dossierId: b.dataset.laisser, hopitalId: null });
    return true;
  }
  if (b.dataset.acquitter) {
    window.samu.dispatch({ type: 'REFUSER_SMUR', dossierId: b.dataset.dossierBilan, bilanId: b.dataset.acquitter });
    return true;
  }
  if (b.dataset.trier) {
    window.samu.dispatch({ type: 'TRIER_VICTIME', dossierId: b.dataset.dossierNovi, victimeId: b.dataset.victime, categorie: b.dataset.trier });
    return true;
  }
  if (b.dataset.evacuer || b.dataset.laisserVictime) {
    const ligne = b.closest('[data-ligne-victime]');
    const val = (k) => { const x = ligne && ligne.querySelector(`[data-champ="${k}"]`); return x ? x.value : ''; };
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
  const restantes = n.victimes.filter((x) => x.statut === 'sur_place').length;
  const lignes = n.victimes.map((x) => {
    const tri = CATEGORIES_TRI.map((c) => `<button type="button" class="btn btn-petit btn-tri tri-${c} ${x.tri === c ? 'actif' : ''}"
      data-trier="${c}" data-victime="${x.id}" data-dossier-novi="${d.id}" title="${TITRES_TRI[c]}" ${x.statut === 'sur_place' ? '' : 'disabled'}>${LIBELLES_TRI[c]}</button>`).join('');
    let action;
    if (x.statut === 'sur_place') {
      action = `<select data-champ="vehicule" data-garder="${d.id}-${x.id}-v" ${optTransport ? '' : 'disabled'}>${optTransport || '<option value="">aucun moyen de transport sur place</option>'}</select>
        <select data-champ="accompagnant" data-garder="${d.id}-${x.id}-a">${optAcc}</select>
        <select data-champ="hopital" data-garder="${d.id}-${x.id}-h">${optHop}</select>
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
  return `<div class="bilan novi">
    <div class="entete-bilan"><span>PLAN NOVI — ${echapper(n.titre)} — ${etatPlan} — ${restantes} victime(s) à prendre en charge</span>${lien}</div>
    <table class="table table-novi"><tbody>${lignes}</tbody></table>${bilanFin}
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
    return `<button type="button" class="btn btn-petit btn-decision ${choisi ? 'fait' : ''} ${disp.ouvert ? '' : 'ferme'}" data-decision="${type}"
      ${d ? `data-dossier-cible="${d.id}"` : ''} ${ok && disp.ouvert ? '' : 'disabled'} title="${echapper(`${e.label}${disp.raison ? ` — ${disp.raison}` : ''}`)}">${echapper(e.court)}</button>`;
  }).join('');
  return `<span class="titre-decisions">DÉCISION MÉDICALE :</span>${boutons}`;
}

const BILANTEURS = ['VLM', 'VLSM', 'AR', 'AR_PED', 'HELI'];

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
function htmlPartenaires(d, actif = true) {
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
      ${ok && !(d && d.noviDeclareA) ? '' : 'disabled'} title="Déclencher le plan NOVI (nombreuses victimes) : DSM, PMA, alerte des hôpitaux">${d && d.noviDeclareA ? 'NOVI ✔' : 'Plan NOVI'}</button>`;
}

function gererClicPartenaires(b) {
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
  perdu: { onde: 'sawtooth', notes: [[392, 0, 0.18], [311, 0.2, 0.35]], volume: 0.06 },
  novi: { onde: 'square', notes: [[988, 0, 0.12], [740, 0.14, 0.12], [988, 0.28, 0.12], [740, 0.42, 0.12], [988, 0.56, 0.25]], volume: 0.06 },
  meteo: { onde: 'triangle', notes: [[330, 0, 0.3], [262, 0.3, 0.4]], volume: 0.08 },
};

function jouerNotif(type) {
  const son = SONS_NOTIF[type];
  if (!son) return;
  try {
    audioNotif = audioNotif || new AudioContext();
    const t = audioNotif.currentTime;
    for (const [f, debut, duree] of son.notes) {
      const osc = audioNotif.createOscillator();
      const gain = audioNotif.createGain();
      osc.type = son.onde;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t + debut);
      gain.gain.exponentialRampToValueAtTime(son.volume, t + debut + 0.02);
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
  perdu: 'APPEL PERDU', novi: 'PLAN NOVI', meteo: 'MÉTÉO',
};

/** Affiche les nouvelles notifications (et les sonne dans la fenêtre principale). */
function majNotifications(etat) {
  const liste = etat.notifications || [];
  const max = liste.reduce((m, n) => Math.max(m, n.id), 0);
  // Premier état reçu : on n'affiche pas l'historique.
  if (derniereNotif === null) { derniereNotif = max; return; }
  const nouvelles = liste.filter((n) => n.id > derniereNotif && (n.pour !== 'MR' || estMR(etat)));
  derniereNotif = Math.max(derniereNotif, max);
  if (!nouvelles.length) return;
  let zone = document.querySelector('.notifications');
  if (!zone) {
    zone = document.createElement('div');
    zone.className = 'notifications';
    document.body.appendChild(zone);
    zone.addEventListener('pointerdown', (e) => {
      const n = e.target.closest('.notif');
      if (!n) return;
      if (n.dataset.dossier && window.samu.ouvrirDossier) window.samu.ouvrirDossier(n.dataset.dossier);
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
    setTimeout(() => el.classList.add('sortie'), 8000);
    setTimeout(() => el.remove(), 8600);
  }
  while (zone.children.length > 5) zone.lastChild.remove();
  // Le son n'est joué que par la fenêtre principale (pas en double).
  if (document.body.classList.contains('fenetre1')) jouerNotif(nouvelles[nouvelles.length - 1].type);
}

// ---- Session de l'hôte : rythme des appels (menu discret) ----

const RYTHMES = [
  [0.4, 'Très calme'], [0.7, 'Calme'], [1, 'Normal'], [1.6, 'Soutenu'], [2.5, 'Intense'], [4, 'Afflux massif'],
];

/** Ajoute « Session hôte » au menu, pour la partie hébergée sur ce PC. */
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
  panneau.className = 'panneau-hote';
  panneau.hidden = true;
  panneau.innerHTML = `<b>Session hôte</b>
    <label>Arrivée des appels
      <select data-rythme>${RYTHMES.map(([r, l]) => `<option value="${r}">${l} (×${r})</option>`).join('')}</select></label>
    <label><input type="checkbox" data-pause> Mettre les appels en pause</label>
    <label>Heure de jeu
      <select data-heure><option value="">— inchangée —</option><option value="reelle">Heure réelle</option>
      ${[8, 12, 17, 20, 22, 0, 3, 6].map((h) => `<option value="${h}">Commencer à ${pad2(h)} h 00${h >= 21 || h < 7 ? ' (nuit)' : ''}</option>`).join('')}</select></label>
    <label>Météo
      <select data-meteo><option value="">— inchangée —</option><option value="clair">Temps clair</option>
      <option value="orage">Orages (hélicos au sol)</option><option value="brouillard">Brouillard (hélicos au sol)</option>
      <option value="vent">Vent violent (hélicos au sol)</option></select></label>
    <button type="button" class="btn btn-petit" data-appel-immediat>Faire sonner un appel maintenant</button>
    <button type="button" class="btn btn-petit" data-novi-immediat title="Accident de car, incendie d'immeuble, intoxication collective…">Déclencher un afflux de victimes (NOVI)</button>
    <div class="info-hote"></div>`;
  document.body.appendChild(panneau);
  entree.addEventListener('click', () => {
    panneau.hidden = !panneau.hidden;
    const r = entree.getBoundingClientRect();
    panneau.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - 262))}px`;
    panneau.style.top = `${r.bottom + 2}px`;
  });
  panneau.querySelector('[data-rythme]').addEventListener('change', (e) => {
    window.samu.dispatch({ type: 'REGLER_SESSION', rythmeAppels: Number(e.target.value) });
  });
  panneau.querySelector('[data-pause]').addEventListener('change', (e) => {
    window.samu.dispatch({ type: 'REGLER_SESSION', pause: e.target.checked });
  });
  panneau.querySelector('[data-appel-immediat]').addEventListener('click', () => window.samu.dispatch({ type: 'SIMULER_APPEL' }));
  panneau.querySelector('[data-novi-immediat]').addEventListener('click', () => window.samu.dispatch({ type: 'SIMULER_NOVI' }));
  panneau.querySelector('[data-heure]').addEventListener('change', (e) => {
    if (e.target.value === '') return;
    window.samu.dispatch({ type: 'REGLER_SESSION', heureDebut: e.target.value === 'reelle' ? 'reelle' : Number(e.target.value) });
    e.target.value = '';
  });
  panneau.querySelector('[data-meteo]').addEventListener('change', (e) => {
    if (e.target.value === '') return;
    window.samu.dispatch({ type: 'REGLER_SESSION', meteo: e.target.value });
    e.target.value = '';
  });
  document.addEventListener('pointerdown', (e) => {
    if (!panneau.hidden && !e.target.closest('.panneau-hote') && !e.target.closest('.menu-hote')) panneau.hidden = true;
  });
}

function majSessionHote(etat) {
  const panneau = document.querySelector('.panneau-hote');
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
  const connectes = Object.values(etat.operateurs).filter((o) => o.connecte);
  panneau.querySelector('.info-hote').textContent = `${connectes.length} joueur(s) connecté(s) : ${connectes.map((o) => o.poste).join(', ')}`;
}
