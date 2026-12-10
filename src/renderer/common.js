// Outils communs aux deux fenêtres : horloge, formatage, abonnement à l'état.
/* global window, document */

const pad2 = (n) => String(n).padStart(2, '0');

function formatHeure(ms, avecSecondes = false) {
  const d = new Date(ms);
  const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return avecSecondes ? `${hm}:${pad2(d.getSeconds())}` : hm;
}

function formatDate(ms) {
  const d = new Date(ms);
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

/** Barre du haut : « NOM Prénom - Fonction », mode de jeu et joueurs connectés. */
function majBarreTitre(etat) {
  const op = moi(etat);
  if (!op) return;
  const fonction = op.fonction === 'MR' ? 'Médecin régulateur' : 'ARM';
  const connectes = Object.values(etat.operateurs).filter((o) => o.connecte);
  let mode = '';
  if (INFOS && INFOS.mode === 'heberger') mode = ` — Hôte de la partie (${(INFOS.adresses || []).map((a) => `${a}:${INFOS.port}`).join(', ')})`;
  else if (INFOS && INFOS.mode === 'rejoindre') mode = ` — En réseau (${INFOS.adresse})`;
  if (connectes.length > 1) mode += ` — ${connectes.length} opérateurs connectés`;
  const texte = `${(op.nom || '').toUpperCase()} ${op.prenom || ''} - ${fonction}${mode}`;
  document.querySelectorAll('.barre-titre .operateur').forEach((el) => {
    if (el.textContent !== texte) el.textContent = texte;
  });
  document.body.classList.toggle('mode-mr', op.fonction === 'MR');
}

function abonner(rendu) {
  let dernier = null;
  const appliquer = (etat, evenement) => {
    dernier = etat;
    majBarreTitre(etat);
    if (REF) rendu(etat, evenement || null);
  };
  window.samu.getReferentiel().then((ref) => {
    REF = ref;
    if (dernier) rendu(dernier, null);
    else window.samu.getEtat().then((e) => appliquer(e));
  });
  window.samu.onEtat(appliquer);
  window.samu.getInfos().then((i) => { INFOS = i; });
  setInterval(() => dernier && REF && rendu(dernier, null), 1000);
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
      : `<p class="ligne ${l.qui.toLowerCase()}">${h} <b>${l.qui} :</b> ${echapper(l.texte)}</p>`;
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
  return `<div class="orientation" data-orientation="${d.id}">
    <b>${echapper(vehicules.map((v) => v.nom).join(' + '))} :</b>
    <select>${options}</select>
    <button type="button" class="btn btn-petit" data-orienter="${d.id}">Transporter</button>
    <button type="button" class="btn btn-petit" data-laisser="${d.id}">Laisser sur place</button>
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
    const aOrienter = etat.vehicules.filter((v) => v.dossierId === d.id && v.statut === 'bilan');
    const bilans = d.bilans.filter((b) => tous || !b.traite).slice().reverse();
    // Une seule décision d'orientation par dossier, sous le dernier bilan complet.
    const aDecider = bilans.find((b) => b.type === 'complet' && !b.traite);
    for (const b of bilans) {
      const flash = b.type === 'flash';
      blocs.push(`<div class="bilan ${flash ? 'flash' : ''} ${b.traite ? 'traite' : ''}">
        <div class="entete-bilan">
          <span>${formatHeure(b.a, true)} — BILAN ${flash ? 'FLASH' : 'COMPLET'} — ${echapper(b.vehicule)}</span>
          ${avecDossier ? `<a class="lien-dossier" data-dossier="${d.id}">Dossier ${echapper(d.numero)}</a>` : ''}
          ${flash && !b.traite ? `<button type="button" class="btn btn-petit" data-acquitter="${b.id}" data-dossier-bilan="${d.id}">Pris en compte</button>` : ''}
        </div>
        <div class="texte-bilan">${echapper(b.texte)}</div>
        ${flash && !b.traite ? '<div><i>Demande de renfort SMUR : engagez un moyen médicalisé depuis le dossier.</i></div>' : ''}
        ${b === aDecider && aOrienter.length ? htmlOrientation(d, aOrienter) : ''}
      </div>`);
    }
  }
  return blocs.join('') || '<div class="vide-bilans">Aucun bilan en attente.</div>';
}

/** Comme majHTML, mais conserve les hôpitaux déjà sélectionnés dans les listes. */
function majHTMLOrientation(el, html) {
  const choix = new Map([...el.querySelectorAll('[data-orientation] select')]
    .map((s) => [s.closest('[data-orientation]').dataset.orientation, s.value]));
  majHTML(el, html);
  el.querySelectorAll('[data-orientation]').forEach((o) => {
    const val = choix.get(o.dataset.orientation);
    if (val) o.querySelector('select').value = val;
  });
}

/** Traite les clics sur les boutons d'orientation et de bilan. Renvoie true si traité. */
function gererClicBilan(b) {
  if (b.dataset.orienter) {
    const select = b.closest('[data-orientation]').querySelector('select');
    window.samu.dispatch({ type: 'ORIENTER', dossierId: b.dataset.orienter, hopitalId: select.value });
    return true;
  }
  if (b.dataset.laisser) {
    window.samu.dispatch({ type: 'ORIENTER', dossierId: b.dataset.laisser, hopitalId: null });
    return true;
  }
  if (b.dataset.acquitter) {
    window.samu.dispatch({ type: 'ACQUITTER_BILAN', dossierId: b.dataset.dossierBilan, bilanId: b.dataset.acquitter });
    return true;
  }
  return false;
}
