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
// VSAV engagé à la place d'une ambulance privée (aucune ASSU disponible) :
// la mission est notée « en carence » (elle est facturée au SAMU).
const CARENCES = ['Non', 'Oui — VSAV en carence'];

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
// defaut : réponse de l'appelant quand le scénario ne prévoit rien (question
// ciblée sans rapport avec la situation).
const q = (id, label, texte, defaut) => ({ id, label, texte, ...(defaut ? { defaut } : {}) });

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
      q('levres_bleues', 'Lèvres bleues ?', 'Est-ce que ses lèvres ou ses ongles sont bleus ?', 'Non, elles sont normales.'),
      q('ventoline', 'Ventoline prise ?', 'A-t-elle un traitement de crise, de la Ventoline ? En a-t-elle pris ?', 'Non, pas de Ventoline.'),
      q('oxygene', 'Oxygène à domicile ?', 'Est-elle sous oxygène à la maison ?', 'Non, pas d\'oxygène.'),
      q('crachats', 'Crache quoi ?', 'Crache-t-elle quelque chose ? De quelle couleur ? Du sang ?', 'Non, elle ne crache rien.'),
      q('assis_respirer', 'Doit rester assise ?', 'Est-elle obligée de rester assise pour respirer, ou peut-elle s\'allonger ?', 'Non, elle peut s\'allonger sans problème.'),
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
      q('plaie', 'Plaie ouverte ?', 'Y a-t-il une plaie ? Grande, profonde, voit-on l\'os ?', 'Non, pas de plaie.'),
      q('objet_plante', 'Objet planté ?', 'Y a-t-il un objet planté dans la plaie ? Surtout, ne le retirez pas.', 'Non, rien de planté.'),
      q('membre_froid', 'Membre froid, insensible ?', 'Le bras ou la jambe blessé est-il froid, blanc ou insensible ?', 'Non, rien de froid ni d\'insensible.'),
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
      q('reperes', 'Que voyez-vous ?', 'Qu\'est-ce que vous voyez autour de vous ? Un magasin, un monument, un carrefour ?', 'Je suis au {adresse}, à {commune}, je sais où je suis.'),
      q('panneau', 'Panneau, nom de rue ?', 'Vous voyez un panneau, une plaque avec un nom de rue, un numéro ?', 'Oui, c\'est bien le {adresse}.'),
      q('gps', 'Position sur le téléphone ?', 'Pouvez-vous regarder votre position sur l\'application de plans de votre téléphone ?', 'Pas besoin, je sais où je suis : {adresse}, à {commune}.'),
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
      q('responsable', 'Responsable du lieu ?', 'Y a-t-il un responsable, un agent de sécurité ou un secouriste du site ?', 'Non, il n\'y a personne de ce genre.'),
      q('guider', 'Quelqu\'un pour guider ?', 'Quelqu\'un peut-il aller attendre les secours dehors et les guider ?', 'Oui, quelqu\'un ira les attendre.'),
      q('vit_seul', 'Vit seule ?', 'Vit-elle seule ? Est-elle autonome d\'habitude ?', 'Non, elle ne vit pas seule, elle est autonome.'),
    ],
  },
  // ---- Questions ciblées par pathologie ----
  {
    id: 'cardio_neuro',
    label: 'CŒUR / AVC',
    questions: [
      q('douleur_effort', 'Venue à l\'effort ?', 'La douleur est-elle venue pendant un effort ?', 'Non, au repos.'),
      q('douleur_position', 'Change avec la position ?', 'La douleur change-t-elle quand elle bouge, appuie dessus ou respire fort ?', 'Je ne crois pas, non.'),
      q('trinitrine', 'Trinitrine ?', 'A-t-elle un spray sous la langue, de la trinitrine ? L\'a-t-elle pris ?', 'Non, pas de spray comme ça.'),
      q('heure_debut', 'Heure exacte du début ?', 'À quelle heure précise est-ce que ça a commencé ?', 'Je ne sais pas exactement… il y a peu de temps.'),
      q('vu_normal', 'Vue normale quand ?', 'Quand l\'avez-vous vue parfaitement normale pour la dernière fois ?', 'Juste avant que ça arrive, elle allait bien.'),
      q('sourire', 'Sourire symétrique ?', 'Demandez-lui de sourire : est-ce que sa bouche est bien symétrique ?', 'Oui, c\'est symétrique.'),
      q('bras_leves', 'Lever les deux bras ?', 'Demandez-lui de lever les deux bras devant elle : est-ce qu\'un bras retombe ?', 'Non, elle lève les deux bras.'),
      q('phrase_test', 'Répéter une phrase ?', 'Peut-elle répéter « il fait beau aujourd\'hui » ?', 'Oui, elle la répète bien.'),
      q('cephalee', 'Mal de tête brutal ?', 'A-t-elle mal à la tête ? Est-ce venu d\'un coup, comme un coup de tonnerre ?', 'Non, pas de mal de tête.'),
      q('vision', 'Trouble de la vue ?', 'Voit-elle normalement ? Voit-elle double, ou flou, ou d\'un seul œil ?', 'Oui, elle voit normalement.'),
      q('vertiges', 'Vertiges ?', 'A-t-elle des vertiges, la tête qui tourne ?', 'Non, pas de vertiges.'),
      q('malaise_debout', 'Malaise en se levant ?', 'Est-ce que ça la prend quand elle se lève ou reste debout ?', 'Non, ça n\'a rien à voir avec ça.'),
    ],
  },
  {
    id: 'digestif',
    label: 'DIGESTIF / URINAIRE',
    questions: [
      q('nausees', 'Nausées ?', 'A-t-elle des nausées, envie de vomir ?', 'Non, pas de nausées.'),
      q('ventre_dur', 'Ventre dur ?', 'Le ventre est-il dur comme du bois quand on appuie, ou souple ?', 'Il est souple, je crois.'),
      q('dernier_repas', 'Dernier repas ?', 'Quand a-t-elle mangé pour la dernière fois ?', 'À son dernier repas, normalement.'),
      q('brulures_urines', 'Brûlures urinaires ?', 'A-t-elle des brûlures en urinant, ou du sang dans les urines ?', 'Non, rien de ce côté-là.'),
    ],
  },
  {
    id: 'grossesse',
    label: 'GROSSESSE',
    questions: [
      q('terme', 'Terme ?', 'De combien de semaines, ou de mois, est la grossesse ?', 'Il n\'y a pas de grossesse, ce n\'est pas ça.'),
      q('contractions', 'Contractions ?', 'A-t-elle des contractions ? Toutes les combien de minutes ?', 'Non, pas de contractions.'),
      q('poche', 'Poche des eaux ?', 'A-t-elle perdu les eaux ? Le liquide était-il clair ?', 'Non.'),
      q('pousser', 'Envie de pousser ?', 'A-t-elle envie de pousser ? Voyez-vous quelque chose sortir ?', 'Non.'),
      q('parite', 'Combien d\'enfants ?', 'Combien d\'enfants a-t-elle déjà eus ? Les accouchements ont-ils été rapides ?', 'Ce n\'est pas une question de grossesse…'),
      q('suivi_grossesse', 'Grossesse suivie où ?', 'Où est suivie la grossesse ? Y a-t-il des problèmes connus ?', 'Il n\'y a pas de grossesse.'),
      q('saignement_vaginal', 'Saignement vaginal ?', 'A-t-elle un saignement vaginal ? Beaucoup ?', 'Non, pas de saignement.'),
      q('bebe_bouge', 'Le bébé bouge ?', 'Sent-elle le bébé bouger comme d\'habitude ?', 'Il n\'y a pas de grossesse.'),
    ],
  },
  {
    id: 'enfant',
    label: 'ENFANT',
    questions: [
      q('tonus', 'Tonique ou mou ?', 'Est-ce qu\'il est tonique, ou mou, difficile à réveiller ?', 'Normal, pas mou du tout.'),
      q('mange_boit', 'Boit / mange ?', 'Est-ce qu\'il boit et mange normalement ?', 'Oui, normalement.'),
      q('urines', 'Urine normalement ?', 'Est-ce qu\'il urine normalement ? Couches mouillées ? Brûlures, sang ?', 'Oui, normalement.'),
      q('taches', 'Taches sur la peau ?', 'Y a-t-il des taches rouges ou violettes qui ne s\'effacent pas quand on appuie dessus ?', 'Non, pas de taches.'),
      q('temperature', 'Température ?', 'Avez-vous pris la température ? Combien ?', 'Je ne l\'ai pas prise… elle n\'a pas l\'air d\'avoir de fièvre.'),
      q('vaccins', 'Vaccins à jour ?', 'Les vaccins sont-ils à jour ?', 'Oui, je crois.'),
      q('geint', 'Geint, gémit ?', 'Est-ce qu\'il geint, qu\'il gémit à chaque respiration ?', 'Non, elle ne geint pas.'),
      q('consolable', 'Consolable ?', 'Pleure-t-il ? Arrive-t-on à le calmer quand on le prend ?', 'Ça va, elle est calme.'),
      q('poids', 'Poids ?', 'Combien pèse-t-il, à peu près ?', 'Je ne sais pas exactement.'),
    ],
  },
  {
    id: 'intox',
    label: 'INTOXICATION',
    questions: [
      q('produit', 'Quel produit ?', 'Qu\'est-ce qui a été pris ou avalé exactement ?', 'Rien, je ne pense pas qu\'elle ait pris quoi que ce soit.'),
      q('quantite_prise', 'Quelle quantité ?', 'Quelle quantité, combien de comprimés ?', 'Elle n\'a rien pris, je crois.'),
      q('heure_prise', 'À quelle heure ?', 'À quelle heure est-ce que ça a été pris ?', 'Elle n\'a rien pris, à ma connaissance.'),
      q('boites', 'Boîtes retrouvées ?', 'Avez-vous trouvé des boîtes, des emballages, des bouteilles ? Gardez-les pour les secours.', 'Non, je n\'ai rien trouvé.'),
      q('odeur', 'Odeur particulière ?', 'Sentez-vous une odeur particulière : gaz, fumée, produit chimique ?', 'Non, rien de spécial.'),
      q('vomissements', 'Vomissements ?', 'A-t-elle vomi ? Combien de fois ?', 'Non, elle n\'a pas vomi.'),
      q('volontaire', 'Geste volontaire ?', 'Est-ce que c\'était volontaire, pour se faire du mal ?', 'Non, ce n\'est pas ça du tout.'),
      q('lettre', 'Lettre, message ?', 'A-t-elle laissé une lettre, un message, envoyé un SMS d\'adieu ?', 'Non, rien de tout ça.'),
      q('alcool_associe', 'Avec de l\'alcool ?', 'A-t-elle bu de l\'alcool en plus ?', 'Non, pas d\'alcool.'),
    ],
  },
  {
    id: 'accident',
    label: 'ACCIDENT',
    questions: [
      q('nb_victimes', 'Combien de victimes ?', 'Combien de personnes sont blessées ?', 'Une seule personne.'),
      q('cinetique', 'Violence du choc ?', 'Le choc a-t-il été violent ? À quelle vitesse ?', 'Ce n\'est pas un accident de ce genre.'),
      q('protection', 'Casque / ceinture ?', 'Portait-elle un casque, une ceinture de sécurité ?', 'Ce n\'est pas un accident de la route.'),
      q('incarcere', 'Coincée ?', 'La victime est-elle coincée, incarcérée ?', 'Non, rien ne bloque.'),
      q('secours_place', 'Pompiers / police sur place ?', 'Y a-t-il déjà des pompiers ou la police sur place ?', 'Non, personne pour l\'instant.'),
      q('airbags', 'Airbags déclenchés ?', 'Les airbags se sont-ils déclenchés ? Le pare-brise est-il étoilé ?', 'Ce n\'est pas un accident de voiture.'),
      q('ejecte', 'Éjectée, projetée ?', 'A-t-elle été éjectée du véhicule ou projetée au loin ?', 'Non.'),
      q('circulation', 'Circulation autour ?', 'Les voitures passent-elles encore à côté ? Êtes-vous à l\'abri ?', 'Non, il n\'y a pas de circulation ici.'),
      q('fumee', 'Fumée, feu, fuite ?', 'Y a-t-il de la fumée, un début de feu, une fuite d\'essence ou de gaz ?', 'Non, rien de tout ça.'),
    ],
  },
  {
    id: 'psy',
    label: 'PSY / VIOLENCE',
    questions: [
      q('idees_noires', 'Idées suicidaires ?', 'A-t-elle parlé de mourir, de se faire du mal ?', 'Non, jamais.'),
      q('arme', 'Agressif, armé ?', 'Est-elle agressive ? A-t-elle une arme, un objet dangereux ?', 'Non, pas du tout.'),
      q('suivi_psy', 'Suivi psychiatrique ?', 'Est-elle suivie par un psychiatre ? A-t-elle un traitement ?', 'Non, pas à ma connaissance.'),
      q('agresseur', 'Agresseur sur place ?', 'L\'agresseur est-il encore sur place ? Où est-il ?', 'Il n\'y a pas d\'agresseur.'),
      q('enfants_presents', 'Enfants présents ?', 'Y a-t-il des enfants sur place ?', 'Non, pas d\'enfants ici.'),
      q('drogue', 'Drogue ?', 'A-t-elle pris de la drogue, du cannabis, autre chose ?', 'Non, je ne pense pas.'),
    ],
  },
  {
    id: 'medical',
    label: 'DIABÈTE / FIÈVRE / ALLERGIE',
    questions: [
      q('glycemie_mesuree', 'Glycémie mesurée ?', 'Avez-vous un appareil pour mesurer le sucre ? Combien affiche-t-il ?', 'On n\'a pas d\'appareil pour ça.'),
      q('fievre', 'Fièvre, frissons ?', 'A-t-elle de la fièvre, des frissons ?', 'Non, pas de fièvre.'),
      q('voyage', 'Voyage récent ?', 'A-t-elle voyagé récemment à l\'étranger ?', 'Non.'),
      q('stylo_adrenaline', 'Stylo d\'adrénaline ?', 'A-t-elle un stylo d\'adrénaline, Anapen ou Epipen ?', 'Non.'),
      q('selles', 'Selles anormales ?', 'Des selles noires, du sang, de la diarrhée ?', 'Non.'),
      q('gonflement', 'Visage, lèvres gonflés ?', 'Ses lèvres, sa langue ou son visage gonflent-ils ? Sa voix change-t-elle ?', 'Non, rien ne gonfle.'),
      q('plaques', 'Plaques, boutons ?', 'A-t-elle des plaques rouges, des boutons qui démangent ?', 'Non, la peau est normale.'),
      q('piqure', 'Piqûre, morsure ?', 'A-t-elle été piquée ou mordue par un animal, un insecte ?', 'Non.'),
    ],
  },
];

