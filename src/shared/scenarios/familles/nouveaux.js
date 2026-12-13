// Cinquante appels de plus : jardinage, grossesse, demandes pratiques,
// aidants, sport amateur, jeunes parents, intempéries, détresse psychique,
// petits engins sur la route et soins à domicile.
const { scenario, variante: v } = require('../fabrique');

module.exports = [
  // ==== Jardinage et bricolage extérieur ====
  scenario({
    id: 'jardinage',
    titre: 'Accident de jardinage',
    pitch: "Allô, mon mari s'est blessé dans le jardin !",
    appelant: { nom: 'Martine Roux.', qualite: 'Je suis sa femme.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 63 ans.', nom: 'Gérard Roux.' },
    lieu: { type: 'domicile' },
    reponses: {
      antecedents: 'Il a de la tension.', traitement: 'Un comprimé pour la tension le matin.', allergies: 'Non, pas que je sache.',
      entourage: 'Je suis avec lui.', danger: "Non, j'ai coupé la machine.",
    },
    variantes: [
      v('tondeuse', 'Doigts sectionnés par une tondeuse', 'TRAU09', 'P1', {
        pitch: "Allô ! Mon mari a mis la main sous la tondeuse, il a deux doigts coupés, ça saigne beaucoup !",
        bilan: "Homme de 63 ans, amputation traumatique des 3e et 4e doigts de la main droite par une tondeuse, saignement contrôlé par pansement compressif, TA 135/80, FC 98. Fragments conditionnés au froid. Transport par VSAV vers SOS Mains.",
        flash: 'Amputation de deux doigts, hémorragie contrôlée. Transport vers SOS Mains.',
        prevenir: ['SP'],
        r: {
          quoi: "Il a voulu enlever l'herbe coincée sans arrêter le moteur, la lame lui a pris les doigts.", saigne_abondamment: 'Oui, ça saigne beaucoup, j\'ai mis un torchon.',
          ou_saigne: 'La main droite, les doigts.', quantite: 'Le torchon est plein de sang.', douleur: 'Oui, il a très mal.', douleur_ou: 'La main droite.',
          conscient: 'Oui, il est conscient, il crie.', couleur: 'Il est tout pâle.', anticoagulants: 'Non.',
        },
        consignes: { compression: "J'appuie fort avec le torchon, il garde la main en l'air.", refroidir: "J'ai mis les doigts dans un sac, dans un autre sac avec de la glace." },
      }),
      v('guepe-gorge', 'Piqûre de guêpe dans la gorge', 'META05', 'P1', {
        pitch: "Il a avalé une guêpe avec sa bière, il a été piqué dans la gorge, sa voix change !",
        bilan: "Homme de 63 ans, piqûre d'hyménoptère de l'oropharynx, œdème de la luette, voix modifiée, pas de stridor, SpO2 97 %. Corticoïdes et adrénaline en aérosol par le SMUR. Transport médicalisé vers les urgences.",
        flash: 'Piqûre de guêpe intra-buccale, œdème pharyngé. Demande SMUR.',
        r: {
          quoi: "Il buvait une canette dans le jardin, il y avait une guêpe dedans, elle l'a piqué au fond de la gorge.", parole: "Sa voix est bizarre, comme s'il avait une patate chaude.",
          respire: 'Oui, mais il dit que ça serre.', bruit: 'Un peu, quand il respire fort.', phrases: 'Oui, mais il a du mal à avaler.',
          allergies: "Pas d'allergie connue.", stylo_adrenaline: "Non, il n'a pas de stylo.", piqure: 'Dans la gorge, au fond.', gonflement: 'Il dit que ça gonfle dans la gorge.',
        },
        consignes: { calme: "D'accord, il reste assis, il suce un glaçon.", demi_assis: 'Il est assis, penché en avant.' },
      }),
      v('tronconneuse', 'Tronçonneuse dans la cuisse', 'TRAU08', 'P0', {
        pitch: "Au secours ! Il s'est coupé la cuisse avec la tronçonneuse, ça gicle !",
        bilan: "Homme de 63 ans, plaie profonde de la cuisse gauche par tronçonneuse avec hémorragie artérielle, garrot posé par les sapeurs-pompiers, TA 85/50, FC 128, Glasgow 15. Remplissage, acide tranexamique. Transport médicalisé vers le déchocage.",
        flash: 'Hémorragie artérielle de cuisse, garrot posé, choc. Demande SMUR.',
        prevenir: ['SP'],
        r: {
          quoi: "Il coupait une branche, la tronçonneuse a rebondi sur sa cuisse.", saigne_abondamment: 'Oui ! Ça gicle, il y a du sang partout !',
          ou_saigne: 'La cuisse gauche, à l\'intérieur.', quantite: "Une flaque énorme, ça n'arrête pas.", conscient: 'Oui, mais il devient tout blanc.',
          couleur: 'Blanc comme un linge.', sueurs: 'Oui, il transpire.', douleur: 'Oui, il hurle.', douleur_ou: 'La cuisse.', anticoagulants: 'Non.',
        },
        consignes: { compression: "J'appuie de toutes mes forces avec une serviette, à deux mains.", ne_pas_bouger: "Il est allongé, je ne le bouge pas." },
      }),
      v('echelle-haie', 'Chute d\'échelle en taillant la haie', 'TRAU02', 'P1', {
        pitch: "Mon mari est tombé de l'échelle en taillant la haie, il ne peut plus bouger, il a mal au dos !",
        bilan: "Homme de 63 ans, chute d'une échelle d'environ 3,5 m, réception sur le dos, douleur lombaire intense, pas de déficit moteur ni sensitif, Glasgow 15, TA 140/85. Immobilisation dans un matelas à dépression. Transport par VSAV vers les urgences (imagerie du rachis).",
        prevenir: ['SP'],
        r: {
          quoi: "L'échelle a glissé sur la terrasse, il est tombé de haut, sur le dos.", hauteur: 'Trois mètres et demi, à peu près.', chute: "Il est tombé sur le dos, sur les dalles.",
          douleur: 'Oui, au dos, très fort.', douleur_ou: 'Le bas du dos.', bouge: 'Il bouge les pieds, mais il a peur de bouger.', se_lever: "Non, il n'essaie pas, il a trop mal.",
          tete: "Non, il ne s'est pas cogné la tête.", pc: 'Non, il a tout de suite parlé.', anticoagulants: 'Non.',
        },
        consignes: { ne_pas_bouger: "D'accord, je le laisse comme il est, je lui tiens la main." },
      }),
      v('chaleur-potager', 'Malaise de chaleur au potager', 'CIRC06', 'P2', {
        pitch: "Mon mari a jardiné tout l'après-midi au soleil, il est tout rouge, il dit n'importe quoi et il a vomi.",
        bilan: "Homme de 63 ans, coup de chaleur après exposition prolongée au soleil, température 39,8 °C, confusion modérée, vomissements, TA 105/65, FC 112. Refroidissement, hydratation. Transport par VSAV vers les urgences.",
        r: {
          quoi: "Il est resté au potager depuis midi, sans chapeau, il fait 37 degrés.", conscient: 'Oui, mais il est confus, il répète les mêmes choses.', oriente: "Pas trop, il ne sait plus quel jour on est.",
          temperature: "Il est brûlant, je n'ai pas pris la température.", vomissements: 'Oui, deux fois.', couleur: 'Tout rouge.', sueurs: 'Non, il ne transpire même plus.',
          depuis: 'Depuis une demi-heure.', douleur: 'Il dit qu\'il a mal à la tête.', douleur_ou: 'La tête.',
        },
        consignes: { refroidir: "Je l'ai mis à l'ombre, je le mouille avec le tuyau et je l'évente.", aerer: "Il est à l'ombre, sous l'arbre." },
      }),
    ],
  }),

  // ==== Grossesse ====
  scenario({
    id: 'grossesse-questions',
    titre: 'Femme enceinte inquiète',
    pitch: "Bonjour, je suis enceinte et je m'inquiète.",
    appelant: { nom: 'Sarah Benali.', qualite: "C'est pour moi.", seul: true },
    patient: { sexe: 'F', age: "J'ai 29 ans.", nom: 'Sarah Benali.' },
    lieu: { type: 'appartement' },
    reponses: { enceinte: 'Oui.', antecedents: 'Rien de particulier.', traitement: 'Juste des vitamines de grossesse.', allergies: 'Non.', sexe: 'Une femme.', suivi_grossesse: 'Oui, par une sage-femme.' },
    variantes: [
      v('nausees', 'Nausées du premier trimestre', 'OBS06', 'P3', {
        pitch: "Bonjour, je suis enceinte de deux mois, je vomis tous les matins, est-ce que c'est grave ?",
        bilan: "Femme de 29 ans, enceinte de 9 SA, nausées et vomissements matinaux sans signe de déshydratation, s'alimente. Réassurance, conseils, consultation avec son médecin traitant ou sa sage-femme.",
        r: {
          terme: 'Deux mois, neuf semaines.', vomissements: 'Le matin surtout, deux ou trois fois.', mange_boit: "Oui, je bois bien, je mange un peu l'après-midi.",
          urines: 'Oui, normalement.', douleur: 'Non.', saignement_vaginal: 'Non, rien.', fievre: 'Non.',
        },
      }),
      v('bouge-moins', 'Bébé qui bouge moins à 36 semaines', 'OBS06', 'P2', {
        pitch: "Bonjour, je suis enceinte de huit mois et je ne sens presque plus le bébé bouger depuis ce matin.",
        bilan: "Femme de 29 ans, enceinte de 36 SA, diminution des mouvements actifs fœtaux depuis 12 heures, pas de contraction, pas de saignement, TA 120/75. Transport par VSAV vers la maternité pour monitoring.",
        r: {
          terme: '36 semaines.', bebe_bouge: "Presque pas depuis ce matin, d'habitude il bouge beaucoup.", contractions: 'Non.', poche: 'Non, pas de liquide.',
          saignement_vaginal: 'Non.', douleur: 'Non, pas de douleur.', parite: "C'est mon premier.", depuis: 'Depuis ce matin.',
        },
        consignes: { calme: "D'accord, je m'allonge sur le côté gauche." },
      }),
      v('chute-7-mois', 'Chute dans l\'escalier à 7 mois', 'TRAU01', 'P2', {
        pitch: "Je suis enceinte de sept mois, je suis tombée dans l'escalier sur les fesses, j'ai peur pour le bébé.",
        bilan: "Femme de 29 ans, enceinte de 30 SA, chute de quelques marches sur le siège, pas de choc abdominal direct, pas de contraction ni de saignement, mouvements fœtaux perçus. Transport par VSAV vers la maternité pour surveillance.",
        r: {
          terme: '30 semaines, sept mois.', chute: "J'ai raté deux marches, je suis tombée sur les fesses.", ventre: "Non, le ventre n'a pas tapé.", douleur: "J'ai mal au coccyx.",
          douleur_ou: 'Les fesses, le coccyx.', bebe_bouge: "Oui, il a bougé tout à l'heure.", contractions: 'Non, je ne crois pas.', saignement_vaginal: 'Non.', se_lever: "Oui, j'ai pu me relever.",
        },
      }),
      v('pre-eclampsie', 'Maux de tête et tension en fin de grossesse', 'OBS06', 'P1', {
        pitch: "Je suis enceinte de huit mois, j'ai très mal à la tête, je vois des petites lumières et mes pieds ont gonflé d'un coup.",
        bilan: "Femme de 29 ans, enceinte de 34 SA, céphalées, phosphènes, œdèmes des membres inférieurs, TA 175/110, réflexes vifs : pré-éclampsie sévère. Sulfate de magnésium, antihypertenseur IV. Transport médicalisé vers la maternité de type 3.",
        flash: 'Pré-éclampsie sévère à 34 SA, TA 175/110. Demande SMUR.',
        r: {
          terme: '34 semaines.', cephalee: "Oui, très fort, comme un étau.", vision: "Je vois des petites lumières qui clignotent.", gonflement: 'Les pieds et les mains, depuis hier.',
          douleur: "Oui, la tête, et un peu en haut du ventre.", douleur_ou: "La tête, et sous les côtes à droite.", nausees: 'Oui, un peu.', bebe_bouge: 'Oui, il bouge.',
        },
        consignes: { calme: "Je m'allonge sur le côté gauche, dans le calme." },
      }),
      v('perte-eaux', 'Perte des eaux pour un premier enfant', 'OBS03', 'P2', {
        pitch: "Je crois que j'ai perdu les eaux, c'est mon premier, je suis à 39 semaines, mon mari n'est pas là !",
        bilan: "Femme de 29 ans, primipare, 39 SA, rupture de la poche des eaux il y a 30 minutes, liquide clair, contractions irrégulières toutes les 10 minutes, pas d'envie de pousser. Transport par VSAV vers la maternité.",
        r: {
          terme: '39 semaines.', poche: "Oui, j'ai perdu beaucoup d'eau d'un coup, c'est clair.", contractions: 'Un peu, toutes les dix minutes à peu près.', pousser: 'Non.',
          parite: "C'est mon premier bébé.", saignement_vaginal: 'Non.', douleur: 'Juste les contractions.', vit_seul: "Mon mari est au travail, à Montpellier.",
        },
        consignes: { calme: "D'accord, je prépare mon sac et je m'allonge en attendant." },
      }),
    ],
  }),

  // ==== Demandes pratiques (renseigner / réorienter) ====
  scenario({
    id: 'demandes-pratiques',
    titre: 'Demande de renseignement',
    pitch: 'Bonjour, je voudrais juste un renseignement.',
    appelant: { nom: 'Pierre Lambert.', qualite: "C'est pour moi.", seul: true },
    patient: { sexe: 'H', age: "J'ai 52 ans.", nom: 'Pierre Lambert.' },
    lieu: { type: 'domicile' },
    reponses: { antecedents: 'Rien.', traitement: 'Rien.', allergies: 'Non.', conscient: 'Oui, ça va, moi je vais bien.', douleur: "Non, je n'ai mal nulle part.", sexe: 'Un homme.' },
    variantes: [
      v('pharmacie-dimanche', 'Pharmacie de garde un dimanche', 'DIV02', 'P3', {
        pitch: "Bonjour, on est dimanche, je n'ai plus de collyre pour mon glaucome, quelle pharmacie est ouverte ?",
        bilan: 'Demande de pharmacie de garde pour renouvellement de collyre, aucun symptôme. Orienté vers le 3237.',
        orientations: ['info_pharmacie'],
        r: { quoi: "J'ai fini mon flacon de collyre, il m'en faut un autre aujourd'hui.", douleur: "Non, j'ai juste besoin du collyre." },
      }),
      v('dentiste-garde', 'Dentiste de garde pour une couronne tombée', 'DOUL03', 'P3', {
        pitch: "Bonjour, ma couronne est tombée en mangeant, ça me fait mal quand je bois froid, il y a un dentiste de garde ?",
        bilan: "Homme de 52 ans, perte d'une couronne dentaire, sensibilité au froid, pas de gonflement ni de fièvre. Orienté vers le dentiste de garde.",
        orientations: ['info_dentiste', 'dentiste'],
        r: { quoi: "La couronne est partie avec un caramel.", douleur: "Un peu, quand je bois froid.", douleur_ou: 'Une dent du fond, en haut.', gonflement: 'Non.', fievre: 'Non.' },
      }),
      v('ambulance-rdv', 'Ambulance pour un rendez-vous d\'hôpital', 'DIV03', 'P3', {
        pitch: "Bonjour, j'ai un rendez-vous au CHU jeudi pour un scanner et je n'ai pas de voiture, vous pouvez m'envoyer une ambulance ?",
        bilan: "Demande de transport programmé pour une consultation, aucune urgence. Orienté vers les sociétés d'ambulances avec prescription médicale de transport.",
        orientations: ['transport_prive'],
        r: { quoi: "C'est pour un scanner jeudi à 10 heures, au CHU.", douleur: 'Non, ça va.' },
      }),
      v('certificat-sport', 'Certificat médical pour le sport', 'DIV08', 'P3', {
        pitch: "Bonjour, il me faut un certificat pour m'inscrire au club de tennis, c'est vous qui faites ça ?",
        bilan: "Demande de certificat de non contre-indication au sport, pas du ressort du 15. Orienté vers son médecin traitant.",
        orientations: ['info_admin', 'medecin_traitant'],
        r: { quoi: "Le club me demande un certificat médical pour la licence.", medecin: "Oui, le docteur Bernard à côté de chez moi." },
      }),
      v('hebergement', 'Personne à la rue qui cherche un hébergement', 'DIV05', 'P3', {
        pitch: "Bonjour… je dors dehors depuis trois jours, il fait froid, je ne sais pas où aller ce soir…",
        bilan: "Homme de 52 ans sans domicile, pas de plainte somatique, pas d'hypothermie. Orienté vers le 115 pour un hébergement d'urgence.",
        orientations: ['reorienter_115'],
        r: {
          quoi: "J'ai perdu mon logement, je dors dans ma voiture puis dehors.", qualite: "C'est pour moi.", froid: "J'ai froid, mais ça va.", alcool: 'Non.',
          adresse: "Je suis devant la gare.", lieu: 'Devant la gare, sur un banc.',
        },
      }),
    ],
  }),

  // ==== Aidants et personnes dépendantes ====
  scenario({
    id: 'aidants',
    titre: 'Aidant à domicile',
    pitch: "Bonjour, je m'occupe de ma mère à la maison et j'ai un problème.",
    appelant: { nom: 'Catherine Vidal.', qualite: 'Je suis sa fille.', aupres: true },
    patient: { sexe: 'F', age: 'Elle a 84 ans.', nom: 'Jeanne Vidal.' },
    lieu: { type: 'domicile' },
    reponses: {
      antecedents: "Elle a la maladie d'Alzheimer, et du cœur.", traitement: "Elle a beaucoup de médicaments, je les prépare dans un pilulier.", allergies: 'Non.',
      vit_seul: 'Non, elle vit avec moi.', entourage: 'Je suis seule avec elle.',
    },
    variantes: [
      v('fugue', 'Personne désorientée partie du domicile', 'NEUR04', 'P2', {
        pitch: "Ma mère a la maladie d'Alzheimer, elle est sortie pendant que je dormais, elle n'est plus dans la maison !",
        bilan: "Femme de 84 ans désorientée, partie du domicile la nuit, retrouvée par la police à 800 m en chemise de nuit, température 35,6 °C, pas de traumatisme. Réchauffement, transport par VSAV vers les urgences.",
        prevenir: ['FDO'],
        r: {
          quoi: "Je me suis levée, la porte était ouverte, elle n'est plus là.", depuis: 'Je ne sais pas, une heure peut-être.', conscient: "Je ne sais pas, elle n'est pas là !",
          respire: "Je ne sais pas, je ne la trouve pas.", aupres: "Non, je ne sais pas où elle est.", oriente: "D'habitude non, elle ne sait plus où elle est.",
        },
        consignes: { calme: "D'accord, je reste près du téléphone et je regarde dans la rue." },
      }),
      v('epuisement', 'Aidante épuisée', 'DIV05', 'P3', {
        pitch: "Bonjour… je n'en peux plus… ma mère crie toute la nuit, je ne dors plus depuis des semaines, je ne sais plus quoi faire…",
        bilan: "Aidante de 56 ans épuisée, mère de 84 ans démente agitée la nuit sans changement de son état somatique. Écoute, conseil : contacter le médecin traitant pour un réajustement et une demande d'accueil temporaire.",
        orientations: ['conseil', 'medecin_traitant'],
        r: {
          quoi: "Elle m'appelle toute la nuit, elle veut sortir, je suis à bout.", conscient: 'Oui, elle est réveillée, elle parle toute seule.', douleur: "Non, elle n'a pas l'air d'avoir mal.",
          depuis: 'Depuis un mois, ça empire.', idees_noires: "Non… je suis fatiguée, c'est tout.",
        },
      }),
      v('sonde-bouchee', 'Sonde urinaire bouchée', 'DIG05', 'P3', {
        pitch: "Ma mère a une sonde urinaire, la poche est vide depuis ce matin et elle a mal au ventre.",
        bilan: "Femme de 84 ans porteuse d'une sonde urinaire à demeure, sonde obstruée, globe vésical modéré, apyrétique. Intervention de l'infirmière libérale pour changer la sonde, conseil.",
        orientations: ['infirmier'],
        r: {
          quoi: "La poche ne se remplit plus depuis ce matin.", douleur: 'Oui, elle a mal en bas du ventre.', douleur_ou: 'Le bas du ventre.', urines: "Plus rien dans la poche depuis huit heures.",
          fievre: 'Non, elle n\'est pas chaude.', conscient: "Oui, elle est comme d'habitude.",
        },
      }),
      v('escarre', 'Escarre qui s\'aggrave', 'DIV08', 'P3', {
        pitch: "Ma mère est alitée, elle a une plaie au bas du dos qui s'agrandit et qui sent mauvais.",
        bilan: "Femme de 84 ans grabataire, escarre sacrée de stade 3, sans fièvre ni altération de l'état général. Conseil : soins par l'infirmière libérale, consultation du médecin traitant dans la journée.",
        orientations: ['infirmier', 'medecin_traitant'],
        r: { quoi: "Elle a une plaie au sacrum, c'est noir au milieu.", fievre: 'Non.', conscient: "Oui, comme d'habitude.", douleur: 'Elle grimace quand on la tourne.', douleur_ou: 'Le bas du dos.' },
      }),
      v('fausse-route', 'Fausse route au repas', 'RESP05', 'P0', {
        pitch: "Ma mère s'étouffe ! Elle mangeait sa compote, elle ne respire plus, elle devient bleue !",
        bilan: "Femme de 84 ans, fausse route alimentaire, obstruction complète désobstruée par l'aidante (claques dans le dos), puis toux efficace, SpO2 93 %, crépitants à la base droite. Transport par VSAV vers les urgences pour suspicion d'inhalation.",
        flash: 'Fausse route désobstruée, SpO2 93 %. Transport aux urgences.',
        prevenir: ['SP'],
        r: {
          quoi: "Elle mangeait, d'un coup elle s'est mise à s'étouffer, elle ne fait plus de bruit !", respire: "Non, elle n'arrive pas !", toux: "Elle n'arrive pas à tousser.",
          levres_bleues: 'Oui, elle devient bleue !', conscient: 'Oui, elle me regarde, elle panique.', parole: "Non, elle ne peut pas parler.",
        },
        consignes: { desobstruction: "Je tape dans le dos… ça y est ! Elle a recraché, elle tousse !" },
      }),
    ],
  }),

  // ==== Sport amateur ====
  scenario({
    id: 'sport-amateur',
    titre: 'Accident de sport amateur',
    pitch: "Allô, un joueur s'est blessé pendant le match !",
    appelant: { nom: 'Julien Faure.', qualite: "Je suis l'entraîneur.", aupres: true },
    patient: { sexe: 'H', age: 'Il a 34 ans.', nom: 'Thomas Girard.' },
    lieu: { type: 'public' },
    reponses: { antecedents: 'Rien à ma connaissance.', traitement: 'Je ne sais pas, je ne crois pas.', allergies: 'Je ne sais pas.', entourage: "Toute l'équipe est là." },
    variantes: [
      v('footing-malaise', 'Malaise pendant un footing', 'CARD03', 'P1', {
        pitch: "Un monsieur qui courait vient de s'effondrer sur le chemin, il s'est relevé mais il est tout gris, il a mal à la poitrine !",
        bilan: "Homme de 51 ans, syncope à l'effort pendant un footing, douleur thoracique constrictive persistante, ECG : sus-décalage ST en inférieur. Aspirine, héparine. Transport médicalisé en salle de cathétérisme.",
        flash: 'Syncope d\'effort, sus-décalage ST inférieur. Demande SMUR, filière cathé.',
        filiere: 'CATHE',
        r: {
          qualite: "Je courais aussi, je ne le connais pas.", nom_appelant: 'Mathieu Roche.', age: 'La cinquantaine.', nom_patient: 'Je ne sais pas.',
          quoi: "Il courait devant moi, il est tombé d'un coup, il s'est réveillé tout de suite.", pc: "Oui, quelques secondes.", douleur: 'Oui, il dit que ça serre dans la poitrine.',
          douleur_ou: 'Au milieu de la poitrine.', douleur_type: 'Comme un poids.', couleur: 'Gris.', sueurs: 'Oui, il transpire beaucoup.', antecedents: 'Je ne sais pas.',
        },
        consignes: { demi_assis: "Il est assis contre un arbre, il ne bouge plus.", dae: "Il y a un défibrillateur au stade, quelqu'un est parti le chercher." },
      }),
      v('entorse', 'Entorse de cheville au foot', 'TRAU05', 'P3', {
        pitch: "Un joueur s'est tordu la cheville, elle gonfle, il ne peut pas poser le pied.",
        bilan: "Homme de 34 ans, traumatisme en inversion de la cheville droite, œdème latéral, pas de déformation, appui impossible. Conseils (glace, surélévation) et consultation aux urgences par ses propres moyens pour radiographie.",
        orientations: ['urgences_moyens'],
        r: {
          quoi: "Il a mis le pied sur le ballon, la cheville s'est tordue.", douleur: 'Oui, à la cheville.', douleur_ou: 'La cheville droite, sur le côté.', deformation: 'Non, mais ça gonfle.',
          gonflement: 'Oui, comme un œuf.', se_lever: "Il se lève à cloche-pied.", conscient: 'Oui, très bien.',
        },
        consignes: { refroidir: "On a mis de la glace et il garde la jambe en l'air." },
      }),
      v('commotion-rugby', 'Choc à la tête au rugby', 'TRAU04', 'P2', {
        pitch: "Un joueur a pris un coup de genou dans la tête au rugby, il est resté sonné et il ne se souvient plus du match.",
        bilan: "Homme de 34 ans, traumatisme crânien lors d'un placage avec perte de connaissance brève, amnésie des faits, Glasgow 14, vomissement, pas de déficit. Collier cervical. Transport par VSAV vers les urgences pour scanner.",
        r: {
          quoi: "Il a pris un genou dans la tête pendant un placage.", pc: 'Oui, il est resté par terre une minute sans bouger.', tete: 'Oui, sur le côté de la tête.',
          oriente: "Pas trop, il nous demande le score toutes les deux minutes.", conscient: "Oui, mais il est dans le gaz.", vomissements: 'Il a vomi une fois.', nuque: 'Il dit que ça va.',
        },
        consignes: { ne_pas_bouger: "Il reste allongé, on ne lui bouge pas la tête." },
      }),
      v('chute-velo-col', 'Cycliste tombé dans une descente', 'AVP02', 'P1', {
        pitch: "Un cycliste est tombé dans la descente du col, il a glissé sur les gravillons, il ne se relève pas !",
        bilan: "Homme de 45 ans, chute de vélo à 50 km/h dans une descente, casqué, Glasgow 15, douleur thoracique droite et de la clavicule, SpO2 93 %, FC 110 : suspicion de fractures de côtes et de clavicule. O2, antalgie, transport vers les urgences.",
        flash: 'Chute de vélo à haute vitesse, traumatisme thoracique. Demande SMUR.',
        prevenir: ['SP'],
        r: {
          qualite: "On roulait ensemble, c'est un ami.", nom_appelant: 'Olivier Bastide.', age: 'Il a 45 ans.', nom_patient: 'Franck Molinier.',
          quoi: "Il a perdu l'avant dans un virage, il a glissé sur plusieurs mètres.", cinetique: 'On descendait vite, cinquante peut-être.', protection: 'Oui, il avait son casque.',
          douleur: 'Oui, aux côtes et à l\'épaule.', douleur_ou: "Les côtes à droite et l'épaule.", respire: "Il dit qu'il a mal quand il respire.", respiration_douleur: 'Oui.',
          se_lever: "Non, il reste allongé sur le bas-côté.", lieu: 'Dans la descente du col, sur la petite route.',
        },
        consignes: { ne_pas_bouger: "On le laisse sur le bas-côté, on fait signe aux voitures." },
      }),
      v('marathon-hypo', 'Coureur en hypoglycémie', 'META01', 'P2', {
        pitch: "Un coureur du semi-marathon titube, il est tout pâle et en sueur, il dit qu'il est diabétique !",
        bilan: "Homme de 38 ans diabétique de type 1 sous pompe à insuline, hypoglycémie à 0,42 g/l au kilomètre 15, conscient mais confus. Resucrage per os, glycémie de contrôle 1,10 g/l. Laissé au poste de secours après examen par le VSAV.",
        r: {
          qualite: 'Je suis bénévole sur la course.', nom_appelant: 'Annie Carrère.', age: 'La quarantaine.', nom_patient: 'Il a un dossard, le 1452.',
          quoi: "Il zigzague, il est en sueur, il nous a dit qu'il est diabétique.", diabete: 'Oui, il a une pompe à insuline sur le ventre.', antecedents: "Il nous a dit qu'il est diabétique.", traitement: "De l'insuline, avec une pompe.",
          conscient: "Oui, mais il est confus.", oriente: "Pas trop.", sueurs: 'Oui, trempé.', glycemie_mesuree: "Non, on n'a pas d'appareil.",
        },
        consignes: { resucrer: "On lui a donné du jus d'orange et des morceaux de sucre, il les mange." },
      }),
    ],
  }),

  // ==== Jeunes parents ====
  scenario({
    id: 'jeunes-parents',
    titre: 'Jeunes parents inquiets',
    pitch: "Allô, c'est pour mon bébé !",
    appelant: { nom: 'Émilie Fabre.', qualite: 'Je suis sa maman.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 8 mois.', nom: 'Léo Fabre.' },
    lieu: { type: 'appartement' },
    reponses: { antecedents: 'Rien, il est en bonne santé.', traitement: 'Rien.', allergies: 'Non.', vaccins: 'Oui, ils sont à jour.', poids: 'Huit kilos et demi.' },
    variantes: [
      v('tombe-lit', 'Bébé tombé de la table à langer', 'TRAU04', 'P2', {
        pitch: "Mon bébé est tombé de la table à langer, il s'est cogné la tête par terre, il a une grosse bosse !",
        bilan: "Nourrisson de 8 mois, chute d'environ 1 m de la table à langer, hématome pariétal, pleurs immédiats, pas de vomissement, tonique, réactif. Transport par VSAV vers les urgences pédiatriques pour surveillance.",
        r: {
          quoi: "Je me suis retournée une seconde pour prendre une couche, il a roulé.", chute: "Il est tombé de la table à langer, sur le carrelage.", hauteur: 'Un mètre à peu près.',
          tete: "Oui, il a une grosse bosse sur le côté.", pc: "Non, il a pleuré tout de suite.", conscient: 'Oui, il pleure, il me regarde.', vomissements: 'Non.', consolable: 'Oui, il se calme dans mes bras.',
        },
        consignes: { surveiller: "D'accord, je le garde éveillé dans mes bras et je regarde s'il vomit." },
      }),
      v('pile-bouton', 'Bébé qui a avalé une pile bouton', 'TOX03', 'P1', {
        pitch: "Mon bébé a avalé une pile, une petite pile ronde de la télécommande !",
        bilan: "Nourrisson de 8 mois, ingestion d'une pile bouton lithium il y a 20 minutes, asymptomatique, déglutit. Pas de vomissement provoqué. Transport par VSAV vers les urgences pédiatriques pour radiographie et endoscopie en urgence.",
        r: {
          quoi: "Il jouait avec la télécommande, le cache était ouvert, une pile manque, je l'ai vu la mettre à la bouche.", produit: 'Une pile bouton, une ronde plate.', heure_prise: 'Il y a vingt minutes.',
          quantite_prise: 'Une seule pile.', respire: 'Oui, normalement.', toux: 'Non.', conscient: 'Oui, il joue.', vomissements: 'Non.',
        },
        consignes: { jeun: "D'accord, je ne lui donne rien à boire ni à manger." },
      }),
      v('regurgitations', 'Régurgitations après le biberon', 'PED04', 'P3', {
        pitch: "Bonjour, mon bébé de deux mois recrache un peu de lait après chaque biberon, est-ce que c'est normal ?",
        bilan: "Nourrisson de 2 mois, régurgitations post-prandiales sans vomissement en jet, prise de poids régulière, bon état général, pas de fièvre. Réassurance, conseil de fractionnement, consultation avec son pédiatre.",
        orientations: ['conseil', 'medecin_traitant'],
        r: {
          age: 'Il a 2 mois.', poids: "Il a pris 800 grammes ce mois-ci.", quoi: "Après chaque biberon il recrache un peu de lait, pas tout.", vomissements: "Non, juste un peu, ça coule de la bouche.",
          temperature: 'Non, 37.', mange_boit: 'Oui, il boit bien ses biberons.', urines: 'Oui, les couches sont mouillées.', consolable: 'Oui, il est souriant.',
        },
      }),
      v('fievre-2-mois', 'Fièvre chez un bébé de 2 mois', 'PED01', 'P1', {
        pitch: "Mon bébé de deux mois a 38,7 de fièvre, il ne veut pas boire et il est tout mou !",
        bilan: "Nourrisson de 2 mois, fièvre à 38,9 °C, hypotonie, refus du biberon, temps de recoloration 4 secondes, FC 190. Transport médicalisé vers les urgences pédiatriques pour suspicion d'infection grave.",
        flash: 'Nourrisson de 2 mois fébrile et hypotonique. Demande SMUR pédiatrique.',
        r: {
          age: 'Il a 2 mois.', poids: 'Cinq kilos.', temperature: '38,7 dans les fesses.', fievre: "Oui, depuis ce matin.", tonus: "Il est tout mou, il ne réagit pas comme d'habitude.",
          mange_boit: 'Il refuse le biberon depuis ce matin.', geint: 'Oui, il geint un peu.', couleur: 'Il est grisâtre.', taches: 'Non, je ne vois pas de taches.', urines: 'Une seule couche mouillée depuis ce matin.',
        },
      }),
      v('baby-blues', 'Jeune maman au bout du rouleau', 'PSY01', 'P2', {
        pitch: "Bonjour… j'ai accouché il y a trois semaines… je n'y arrive pas… des fois je me dis qu'ils seraient mieux sans moi…",
        bilan: "Femme de 31 ans, trois semaines après l'accouchement, tristesse, insomnie, idées suicidaires sans scénario, nourrisson en sécurité avec le père. Évaluation par le VSAV, transport aux urgences pour avis psychiatrique.",
        r: {
          qualite: "C'est pour moi.", sexe: 'Une femme.', age: "J'ai 31 ans.", nom_patient: 'Émilie Fabre.',
          quoi: "Je pleure tout le temps, je ne dors plus, je n'arrive pas à m'occuper de lui.", idees_noires: "Oui… des fois je pense à disparaître.", arme: 'Non.',
          volontaire: "Je n'ai rien pris, non.", entourage: 'Mon compagnon est là, avec le bébé.', suivi_psy: 'Non, jamais.', conscient: 'Oui.',
          antecedents: 'Rien, je suis en bonne santé.', traitement: 'Rien, juste du fer depuis la grossesse.', vaccins: 'Oui, je suis à jour.', poids: 'Je fais 62 kilos.',
        },
        consignes: { calme: "D'accord… je reste avec mon compagnon, je ne reste pas seule." },
      }),
    ],
  }),

  // ==== Intempéries ====
  scenario({
    id: 'intemperies',
    titre: 'Victime des intempéries',
    pitch: "Allô, avec l'orage il y a eu un accident !",
    appelant: { nom: 'Laurent Perrin.', qualite: 'Je suis son voisin.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 47 ans.', nom: 'Didier Castel.' },
    lieu: { type: 'rue' },
    reponses: { antecedents: 'Je ne sais pas.', traitement: 'Je ne sais pas.', allergies: 'Je ne sais pas.' },
    variantes: [
      v('foudre', 'Foudroiement sur un terrain', 'CIRC03', 'P0', {
        pitch: "La foudre est tombée sur un homme sur le terrain de foot, il est par terre, il ne bouge plus !",
        bilan: "Homme de 47 ans foudroyé, arrêt cardio-respiratoire, RCP par les témoins puis choc par le DAE, reprise d'activité circulatoire après 6 minutes, brûlures cutanées arborescentes. Intubation. Transport médicalisé vers la réanimation.",
        flash: 'Foudroiement, ACR récupéré après choc. Demande SMUR.',
        prevenir: ['SP'],
        r: {
          quoi: "Il rangeait les buts, il y a eu un éclair énorme, il est tombé d'un coup.", conscient: "Non, il ne répond pas !", respire: 'Non… je ne crois pas, il ne bouge pas.',
          yeux: 'Non.', bouge: 'Non, rien.', danger: "L'orage est encore là, il pleut fort.", dae: 'Il y en a un au club-house.',
        },
        consignes: { rcp: "J'appuie au milieu de la poitrine, fort, je compte.", dae: "Quelqu'un ramène le défibrillateur, on le pose." },
      }),
      v('inondation', 'Personne âgée bloquée par l\'eau', 'DIV06', 'P2', {
        pitch: "L'eau monte dans la maison de ma voisine, elle a 89 ans, elle est bloquée à l'étage, elle a froid !",
        bilan: "Femme de 89 ans isolée par une inondation, mise à l'abri par les sapeurs-pompiers, légère hypothermie à 35,8 °C, pas de traumatisme. Réchauffement, transport par VSAV vers les urgences.",
        prevenir: ['SP'],
        r: {
          qualite: 'Je suis sa voisine.', nom_appelant: 'Christine Arnal.', sexe: 'Une dame.', age: 'Elle a 89 ans.', nom_patient: 'Madame Odette Pons.',
          quoi: "La rivière a débordé, il y a un mètre d'eau au rez-de-chaussée, elle est montée dans sa chambre.", conscient: "Oui, elle me parle par la fenêtre.",
          froid: 'Oui, elle grelotte.', danger: "Oui, l'eau monte encore, le courant est coupé.", aupres: "Non, je la vois de ma fenêtre, je ne peux pas y aller.",
        },
        consignes: { calme: "Je lui dis de rester en haut, de se couvrir et d'attendre les pompiers." },
      }),
      v('verglas', 'Chute sur le verglas', 'TRAU05', 'P2', {
        pitch: "Un monsieur a glissé sur le verglas devant chez moi, sa jambe est tordue bizarrement !",
        bilan: "Homme de 47 ans, chute sur le verglas, déformation de la cheville gauche avec suspicion de fracture-luxation, pouls pédieux présent. Antalgie, immobilisation. Transport par VSAV vers les urgences.",
        r: {
          quoi: "Il a glissé sur le trottoir, il est tombé avec la jambe sous lui.", deformation: 'Oui, le pied part sur le côté.', douleur: 'Oui, très mal.', douleur_ou: 'La cheville gauche.',
          se_lever: 'Non, impossible.', tete: "Non, il ne s'est pas cogné la tête.", froid: 'Il fait moins trois, il commence à avoir froid.',
        },
        consignes: { ne_pas_bouger: "Je ne le bouge pas, je lui mets une couverture." },
      }),
      v('arbre-voiture', 'Arbre tombé sur une voiture', 'AVP03', 'P1', {
        pitch: "Un arbre est tombé sur une voiture avec la tempête, il y a quelqu'un dedans, il est coincé !",
        bilan: "Homme de 47 ans, arbre tombé sur l'habitacle d'un véhicule à l'arrêt, incarcéré, conscient, Glasgow 15, douleur thoracique et du bras gauche, TA 110/70. Désincarcération par les sapeurs-pompiers. Transport médicalisé vers le déchocage.",
        flash: 'Victime incarcérée sous un arbre, traumatisme thoracique. Demande SMUR.',
        prevenir: ['SP'],
        r: {
          quoi: "Avec le vent, un platane est tombé sur le toit d'une voiture arrêtée au feu.", incarcere: 'Oui, le toit est enfoncé, il ne peut pas sortir.', conscient: 'Oui, il me parle.',
          douleur: 'Oui, la poitrine et le bras.', douleur_ou: 'La poitrine et le bras gauche.', danger: 'Il y a des branches partout, des fils par terre.', nb_victimes: 'Il est seul dans la voiture.',
        },
        consignes: { ne_pas_bouger: "Je lui dis de ne pas bouger, je reste à distance des fils." },
      }),
      v('canicule-bebe', 'Bébé déshydraté pendant la canicule', 'PED04', 'P2', {
        pitch: "Mon bébé a chaud, il est tout mou, il a vomi et il ne mouille plus ses couches, il fait 40 degrés dans l'appartement !",
        bilan: "Nourrisson de 6 mois, déshydratation modérée en période de canicule, perte de poids estimée à 7 %, fontanelle déprimée, température 38,4 °C. Transport par VSAV vers les urgences pédiatriques.",
        r: {
          qualite: 'Je suis sa maman.', nom_appelant: 'Inès Mansouri.', sexe: 'Mon fils.', age: 'Il a 6 mois.', nom_patient: 'Adam Mansouri.',
          quoi: "Il fait une chaleur terrible, il a vomi deux fois et il dort tout le temps.", tonus: 'Il est mou, il dort beaucoup.', urines: "La couche est sèche depuis ce matin.",
          temperature: '38,4.', vomissements: 'Oui, deux fois.', mange_boit: 'Il boit très peu.', lieu: "Dans l'appartement, au dernier étage.",
        },
        consignes: { refroidir: "Je l'ai déshabillé, je le mets dans la pièce la plus fraîche et je lui donne à boire." },
      }),
    ],
  }),

  // ==== Détresse psychique ====
  scenario({
    id: 'detresse-psy',
    titre: 'Détresse psychique',
    pitch: "Bonjour, j'appelle parce que ça ne va pas du tout.",
    appelant: { nom: 'Claire Morel.', qualite: 'Je suis sa mère.', aupres: true },
    patient: { sexe: 'F', age: 'Elle a 17 ans.', nom: 'Léa Morel.' },
    lieu: { type: 'appartement' },
    reponses: { antecedents: 'Rien de grave.', traitement: 'Rien.', allergies: 'Non.' },
    variantes: [
      v('scarifications', 'Adolescente qui se scarifie', 'PSY05', 'P2', {
        pitch: "Ma fille s'est fait des coupures sur les bras avec un cutter, elle s'est enfermée dans la salle de bain !",
        bilan: "Adolescente de 17 ans, scarifications superficielles des avant-bras au cutter, saignement arrêté, pas d'intoxication associée, propos suicidaires. Pansements. Transport par VSAV vers les urgences pédiatriques pour évaluation psychiatrique.",
        r: {
          quoi: "J'ai vu du sang sur ses bras, elle s'est enfermée, elle ne veut pas sortir.", saigne_abondamment: "Non, ce sont des petites coupures, ça ne coule plus.",
          ou_saigne: "Les avant-bras.", idees_noires: 'Elle a dit qu\'elle voulait mourir.', volontaire: 'Oui, elle l\'a fait exprès.', arme: 'Le cutter, je l\'ai récupéré.',
          conscient: 'Oui, elle pleure derrière la porte.', drogue: 'Non, je ne pense pas.', alcool_associe: 'Non.',
        },
        consignes: { calme: "Je lui parle doucement à travers la porte, je ne la laisse pas seule." },
      }),
      v('pont', 'Personne qui menace de sauter d\'un pont', 'PSY01', 'P1', {
        pitch: "Il y a un homme qui a enjambé la rambarde du pont, il dit qu'il va sauter !",
        bilan: "Homme de 40 ans en crise suicidaire sur un pont, négociation par la police, mis en sécurité, pas de blessure, alcoolisation modérée. Transport par VSAV vers les urgences pour évaluation psychiatrique.",
        prevenir: ['FDO', 'SP'],
        r: {
          qualite: "Je passais à pied, je ne le connais pas.", nom_appelant: 'Hugo Blanc.', sexe: 'Un homme.', age: 'Une quarantaine d\'années.', nom_patient: 'Je ne sais pas.',
          quoi: "Il est de l'autre côté de la rambarde, il crie qu'il veut en finir.", conscient: 'Oui, il crie.', danger: "Oui, il est au bord, il y a dix mètres au-dessus de l'eau.",
          idees_noires: 'Oui, il dit qu\'il veut mourir.', alcool: 'Il a une bouteille à la main.',
          antecedents: 'Je ne sais pas, je ne le connais pas.', traitement: 'Je ne sais pas.', allergies: 'Je ne sais pas.', aupres: "Je suis à quelques mètres, je n'ose pas approcher.",
        },
        consignes: { calme: "Je reste à distance, je lui parle doucement, je ne m'approche pas." },
      }),
      v('panique-examen', 'Crise d\'angoisse avant un examen', 'PSY04', 'P3', {
        pitch: "Ma fille passe le bac demain, elle respire très vite, elle a des fourmis dans les mains, elle dit qu'elle va mourir !",
        bilan: "Adolescente de 17 ans, crise d'angoisse avec hyperventilation et paresthésies, sans douleur thoracique ni antécédent, s'apaise au téléphone. Conseil, réassurance, consultation avec son médecin traitant.",
        orientations: ['conseil', 'medecin_traitant'],
        r: {
          quoi: "Elle révisait, d'un coup elle s'est mise à paniquer.", respire: 'Très vite, elle souffle fort.', palpitations: "Elle dit que son cœur bat vite.",
          douleur: 'Non, elle dit que ça fourmille dans les doigts.', deja_arrive: 'Oui, une fois avant le brevet.', conscient: 'Oui, elle me parle.',
        },
        consignes: { calme: "On respire doucement ensemble… elle se calme un peu, ça va mieux." },
      }),
      v('sevrage', 'Tremblements de sevrage alcoolique', 'TOX06', 'P2', {
        pitch: "Mon mari a arrêté de boire d'un coup il y a deux jours, il tremble de partout, il transpire et il voit des choses qui n'existent pas.",
        bilan: "Homme de 52 ans, sevrage alcoolique brutal depuis 48 heures, tremblements, sueurs, hallucinations visuelles, FC 118, TA 160/95, pas de convulsion. Transport par VSAV vers les urgences.",
        r: {
          qualite: 'Je suis sa femme.', nom_appelant: 'Nathalie Durand.', sexe: 'Mon mari.', age: 'Il a 52 ans.', nom_patient: 'Michel Durand.',
          quoi: "Il a voulu arrêter tout seul, depuis hier il tremble et cette nuit il voyait des araignées.", alcool: "Il buvait une bouteille de whisky par jour, il a arrêté avant-hier.",
          conscient: "Oui, mais il est agité.", oriente: 'Pas vraiment.', sueurs: 'Oui, il est trempé.', convulsions: 'Non, pas pour l\'instant.', antecedents: "Il boit beaucoup depuis des années.",
        },
      }),
      v('insomnie-parler', 'Appel pour parler la nuit', 'PSY05', 'P3', {
        pitch: "Bonsoir… je n'arrive pas à dormir… je suis seul… j'avais juste besoin de parler à quelqu'un…",
        bilan: "Homme de 68 ans veuf, isolement et insomnie, pas d'idée suicidaire, pas de plainte somatique. Écoute, orientation vers une ligne d'écoute et son médecin traitant.",
        orientations: ['ecoute', 'conseil', 'medecin_traitant'],
        r: {
          qualite: "C'est pour moi.", sexe: 'Un homme.', age: "J'ai 68 ans.", nom_patient: 'Bernard Lopez.', nom_appelant: 'Bernard Lopez.',
          quoi: "Ma femme est morte au printemps, la nuit c'est dur.", idees_noires: "Non, non, je ne ferais pas de bêtise.", conscient: 'Oui.', douleur: 'Non.', entourage: "Personne, je vis seul.",
        },
      }),
    ],
  }),

  // ==== Petits engins et usagers fragiles de la route ====
  scenario({
    id: 'route-legers',
    titre: 'Accident de trottinette, vélo ou piéton',
    pitch: "Allô, il y a eu un accident dans la rue !",
    appelant: { nom: 'Sophie Granier.', qualite: "J'ai vu l'accident, je ne le connais pas.", aupres: true },
    patient: { sexe: 'H', age: 'Une vingtaine d\'années.', nom: 'Je ne sais pas.', inconnu: true },
    lieu: { type: 'rue' },
    reponses: {},
    variantes: [
      v('trottinette', 'Chute de trottinette électrique', 'AVP02', 'P2', {
        pitch: "Un jeune est tombé de sa trottinette électrique, il saigne du menton et il a mal au poignet !",
        bilan: "Homme de 22 ans, chute de trottinette électrique sans casque, plaie du menton, déformation du poignet droit, pas de perte de connaissance, Glasgow 15. Pansement, attelle. Transport par VSAV vers les urgences.",
        r: {
          quoi: "Sa roue s'est prise dans un trou, il est passé par-dessus le guidon.", saigne_abondamment: 'Non, il saigne un peu du menton.', ou_saigne: 'Le menton.',
          douleur: 'Oui, le poignet.', douleur_ou: 'Le poignet droit.', deformation: 'Oui, le poignet est bizarre.', protection: "Non, pas de casque.", pc: 'Non.', tete: 'Le menton a tapé.',
        },
      }),
      v('portiere', 'Cycliste percuté par une portière', 'AVP02', 'P2', {
        pitch: "Une cycliste a pris une portière de voiture qui s'ouvrait, elle est par terre, elle a mal à l'épaule !",
        bilan: "Femme de 35 ans, cycliste percutée par une portière, chute sur l'épaule gauche, suspicion de fracture de la clavicule, casquée, pas de perte de connaissance. Antalgie, écharpe. Transport par VSAV vers les urgences.",
        r: {
          sexe: 'Une femme.', age: 'La trentaine.', quoi: "Le conducteur a ouvert sa portière sans regarder, elle est rentrée dedans.", douleur: "Oui, à l'épaule.", douleur_ou: "L'épaule gauche.",
          deformation: "Il y a une bosse sur la clavicule.", protection: 'Oui, elle avait un casque.', pc: 'Non.', se_lever: 'Elle est assise sur le trottoir.',
        },
      }),
      v('enfant-ballon', 'Enfant renversé en courant après un ballon', 'AVP01', 'P1', {
        pitch: "Un enfant a été renversé par une voiture, il a couru après son ballon, il pleure, il a du sang sur la tête !",
        bilan: "Garçon de 7 ans renversé par un véhicule à 30 km/h, plaie du cuir chevelu, perte de connaissance brève, Glasgow 14, douleur de la cuisse droite avec déformation. Transport médicalisé vers le déchocage pédiatrique.",
        flash: 'Enfant piéton renversé, TC avec PC, fracture de fémur probable. Demande SMUR.',
        r: {
          sexe: 'Un petit garçon.', age: 'Sept ou huit ans.', qualite: "J'étais sur le trottoir, sa maman arrive.",
          quoi: "Il a traversé d'un coup pour récupérer son ballon, la voiture l'a touché.", cinetique: "La voiture n'allait pas très vite, trente peut-être.", pc: "Oui, il n'a pas bougé pendant quelques secondes.",
          conscient: 'Oui, il pleure maintenant.', saigne_abondamment: "Il saigne de la tête, pas beaucoup.", ou_saigne: 'La tête.', douleur: 'Oui, la jambe.', douleur_ou: 'La cuisse droite.', deformation: 'Oui, la cuisse est tordue.',
        },
        consignes: { ne_pas_bouger: "On ne le bouge pas, sa maman lui tient la main." },
      }),
      v('moto-fosse', 'Motard dans le fossé la nuit', 'AVP02', 'P0', {
        pitch: "Il y a une moto dans le fossé, le motard ne bouge pas, il respire bizarrement !",
        bilan: "Homme de 26 ans, sortie de route à moto à haute vitesse, retrouvé dans le fossé, Glasgow 6, respiration irrégulière, TA 80/45, FC 135. Intubation, remplissage, transfusion. Transport médicalisé vers le déchocage.",
        flash: 'Motard Glasgow 6, choc hémorragique. Demande SMUR.',
        prevenir: ['SP', 'FDO'],
        r: {
          qualite: "Je passais en voiture, j'ai vu le phare dans le fossé.", nom_appelant: 'Yannick Fournier.', age: 'Jeune, je ne vois pas bien.',
          quoi: "La moto est couchée dans le fossé, le motard est à côté, sur le dos.", conscient: 'Non, il ne répond pas.', respire: 'Il fait des gros bruits, irréguliers.',
          bouge: 'Non.', protection: 'Il a son casque.', danger: "Il fait nuit noire, les voitures passent vite.", lieu: 'Sur la départementale, à la sortie du virage.',
        },
        consignes: { pls: "Je ne lui enlève pas le casque, on le met sur le côté à deux, en bloc.", ne_pas_bouger: "On ne lui touche pas le cou." },
      }),
      v('pietonne-agee', 'Dame âgée renversée sur un passage piéton', 'AVP01', 'P1', {
        pitch: "Une vieille dame vient de se faire renverser sur le passage piéton, elle est par terre, elle saigne de la tête !",
        bilan: "Femme de 82 ans renversée par un véhicule à faible vitesse, traumatisme crânien avec plaie du cuir chevelu, Glasgow 14, sous anticoagulant, douleur de hanche droite avec raccourcissement du membre. Transport vers les urgences : scanner cérébral (sous anticoagulant), fracture du col probable.",
        flash: 'Piétonne de 82 ans sous anticoagulant, TC et fracture de hanche probable. Demande SMUR.',
        r: {
          sexe: 'Une dame âgée.', age: 'Plus de 80 ans.', quoi: "La voiture tournait, elle ne l'a pas vue, elle l'a touchée au passage piéton.", cinetique: "La voiture roulait doucement, elle tournait.",
          conscient: "Oui, mais elle répète les mêmes questions.", oriente: "Pas trop, elle ne sait plus ce qui s'est passé.", saigne_abondamment: "Elle saigne de la tête, pas énormément.", ou_saigne: 'Le front.',
          douleur: 'Oui, à la hanche.', douleur_ou: 'La hanche droite.', se_lever: "Non, elle n'arrive pas à se relever.", anticoagulants: "Elle dit qu'elle prend de l'Eliquis.", traitement: "De l'Eliquis, elle dit.",
        },
        consignes: { ne_pas_bouger: "On la laisse par terre, on la couvre, on ne la bouge pas." },
      }),
    ],
  }),

  // ==== Soins et appareils à domicile ====
  scenario({
    id: 'soins-domicile',
    titre: 'Problème de soins à domicile',
    pitch: "Bonjour, j'ai un problème avec mon appareil médical.",
    appelant: { nom: 'Robert Gaillard.', qualite: "C'est pour moi.", seul: true },
    patient: { sexe: 'H', age: "J'ai 71 ans.", nom: 'Robert Gaillard.' },
    lieu: { type: 'domicile' },
    reponses: { allergies: 'Non.', sexe: 'Un homme.', medecin: 'Le docteur Rey.' },
    variantes: [
      v('oxygene-vide', 'Bouteille d\'oxygène vide', 'DIV04', 'P2', {
        pitch: "Je suis sous oxygène, mon concentrateur est tombé en panne avec la coupure de courant, j'ai du mal à respirer…",
        bilan: "Homme de 71 ans insuffisant respiratoire sous oxygène, panne du concentrateur liée à une coupure de courant, SpO2 84 % à l'air, reprise de l'oxygène par le VSAV, SpO2 92 % sous 2 l/min. Prestataire d'oxygène contacté. Laissé sur place avec une bouteille de secours après examen.",
        prevenir: ['SP'],
        r: {
          antecedents: "J'ai une BPCO, une insuffisance respiratoire.", traitement: "De l'oxygène deux litres, et des inhalateurs.", oxygene: "Oui, deux litres, mais l'appareil ne marche plus.",
          respire: "J'ai du mal… je suis essoufflé.", phrases: 'Courtes…', levres_bleues: 'Un peu violettes, je crois.', tabac: "J'ai arrêté il y a dix ans.", diabete: 'Non.',
        },
        consignes: { demi_assis: "Je suis assis dans mon fauteuil, je ne bouge pas." },
      }),
      v('pompe-insuline', 'Pompe à insuline en panne', 'META02', 'P3', {
        pitch: "Bonjour, ma pompe à insuline affiche une erreur, elle ne délivre plus rien et ma glycémie monte à 2,80.",
        bilan: "Homme de 71 ans diabétique de type 1, panne de pompe à insuline, glycémie 2,80 g/l sans cétose ni symptôme, stylos d'insuline de secours disponibles. Conseil : relais par stylo selon le protocole, prestataire et diabétologue contactés, surveillance.",
        orientations: ['conseil', 'specialiste'],
        r: {
          diabete: "Oui, type 1, depuis l'enfance.", antecedents: "Je suis diabétique de type 1.", traitement: "Une pompe à insuline, et j'ai des stylos en secours.", glycemie_mesuree: "Oui, 2,80 à l'instant.",
          vomissements: 'Non.', douleur: 'Non.', conscient: 'Oui, je vais bien.', respire: 'Oui, normalement.',
        },
      }),
      v('dialyse-ratee', 'Dialysé qui a raté sa séance', 'DIV08', 'P2', {
        pitch: "Je suis dialysé, je n'ai pas pu aller à ma séance hier, ce matin je suis essoufflé et mes jambes ont gonflé.",
        bilan: "Homme de 71 ans hémodialysé, séance manquée, surcharge hydrosodée avec dyspnée et œdèmes, SpO2 91 %, kaliémie à contrôler, ECG sans signe d'hyperkaliémie. Transport par VSAV vers le centre de dialyse du CHU.",
        r: {
          antecedents: "Je suis insuffisant rénal, dialysé trois fois par semaine.", traitement: "Beaucoup de médicaments, et la dialyse.", diabete: 'Non.',
          respire: "Je suis essoufflé, surtout allongé.", assis_respirer: "Oui, je dors assis cette nuit.", gonflement: 'Les deux jambes.', jambes: 'Oui, elles ont gonflé.',
          palpitations: 'Non.', urines: "Je n'urine presque plus, c'est normal pour moi.",
        },
      }),
      v('defibrillateur-choc', 'Défibrillateur implantable qui délivre des chocs', 'CARD07', 'P2', {
        pitch: "J'ai un défibrillateur dans la poitrine, il vient de me donner deux chocs coup sur coup, j'ai eu l'impression de prendre un coup de pied de cheval !",
        bilan: "Homme de 71 ans porteur d'un défibrillateur automatique implantable, deux chocs délivrés, conscient, FC 78 régulière, TA 125/75, pas de douleur thoracique. ECG sans trouble du rythme. Transport par VSAV vers les urgences pour interrogation du boîtier par la cardiologie.",
        ecg: 'normal',
        r: {
          antecedents: "Je suis cardiaque, j'ai fait un infarctus, on m'a posé un défibrillateur.", cardiaque: 'Oui, infarctus et défibrillateur.', traitement: 'Du Bisoprolol, du Kardégic et du Ramipril.',
          quoi: "J'étais devant la télé, d'un coup il m'a envoyé une décharge, puis une deuxième.", palpitations: "Juste avant, j'ai senti mon cœur s'emballer.", douleur: 'Non, plus maintenant.',
          pc: "Non, je n'ai pas perdu connaissance.", conscient: 'Oui, mais je suis secoué.', diabete: 'Non.', anticoagulants: 'Non, du Kardégic seulement.',
        },
        consignes: { calme: "D'accord, je reste assis, je ne bouge pas et j'attends." },
      }),
      v('sonde-gastro', 'Sonde de gastrostomie arrachée', 'DIV04', 'P3', {
        pitch: "Bonjour, j'appelle pour mon père, sa sonde dans le ventre pour le nourrir est sortie, il l'a arrachée sans faire exprès.",
        bilan: "Homme de 71 ans porteur d'une gastrostomie, sonde arrachée il y a 30 minutes, orifice propre, pas de saignement ni de douleur. Conseil : protéger l'orifice, infirmière libérale et service de gastro-entérologie contactés pour repose dans la journée.",
        orientations: ['conseil', 'infirmier', 'specialiste'],
        r: {
          qualite: 'Je suis son fils.', nom_appelant: 'Fabien Gaillard.', age: 'Il a 71 ans.', sexe: 'Mon père.',
          quoi: "En se retournant dans le lit, il a tiré dessus, elle est sortie avec le ballonnet.", saigne_abondamment: 'Non, ça saigne à peine.', douleur: "Non, il dit qu'il n'a pas mal.",
          conscient: 'Oui, il est comme d\'habitude.', antecedents: "Il a eu un AVC, il ne peut plus avaler.", traitement: "Il est nourri par la sonde.", depuis: 'Il y a une demi-heure.',
        },
      }),
    ],
  }),
];
