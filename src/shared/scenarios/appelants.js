// Appelants particuliers : celui qui ne sait pas où il est (à guider avec
// des repères), l'étranger qui parle mal français, l'enfant qui appelle
// seul pour un parent. Le « trait » est tiré au début de l'appel et
// transforme les réponses (sans changer ce qui arrive à la victime).

const PRENOMS_ENFANTS = [['Lucas', 'il'], ['Emma', 'elle'], ['Nathan', 'il'], ['Jade', 'elle'], ['Adam', 'il'], ['Lina', 'elle'], ['Tom', 'il'], ['Chloé', 'elle']];
const LIEUX_EXTERIEURS = ['rue', 'route', 'nature', 'public'];

const sans = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Âge de la victime en années, d'après la réponse « âge » (null si inconnu). */
function ageAnnees(texte) {
  const t = sans(texte);
  if (/mois|semaine|jours|bebe|nourrisson/.test(t)) return 0;
  const m = t.match(/(\d{1,3})\s*ans/);
  return m ? Number(m[1]) : null;
}

/**
 * Tire le trait de l'appelant (ou null).
 * @param {object} o { scenario, variante, profil, reponse(q), random }
 */
function tirerTrait({ scenario, profil, reponse, random }) {
  if (scenario.soignant || scenario.ligne || scenario.novi) return null;
  const type = scenario.lieuType;
  const age = ageAnnees(reponse('age'));
  const r = random();
  // L'enfant appelle pour son parent qui ne répond plus (à la maison).
  if (['domicile', 'appartement'].includes(type) && !profil.enfant && !profil.bebe && age !== null && age >= 25 && age < 85
    && ['aucune', 'alteree'].includes(profil.conscience) && !profil.decede && r < 0.15) {
    const [prenom, genreEnfant] = PRENOMS_ENFANTS[Math.floor(random() * PRENOMS_ENFANTS.length)];
    const parent = profil.g.il === 'il' ? (age >= 60 ? 'mon papi' : 'mon papa') : (age >= 60 ? 'ma mamie' : 'ma maman');
    return { type: 'enfant', prenom, genre: genreEnfant, age: 6 + Math.floor(random() * 4), parent, connaitAdresse: random() < 0.6 };
  }
  // Perdu : dehors, ne sait pas dire où il est.
  if (LIEUX_EXTERIEURS.includes(type) && r < 0.1) return { type: 'perdu', lieu: type, connaitCommune: random() < 0.5 };
  if (r > 0.985) return { type: 'etranger' };
  return null;
}

