// Réalisme des appels : qualité de ligne, bruits de fond, appelant qui
// minimise, interlocuteur qui change en cours d'appel.
//
// Fonctions pures (le hasard est fourni par le moteur) : le moteur décide
// quand les appliquer.

const sans = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const choisir = (liste, random) => liste[Math.floor(random() * liste.length)];

// ---- Qualité de ligne ---------------------------------------------------------

/**
 * Qualité de la ligne d'un nouvel appel : 'gresille' (ligne qui grésille),
 * 'zone_blanche' (portable qui capte mal, la communication finit par couper),
 * 'autoroute' (bruit de circulation), ou null (ligne normale).
 */
function tirerQualite({ lieuType, texteLieu = '' }, random) {
  const r = random();
  const route = lieuType === 'route' || /autoroute|a9|a75|a750|rocade|nationale|voie rapide/.test(sans(texteLieu));
  if (route && r < 0.45) return 'autoroute';
  if (['nature', 'route'].includes(lieuType) && r < 0.6) return 'zone_blanche';
  if (r < 0.03) return 'zone_blanche';
  if (r < 0.10) return 'gresille';
  return null;
}

const LIBELLES_QUALITE = {
  gresille: 'Ligne de mauvaise qualité',
  zone_blanche: 'Réseau mobile faible',
  autoroute: 'Bruit de circulation',
};

/**
 * Texte de l'appelant tel qu'on l'entend sur une mauvaise ligne : des mots
 * manquent, la ligne grésille (« … crr… »).
 */
function degrader(texte, qualite, random) {
  const t = String(texte);
  if (!qualite) return t;
  if (qualite === 'autoroute') {
    // Bruit de circulation : parfois il faut répéter, mais le texte passe.
    if (random() < 0.25) return `${choisir(['(bruit de moteurs) ', '(un camion passe) ', '(klaxon) '], random)}${t}`;
    if (random() < 0.12) return `Quoi ?… Je vous entends mal, il y a trop de bruit ! … ${t}`;
    return t;
  }
  const proba = qualite === 'gresille' ? 0.5 : 0.35;
  if (random() >= proba) return t;
  const mots = t.split(/\s+/);
  if (mots.length < 4) return `${t} … crr…`;
  const perte = qualite === 'gresille' ? 0.22 : 0.15;
  const sortie = [];
  let trou = false;
  mots.forEach((m, i) => {
    // Le premier mot passe toujours, pour que la phrase reste reconnaissable.
    if (i > 0 && random() < perte) {
      if (!trou) sortie.push(random() < 0.5 ? '… crr…' : '…');
      trou = true;
    } else {
      sortie.push(m);
      trou = false;
    }
  });
  return sortie.join(' ');
}

const COUPURE_ZONE_BLANCHE = 'Allô ?… Allô ?! Ça a coupé, je n\'ai presque pas de réseau ici ! Je me suis déplacé, là ça devrait aller…';

// ---- Bruits de fond -------------------------------------------------------------

const FONDS = {
  domicile: ['(une télévision allumée en fond)', '(un chien aboie)', '(quelqu\'un pleure à côté)', '(une porte claque)', '(la radio joue en fond)'],
  appartement: ['(une télévision allumée en fond)', '(un chien aboie dans l\'appartement)', '(des voisins parlent dans l\'escalier)', '(l\'interphone sonne)'],
  rue: ['(une sirène au loin)', '(des klaxons)', '(des passants parlent autour)', '(un bus passe)'],
  route: ['(des voitures passent à toute vitesse)', '(un poids lourd passe tout près)', '(des klaxons)', '(le vent souffle fort)'],
  travail: ['(des machines tournent)', '(des collègues parlent fort)', '(un bip de chariot élévateur)'],
  public: ['(de la musique et des voix)', '(une annonce au haut-parleur)', '(des gens s\'attroupent et parlent)'],
  nature: ['(le vent dans le combiné)', '(des oiseaux)', '(des pas sur des cailloux)'],
  sante: ['(une sonnette d\'appel de chambre)', '(un scope qui bipe)', '(des chariots dans le couloir)'],
};

