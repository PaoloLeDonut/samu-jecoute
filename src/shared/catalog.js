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
  q('adresse', 'Adresse ?', 'Où êtes-vous exactement ? Donnez-moi l\'adresse.'),
  q('commune', 'Commune ?', 'Dans quelle commune ?'),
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
    // Personne en crise suicidaire : on crée le lien avant tout (voir scenarios/crise.js).
    id: 'crise',
    label: 'CRISE SUICIDAIRE',
    questions: [
      q('crise_ecoute', 'Je vous écoute', 'Je suis là, je vous écoute. Racontez-moi ce qui se passe pour elle.', 'Elle ne va pas bien du tout en ce moment.'),
      q('crise_prenom', 'Son prénom ?', 'Comment s\'appelle-t-elle, son prénom ?', 'Je vous l\'ai dit.'),
      q('crise_intention', 'Pense à se tuer ?', 'Est-ce qu\'elle pense à se tuer, en ce moment ?', 'Non, elle n\'a jamais parlé de ça.'),
      q('crise_moyen', 'Moyen à portée ?', 'A-t-elle de quoi se faire du mal près d\'elle : des médicaments, une arme, une corde ?', 'Non, rien de ce genre.'),
      q('crise_deja', 'Déjà commencé ?', 'A-t-elle déjà pris quelque chose, ou commencé à se faire du mal ?', 'Non, rien.'),
      q('crise_proche', 'Quelqu\'un qui compte ?', 'Y a-t-il quelqu\'un à qui elle tient, quelqu\'un qu\'on pourrait appeler ?', 'Sa famille, oui.'),
      q('crise_raisons', 'Ce qui la retient ?', 'Qu\'est-ce qui l\'a aidée à tenir jusqu\'ici ?', 'Je ne sais pas…'),
      q('crise_eloigner', 'Éloigner le danger', 'Pouvez-vous éloigner ce qui est dangereux, juste pendant qu\'on parle ?', 'Il n\'y a rien de dangereux ici.'),
      q('crise_ou', 'Où êtes-vous ?', 'Où est-elle en ce moment ? J\'aimerais lui envoyer quelqu\'un pour parler.', 'Je vous ai donné l\'adresse.'),
      q('crise_rester', 'Rester en ligne', 'On reste ensemble au téléphone, d\'accord ? Je ne raccroche pas.', 'D\'accord.'),
    ],
  },
  {
    // Personne qui refuse les soins : tiers, péril imminent, représentant de l'État.
    id: 'ssc',
    label: 'SOINS SANS CONSENTEMENT',
    questions: [
      q('ssc_accepte', 'Accepte les soins ?', 'Est-elle d\'accord pour voir un médecin, pour aller à l\'hôpital ?', 'Oui, je pense qu\'elle voudra bien.'),
      q('ssc_danger', 'Danger pour elle, pour les autres ?', 'Est-elle dangereuse pour elle-même ou pour quelqu\'un d\'autre en ce moment ?', 'Non, pas de danger.'),
      q('ssc_tiers', 'Un proche peut faire la demande ?', 'Y a-t-il un membre de sa famille ou un proche qui pourrait demander son hospitalisation, par écrit, et la signer ?', 'Pourquoi signer quelque chose ? Je ne comprends pas.'),
      q('ssc_mesure', 'Déjà hospitalisée sans son accord ?', 'A-t-elle déjà été hospitalisée en psychiatrie sans son accord ?', 'Non, jamais.'),
      q('ssc_suivi', 'Psychiatre, CMP joignable ?', 'Qui la suit : un psychiatre, un CMP ? Peut-on les joindre ?', 'Personne, elle n\'est pas suivie.'),
      q('ssc_protection', 'Tutelle, curatelle ?', 'Est-elle sous tutelle ou sous curatelle ? Qui est son tuteur ?', 'Non, rien de tout ça.'),
      q('ssc_voie_publique', 'Trouble sur la voie publique ?', 'Est-ce que ça se passe dehors, devant d\'autres gens ? Met-elle quelqu\'un en danger dans la rue ?', 'Non, ça se passe à la maison.'),
      q('ssc_securite', 'Consignes de sécurité', 'Ne restez pas seul avec elle, éloignez les couteaux et les objets dangereux, et ne la retenez pas de force : la police viendra en appui.', 'D\'accord, je fais attention.'),
      q('ssc_expliquer', 'Expliquer la demande de tiers', 'Pour qu\'elle soit soignée sans son accord, un médecin doit l\'examiner, et un proche doit écrire une demande et la signer. Est-ce que vous pourrez le faire ?', 'Je ne sais pas… elle va m\'en vouloir.'),
      q('ssc_papiers', 'Préparer les papiers', 'Préparez sa carte Vitale, ses ordonnances et une pièce d\'identité. Prenez aussi la vôtre pour la demande.', 'D\'accord, je les prépare.'),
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


// Les mêmes questions quand c'est la victime elle-même qui appelle : on
// s'adresse directement à elle (« Avez-vous mal ? » et non « A-t-elle mal ? »).
const QUESTIONS_VOUS = {
  conscient: 'Vous m\'entendez bien ? Vous arrivez à me parler normalement ?',
  respire: 'Vous arrivez à respirer ?',
  saigne_abondamment: 'Est-ce que vous saignez beaucoup ?',
  sexe: 'Vous êtes un homme ou une femme ?',
  age: 'Quel âge avez-vous ?',
  activite: 'Que faisiez-vous quand c\'est arrivé ?',
  yeux: 'Vous arrivez à garder les yeux ouverts ?',
  parole: 'Vous arrivez à parler normalement, à trouver vos mots ?',
  oriente: 'Vous savez où vous êtes, quel jour on est ?',
  bouge: 'Vous arrivez à bouger les bras et les jambes, des deux côtés ?',
  visage: 'Est-ce que votre visage vous semble déformé, la bouche de travers ?',
  pc: 'Avez-vous perdu connaissance, même quelques secondes ?',
  convulsions: 'Est-ce que vous avez eu des convulsions, des mouvements que vous ne contrôliez pas ?',
  respire_normal: 'Vous respirez normalement, ou avec difficulté ?',
  phrases: 'Vous arrivez à finir vos phrases sans reprendre votre souffle ?',
  bruit: 'Est-ce que ça siffle quand vous respirez ?',
  frequence: 'Vous avez l\'impression de respirer vite ?',
  position: 'Vous êtes dans quelle position ? Assis, allongé ?',
  toux: 'Vous toussez ? Vous crachez quelque chose ?',
  levres_bleues: 'Est-ce que vos lèvres ou vos ongles sont bleus ?',
  ventoline: 'Avez-vous un traitement de crise, de la Ventoline ? En avez-vous pris ?',
  oxygene: 'Êtes-vous sous oxygène à la maison ?',
  crachats: 'Vous crachez quelque chose ? De quelle couleur ? Du sang ?',
  assis_respirer: 'Êtes-vous obligé de rester assis pour respirer, ou pouvez-vous vous allonger ?',
  couleur: 'Vous vous voyez pâle ? De quelle couleur sont vos lèvres ?',
  sueurs: 'Est-ce que vous transpirez, vous avez des sueurs ?',
  froid: 'Avez-vous les mains froides ?',
  palpitations: 'Sentez-vous votre cœur battre vite ou de façon irrégulière ?',
  jambes: 'Avez-vous les jambes gonflées ou douloureuses ?',
  douleur: 'Avez-vous mal quelque part ?',
  douleur_ou: 'Où avez-vous mal, exactement ?',
  douleur_type: 'Ça vous fait quel genre de douleur ? Ça serre, ça brûle, ça pique ?',
  irradiation: 'Est-ce que la douleur va dans le bras, la mâchoire ou le dos ?',
  intensite: 'Sur une échelle de 0 à 10, vous avez mal à combien ?',
  respiration_douleur: 'Est-ce que ça fait plus mal quand vous respirez ou que vous bougez ?',
  ventre: 'Avez-vous mal au ventre ?',
  chute: 'Est-ce que vous êtes tombé ?',
  hauteur: 'De quelle hauteur êtes-vous tombé ?',
  tete: 'Vous êtes-vous cogné la tête ?',
  deformation: 'Est-ce qu\'un de vos membres vous semble déformé ?',
  se_lever: 'Pouvez-vous vous relever, marcher ?',
  nuque: 'Avez-vous mal au cou ou au dos ?',
  plaie: 'Avez-vous une plaie ? Grande, profonde, on voit l\'os ?',
  objet_plante: 'Y a-t-il quelque chose de planté dans la plaie ? Surtout, ne le retirez pas.',
  membre_froid: 'Le bras ou la jambe blessé est-il froid, blanc ou insensible ?',
  ou_saigne: 'Où est-ce que vous saignez ?',
  vomit_sang: 'Avez-vous vomi du sang ?',
  antecedents: 'Avez-vous des problèmes de santé connus ?',
  cardiaque: 'Avez-vous des problèmes de cœur ?',
  traitement: 'Prenez-vous des médicaments ? Lesquels ?',
  anticoagulants: 'Prenez-vous un traitement pour fluidifier le sang ?',
  diabete: 'Êtes-vous diabétique ?',
  allergies: 'Avez-vous des allergies connues ?',
  operation: 'Avez-vous été opéré ou hospitalisé récemment ?',
  tabac: 'Est-ce que vous fumez ?',
  alcool: 'Avez-vous bu de l\'alcool ou pris quelque chose ?',
  enceinte: 'Pourriez-vous être enceinte ?',
  qualite: 'C\'est bien vous qui êtes malade ?',
  nom_patient: 'Quel est votre nom et votre prénom ?',
  naissance: 'Quelle est votre date de naissance ?',
  medecin: 'Qui est votre médecin traitant ?',
  aupres: 'Vous êtes seul ?',
  ouvrir: 'Pourrez-vous ouvrir aux secours, ou quelqu\'un pourra-t-il le faire ?',
  vit_seul: 'Vivez-vous seul ? Êtes-vous autonome d\'habitude ?',
  douleur_effort: 'La douleur est-elle venue pendant un effort ?',
  douleur_position: 'La douleur change-t-elle quand vous bougez, appuyez dessus ou respirez fort ?',
  trinitrine: 'Avez-vous un spray sous la langue, de la trinitrine ? L\'avez-vous pris ?',
  vu_normal: 'À quelle heure vous sentiez-vous encore parfaitement bien ?',
  sourire: 'Vous pouvez sourire ? Vous sentez votre bouche bien symétrique ?',
  bras_leves: 'Levez les deux bras devant vous : est-ce qu\'un bras retombe ?',
  phrase_test: 'Répétez après moi : « il fait beau aujourd\'hui ».',
  cephalee: 'Avez-vous mal à la tête ? Est-ce venu d\'un coup, comme un coup de tonnerre ?',
  vision: 'Voyez-vous normalement ? Double, flou, d\'un seul œil ?',
  vertiges: 'Avez-vous des vertiges, la tête qui tourne ?',
  malaise_debout: 'Est-ce que ça vous prend quand vous vous levez ou restez debout ?',
  nausees: 'Avez-vous des nausées, envie de vomir ?',
  ventre_dur: 'Votre ventre est-il dur quand vous appuyez dessus, ou souple ?',
  dernier_repas: 'Quand avez-vous mangé pour la dernière fois ?',
  brulures_urines: 'Avez-vous des brûlures en urinant, ou du sang dans les urines ?',
  terme: 'Vous êtes enceinte de combien de semaines, ou de mois ?',
  contractions: 'Avez-vous des contractions ? Toutes les combien de minutes ?',
  poche: 'Avez-vous perdu les eaux ? Le liquide était-il clair ?',
  pousser: 'Avez-vous envie de pousser ?',
  parite: 'Combien d\'enfants avez-vous déjà eus ? Les accouchements ont-ils été rapides ?',
  suivi_grossesse: 'Où êtes-vous suivie pour la grossesse ? Y a-t-il des problèmes connus ?',
  saignement_vaginal: 'Avez-vous un saignement vaginal ? Beaucoup ?',
  bebe_bouge: 'Sentez-vous le bébé bouger comme d\'habitude ?',
  produit: 'Qu\'avez-vous pris ou avalé exactement ?',
  quantite_prise: 'Quelle quantité, combien de comprimés ?',
  heure_prise: 'À quelle heure l\'avez-vous pris ?',
  boites: 'Gardez les boîtes et les emballages pour les secours. Lesquels avez-vous ?',
  vomissements: 'Avez-vous vomi ? Combien de fois ?',
  volontaire: 'Est-ce que vous l\'avez fait volontairement, pour vous faire du mal ?',
  lettre: 'Avez-vous laissé une lettre, un message à quelqu\'un ?',
  alcool_associe: 'Avez-vous bu de l\'alcool en plus ?',
  protection: 'Portiez-vous un casque, une ceinture de sécurité ?',
  incarcere: 'Êtes-vous coincé, pouvez-vous sortir ?',
  ejecte: 'Avez-vous été éjecté du véhicule ou projeté au loin ?',
  idees_noires: 'Avez-vous des idées de mort, envie de vous faire du mal ?',
  crise_ecoute: 'Je suis là, je vous écoute. Qu\'est-ce qui se passe pour vous, ce soir ?',
  crise_prenom: 'Comment est-ce que je peux vous appeler ? C\'est quoi, votre prénom ?',
  crise_intention: 'Je vous pose la question franchement : est-ce que vous pensez à vous tuer, là, ce soir ?',
  crise_moyen: 'Avez-vous quelque chose avec vous pour vous faire du mal ? Des médicaments, une arme ?',
  crise_deja: 'Est-ce que vous avez déjà pris quelque chose, ou commencé à vous faire du mal ?',
  crise_proche: 'Y a-t-il quelqu\'un à qui vous tenez ? Quelqu\'un qu\'on pourrait appeler pour vous ?',
  crise_raisons: 'Qu\'est-ce qui vous a aidé à tenir jusqu\'ici ?',
  crise_eloigner: 'Est-ce que vous pouvez poser ça, ou vous éloigner un peu, juste le temps qu\'on parle ?',
  crise_ou: 'Où êtes-vous en ce moment ? J\'aimerais vous envoyer quelqu\'un, pour parler, pas pour vous juger.',
  crise_rester: 'On reste ensemble au téléphone, d\'accord ? Moi, je ne raccroche pas.',
  ssc_accepte: 'Est-ce que vous seriez d\'accord pour voir un médecin, pour aller à l\'hôpital ?',
  ssc_danger: 'Est-ce que vous avez envie de faire du mal à quelqu\'un, ou à vous-même ?',
  ssc_mesure: 'Avez-vous déjà été hospitalisé en psychiatrie sans votre accord ?',
  ssc_suivi: 'Qui vous suit : un psychiatre, un CMP ?',
  ssc_protection: 'Êtes-vous sous tutelle ou sous curatelle ?',
  arme: 'Avez-vous une arme, un objet dangereux près de vous ?',
  suivi_psy: 'Êtes-vous suivi par un psychiatre ? Avez-vous un traitement ?',
  drogue: 'Avez-vous pris de la drogue, du cannabis, autre chose ?',
  fievre: 'Avez-vous de la fièvre, des frissons ?',
  voyage: 'Avez-vous voyagé récemment à l\'étranger ?',
  stylo_adrenaline: 'Avez-vous un stylo d\'adrénaline, Anapen ou Epipen ?',
  selles: 'Avez-vous eu des selles noires, du sang, de la diarrhée ?',
  gonflement: 'Vos lèvres, votre langue ou votre visage gonflent-ils ? Votre voix change-t-elle ?',
  plaques: 'Avez-vous des plaques rouges, des boutons qui démangent ?',
  piqure: 'Avez-vous été piqué ou mordu par un animal, un insecte ?',
};

/** Conjugue à « vous » un verbe inversé (« a-t-il » → « avez-vous »). */
function verbeVous(v) {
  const l = v.toLowerCase();
  const irr = { pleure: 'pleurez', crache: 'crachez', respire: 'respirez', mange: 'mangez', a: 'avez', est: 'êtes', peut: 'pouvez', sait: 'savez', prend: 'prenez', boit: 'buvez', fait: 'faites', dit: 'dites', va: 'allez', doit: 'devez', voit: 'voyez', sent: 'sentez' };
  let r = irr[l] || (/ait$/.test(l) ? l.replace(/ait$/, 'iez') : null);
  if (!r) return null;
  return v[0] === v[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r;
}

/**
 * Tourne une question écrite pour un témoin (« A-t-il pris quelque chose ? »)
 * vers la victime qui appelle elle-même (« Avez-vous pris quelque chose ? »).
 * Seules les inversions en début de phrase ou après un mot interrogatif
 * sont tournées : « Y a-t-il », « Le choc a-t-il » restent tels quels.
 */
function versVous(texte) {
  return String(texte)
    .replace(/(^|[.?!:]\s+|\b(?:[Qq]uantité|[Qq]uand|[Oo]ù|[Cc]omment|[Cc]ombien|[Pp]ourquoi|quoi|heure|mètres|[Dd]epuis quand)\s+)([A-Za-zÀ-ÿ]+?)(?:-t)?-(il|elle)\b/g, (m, avant, verbe) => {
      const vous = verbeVous(verbe);
      return vous ? `${avant}${vous}-vous` : m;
    })
    .replace(/\bEst-ce qu'(il|elle) /g, 'Est-ce que vous ').replace(/\best-ce qu'(il|elle) /g, 'est-ce que vous ')
    .replace(/s'est-(il|elle) /g, 'vous êtes-vous ').replace(/\bl'a (brûlé|mordu|piqué)/g, 'vous a $1')
    .replace(/\bSon vaccin\b/g, 'Votre vaccin').replace(/\bde sa main\b/g, 'de votre main')
    .replace(/Avez-vous trouvé un mot, une lettre \?/g, 'Avez-vous laissé un mot, une lettre ?');
}

/** Texte de la question, dit à la victime elle-même si c'est elle qui appelle. */
function texteQuestion(question, victime, feminin = false) {
  if (!victime) return question.texte;
  const t = QUESTIONS_VOUS[question.id] || (String(question.id).startsWith('p:') ? versVous(question.texte) : question.texte);
  return feminin ? t.replace(/\b(tombé|cogné|assis|opéré|seul|piqué|mordu|éjecté|coincé|suivi|blessé|obligé|allongé|hospitalisé)(?![a-zé])/g, '$1e') : t;
}

module.exports = {
  QUESTIONS_VOUS,
  versVous,
  texteQuestion,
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
