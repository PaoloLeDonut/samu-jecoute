// Crise suicidaire en ligne : la personne qui appelle veut mourir, et elle
// ne dit pas où elle est. Tout passe par le lien qui se crée (ou non) avec
// celui qui décroche : écouter, l'appeler par son prénom, poser la question
// du suicide franchement, parler de ceux qui comptent. Un interrogatoire
// administratif, ou un silence, l'éloigne. Le lien n'est affiché nulle part :
// on l'entend dans ses réponses.
//
// La variante décrit la personne : { prenom, depart, ecoute, intention, moyen,
// deja, proche, raisons, eloigner, indice, lieu, arrivee, fuite }.
// {adresse} et {commune} sont remplacés par le lieu de l'appel.

const QUESTIONS = new Set(['crise_ecoute', 'crise_prenom', 'crise_intention', 'crise_moyen', 'crise_deja', 'crise_proche',
  'crise_raisons', 'crise_eloigner', 'crise_ou', 'crise_rester']);

// Questions de lieu : la personne en crise y répond comme à « Où êtes-vous ? ».
const LIEU = new Set(['adresse', 'commune', 'lieu', 'etage', 'acces', 'ouvrir']);

// Questions qu'on peut poser sans la braquer (elles parlent d'elle).
const PSY = new Set(['idees_noires', 'arme', 'suivi_psy', 'drogue', 'alcool', 'alcool_associe', 'produit', 'quantite_prise', 'heure_prise',
  'volontaire', 'lettre', 'conscient', 'respire']);

const DEPART = 30;
const MAX = 100;

const pick = (liste, random) => liste[Math.floor(random() * liste.length) % liste.length];

const AGACE = [
  'Vous me faites remplir un formulaire, là ?',
  'C\'est vraiment ça qui compte, maintenant ?',
  'Je m\'en fous de tout ça. Vous écoutez ce que je vous dis, ou pas ?',
];
const REFUS_LIEU = [
  'Ça ne vous regarde pas.',
  'Si je vous dis où je suis, vous allez m\'envoyer les flics. Non.',
  'Non. Je vous dirai pas où je suis.',
];
const SILENCE = [
  'Allô ?… Vous êtes encore là ?',
  'Vous voyez… même vous, vous en avez rien à faire.',
  '… (un long silence, on l\'entend respirer fort)',
  'Bon. Je crois que je vais raccrocher.',
];

/** État initial de la crise pour un appel. */
function demarrer(c) {
  return { lien: Number.isFinite(c.depart) ? c.depart : DEPART, faites: [], lieuDonne: false, eloigne: false };
}

/** Le lien, borné. */
function ajuster(etat, delta) {
  etat.lien = Math.max(0, Math.min(MAX, etat.lien + delta));
}

/**
 * Réponse de la personne en crise à une question, et effet sur le lien.
 * @returns {{ texte: string, delta: number } | null} null : question ordinaire, réponse habituelle (delta à appliquer à part)
 */
function repondre(c, etat, questionId, random = Math.random) {
  const l = etat.lien;
  const premiere = !etat.faites.includes(questionId);
  if (premiere) etat.faites.push(questionId);
  const id = LIEU.has(questionId) ? 'crise_ou' : questionId;
  switch (id) {
    case 'crise_ecoute':
      return { texte: l < 15 ? 'Écouter quoi ? Il n\'y a rien à écouter.' : c.ecoute, delta: premiere ? 14 : 4 };
    case 'crise_prenom':
      return { texte: l < 15 ? 'Ça sert à quoi, mon prénom ?' : `${c.prenom}. Appelez-moi ${c.prenom}.`, delta: premiere ? 10 : 0 };
    case 'crise_intention':
      // La question posée franchement ne pousse pas à l'acte : elle soulage souvent.
      return { texte: c.intention, delta: premiere ? 6 : 0 };
    case 'crise_moyen':
      return { texte: l < 25 ? 'Qu\'est-ce que ça change ?' : c.moyen, delta: l >= 35 ? 2 : 0 };
    case 'crise_deja':
      return { texte: l < 20 ? 'Laissez-moi tranquille.' : c.deja, delta: 0 };
    case 'crise_proche':
      return { texte: l < 25 ? 'Personne. Ils s\'en foutent tous.' : c.proche, delta: l >= 25 ? (premiere ? 10 : 3) : 2 };
    case 'crise_raisons':
      if (l < 40) return { texte: 'Rien. Rien ne me retient, vous comprenez pas.', delta: -3 };
      return { texte: c.raisons, delta: premiere ? 10 : 2 };
    case 'crise_eloigner':
      if (l < 60) return { texte: 'Non. Arrêtez de me dire ce que je dois faire.', delta: -6 };
      etat.eloigne = true;
      return { texte: c.eloigner, delta: premiere ? 8 : 0 };
    case 'crise_ou':
      if (l < 40) return { texte: pick(REFUS_LIEU, random), delta: -5 };
      if (l < 70) return { texte: c.indice, delta: 0 };
      etat.lieuDonne = true;
      return { texte: c.lieu, delta: 5 };
    case 'crise_rester':
      return { texte: l < 30 ? 'Ouais… on verra.' : 'D\'accord… restez, oui. Ne raccrochez pas.', delta: premiere ? 8 : 3 };
    default:
      if (PSY.has(questionId)) return null;
      // Questions administratives : elle se ferme si le lien est fragile.
      if (l < 40) return { texte: pick(AGACE, random), delta: -6 };
      return null;
  }
}

/** Effet sur le lien d'une question ordinaire à laquelle elle répond normalement. */
function deltaOrdinaire(questionId) {
  return PSY.has(questionId) ? 1 : -1;
}

/** Silence trop long de l'ARM : elle s'éloigne. */
function silence(etat, random = Math.random) {
  ajuster(etat, -7);
  return etat.lien <= 0 ? 'Laissez tomber. Au revoir.' : pick(SILENCE, random);
}

/** Les secours arrivent auprès d'elle. */
function arrivee(c, etat) {
  return etat.lien >= 35
    ? { texte: c.arrivee || 'Il y a des gens qui arrivent… D\'accord. Je vais leur parler.', reste: true }
    : { texte: c.fuite || 'Vous m\'avez envoyé quelqu\'un… Je raccroche.', reste: false };
}

module.exports = { QUESTIONS, DEPART, demarrer, ajuster, repondre, deltaOrdinaire, silence, arrivee };
