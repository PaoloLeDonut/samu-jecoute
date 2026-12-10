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
const QUESTIONS = [
  { id: 'quoi', label: 'Que se passe-t-il ?', texte: 'Que se passe-t-il exactement ?' },
  { id: 'adresse', label: 'Adresse ?', texte: 'Où êtes-vous exactement ? Donnez-moi l\'adresse.' },
  { id: 'age', label: 'Âge ?', texte: 'Quel âge a la personne, environ ?' },
  { id: 'conscience', label: 'Conscient ?', texte: 'Est-ce qu\'elle vous répond ? Est-ce qu\'elle ouvre les yeux ?' },
  { id: 'respiration', label: 'Respire ?', texte: 'Est-ce qu\'elle respire normalement ?' },
  { id: 'saignement', label: 'Saigne ?', texte: 'Est-ce qu\'elle saigne ?' },
  { id: 'antecedents', label: 'Antécédents ?', texte: 'A-t-elle des problèmes de santé connus ?' },
  { id: 'nom_appelant', label: 'Votre nom ?', texte: 'Quel est votre nom, s\'il vous plaît ?' },
  { id: 'rappel', label: 'N° de rappel ?', texte: 'À quel numéro peut-on vous rappeler ?' },
];

module.exports = { PRIORITES, QUALITES_APPELANT, MOTIFS, SEXES, QUESTIONS };