/** Bruits liés à la situation (danger, enfant…), à partir du motif et des réponses. */
function fondsSituation(motif, textes) {
  const m = String(motif || '');
  const t = sans(textes);
  const f = [];
  if (/^VIOL|agress|frappe|bagarre|couteau|arme/.test(m) || /bagarre|frappe|agress|couteau|arme/.test(t)) {
    f.push('(des cris et des insultes derrière)', '(quelqu\'un hurle « lâche-le ! »)', '(bruit de verre brisé)');
  }
  if (/^INC|feu|incendie|fumee/.test(m) || /fumee|incendie|feu\b|brule|monoxyde|chaudiere/.test(t)) {
    f.push('(une alarme incendie sonne)', '(on entend tousser autour)', '(un détecteur de fumée sonne en continu)');
  }
  if (/^PED|^OBS/.test(m) || /bebe|nourrisson|enfant|accouche/.test(t)) f.push('(un enfant pleure à côté)', '(un bébé crie)');
  if (/alcool|soiree|fete|bar\b/.test(t)) f.push('(musique forte et rires)', '(des gens parlent fort, la soirée continue)');
  if (/accident|voiture|moto|percute|collision/.test(t)) f.push('(une alarme de voiture)', '(des gens crient « appelez les secours ! »)');
  return f;
}

/** Liste des bruits de fond possibles pour un appel (au plus 3 seront entendus). */
function bruitsFond({ lieuType, motif, textes }) {
  return [...fondsSituation(motif, textes), ...(FONDS[lieuType] || FONDS.domicile)];
}

// ---- Appelant qui minimise --------------------------------------------------------

/**
 * Questions où l'appelant peut minimiser (gêne, peur des ennuis, déni) :
 * première réponse rassurante, la vérité seulement si l'on insiste en
 * reposant la question.
 */
const MINIMISATIONS = {
  alcool: ['Il a juste bu deux verres, comme tout le monde.', 'Un peu… un verre ou deux, pas plus.', 'Non, presque rien, un apéro.'],
  quantite_prise: ['Pas grand-chose, deux ou trois comprimés, je crois.', 'Juste un ou deux cachets, ce n\'est rien.'],
  boites: ['Une plaquette, à peine entamée.', 'Non, il n\'y a pas de boîtes vides, juste une.'],
  produit: ['Rien de spécial… je ne sais pas trop.', 'Je ne crois pas qu\'il ait pris quelque chose.'],
  idees_noires: ['Non, non, ça va très bien en ce moment.', 'Pas du tout, il n\'a jamais parlé de ça.'],
  arme: ['Non, il n\'y a pas d\'arme, rien du tout.', 'Non… enfin je ne crois pas.'],
  heure_prise: ['Il y a cinq minutes, juste avant d\'appeler.', 'Là, tout de suite, ça vient d\'arriver.'],
  anticoagulants: ['Non, pas de médicament pour le sang.'],
};

const AVEUX = [
  'Bon… je vais être honnête avec vous : ',
  'D\'accord… je ne voulais pas qu\'il ait des ennuis, mais… ',
  'Écoutez… en fait, ce n\'est pas tout à fait ça : ',
  '… Bon. La vérité, c\'est que ',
];

/** La vraie réponse a-t-elle quelque chose à cacher ? (sinon pas de mensonge) */
function aCacher(questionId, vraie) {
  const t = sans(vraie);
  if (!t || !MINIMISATIONS[questionId]) return false;
  if (/^(non|aucun|aucune|rien|pas d|jamais|je ne sais|je sais pas|il n'y a pas|elle n'y a pas)/.test(t)) return false;
  if (questionId === 'heure_prise') return /heure|depuis|ce matin|hier|la nuit|cette nuit/.test(t);
  return true;
}

/**
 * Questions sur lesquelles l'appelant va minimiser, d'après les vraies
 * réponses du dossier (au plus deux).
 */
