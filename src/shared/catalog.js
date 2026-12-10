// Données de référence du jeu : listes de choix (reprises du guide des
// variables RDR de la FEDORU), motifs de recours et questions de l'ARM.
// Module partagé : utilisable par le client et par un futur serveur.

const PRIORITES = [
  { id: 'P0', label: 'P0 — Urgence vitale absolue (départ réflexe)' },
  { id: 'P1', label: 'P1 — Urgence vitale (SMUR)' },
  { id: 'P2', label: 'P2 — Urgence relative (délai court)' },
  { id: 'P3', label: 'P3 — Non urgent (conseil / différable)' },
];

const OUI_NON = ['Oui', 'Non', 'Ne sait pas'];

const SEXES = ['Masculin', 'Féminin', 'Autre', 'Inconnu'];

const AGE_UNITES = ['ans', 'mois', 'jours'];

// ---- RDR : provenance de l'appel ----------------------------------------
const PROVENANCES = [
  'Ligne 15',
  'Ligne 112',
  'Ligne PDSA (116-117)',
  'Ligne 115',
  'Ligne autocom hôpital',
  'Autres lignes directes CRRA',
  'Autre CRRA',
  'CTA-CODIS local en conférence',
  'CTA-CODIS local pour information',
  'Autre CTA-CODIS',
  'Centre privé de téléassistance',
  'CORG / CIC (forces de l\'ordre)',
  'CNR 114 (sourds et malentendants)',
  'Ligne 119 (protection de l\'enfance)',
  'Association de médecins (SOS Médecins…)',
  'CROSS / CCMM',
  'Flux data eCall',
  'Autre centre d\'appel d\'urgence',
];

// ---- RDR : type de requérant --------------------------------------------
const TYPES_REQUERANT = [
  'Patient lui-même',
  'Famille ou proche du patient',
  'Autre particulier (passant ou témoin)',
  'Aide à domicile',
  'Infirmier',
  'Aide-soignant',
  'Sapeur-pompier',
  'Policier / Gendarme / Militaire',
  'Ambulancier',
  'Secouriste actif',
  'Médecin SOS ou association PDS',
  'Médecin régulateur libéral',
  'Effecteur de médecine libérale',
  'Sage-femme',
  'Membre d\'une autorité administrative',
  'Personne publique de notoriété',
  'Objets connectés',
  'Autre type d\'appelant',
  'Type d\'appelant indéterminé',
];

// ---- RDR : type de lieu d'intervention ----------------------------------
const TYPES_LIEU = [
  'Maison particulière, pavillon',
  'Habitation collective (immeuble, HLM), foyer',
  'Habitat spécifique (péniche, mobil-home, précaire)',
  'Autre type de domicile',
  'Voie publique hors voie rapide',
  'Voie rapide - Autoroute',
  'Voie ferrée',
  'Voie fluviale',
  'À bord d\'un moyen de transport',
  'Aéroport / aérodrome',
  'Gare (ferroviaire et routière)',
  'Autre lieu lié à la circulation ou au transport',
  'Local d\'activité professionnelle',
  'Établissement de santé',
  'Local de profession de santé (cabinet…)',
  'EHPAD, résidence autonomie',
  'Établissement pour personnes handicapées',
  'Enceinte sportive (stade, gymnase…)',
  'Hébergement touristique (hôtel, camping…)',
  'Lieu d\'enseignement',
  'Lieu de restauration / bar',
  'Crèche, garderie, centre de loisirs',
  'Autre lieu accueillant du public',
  'Plaine et campagne',
  'Espace montagneux',
  'Milieu aquatique en eau douce',
  'Milieu maritime',
  'Autre milieu naturel (grotte, falaise…)',
  'Site industriel',
  'Site nucléaire',
  'Établissement pénitentiaire',
  'Local de police, gendarmerie, pompiers',
  'Autre bâtiment officiel',
  'Autre lieu d\'intervention',
];

// Motifs codifiés et consignes : voir motifs.js
const { FAMILLES_MOTIFS, MOTIFS, SYNONYMES_MOTIFS, CONSIGNES } = require('./motifs');

// ---- Questions de l'ARM -----------------------------------------------------
// q(id, libellé du bouton, phrase dite par l'ARM)
const q = (id, label, texte) => ({ id, label, texte });

// Questions réflexes : toujours visibles, en haut du panneau.
const QUESTIONS_REFLEXES = [
  q('conscient', 'Conscient ?', 'Est-ce que la personne est consciente ? Est-ce qu\'elle vous répond ?'),
  q('respire', 'Respire ?', 'Est-ce qu\'elle respire ?'),
  q('saigne_abondamment', 'Saigne abondamment ?', 'Est-ce qu\'elle saigne abondamment ?'),
  q('sexe', 'Sexe ?', 'C\'est un homme ou une femme ?'),
  q('age', 'Âge ?', 'Quel âge a la personne, environ ?'),
];

