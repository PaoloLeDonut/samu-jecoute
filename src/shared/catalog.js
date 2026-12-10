// Données de référence du jeu (listes de choix, questions, priorités).
// Module partagé : utilisable par le client et par un futur serveur.

const PRIORITES = [
  { id: 'P0', label: 'P0 — Urgence vitale absolue (départ réflexe)' },
  { id: 'P1', label: 'P1 — Urgence vitale (SMUR)' },
  { id: 'P2', label: 'P2 — Urgence relative (délai court)' },
  { id: 'P3', label: 'P3 — Non urgent (conseil / différable)' },
];

const QUALITES_APPELANT = [
  'Patient lui-même',
  'Famille / proche',
  'Témoin',
  'Professionnel de santé',
  'Pompiers',
  'Police / Gendarmerie',
  'Autre',
];

const MOTIFS = [
  'Malaise',
  'Chute',
  'Inconscient',
  'Douleur thoracique',
  'Détresse respiratoire',
  'Traumatisme',
  'Accident de la voie publique',
  'Intoxication',
  'Accouchement',
  'Trouble psychiatrique',
  'Autre',
];

const SEXES = ['Homme', 'Femme', 'Inconnu'];

// Questions que l'ARM peut poser. Les réponses dépendent du scénario de l'appel.
// q(id, libellé du bouton, phrase dite par l'ARM)
const q = (id, label, texte) => ({ id, label, texte });

// Toujours visibles, en haut du panneau.
const QUESTIONS_ESSENTIELLES = [
  q('conscient', 'Est-il conscient ?', 'Est-ce qu\'il est conscient ? Est-ce qu\'il vous répond ?'),
  q('respire', 'Respire-t-il ?', 'Est-ce qu\'il respire ?'),
  q('saigne_abondamment', 'Saigne-t-il abondamment ?', 'Est-ce qu\'il saigne abondamment ?'),
];

const CATEGORIES_QUESTIONS = [
  {
    id: 'conscience',
    label: 'CONSCIENCE',
    questions: [
      q('yeux', 'Ouvre les yeux ?', 'Est-ce qu\'il ouvre les yeux ?'),
      q('parole', 'Parle normalement ?', 'Est-ce qu\'il arrive à parler ? Ce qu\'il dit a du sens ?'),
      q('bouge', 'Bouge les 4 membres ?', 'Est-ce qu\'il bouge les bras et les jambes, des deux côtés ?'),
      q('pc', 'Perte de connaissance ?', 'Est-ce qu\'il a perdu connaissance, même quelques secondes ?'),
      q('convulsions', 'Convulsions ?', 'Est-ce qu\'il a fait des convulsions, des mouvements saccadés ?'),
    ],
  },
  {
    id: 'respiration',
    label: 'RESPIRATION',
    questions: [
      q('respire_normal', 'Respiration normale ?', 'Est-ce qu\'il respire normalement, ou avec difficulté ?'),
      q('bruit', 'Bruits respiratoires ?', 'Est-ce qu\'il fait du bruit en respirant ?'),
      q('couleur', 'Couleur du visage ?', 'De quelle couleur sont son visage et ses lèvres ?'),
    ],
  },
  {
    id: 'saignement',
    label: 'SAIGNEMENT',
    questions: [
      q('ou_saigne', 'Localisation ?', 'Où est-ce qu\'il saigne ?'),
      q('quantite', 'Quantité ?', 'Est-ce que ça saigne beaucoup ? Est-ce que ça coule ?'),
      q('compression', 'Faire comprimer', 'Pouvez-vous appuyer fort sur la plaie avec un linge propre ?'),
    ],
  },
  {
    id: 'mecanisme',
    label: 'MÉCANISME',
    questions: [
      q('quoi', 'Que s\'est-il passé ?', 'Que s\'est-il passé exactement ?'),
      q('hauteur', 'Hauteur de chute ?', 'De quelle hauteur est-il tombé ?'),
      q('tete', 'Choc à la tête ?', 'Est-ce qu\'il s\'est cogné la tête ?'),
      q('avant', 'Plainte avant ?', 'Est-ce qu\'il s\'est plaint de quelque chose avant de tomber ?'),
      q('depuis', 'Depuis quand ?', 'Depuis combien de temps est-il au sol ?'),
    ],
  },
  {
    id: 'douleur',
    label: 'DOULEUR',
    questions: [
      q('douleur', 'A mal quelque part ?', 'Est-ce qu\'il a mal quelque part ?'),
      q('thorax', 'Douleur thoracique ?', 'Est-ce qu\'il se plaint de la poitrine ?'),
      q('deformation', 'Déformation ?', 'Est-ce que vous voyez un membre déformé ?'),
    ],
  },
  {
    id: 'antecedents',
    label: 'ANTÉCÉDENTS',
    questions: [
      q('antecedents', 'Problèmes de santé ?', 'Est-ce qu\'il a des problèmes de santé connus ?'),
      q('traitement', 'Traitement ?', 'Est-ce qu\'il prend des médicaments ?'),
      q('diabete', 'Diabétique ?', 'Est-ce qu\'il est diabétique ?'),
      q('alcool', 'Alcool / toxiques ?', 'Est-ce qu\'il a bu de l\'alcool ou pris quelque chose ?'),
    ],
  },
  {
    id: 'localisation',
    label: 'LOCALISATION',
    questions: [
      q('adresse', 'Adresse ?', 'Où êtes-vous exactement ? Donnez-moi l\'adresse.'),
      q('commune', 'Commune ?', 'Dans quelle commune ?'),
      q('acces', 'Accès / repère ?', 'Y a-t-il un point de repère pour vous trouver ?'),
    ],
  },
  {
    id: 'identite',
    label: 'IDENTITÉ',
    questions: [
      q('nom_appelant', 'Nom appelant ?', 'Quel est votre nom, s\'il vous plaît ?'),
      q('rappel', 'N° de rappel ?', 'À quel numéro peut-on vous rappeler ?'),
      q('qualite', 'Lien avec patient ?', 'Vous êtes de la famille, ou un témoin ?'),
      q('nom_patient', 'Nom patient ?', 'Est-ce que vous connaissez le nom de la personne ?'),
      q('age', 'Âge ?', 'Quel âge a-t-il, environ ?'),
    ],
  },
  {
    id: 'contexte',
    label: 'CONTEXTE',
    questions: [
      q('entourage', 'Quelqu\'un avec vous ?', 'Est-ce qu\'il y a quelqu\'un d\'autre avec vous ?'),
      q('danger', 'Danger ?', 'Êtes-vous en sécurité ? Y a-t-il un danger autour ?'),
      q('autres_secours', 'Autres secours ?', 'Avez-vous appelé d\'autres secours ?'),
    ],
  },
];

// Liste à plat de toutes les questions, pour les retrouver par id.
const QUESTIONS = [
  ...QUESTIONS_ESSENTIELLES,
  ...CATEGORIES_QUESTIONS.flatMap((c) => c.questions),
];

module.exports = {
  PRIORITES,
  QUALITES_APPELANT,
  MOTIFS,
  SEXES,
  QUESTIONS_ESSENTIELLES,
  CATEGORIES_QUESTIONS,
  QUESTIONS,
};
