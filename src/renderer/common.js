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
  engage: 'ENGAGÉ',
  sur_place: 'SUR PLACE',
  transport: 'TRANSPORT',
  indisponible: 'INDISPO',
};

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
function abonner(rendu) {
  let dernier = null;
  const appliquer = (etat) => {
    dernier = etat;
    rendu(etat);
  };
  window.samu.getEtat().then(appliquer);
  window.samu.onEtat(appliquer);
  setInterval(() => dernier && rendu(dernier), 1000);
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