// Liste à plat de toutes les questions, pour les retrouver par id.
const QUESTIONS = [
  ...QUESTIONS_REFLEXES,
  ...CATEGORIES_QUESTIONS.flatMap((c) => c.questions),
];

// Questions fermées : on peut y répondre par oui ou par non (appelant qui
// ne peut pas parler et tapote sur le téléphone).
const QUESTIONS_FERMEES = new Set([
  'conscient', 'respire', 'saigne_abondamment', 'deja_arrive', 'evolution', 'yeux', 'parole', 'oriente', 'bouge', 'visage',
  'pc', 'convulsions', 'respire_normal', 'phrases', 'bruit', 'frequence', 'toux', 'levres_bleues', 'ventoline', 'oxygene',
  'sueurs', 'froid', 'palpitations', 'jambes', 'douleur', 'irradiation', 'respiration_douleur', 'ventre', 'chute', 'tete',
  'deformation', 'se_lever', 'nuque', 'quantite', 'vomit_sang', 'antecedents', 'cardiaque', 'anticoagulants', 'diabete',
  'allergies', 'operation', 'tabac', 'alcool', 'enceinte', 'entourage', 'aupres', 'danger', 'autres_secours', 'ouvrir',
  'dae', 'douleur_effort', 'trinitrine', 'contractions', 'poche', 'pousser', 'mange_boit', 'urines', 'taches', 'vaccins',
  'boites', 'odeur', 'vomissements', 'incarcere', 'secours_place', 'idees_noires', 'arme', 'suivi_psy', 'fievre', 'voyage',
  'stylo_adrenaline', 'protection',
]);

module.exports = {
  PRIORITES,
  QUESTIONS_FERMEES,
  OUI_NON,
  CARENCES,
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