/** Phrase d'accroche selon le trait (null = celle du scénario). */
function pitchTrait(trait, pitch, profil) {
  if (!trait) return null;
  if (trait.type === 'enfant') {
    const { il } = profil.g;
    return profil.conscience === 'aucune'
      ? `Allô ?… C'est ${trait.prenom}… ${cap(trait.parent)}, ${il} répond plus… ${il} est par terre et ${il} se réveille pas…`
      : `Allô ?… C'est ${trait.prenom}… ${cap(trait.parent)}, ${il} est toute bizarre, ${il} me parle pas normal…`.replace(/toute bizarre/, il === 'il' ? 'tout bizarre' : 'toute bizarre');
  }
  if (trait.type === 'etranger') return `Allô… pardon… je parle pas bien français… ${simplifier(pitch)} Aidez, s'il vous plaît !`;
  return null;
}

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Phrase courte, sans subtilités : comme un étranger qui cherche ses mots. */
function simplifier(texte) {
  let t = String(texte).split(/(?<=[.!?…])\s/)[0];
  t = t.replace(/\bne\s+(\S+)\s+(pas|plus|rien|jamais)\b/gi, '$1 $2')
    .replace(/\bn'(\S+)\s+(pas|plus|rien|jamais)\b/gi, '$1 $2')
    .replace(/\bje ne\b/gi, 'je').replace(/\bil y a\b/gi, 'y a').replace(/est-ce que /gi, '')
    .replace(/,\s.*$/, '').replace(/[.!?…]+$/, '');
  return `${t}…`;
}

/** Repères visuels donnés par quelqu'un de perdu. */
function reperes(lieu) {
  if (lieu === 'route') return 'Il y a des vignes partout, un rond-point un peu plus loin, et on vient de passer un panneau « {commune} ».';
  if (lieu === 'nature') return 'Des arbres, un chemin de terre… on voit le clocher d\'un village en bas, c\'est {commune} je crois.';
  return 'Il y a une boulangerie et une pharmacie en face, et une église un peu plus loin.';
}

/**
 * Transforme la réponse de l'appelant selon son trait.
 * @param {object|null} trait
 * @param {string} questionId
 * @param {string} texte réponse normale
 * @param {object} profil profil de la victime
 * @param {() => number} random
 */
function transformer(trait, questionId, texte, profil, random) {
  if (!trait) return texte;
  if (trait.type === 'perdu') return reponsePerdu(trait, questionId, texte);
  if (trait.type === 'etranger') {
    if (['adresse', 'commune', 'gps', 'panneau'].includes(questionId)) return `${simplifier(texte)} … c'est ça ?`;
    if (random() < 0.25) return 'Pardon ? Je comprends pas… vous répétez, doucement ?';
    return simplifier(texte);
  }
  if (trait.type === 'enfant') return reponseEnfant(trait, questionId, texte, profil, random);
  return texte;
}

function reponsePerdu(trait, questionId, texte) {
  switch (questionId) {
    case 'adresse': return 'Je sais pas exactement… je suis pas d\'ici, je sais pas où on est !';
    case 'commune': return trait.connaitCommune ? 'Je crois qu\'on est vers {commune}… je suis pas sûr.' : 'Aucune idée, on roulait depuis un moment… on est perdus !';
    case 'reperes': return reperes(trait.lieu);
    case 'panneau': return trait.lieu === 'nature' ? 'Il y a un petit panneau de randonnée… attendez… c\'est marqué « {commune} » avec une flèche, et le chemin descend.' : 'Attendez, je regarde… voilà, c\'est marqué « {rue} » sur la plaque.';
    case 'gps': return 'Attendez… sur le plan du téléphone… ça dit {adresse}, à {commune} !';
    case 'acces': return 'Je vous fais des signes, je suis au bord, avec mon téléphone allumé.';
    default: return texte;
  }
}

function reponseEnfant(trait, questionId, texte, profil, random) {
  const { il, Il } = profil.g;
  const parent = trait.parent;
  switch (questionId) {
    case 'conscient':
      return profil.conscience === 'aucune' ? `${Il} répond pas… je l'appelle, je le secoue, ${il} bouge pas…`.replace('je le secoue', il === 'il' ? 'je le secoue' : 'je la secoue')
        : `${Il} ouvre les yeux mais ${il} dit des trucs bizarres…`;
    case 'respire':
    case 'respire_normal':
      if (profil.respiration === 'absente') return `Je sais pas… ${il} fait pas de bruit… ${il} bouge pas le ventre…`;
      if (profil.respiration === 'anormale') return `${Il} respire bizarre, très fort, avec du bruit…`;
      return 'Oui je crois… son ventre il bouge.';
    case 'age': {
      const m = String(texte).match(/(\d+)\s*ans/);
      return m && random() < 0.6 ? `Je crois qu'${il} a ${m[1]} ans…` : `Je sais pas… ${il} est grand${il === 'il' ? '' : 'e'}…`;
    }
    case 'adresse': return trait.connaitAdresse ? 'J\'habite {adresse} ! C\'est la maîtresse qui m\'a appris.' : 'Je sais pas… c\'est à côté de l\'école…';
    case 'commune': return trait.connaitAdresse ? 'À {commune}.' : 'Je sais pas…';
    case 'nom_appelant': return `${trait.prenom}. J'ai ${trait.age} ans.`;
    case 'qualite': return `C'est ${parent}.`;
    case 'aupres': return `Oui, je suis à côté de ${parent}.`;
    case 'entourage': return 'Non… y a que moi. Mon frère il dort.';
    case 'ouvrir': return 'Oui, je peux ouvrir la porte, j\'arrive à la clé.';
    case 'sexe': return `C'est ${parent}.`;
    case 'saigne_abondamment': return /oui/i.test(texte) && !/non/i.test(texte) ? 'Oui… y a du sang…' : 'Non, y a pas de sang.';
    default: return random() < 0.7 ? 'Je sais pas…' : 'Je sais pas… vous venez ?';
  }
}

/** Réponse de l'appelant à une consigne, selon son trait (null = normale). */
function consigneTrait(trait, consigneId, profil) {
  if (!trait) return null;
  if (trait.type === 'enfant') {
    const { il, le } = profil.g;
    if (consigneId === 'rcp') return 'J\'appuie… sur la poitrine… comme ça ? Un, deux, trois… c\'est dur… je continue…';
    if (consigneId === 'pls') return `Je… j'essaie de ${le} tourner… ${il} est lourd${il === 'il' ? '' : 'e'}… voilà, sur le côté.`;
    if (consigneId === 'accueil') return 'D\'accord, je vais ouvrir la porte.';
    return 'D\'accord… je fais ce que vous dites…';
  }
  if (trait.type === 'etranger') return 'Euh… oui… d\'accord… je fais…';
  return null;
}

module.exports = { tirerTrait, pitchTrait, transformer, consigneTrait, simplifier, ageAnnees };