const CATEGORIES_QUESTIONS = [
  {
    id: 'situation',
    label: 'SITUATION',
    questions: [
      q('quoi', 'Que s\'est-il passé ?', 'Que s\'est-il passé exactement ?'),
      q('depuis', 'Depuis quand ?', 'Depuis combien de temps ça dure ?'),
      q('debut', 'Début brutal ?', 'Est-ce que c\'est arrivé d\'un coup, ou petit à petit ?'),
      q('activite', 'Que faisait-elle ?', 'Que faisait la personne quand c\'est arrivé ?'),
      q('deja_arrive', 'Déjà arrivé ?', 'Est-ce que c\'est déjà arrivé avant ?'),
      q('evolution', 'Ça s\'aggrave ?', 'Est-ce que ça s\'aggrave, ou ça s\'améliore ?'),
    ],
  },
  {
    id: 'conscience',
    label: 'CONSCIENCE',
    questions: [
      q('yeux', 'Ouvre les yeux ?', 'Est-ce qu\'elle ouvre les yeux ?'),
      q('parole', 'Parle normalement ?', 'Est-ce qu\'elle arrive à parler ? Ce qu\'elle dit a du sens ?'),
      q('oriente', 'Sait où elle est ?', 'Est-ce qu\'elle sait où elle est, quel jour on est ?'),
      q('bouge', 'Bouge les 4 membres ?', 'Est-ce qu\'elle bouge les bras et les jambes, des deux côtés ?'),
      q('visage', 'Visage déformé ?', 'Est-ce que son visage est déformé, la bouche tordue ?'),
      q('pc', 'Perte de connaissance ?', 'Est-ce qu\'elle a perdu connaissance, même quelques secondes ?'),
      q('convulsions', 'Convulsions ?', 'Est-ce qu\'elle a fait des convulsions, des mouvements saccadés ?'),
    ],
  },
  {
    id: 'respiration',
    label: 'RESPIRATION',
    questions: [
      q('respire_normal', 'Respiration normale ?', 'Est-ce qu\'elle respire normalement, ou avec difficulté ?'),
      q('phrases', 'Finit ses phrases ?', 'Est-ce qu\'elle arrive à finir ses phrases sans reprendre son souffle ?'),
      q('bruit', 'Bruits respiratoires ?', 'Est-ce qu\'elle fait du bruit en respirant ? Ça siffle ?'),
      q('frequence', 'Respire vite ?', 'Est-ce qu\'elle respire vite ?'),
      q('position', 'Position ?', 'Dans quelle position est-elle ? Assise, allongée ?'),
      q('toux', 'Tousse ?', 'Est-ce qu\'elle tousse ? Elle crache quelque chose ?'),
    ],
  },
  {
    id: 'circulation',
    label: 'CIRCULATION',
    questions: [
      q('couleur', 'Couleur du visage ?', 'De quelle couleur sont son visage et ses lèvres ?'),
      q('sueurs', 'Transpire ?', 'Est-ce qu\'elle transpire, elle a des sueurs ?'),
      q('froid', 'Mains froides ?', 'Est-ce que ses mains sont froides ?'),
      q('palpitations', 'Cœur qui bat vite ?', 'Est-ce qu\'elle sent son cœur battre vite ou de façon irrégulière ?'),
      q('jambes', 'Jambes gonflées ?', 'Est-ce que ses jambes sont gonflées ou douloureuses ?'),
    ],
  },
  {
    id: 'douleur',
    label: 'DOULEUR',
    questions: [
      q('douleur', 'A mal ?', 'Est-ce qu\'elle a mal quelque part ?'),
      q('douleur_ou', 'Où ?', 'Où est-ce qu\'elle a mal, exactement ?'),
      q('douleur_type', 'Type de douleur ?', 'Ça fait quel genre de douleur ? Ça serre, ça brûle, ça pique ?'),
      q('irradiation', 'Irradie ?', 'Est-ce que la douleur va dans le bras, la mâchoire ou le dos ?'),
      q('intensite', 'Intensité /10 ?', 'Sur une échelle de 0 à 10, elle a mal à combien ?'),
      q('respiration_douleur', 'Douleur à la respiration ?', 'Est-ce que ça fait plus mal quand elle respire ou qu\'elle bouge ?'),
      q('ventre', 'Mal au ventre ?', 'Est-ce qu\'elle a mal au ventre ?'),
    ],
  },
  {
    id: 'trauma',
    label: 'TRAUMATISME',
    questions: [
      q('chute', 'Chute ?', 'Est-ce qu\'elle est tombée ?'),
      q('hauteur', 'Hauteur de chute ?', 'De quelle hauteur est-elle tombée ?'),
      q('tete', 'Choc à la tête ?', 'Est-ce qu\'elle s\'est cognée la tête ?'),
      q('deformation', 'Membre déformé ?', 'Est-ce que vous voyez un membre déformé ?'),
      q('se_lever', 'Peut se relever ?', 'Est-ce qu\'elle peut se relever, marcher ?'),
      q('nuque', 'Mal au cou / dos ?', 'Est-ce qu\'elle a mal au cou ou au dos ?'),
    ],
  },
  {
    id: 'saignement',
    label: 'SAIGNEMENT',
    questions: [
      q('ou_saigne', 'Où saigne-t-elle ?', 'Où est-ce qu\'elle saigne ?'),
      q('quantite', 'Quantité ?', 'Est-ce que ça saigne beaucoup ? Est-ce que ça coule ?'),
      q('vomit_sang', 'Vomit du sang ?', 'Est-ce qu\'elle a vomi du sang ?'),
    ],
  },
  {
    id: 'antecedents',
    label: 'ANTÉCÉDENTS',
    questions: [
      q('antecedents', 'Problèmes de santé ?', 'Est-ce qu\'elle a des problèmes de santé connus ?'),
      q('cardiaque', 'Problème cardiaque ?', 'Est-ce qu\'elle a des problèmes de cœur ?'),
      q('traitement', 'Traitement ?', 'Est-ce qu\'elle prend des médicaments ? Lesquels ?'),
      q('anticoagulants', 'Anticoagulants ?', 'Est-ce qu\'elle prend un traitement pour fluidifier le sang ?'),
      q('diabete', 'Diabétique ?', 'Est-ce qu\'elle est diabétique ?'),
      q('allergies', 'Allergies ?', 'Est-ce qu\'elle a des allergies connues ?'),
      q('operation', 'Opération récente ?', 'Est-ce qu\'elle a été opérée ou hospitalisée récemment ?'),
      q('tabac', 'Tabac ?', 'Est-ce qu\'elle fume ?'),
      q('alcool', 'Alcool / toxiques ?', 'Est-ce qu\'elle a bu de l\'alcool ou pris quelque chose ?'),
      q('enceinte', 'Enceinte ?', 'Est-ce qu\'elle pourrait être enceinte ?'),
    ],
  },
  {
    id: 'localisation',
    label: 'LOCALISATION',
    questions: [
      q('adresse', 'Adresse ?', 'Où êtes-vous exactement ? Donnez-moi l\'adresse.'),
      q('commune', 'Commune ?', 'Dans quelle commune ?'),
      q('lieu', 'Type de lieu ?', 'Vous êtes où : dans la rue, dans une maison, un appartement ?'),
      q('etage', 'Étage / digicode ?', 'À quel étage ? Il y a un digicode ?'),
      q('acces', 'Point de repère ?', 'Y a-t-il un point de repère pour vous trouver ?'),
    ],
  },
  {
    id: 'identite',
    label: 'IDENTITÉ',
    questions: [
      q('nom_appelant', 'Nom appelant ?', 'Quel est votre nom, s\'il vous plaît ?'),
      q('rappel', 'N° de rappel ?', 'À quel numéro peut-on vous rappeler ?'),
      q('qualite', 'Lien avec patient ?', 'Vous êtes de la famille ? Un témoin ?'),
      q('nom_patient', 'Nom du patient ?', 'Comment s\'appelle la personne ?'),
      q('naissance', 'Date de naissance ?', 'Vous connaissez sa date de naissance ?'),
      q('medecin', 'Médecin traitant ?', 'Qui est son médecin traitant ?'),
    ],
  },
  {
    id: 'contexte',
    label: 'CONTEXTE',
    questions: [
      q('entourage', 'Quelqu\'un avec vous ?', 'Est-ce qu\'il y a quelqu\'un d\'autre avec vous ?'),
      q('aupres', 'Êtes-vous à côté ?', 'Êtes-vous à côté de la personne en ce moment ?'),
      q('danger', 'Danger ?', 'Êtes-vous en sécurité ? Y a-t-il un danger autour ?'),
      q('autres_secours', 'Autres secours ?', 'Avez-vous appelé d\'autres secours ?'),
      q('ouvrir', 'Pouvez-vous ouvrir ?', 'Est-ce que quelqu\'un pourra ouvrir et accueillir les secours ?'),
      q('dae', 'Défibrillateur ?', 'Y a-t-il un défibrillateur à proximité ?'),
    ],
  },
];

// Liste à plat de toutes les questions, pour les retrouver par id.
const QUESTIONS = [
  ...QUESTIONS_REFLEXES,
  ...CATEGORIES_QUESTIONS.flatMap((c) => c.questions),
];

module.exports = {
  PRIORITES,
  OUI_NON,
  SEXES,
  AGE_UNITES,
  PROVENANCES,
  TYPES_REQUERANT,
  TYPES_LIEU,
  FAMILLES_MOTIFS: FAMILLES_MOTIFS.map(([code, libelle]) => ({ code, libelle })),
  MOTIFS,
  SYNONYMES_MOTIFS,
  CONSIGNES,
  QUESTIONS_REFLEXES,
  CATEGORIES_QUESTIONS,
  QUESTIONS,
};