function questionsMinimisees(reponse, random) {
  const ids = Object.keys(MINIMISATIONS).filter((q) => aCacher(q, reponse(q)));
  return ids.sort(() => random() - 0.5).slice(0, 2);
}

function minimiser(questionId, random, feminin = false) {
  const t = choisir(MINIMISATIONS[questionId], random);
  if (!feminin) return t;
  // « il » de la victime (pas le « il y a » impersonnel).
  return t.replace(/\b([Ii])l\b(?! (n')?y a)/g, (m, i) => (i === 'I' ? 'Elle' : 'elle'));
}

function avouer(vraie, random) {
  const debut = choisir(AVEUX, random);
  const t = String(vraie);
  return `${debut}${/: $/.test(debut) || /que $/.test(debut) ? t.charAt(0).toLowerCase() + t.slice(1) : t}`;
}

// ---- Changement d'interlocuteur ------------------------------------------------------

/**
 * Prévoit un changement d'interlocuteur : un proche reprend le téléphone
 * quand l'appelant panique, un témoin passe le téléphone à la famille, ou un
 * enfant prend le relais d'un parent qui ne peut plus parler.
 * @returns {null|{apresQuestions, nom, annonce, reprise, humeur}}
 */
function prevoirRelais({ appelantVictime, humeur, sexeVictime, qualite, grave }, random) {
  const r = random();
  const temoin = /passant|temoin|voisin|collegue|je ne (le|la) connais pas|inconnu|client/.test(sans(qualite));
  if (appelantVictime && grave && r < 0.25) {
    const [prenom, fille] = choisir([['Lucas', false], ['Emma', true], ['Nathan', false], ['Léa', true]], random);
    return {
      apresQuestions: 2 + Math.floor(random() * 2),
      nom: `${prenom} (enfant)`,
      annonce: 'Je… j\'arrive plus à… à parler… je… vous passe… (le téléphone tombe)',
      reprise: `Allô ?… C'est ${prenom}… ${sexeVictime === 'F' ? 'maman' : 'papa'} elle peut plus parler… je fais quoi ?`.replace(/papa elle/, 'papa il'),
      humeur: 'normale',
      enfant: { prenom, genre: fille ? 'F' : 'M' },
    };
  }
  if (appelantVictime) return null;
  if (temoin && r < 0.35) {
    const proche = sexeVictime === 'F' ? 'Son mari' : 'Sa femme';
    return {
      apresQuestions: 2 + Math.floor(random() * 3),
      nom: proche,
      annonce: `Attendez, ${proche.toLowerCase()} vient d'arriver, je vous ${sexeVictime === 'F' ? 'le' : 'la'} passe, ${sexeVictime === 'F' ? 'il' : 'elle'} ${sexeVictime === 'F' ? 'la' : 'le'} connaît mieux que moi.`,
      reprise: `Allô ? Oui, je suis ${sexeVictime === 'F' ? 'son mari' : 'sa femme'}, qu'est-ce qu'il se passe ?!`,
      humeur: 'panique',
    };
  }
  if (humeur === 'panique' && r < 0.3) {
    const nom = choisir(['Un témoin', 'Le voisin', 'Sa fille', 'Son fils'], random);
    return {
      apresQuestions: 1 + Math.floor(random() * 3),
      nom,
      annonce: 'Je… je n\'y arrive pas… je vous passe quelqu\'un, attendez…',
      reprise: `Allô ? Oui, ${nom === 'Un témoin' ? 'je suis à côté' : nom === 'Le voisin' ? 'je suis le voisin' : nom === 'Sa fille' ? 'je suis sa fille' : 'je suis son fils'}, je prends le relais, elle était trop paniquée. Je vous écoute.`.replace(/elle était/, 'la personne était'),
      humeur: 'calme',
    };
  }
  return null;
}

module.exports = {
  tirerQualite,
  LIBELLES_QUALITE,
  degrader,
  COUPURE_ZONE_BLANCHE,
  bruitsFond,
  MINIMISATIONS,
  aCacher,
  questionsMinimisees,
  minimiser,
  avouer,
  prevoirRelais,
};
