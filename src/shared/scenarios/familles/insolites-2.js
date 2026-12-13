// Suite des appels insolites, peu graves : un VSAV ou une ambulance suffit.
// Coincés, cuisine, transports, campagne, fêtes de famille, ados, école,
// pêche et mer, nuit, vie quotidienne.
const { scenario, variante: v } = require('../fabrique');
const {
  GARES, TRANSPORTS, PLAGES, ECOLES, BUREAUX, FETES, SALLES_FETES, CLUBS,
  CENTRES_COMMERCIAUX, RESTAURANTS, PISCINES, RUES,
} = require('../lieux-erp');

module.exports = [
  // ==== 11. Coincés, enfermés ====
  scenario({
    id: 'coinces',
    titre: 'Coincé, enfermé, bloqué',
    pitch: 'Bonjour, quelqu\'un est coincé et n\'arrive pas à sortir.',
    appelant: { nom: 'Nadia Bensaïd.', qualite: 'Je suis sa voisine.', aupres: true },
    patient: { sexe: 'F', age: 'Elle a 74 ans.', nom: 'Simone Carrel.' },
    lieu: { type: 'appartement', etage: '4e étage', acces: 'Code 4512B, 4e étage, porte de droite.' },
    reponses: {
      entourage: 'Je suis là, de l\'autre côté.',
      danger: 'Non.',
      antecedents: 'De la tension, je crois.',
      traitement: 'Je ne sais pas exactement.',
      allergies: 'Je ne sais pas.',
    },
    variantes: [
      v('toilettes', 'Personne âgée enfermée dans ses toilettes', 'TRAU03', 'P3', {
        pitch: 'Bonjour, ma voisine est enfermée dans ses toilettes, le verrou est cassé, elle est tombée et elle ne peut pas se relever, je l\'entends à travers la porte.',
        bilan: 'Femme de 74 ans, chute dans des toilettes verrouillées, ouverture de porte par les sapeurs-pompiers, au sol depuis 2 h, pas de traumatisme de hanche, pas de traumatisme crânien, constantes normales. Relevage. Laissée sur place avec sa fille après examen par le VSAV.',
        prevenir: ['SP'],
        r: {
          quoi: 'Elle s\'est enfermée, elle a glissé entre la cuvette et le mur, le verrou ne veut plus s\'ouvrir.', depuis: 'Elle dit depuis deux heures, j\'ai entendu taper sur le tuyau.',
          conscient: 'Oui, elle me répond à travers la porte.', douleur: 'Elle dit qu\'elle a mal au coude, c\'est tout.', tete: 'Elle dit que non.', ouvrir: 'Non, la porte est verrouillée de l\'intérieur.',
        },
        consignes: { calme: 'Je lui parle à travers la porte, je lui dis que les secours arrivent.' },
      }),
      v('ascenseur', 'Crise d\'angoisse dans un ascenseur bloqué', 'PSY04', 'P3', {
        pitch: 'Bonjour, je suis bloqué dans l\'ascenseur entre deux étages avec une dame qui fait une crise d\'angoisse, elle n\'arrive plus à respirer !',
        lieux: BUREAUX,
        bilan: 'Femme de 45 ans, crise d\'angoisse aiguë avec hyperventilation dans un ascenseur bloqué, désincarcération par l\'ascensoriste et les sapeurs-pompiers, examen normal, SpO2 99 %, ECG normal. Laissée sur place après examen par le VSAV.',
        prevenir: ['SP'],
        r: {
          qualite: 'Je suis avec elle dans l\'ascenseur, je ne la connais pas.', nom_appelant: 'Arnaud Pichon.', age: 'Une quarantaine d\'années.', nom_patient: 'Elle s\'appelle Céline.',
          quoi: 'L\'ascenseur s\'est arrêté entre le 3e et le 4e, ça fait vingt minutes, elle panique.', respire: 'Elle respire très vite.',
          douleur: 'Elle dit que ça serre dans la poitrine.', conscient: 'Oui, elle me parle.', deja_arrive: 'Elle dit qu\'elle est claustrophobe.', antecedents: 'Elle dit que non.',
        },
        consignes: { calme: 'Je lui fais souffler doucement, on compte ensemble.' },
      }),
      v('menottes', 'Coincé par des menottes de déguisement', 'DIV08', 'P3', {
        pitch: 'Bonjour… c\'est un peu gênant… mon compagnon a des menottes de déguisement aux poignets, on a perdu la clé et sa main devient bleue.',
        bilan: 'Homme de 35 ans, menottes de déguisement serrées au poignet droit, œdème et paresthésies de la main, pouls radial présent. Section des menottes par les sapeurs-pompiers, récupération de la sensibilité. Laissé sur place après examen par le VSAV.',
        prevenir: ['SP'],
        r: {
          sexe: 'Mon compagnon.', age: 'Il a 35 ans.', nom_patient: 'Julien Morin.', qualite: 'Je suis sa compagne.', nom_appelant: 'Elsa Durand.',
          quoi: 'C\'était pour une soirée déguisée, on a perdu la petite clé.', couleur: 'La main est un peu violette.', gonflement: 'Le poignet gonfle.', douleur: 'Il dit que ça fourmille.',
          antecedents: 'Rien.', traitement: 'Rien.', allergies: 'Non.',
        },
        consignes: { calme: 'D\'accord, il garde la main en l\'air, on ne force pas.' },
      }),
      v('enfant-voiture', 'Bébé enfermé dans la voiture avec les clés', 'PED04', 'P2', {
        pitch: 'Allô, mon bébé est enfermé dans la voiture, les clés sont restées dedans, la voiture s\'est verrouillée, il fait chaud !',
        lieux: CENTRES_COMMERCIAUX,
        bilan: 'Nourrisson de 10 mois enfermé 15 minutes dans un véhicule au soleil, vitre brisée par les sapeurs-pompiers, enfant réactif, rose, tonique, température 37,6 °C, a bu un biberon. Laissé avec ses parents après examen par le VSAV, consignes de surveillance.',
        prevenir: ['SP'],
        r: {
          qualite: 'Je suis sa maman.', nom_appelant: 'Laura Gimenez.', sexe: 'Mon fils.', age: 'Il a 10 mois.', nom_patient: 'Noah Gimenez.',
          quoi: 'J\'ai posé les clés sur le siège pour l\'attacher, j\'ai fermé la porte et elle s\'est verrouillée.', depuis: 'Cinq minutes.', conscient: 'Oui, il pleure, il bouge.',
          temperature: 'Il fait 30 dehors, la voiture est au soleil.', couleur: 'Il est tout rouge, il pleure.', antecedents: 'Rien.', traitement: 'Rien.', allergies: 'Non.', poids: 'Neuf kilos.',
        },
        consignes: { calme: 'On fait de l\'ombre sur la vitre avec une couverture, je lui parle.' },
      }),
      v('tourniquet', 'Jambe coincée dans un portillon', 'TRAU05', 'P3', {
        pitch: 'Bonjour, un monsieur a la jambe coincée dans le portillon automatique du métro, il a mal, on n\'arrive pas à le dégager.',
        lieux: GARES,
        bilan: 'Homme de 66 ans, jambe gauche coincée dans un portillon automatique, dégagée par les agents, contusion du tibia avec dermabrasion, pas de déformation, appui possible. Pansement. Transport par VSAV vers les urgences pour radiographie à sa demande.',
        r: {
          qualite: 'Je suis agent d\'accueil.', nom_appelant: 'Karim Saïdi.', sexe: 'Un monsieur.', age: 'Il a 66 ans.', nom_patient: 'Monsieur Roger Lefèbvre.',
          quoi: 'Il a voulu passer derrière quelqu\'un, le portillon s\'est refermé sur sa jambe.', douleur_ou: 'Le tibia gauche.', plaie: 'Une éraflure, ça saigne un peu.',
          deformation: 'Non.', se_lever: 'Il tient debout, il boite.', anticoagulants: 'Il dit qu\'il prend du Kardégic.', antecedents: 'Il dit qu\'il a été opéré du cœur.',
          traitement: 'Du Kardégic, il dit.',
        },
      }),
    ],
  }),

  // ==== 12. Cuisine ====
  scenario({
    id: 'cuisine',
    titre: 'Accident de cuisine',
    pitch: 'Bonjour, je me suis blessé en cuisinant.',
    appelant: { nom: 'Antoine Leclerc.', qualite: 'C\'est moi.', aupres: true },
    patient: { sexe: 'H', age: 'J\'ai 34 ans.', nom: 'Antoine Leclerc.' },
    lieu: { type: 'appartement', etage: '1er étage', acces: 'Interphone « Leclerc », 1er étage.' },
    reponses: {
      entourage: 'Ma compagne est là.',
      danger: 'Non, j\'ai coupé le feu.',
      antecedents: 'Rien.',
      traitement: 'Rien.',
      allergies: 'Non.',
    },
    variantes: [
      v('mandoline', 'Bout du doigt coupé à la mandoline', 'TRAU07', 'P3', {
        pitch: 'Bonjour, je me suis coupé le bout du pouce avec la mandoline, il manque un petit morceau, ça saigne beaucoup.',
        bilan: 'Homme de 34 ans, amputation pulpaire distale du pouce gauche par une mandoline (perte de substance de 1 cm, sans atteinte osseuse ni unguéale), saignement contrôlé. Pansement compressif, fragment conservé. Transport par VSAV vers SOS Mains.',
        r: {
          quoi: 'Je coupais des pommes de terre, la mandoline a pris le bout du pouce.', ou_saigne: 'Le pouce gauche.', quantite: 'Ça saigne beaucoup, mais j\'appuie.',
          plaie: 'Il manque un petit bout de la pulpe, l\'ongle n\'a rien.', douleur: 'Ça lance.', saigne_abondamment: 'Ça coule pas mal, mais en appuyant ça va.',
        },
        consignes: { compression: 'J\'appuie avec un torchon propre et je lève la main. Le petit morceau, je le mets dans un sachet, sur de la glace.' },
      }),
      v('arete', 'Arête de poisson coincée dans la gorge', 'RESP05', 'P3', {
        pitch: 'Bonjour, ma femme a une arête de poisson coincée dans la gorge, elle respire bien mais ça la pique quand elle avale.',
        bilan: 'Femme de 33 ans, sensation de corps étranger pharyngé (arête de poisson) depuis 1 h, pas de dyspnée, pas de dysphonie, déglutition douloureuse, pas d\'hypersialorrhée. Consultation aux urgences ORL par ses propres moyens, transport sanitaire non nécessaire.',
        r: {
          sexe: 'Ma femme.', age: 'Elle a 33 ans.', nom_patient: 'Claire Leclerc.', qualite: 'Je suis son mari.', aupres: 'Oui, elle est à côté de moi.',
          quoi: 'On mangeait de la dorade, elle a senti l\'arête se planter dans la gorge.', respire: 'Oui, normalement.', parole: 'Oui, elle parle normalement.',
          toux: 'Elle a toussé, ça n\'est pas parti.', douleur: 'Ça pique quand elle avale.', depuis: 'Depuis une heure.',
        },
        consignes: { calme: 'D\'accord, elle n\'avale pas de mie de pain, on y va.' },
      }),
      v('piment-yeux', 'Piment dans les yeux', 'DOUL04', 'P3', {
        pitch: 'Bonjour, j\'ai coupé des piments très forts et je me suis frotté les yeux, ça me brûle énormément, je ne peux plus les ouvrir.',
        bilan: 'Homme de 34 ans, projection oculaire bilatérale de capsaïcine, blépharospasme, larmoiement, pas de baisse d\'acuité après lavage. Lavage abondant au sérum physiologique. Laissé sur place après examen par le VSAV, consultation ophtalmologique si gêne persistante.',
        r: {
          quoi: 'J\'ai coupé des piments habaneros sans gants, et je me suis frotté les yeux.', vision: 'Je ne peux pas ouvrir les yeux tellement ça brûle.', douleur: 'Ça brûle énormément.',
          produit: 'Du piment, des habaneros.',
        },
        consignes: { refroidir: 'Je me rince les yeux à l\'eau tiède sous le robinet depuis cinq minutes.' },
      }),
      v('friteuse', 'Huile de friteuse sur la main', 'CIRC02', 'P3', {
        pitch: 'Bonjour, j\'ai renversé de l\'huile de friteuse chaude sur la main en la vidant, j\'ai des cloques sur le dessus de la main.',
        bilan: 'Homme de 34 ans, brûlure thermique par huile du dos de la main gauche, 2e degré superficiel, environ 1 %, sans atteinte des doigts. Refroidissement 15 minutes. Transport sanitaire vers les urgences pour pansement.',
        r: {
          quoi: 'Je vidais la friteuse encore chaude, l\'huile a débordé sur ma main.', plaie: 'Des cloques sur le dos de la main.', douleur: 'Ça brûle beaucoup.',
          visage: 'Non, juste la main.', fumee: 'Non, pas de feu.',
        },
        consignes: { refroidir: 'Je passe la main sous l\'eau tiède depuis dix minutes, j\'ai enlevé ma montre.' },
      }),
      v('cocotte', 'Brûlure de vapeur d\'une cocotte-minute', 'CIRC02', 'P3', {
        pitch: 'Bonjour, ma mère a ouvert sa cocotte-minute trop tôt, la vapeur lui a brûlé l\'avant-bras et un peu le cou.',
        bilan: 'Femme de 72 ans, brûlure par vapeur de l\'avant-bras droit et de la base du cou, 1er et 2e degré superficiel, environ 3 %, pas d\'atteinte du visage ni des voies aériennes. Refroidissement. Transport par VSAV vers les urgences.',
        r: {
          sexe: 'Ma mère.', age: 'Elle a 72 ans.', nom_patient: 'Yvette Leclerc.', qualite: 'Je suis son fils.', aupres: 'Oui, je suis passé la voir.',
          quoi: 'Elle a ouvert la cocotte sans attendre que la vapeur sorte.', plaie: 'L\'avant-bras est rouge avec des cloques, le cou est rouge.', visage: 'Non, le visage n\'a rien.',
          parole: 'Elle parle normalement.', douleur: 'Elle a mal.', antecedents: 'De la tension.', traitement: 'Un comprimé pour la tension.',
        },
        consignes: { refroidir: 'Elle a le bras sous l\'eau tiède, je mets une serviette mouillée sur le cou.' },
      }),
    ],
  }),

  // ==== 13. Transports ====
  scenario({
    id: 'transports-insolites',
    titre: 'Dans les transports',
    pitch: 'Bonjour, j\'appelle depuis le bus, un passager ne va pas bien.',
    appelant: { nom: 'Gilles Roche.', qualite: 'Je suis le conducteur.', aupres: true },
    patient: { sexe: 'F', age: 'Elle a 50 ans environ.', nom: 'Je ne sais pas son nom.', inconnu: true },
    lieu: { type: 'public', acces: 'Le bus est arrêté à l\'arrêt, feux de détresse allumés.' },
    reponses: {
      entourage: 'Oui, il y a des passagers.',
      danger: 'Non, le bus est arrêté.',
      antecedents: 'Je ne sais pas, je ne la connais pas.',
      traitement: 'Je ne sais pas.',
      allergies: 'Je ne sais pas.',
    },
    variantes: [
      v('freinage-bus', 'Passagère tombée lors d\'un freinage', 'TRAU01', 'P2', {
        pitch: 'Bonjour, je suis conducteur de bus, j\'ai dû freiner fort, une dame est tombée dans l\'allée, elle a mal à l\'épaule.',
        lieux: TRANSPORTS,
        bilan: 'Femme de 67 ans, chute dans un bus lors d\'un freinage d\'urgence, traumatisme de l\'épaule gauche avec impotence, pas de traumatisme crânien, pas de douleur rachidienne. Immobilisation, transport par VSAV vers les urgences.',
        r: {
          age: 'Elle a 67 ans, elle dit.', nom_patient: 'Madame Josiane Fabre.', quoi: 'Une voiture m\'a coupé la route, j\'ai pilé, elle était debout, elle est tombée.',
          tete: 'Non, elle dit qu\'elle ne s\'est pas cogné la tête.', douleur_ou: 'L\'épaule gauche.', deformation: 'Je ne sais pas, elle tient son bras.', se_lever: 'Elle est assise sur un siège.',
          antecedents: 'Elle dit qu\'elle a de l\'ostéoporose.', traitement: 'Elle dit du calcium.',
        },
        consignes: { ne_pas_bouger: 'Elle reste assise, elle tient son bras contre elle.' },
      }),
      v('escalator', 'Enfant tombé dans l\'escalator', 'TRAU07', 'P3', {
        pitch: 'Bonjour, un petit garçon est tombé dans l\'escalator de la gare, il s\'est ouvert le menton.',
        lieux: GARES,
        bilan: 'Garçon de 6 ans, chute dans un escalator mécanique, plaie du menton de 2 cm, pas de perte de connaissance, pas d\'autre lésion. Pansement. Transport par VSAV vers les urgences pédiatriques pour suture, accompagné de sa mère.',
        r: {
          qualite: 'Je suis agent de la gare.', sexe: 'Un petit garçon.', age: 'Il a 6 ans.', nom_patient: 'Adam Belkacem.',
          quoi: 'Il courait dans l\'escalator, il est tombé en avant sur les marches.', ou_saigne: 'Le menton.', plaie: 'Une coupure sous le menton.', pc: 'Non, il a pleuré tout de suite.',
          tete: 'Il s\'est cogné le menton.', antecedents: 'Sa maman dit que non.', traitement: 'Rien.', allergies: 'Non.',
        },
        consignes: { compression: 'Sa maman appuie avec un mouchoir.' },
      }),
      v('mal-de-mer', 'Mal de mer sévère sur une navette', 'DIG02', 'P3', {
        pitch: 'Bonjour, on est sur la navette maritime, une passagère vomit depuis une heure, elle est toute pâle, elle ne tient plus debout.',
        lieux: PLAGES,
        bilan: 'Femme de 50 ans, cinétose avec vomissements répétés lors d\'une traversée, pâleur, asthénie, TA 110/70, glycémie 0,95 g/L, pas de douleur abdominale. Réhydratation. Laissée sur place au port après examen par le VSAV.',
        r: {
          qualite: 'Je suis le capitaine de la navette.', nom_appelant: 'Yann Le Goff.', quoi: 'Il y avait de la houle, elle vomit depuis le départ.', vomissements: 'Une dizaine de fois.',
          couleur: 'Toute pâle.', conscient: 'Oui, mais elle est épuisée.', douleur: 'Non, juste mal au cœur.', se_lever: 'Elle ne tient pas debout.', acces: 'On accoste au quai principal dans dix minutes.',
        },
      }),
      v('aeroport-malaise', 'Malaise d\'une voyageuse après un long vol', 'CARD06', 'P2', {
        pitch: 'Bonjour, j\'appelle de l\'arrivée, une passagère qui descend d\'un long vol a le mollet très gonflé et très douloureux.',
        lieux: GARES,
        bilan: 'Femme de 50 ans, douleur et œdème du mollet gauche après 11 h de vol, sous contraception orale, pas de dyspnée, SpO2 98 %, FC 88. Suspicion de thrombose veineuse profonde. Transport par VSAV vers les urgences pour écho-doppler.',
        r: {
          qualite: 'Je suis agent d\'accueil.', quoi: 'Elle revient de la Réunion, onze heures de vol, son mollet gauche a gonflé.', gonflement: 'Le mollet gauche est très gonflé.',
          douleur_ou: 'Le mollet gauche.', respire: 'Oui, normalement.', douleur: 'Non, pas de douleur dans la poitrine.', voyage: 'Elle revient de la Réunion.',
          traitement: 'Elle dit qu\'elle prend la pilule.', antecedents: 'Elle dit que non.',
        },
      }),
      v('trotinette-pieton', 'Piéton heurté par une trottinette', 'AVP01', 'P3', {
        pitch: 'Bonjour, une trottinette électrique a renversé une dame sur le trottoir, elle saigne du genou et elle a mal au poignet.',
        lieux: RUES,
        bilan: 'Femme de 50 ans, piétonne heurtée par une trottinette électrique à faible vitesse, chute sur la main, douleur du poignet droit sans déformation, plaie superficielle du genou. Pas de traumatisme crânien. Pansement, attelle. Transport par VSAV vers les urgences.',
        r: {
          qualite: 'Je suis un passant.', nom_appelant: 'Olivier Martin.', quoi: 'Le jeune en trottinette roulait sur le trottoir, il l\'a heurtée par derrière.',
          tete: 'Non.', pc: 'Non.', douleur_ou: 'Le poignet droit et le genou.', ou_saigne: 'Le genou.', deformation: 'Non, mais elle ne peut pas plier le poignet.', se_lever: 'Elle est assise sur un banc.',
          cinetique: 'Il n\'allait pas très vite.',
        },
      }),
    ],
  }),

  // ==== 14. Campagne et ferme ====
  scenario({
    id: 'campagne',
    titre: 'À la campagne, à la ferme',
    pitch: 'Bonjour, j\'appelle de la ferme, il y a eu un accident.',
    appelant: { nom: 'Martine Roux.', qualite: 'Je suis sa femme.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 57 ans.', nom: 'Bernard Roux.' },
    lieu: { type: 'nature', acces: 'Le mas Roux, chemin de terre après le pont, je vous attends au portail.' },
    reponses: {
      lieu: 'À la ferme, au mas Roux, à la sortie du village.',
      entourage: 'Oui, je suis avec lui.',
      danger: 'Non.',
      antecedents: 'Du diabète.',
      traitement: 'De la metformine.',
      diabete: 'Oui, un diabète avec des comprimés.',
      allergies: 'Non.',
    },
    variantes: [
      v('vache', 'Agriculteur bousculé par une vache', 'CIRC08', 'P2', {
        pitch: 'Bonjour, une vache a coincé mon mari contre la barrière, il a mal aux côtes et il a du mal à respirer à fond.',
        bilan: 'Homme de 57 ans, écrasement thoracique par une vache contre une barrière métallique, douleur costale droite, pas de dyspnée de repos, SpO2 96 %, TA 140/85, FC 92. Suspicion de fractures costales. Transport par VSAV vers les urgences pour imagerie.',
        r: {
          quoi: 'Il soignait les bêtes, une vache l\'a poussé contre la barrière.', douleur_ou: 'Les côtes à droite.', respiration_douleur: 'Ça lui fait mal quand il respire fort.',
          respire: 'Il respire, mais doucement.', tete: 'Non.', pc: 'Non.', se_lever: 'Il est assis sur une botte de paille.', crachats: 'Non, il ne crache pas de sang.',
        },
        consignes: { demi_assis: 'Il est assis, adossé au mur de la grange.' },
      }),
      v('tique', 'Tique et plaque rouge qui s\'étend', 'META03', 'P3', {
        pitch: 'Bonjour, mon mari a eu une tique il y a dix jours, maintenant il a une grande plaque rouge sur la cuisse et il est fatigué, il a un peu de fièvre.',
        bilan: 'Homme de 57 ans, érythème migrant de 10 cm de la cuisse 10 jours après une morsure de tique, fébricule à 38 °C, pas de signe neurologique. Suspicion de maladie de Lyme. Pas de moyen engagé : consultation chez le médecin traitant dans les 24 h pour antibiothérapie, contre-appel si aggravation.',
        r: {
          quoi: 'Il a enlevé une tique sur sa cuisse il y a dix jours, depuis il y a une plaque rouge qui grandit.', plaques: 'Une grande plaque ronde, comme une cible.',
          fievre: 'Un peu, 38.', temperature: '38.', vision: 'Non.', cephalee: 'Un peu mal à la tête.', visage: 'Non, son visage est normal.',
        },
      }),
      v('frelon', 'Piqûres de frelons asiatiques', 'META04', 'P2', {
        pitch: 'Allô, mon mari a été piqué par des frelons en passant près d\'un nid dans le cerisier, il a trois piqûres sur la tête, il a très mal.',
        bilan: 'Homme de 57 ans, trois piqûres de frelon asiatique du cuir chevelu, réaction locale douloureuse, pas d\'urticaire généralisée, pas de signe respiratoire ni hémodynamique, TA 145/85. Antalgique, surveillance. Transport par VSAV vers les urgences pour surveillance.',
        r: {
          quoi: 'Il cueillait des cerises, il n\'a pas vu le nid, ils l\'ont piqué sur la tête.', piqure: 'Trois piqûres sur la tête.', douleur: 'Il a très mal.', gonflement: 'Un peu sur le crâne.',
          respire: 'Oui, normalement.', plaques: 'Non, pas de boutons ailleurs.', parole: 'Normale.', allergies: 'Non, il n\'est pas allergique.', vertiges: 'Un peu la tête qui tourne.',
        },
        consignes: { surveiller: 'Il est à l\'intérieur, assis, je surveille s\'il gonfle ou s\'il respire mal.' },
      }),
      v('chute-grange', 'Chute dans la grange depuis le fenil', 'TRAU02', 'P2', {
        pitch: 'Bonjour, mon mari est tombé du fenil dans la grange, environ trois mètres, il est tombé dans la paille, il a mal au dos.',
        bilan: 'Homme de 57 ans, chute de 3 m amortie par de la paille, douleur lombaire sans déficit sensitivomoteur, pas de traumatisme crânien, constantes normales. Immobilisation dans un matelas à dépression, transport par VSAV vers les urgences pour imagerie du rachis.',
        r: {
          quoi: 'Il lançait les bottes depuis le fenil, il a glissé.', hauteur: 'Trois mètres à peu près.', tete: 'Non, il est tombé sur les fesses dans la paille.', pc: 'Non.',
          douleur_ou: 'Le bas du dos.', jambes: 'Il bouge ses jambes, il les sent.', se_lever: 'Je lui ai dit de ne pas bouger.', nuque: 'Non, pas le cou.',
        },
        consignes: { ne_pas_bouger: 'Il reste allongé dans la paille, il ne bouge pas.' },
      }),
      v('orties-roncier', 'Personne âgée tombée dans les ronces', 'TRAU03', 'P3', {
        pitch: 'Bonjour, ma belle-mère est tombée dans le roncier au fond du jardin, elle est griffée de partout et elle n\'arrive pas à sortir.',
        bilan: 'Femme de 88 ans, chute de sa hauteur dans un roncier, multiples griffures superficielles, pas de traumatisme de hanche, pas de traumatisme crânien, au sol depuis 30 minutes. Dégagement et relevage par le VSAV, soins locaux. Laissée sur place avec sa famille.',
        r: {
          sexe: 'Ma belle-mère.', age: 'Elle a 88 ans.', nom_patient: 'Germaine Roux.', qualite: 'Je suis sa belle-fille.', quoi: 'Elle est allée cueillir des mûres, elle a trébuché dans les ronces.',
          plaie: 'Des griffures partout sur les bras et les jambes.', douleur: 'Elle dit que ça pique, c\'est tout.', tete: 'Non.', se_lever: 'Elle est prise dans les ronces, on n\'arrive pas à la sortir.',
          depuis: 'Une demi-heure.', conscient: 'Oui, elle râle même.', antecedents: 'De l\'arthrose, de la tension.', traitement: 'Amlodipine.', diabete: 'Non, elle n\'est pas diabétique.',
        },
      }),
    ],
  }),

  // ==== 15. Fêtes de famille ====
  scenario({
    id: 'fetes-famille',
    titre: 'Mariage, baptême, repas de famille',
    pitch: 'Bonjour, on est à un mariage, quelqu\'un s\'est fait mal.',
    appelant: { nom: 'Sébastien Faure.', qualite: 'Je suis le témoin.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 32 ans.', nom: 'Vincent Aubert.' },
    lieu: { type: 'public', acces: 'Le domaine, il y a des ballons blancs au portail.' },
    reponses: {
      entourage: 'Oui, il y a beaucoup de monde.',
      danger: 'Non.',
      antecedents: 'Je ne crois pas.',
      traitement: 'Je ne crois pas.',
      allergies: 'Je ne sais pas.',
      alcool: 'Un peu, c\'est un mariage.',
    },
    variantes: [
      v('marie-porte', 'Marié tombé pendant qu\'on le portait en l\'air', 'TRAU01', 'P2', {
        pitch: 'Bonjour, on portait le marié en l\'air, on l\'a fait tomber, il s\'est cogné la tête par terre, il saigne du crâne.',
        lieux: SALLES_FETES,
        bilan: 'Homme de 32 ans, chute de 1,50 m sur le crâne lors d\'un lancer, plaie du cuir chevelu de 3 cm, pas de perte de connaissance, Glasgow 15, pas de vomissement, alcoolisation modérée. Pansement. Transport par VSAV vers les urgences pour suture et surveillance.',
        r: {
          quoi: 'On le lançait en l\'air, on l\'a mal rattrapé, sa tête a tapé le carrelage.', hauteur: 'Un mètre cinquante.', tete: 'Oui, l\'arrière de la tête.',
          ou_saigne: 'L\'arrière du crâne.', pc: 'Non, il a crié tout de suite.', vomissements: 'Non.', oriente: 'Oui, il sait où il est, il rigole.', anticoagulants: 'Non.',
        },
        consignes: { compression: 'On appuie avec une serviette de table.' },
      }),
      v('chateau-gonflable', 'Enfants qui se cognent sur le château gonflable', 'TRAU04', 'P3', {
        pitch: 'Bonjour, deux enfants se sont cognés la tête sur le château gonflable, il y en a un qui a une grosse bosse et qui pleure beaucoup.',
        lieux: FETES,
        bilan: 'Garçon de 7 ans, choc tête contre tête sur une structure gonflable, hématome frontal, pas de perte de connaissance, pas de vomissement, Glasgow 15, comportement normal. Laissé sur place avec ses parents après examen par le VSAV, consignes de surveillance.',
        r: {
          qualite: 'Je suis son papa.', sexe: 'Mon fils.', age: 'Il a 7 ans.', nom_patient: 'Lucas Faure.', quoi: 'Ils sautaient, ils se sont cognés front contre front.',
          tete: 'Une grosse bosse sur le front.', pc: 'Non, il a pleuré tout de suite.', vomissements: 'Non.', oriente: 'Oui, il me répond normalement.', alcool: 'Non, c\'est un enfant !',
          antecedents: 'Rien.', traitement: 'Rien.', allergies: 'Non.',
        },
        consignes: { refroidir: 'Je mets de la glace dans un torchon sur sa bosse.' },
      }),
      v('mamie-mariage', 'Grand-mère qui fait un malaise au vin d\'honneur', 'CARD04', 'P3', {
        pitch: 'Bonjour, la grand-mère du marié a fait un malaise au vin d\'honneur, elle était debout au soleil, elle est assise, elle va un peu mieux.',
        lieux: SALLES_FETES,
        bilan: 'Femme de 89 ans, malaise sans perte de connaissance en position debout prolongée au soleil, déshydratation, TA 105/60, glycémie 1,20 g/L, ECG sans particularité. Réhydratation. Laissée sur place avec sa famille après examen par le VSAV.',
        r: {
          sexe: 'La grand-mère du marié.', age: 'Elle a 89 ans.', nom_patient: 'Madame Lucienne Aubert.', quoi: 'Elle était debout depuis une heure au soleil, elle a dit qu\'elle voyait tout tourner.',
          pc: 'Non, on l\'a rattrapée.', conscient: 'Oui, elle parle.', douleur: 'Non.', sueurs: 'Un peu.', couleur: 'Elle était pâle, ça revient.', alcool: 'Une coupe de champagne.',
          antecedents: 'De la tension, du cœur.', traitement: 'Je ne sais pas, sa fille va voir.',
        },
        consignes: { calme: 'Elle est assise à l\'ombre, elle boit de l\'eau.' },
      }),
      v('barbecue', 'Brûlure en allumant le barbecue', 'CIRC02', 'P3', {
        pitch: 'Bonjour, mon oncle a voulu raviver le barbecue avec de l\'alcool à brûler, ça a fait une flamme, il est brûlé à la main et aux sourcils.',
        bilan: 'Homme de 61 ans, brûlure par retour de flamme : 2e degré superficiel du dos de la main droite (1 %), 1er degré du visage, sourcils roussis, pas d\'atteinte des voies aériennes. Refroidissement. Transport par VSAV vers les urgences.',
        r: {
          sexe: 'Mon oncle.', age: 'Il a 61 ans.', nom_patient: 'Jean-Pierre Aubert.', quoi: 'Il a versé de l\'alcool à brûler sur les braises, ça a fait une grosse flamme.',
          plaie: 'La main est cloquée, le visage est rouge.', visage: 'Le visage est rouge, les sourcils sont brûlés.', parole: 'Sa voix est normale.', toux: 'Non, il ne tousse pas.',
          respire: 'Normalement.', fumee: 'C\'est éteint.',
        },
        consignes: { refroidir: 'Il a la main sous l\'eau tiède et une serviette mouillée sur le visage.' },
      }),
      v('cure-dent', 'Morceau de verre dans la bouche', 'TRAU07', 'P3', {
        pitch: 'Bonjour, un invité a croqué dans un verre qui s\'est cassé en trinquant, il a la bouche qui saigne.',
        lieux: RESTAURANTS,
        bilan: 'Homme de 32 ans, plaie de la lèvre inférieure par éclat de verre, saignement modéré contrôlé, pas de corps étranger visible, pas de gêne à la déglutition. Transport sanitaire vers les urgences pour exploration et suture.',
        r: {
          quoi: 'En trinquant, le verre s\'est cassé contre ses dents.', ou_saigne: 'La lèvre du bas.', quantite: 'Ça a saigné, là ça se calme.', respire: 'Oui, normalement.',
          plaie: 'Une coupure sur la lèvre.', douleur: 'Un peu.',
        },
        consignes: { compression: 'Il appuie avec une serviette propre.' },
      }),
    ],
  }),

  // ==== 16. Adolescents ====
  scenario({
    id: 'ados',
    titre: 'Adolescent : défi, sport, bêtise',
    pitch: 'Bonjour, c\'est pour mon fils, il a fait une bêtise.',
    appelant: { nom: 'Valérie Henry.', qualite: 'Je suis sa mère.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 15 ans.', nom: 'Mathis Henry.' },
    lieu: { type: 'domicile', acces: 'Maison au bout de l\'impasse.' },
    reponses: {
      entourage: 'Je suis là avec lui.',
      danger: 'Non.',
      antecedents: 'Rien.',
      traitement: 'Rien.',
      allergies: 'Non.',
      alcool: 'Non, il n\'a pas bu.',
    },
    variantes: [
      v('defi-piment', 'Défi du piment des réseaux sociaux', 'DIG01', 'P3', {
        pitch: 'Bonjour, mon fils a fait un défi sur internet avec un piment très fort, depuis il a très mal au ventre et il vomit.',
        bilan: 'Garçon de 15 ans, ingestion d\'un piment très fort (défi en ligne), douleurs épigastriques, vomissements, pas de détresse respiratoire, abdomen souple. Antalgique. Laissé sur place avec sa mère après examen par le VSAV.',
        r: {
          quoi: 'Ils ont mangé un piment très fort avec ses copains pour une vidéo.', douleur_ou: 'Le ventre, en haut.', vomissements: 'Trois fois.', respire: 'Oui, normalement.',
          produit: 'Un piment, le plus fort du monde, d\'après lui.', heure_prise: 'Il y a une heure.', ventre_dur: 'Non, il est souple.',
        },
        consignes: { calme: 'Il boit un peu de lait froid, à petites gorgées.' },
      }),
      v('skatepark', 'Chute au skatepark', 'TRAU05', 'P3', {
        pitch: 'Bonjour, mon fils est tombé au skatepark, il s\'est réceptionné sur le bras, il a le poignet tordu.',
        lieux: CLUBS,
        bilan: 'Garçon de 15 ans, chute de skateboard sur la main, déformation en dos de fourchette du poignet gauche, pouls radial présent, pas de traumatisme crânien (casque). Attelle, transport par VSAV vers les urgences pédiatriques.',
        r: {
          aupres: 'Oui, je suis arrivée.', quoi: 'Il a raté son saut dans la rampe et il est tombé sur la main.', deformation: 'Oui, le poignet est tordu.',
          protection: 'Il avait un casque, pas de protège-poignets.', tete: 'Non.', pc: 'Non.', douleur_ou: 'Le poignet gauche.',
        },
        consignes: { ne_pas_bouger: 'Il garde le bras contre lui, sur sa veste.' },
      }),
      v('lentilles', 'Lentilles de couleur gardées trop longtemps', 'DOUL04', 'P3', {
        pitch: 'Bonjour, ma fille a mis des lentilles de couleur achetées sur internet, elle les a gardées deux jours, maintenant son œil est tout rouge et elle a très mal.',
        bilan: 'Fille de 16 ans, œil droit rouge et douloureux après port prolongé de lentilles cosmétiques non prescrites, photophobie, baisse de vision modérée. Suspicion de kératite. Lentilles retirées. Transport sanitaire vers les urgences ophtalmologiques.',
        r: {
          sexe: 'Ma fille.', age: 'Elle a 16 ans.', nom_patient: 'Léa Henry.', quoi: 'Elle a mis des lentilles de couleur pour une soirée, elle a dormi avec.',
          vision: 'Elle voit flou de l\'œil droit, la lumière lui fait mal.', douleur: 'Très mal à l\'œil.', depuis: 'Depuis ce matin.',
        },
        consignes: { calme: 'Elle a enlevé la lentille, elle ne se frotte pas l\'œil.' },
      }),
      v('tatouage', 'Tatouage fait maison qui s\'infecte', 'META03', 'P3', {
        pitch: 'Bonjour, mon fils s\'est fait un tatouage avec un copain, avec une aiguille et de l\'encre, maintenant son bras est rouge, gonflé, et il a de la fièvre.',
        bilan: 'Garçon de 15 ans, tatouage artisanal de l\'avant-bras il y a 4 jours, placard inflammatoire chaud de 8 cm, fièvre à 38,5 °C, pas de lymphangite. Pas de moyen engagé : consultation médicale dans la journée (maison médicale de garde) pour antibiothérapie.',
        r: {
          quoi: 'Ils se sont fait des tatouages avec une aiguille à coudre et de l\'encre de stylo.', gonflement: 'Le bras est gonflé autour du dessin.', plaques: 'C\'est rouge et chaud.',
          fievre: 'Oui, 38,5.', temperature: '38,5.', douleur: 'Ça lui fait mal.', vaccins: 'Oui, il est à jour.',
        },
      }),
      v('manege', 'Malaise sur un manège à sensation', 'CARD04', 'P3', {
        pitch: 'Bonjour, mon fils est descendu d\'un manège à la fête foraine, il est tout blanc, il a vomi et il a la tête qui tourne.',
        lieux: FETES,
        bilan: 'Garçon de 15 ans, malaise sans perte de connaissance à la descente d\'un manège à sensations, vomissements, vertiges régressifs, examen neurologique normal, constantes normales, glycémie 1,05 g/L. Laissé sur place avec sa mère après examen par le VSAV.',
        r: {
          quoi: 'Il a fait trois fois le grand huit qui tourne, à la descente il était tout blanc.', vomissements: 'Une fois.', vertiges: 'La tête tourne encore un peu.',
          pc: 'Non.', conscient: 'Oui, il parle.', couleur: 'Pâle.', dernier_repas: 'Une gaufre et une barbe à papa juste avant.', visage: 'Non, son visage est normal.',
        },
        consignes: { calme: 'Il est assis, il boit de l\'eau doucement.' },
      }),
    ],
  }),

  // ==== 17. École et bureau ====
  scenario({
    id: 'ecole-bureau',
    titre: 'Petit accident à l\'école ou au bureau',
    pitch: 'Bonjour, j\'appelle de l\'école, un élève s\'est blessé.',
    appelant: { nom: 'Isabelle Moreau.', qualite: 'Je suis la directrice.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 8 ans.', nom: 'Ethan Robin.' },
    lieu: { type: 'public', acces: 'Entrée principale, le gardien vous ouvre.' },
    reponses: {
      entourage: 'Oui, la maîtresse est avec lui.',
      danger: 'Non.',
      antecedents: 'D\'après le dossier, rien.',
      traitement: 'Rien.',
      allergies: 'Non, rien dans son dossier.',
    },
    variantes: [
      v('dent-recre', 'Dent cassée à la récréation', 'DOUL03', 'P3', {
        pitch: 'Bonjour, un élève est tombé dans la cour, il s\'est cassé une dent de devant, on a retrouvé le morceau.',
        lieux: ECOLES,
        bilan: 'Garçon de 8 ans, fracture coronaire d\'une incisive centrale définitive, fragment conservé dans du lait, pas de perte de connaissance, pas d\'autre lésion. Pas de moyen engagé : consultation dentaire en urgence par les parents.',
        r: {
          quoi: 'Il courait, il est tombé la tête la première contre le banc.', plaie: 'La lèvre est un peu ouverte, la dent est cassée en deux.', pc: 'Non.',
          tete: 'Juste la bouche.', douleur: 'Il a mal à la dent.', ou_saigne: 'La lèvre, un peu.',
        },
        consignes: { calme: 'On a mis le morceau de dent dans un verre de lait, ses parents arrivent.' },
      }),
      v('agrafeuse', 'Agrafe plantée dans le doigt', 'TRAU07', 'P3', {
        pitch: 'Bonjour, j\'appelle de mon bureau, je me suis planté une agrafe de l\'agrafeuse murale dans le doigt, elle est rentrée entière.',
        lieux: BUREAUX,
        bilan: 'Femme de 42 ans, agrafe métallique implantée dans la pulpe de l\'index gauche, pas de saignement actif, mobilité conservée. Pas d\'ablation sur place. Transport sanitaire vers les urgences pour extraction, accident du travail.',
        r: {
          sexe: 'Une femme, c\'est moi.', age: 'J\'ai 42 ans.', entourage: 'Oui, des collègues.', allergies: 'Non.', nom_patient: 'Isabelle Moreau.', qualite: 'C\'est moi, la secrétaire.', aupres: 'C\'est moi.',
          quoi: 'Je réparais l\'agrafeuse murale, elle s\'est déclenchée sur mon doigt.', objet_plante: 'L\'agrafe est rentrée dans le bout du doigt.', ou_saigne: 'Un tout petit peu.',
          douleur: 'Ça fait mal quand je plie.', vaccins: 'Oui, à jour.', antecedents: 'Rien.',
        },
      }),
      v('chaise-cassee', 'Chaise qui se casse en réunion', 'TRAU01', 'P3', {
        pitch: 'Bonjour, la chaise d\'un collègue s\'est cassée en pleine réunion, il est tombé en arrière, il a mal au coccyx et au coude.',
        lieux: BUREAUX,
        bilan: 'Homme de 55 ans, chute en arrière de sa hauteur après rupture d\'une chaise, contusion sacro-coccygienne et du coude droit, pas de traumatisme crânien, pas de déficit. Laissé sur place après examen par le VSAV, consultation de son médecin si persistance.',
        r: {
          qualite: 'Je suis sa collègue.', entourage: 'Oui, toute l\'équipe.', allergies: 'Je ne sais pas.', antecedents: 'Je ne crois pas.', age: 'Il a 55 ans.', nom_patient: 'Didier Fournier.', quoi: 'Il se balançait sur sa chaise, le pied a cassé, il est tombé en arrière.',
          tete: 'Non, il a mis le coude.', pc: 'Non.', douleur_ou: 'Le coccyx et le coude.', se_lever: 'Il est debout, il marche, il a mal en s\'asseyant.', deformation: 'Non.',
        },
      }),
      v('saignement-nez-classe', 'Saignement de nez qui ne s\'arrête pas', 'DOUL05', 'P3', {
        pitch: 'Bonjour, un élève saigne du nez depuis vingt minutes, ça ne s\'arrête pas, il y a du sang partout.',
        lieux: ECOLES,
        bilan: 'Garçon de 8 ans, épistaxis antérieure spontanée depuis 25 minutes, tarie après compression bidigitale 10 minutes, pas de malaise, coloration normale. Laissé à l\'école, parents prévenus, après examen par le VSAV.',
        r: {
          quoi: 'Il s\'est mis à saigner du nez en classe, sans se cogner.', quantite: 'Beaucoup, il y a plein de mouchoirs.', ou_saigne: 'Le nez, une narine.',
          couleur: 'Il est un peu pâle.', conscient: 'Oui, il est réveillé.', deja_arrive: 'Oui, ça lui arrive, d\'après la maîtresse.',
        },
        consignes: { compression: 'Il est penché en avant, on lui pince le nez depuis cinq minutes.' },
      }),
      v('cantine-allergie', 'Élève qui a des plaques à la cantine', 'META04', 'P2', {
        pitch: 'Bonjour, un élève a des plaques rouges partout après le repas de la cantine, ça le gratte, il respire bien.',
        lieux: ECOLES,
        bilan: 'Garçon de 8 ans, urticaire généralisée 20 minutes après le repas (dessert aux fruits à coque), pas d\'atteinte respiratoire ni digestive, constantes normales. Antihistaminique. Transport par VSAV vers les urgences pédiatriques pour surveillance.',
        r: {
          quoi: 'Après le dessert, il a commencé à se gratter, il a des plaques partout.', plaques: 'Des plaques rouges en relief, sur le ventre, le dos, le cou.', gonflement: 'Non, les lèvres sont normales.',
          respire: 'Oui, normalement.', parole: 'Normale.', vomissements: 'Non.', dernier_repas: 'Un gâteau aux noix au dessert.', allergies: 'Rien dans son dossier.', stylo_adrenaline: 'Non, il n\'en a pas.',
        },
        consignes: { surveiller: 'Il est assis avec l\'infirmière, on surveille sa respiration et ses lèvres.' },
      }),
    ],
  }),

  // ==== 18. Pêche, mer, piscine ====
  scenario({
    id: 'eau-peche',
    titre: 'Pêche, mer, piscine : petits pépins',
    pitch: 'Bonjour, il y a eu un petit accident au bord de l\'eau.',
    appelant: { nom: 'Fabrice Gauthier.', qualite: 'Je suis son ami.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 45 ans.', nom: 'Eric Lopez.' },
    lieu: { type: 'nature', acces: 'Sur la digue, au bout du parking.' },
    reponses: {
      lieu: 'Au bord de la rivière, on pêchait sur la digue.',
      entourage: 'Oui, je suis avec lui.',
      danger: 'Non.',
      antecedents: 'Rien.',
      traitement: 'Rien.',
      allergies: 'Non.',
    },
    variantes: [
      v('hamecon', 'Hameçon planté dans la main', 'TRAU07', 'P3', {
        pitch: 'Bonjour, mon ami s\'est planté un hameçon dans la paume en lançant sa ligne, il ne sort pas, il y a un ardillon.',
        bilan: 'Homme de 45 ans, hameçon à ardillon implanté dans l\'éminence thénar droite, pas de saignement, mobilité conservée. Pas de tentative d\'extraction. Transport sanitaire vers les urgences pour ablation, statut antitétanique à vérifier.',
        r: {
          quoi: 'Il lançait, le vent a ramené la ligne, l\'hameçon s\'est planté dans sa main.', objet_plante: 'Oui, l\'hameçon est dedans, on voit juste la courbe.', ou_saigne: 'Presque pas.',
          douleur: 'Ça fait mal quand il bouge le pouce.', vaccins: 'Il ne sait plus.',
        },
        consignes: { ne_pas_bouger: 'D\'accord, on coupe le fil mais on ne tire pas sur l\'hameçon.' },
      }),
      v('oursin', 'Pied plein de piquants d\'oursin', 'TRAU12', 'P3', {
        pitch: 'Bonjour, mon fils a marché sur un oursin, il a plein de piquants sous le pied, il ne peut plus marcher, il pleure.',
        lieux: PLAGES,
        bilan: 'Garçon de 11 ans, multiples épines d\'oursin dans la plante du pied droit, pas de signe infectieux, douleur. Pas de moyen engagé : extraction des épines visibles à la pince par les parents, désinfection, consultation du médecin traitant si rougeur.',
        r: {
          qualite: 'Je suis son papa.', sexe: 'Mon fils.', age: 'Il a 11 ans.', nom_patient: 'Nathan Lopez.', quoi: 'Il marchait sur les rochers, pieds nus.',
          lieu: 'Sur la plage, près des rochers.', acces: 'On est à côté du poste de secours.', plaie: 'Plein de petits points noirs sous le pied.', douleur: 'Il a mal, il ne pose pas le pied.', piqure: 'Un oursin.',
        },
      }),
      v('vive', 'Piqûre de vive sur la plage', 'TRAU12', 'P3', {
        pitch: 'Bonjour, ma femme s\'est fait piquer au pied par un poisson dans le sable, une vive je crois, elle a une douleur atroce.',
        lieux: PLAGES,
        bilan: 'Femme de 43 ans, envenimation par vive au talon gauche, douleur intense, œdème local, pas de signe général. Immersion du pied dans l\'eau chaude, antalgique. Laissée sur place après examen par le VSAV du poste de secours.',
        r: {
          sexe: 'Ma femme.', age: 'Elle a 43 ans.', nom_patient: 'Sylvie Lopez.', qualite: 'Je suis son mari.', quoi: 'Elle marchait dans l\'eau, elle a senti une piqûre sous le pied.', lieu: 'Sur la plage.', acces: 'On est au poste de secours, avec le maître-nageur.',
          douleur: 'Elle a une douleur atroce, elle pleure.', gonflement: 'Le pied gonfle un peu.', piqure: 'Une vive, d\'après le maître-nageur.', respire: 'Normalement.', vertiges: 'Non.',
        },
        consignes: { refroidir: 'On lui met le pied dans de l\'eau bien chaude, comme le maître-nageur dit.' },
      }),
      v('plongeoir', 'Ventre plat du plongeoir', 'CIRC09', 'P3', {
        pitch: 'Bonjour, un monsieur a fait un plat du grand plongeoir, il a le souffle coupé et très mal au ventre et à la poitrine.',
        lieux: PISCINES,
        bilan: 'Homme de 45 ans, chute à plat sur l\'eau depuis un plongeoir de 5 m, contusion thoraco-abdominale, souffle coupé régressif, SpO2 98 %, abdomen souple, pas de perte de connaissance. Transport par VSAV vers les urgences pour surveillance.',
        r: {
          qualite: 'Je suis maître-nageur.', nom_appelant: 'Théo Garcia.', lieu: 'À la piscine, au bassin de plongée.', acces: 'Entrée principale, quelqu\'un vous attend à l\'accueil.', entourage: 'Oui, je suis avec lui.', quoi: 'Il a voulu sauter du 5 mètres et il est tombé à plat sur le ventre.', hauteur: 'Cinq mètres.',
          respire: 'Il avait le souffle coupé, ça revient.', douleur_ou: 'Le ventre et la poitrine.', conscient: 'Oui, il parle.', pc: 'Non, il est remonté tout seul.', ventre_dur: 'Non, souple.',
        },
      }),
      v('kayak-epaule', 'Kayakiste coincé sous son kayak retourné', 'CIRC09', 'P3', {
        pitch: 'Bonjour, mon ami s\'est retourné en kayak dans le rapide, on l\'a sorti, il a bu la tasse et il a froid, il tousse.',
        bilan: 'Homme de 45 ans, dessalage en kayak en eau vive, immersion brève sans perte de connaissance, toux, frissons, SpO2 97 %, auscultation libre, température 35,9 °C. Réchauffement, transport par VSAV vers les urgences pour surveillance (risque de noyade secondaire).',
        r: {
          quoi: 'Le kayak s\'est retourné dans le rapide, il est resté dessous quelques secondes.', lieu: 'Au bord de la rivière, en bas du rapide.', acces: 'On est sur la berge, à la mise à l\'eau des kayaks.', toux: 'Il tousse un peu.', respire: 'Oui, il respire.', froid: 'Il tremble, il a froid.',
          conscient: 'Oui, il parle.', pc: 'Non.', protection: 'Il avait un gilet et un casque.',
        },
        consignes: { calme: 'On l\'a déshabillé, il est dans une couverture de survie au soleil.' },
      }),
    ],
  }),

  // ==== 19. Nuit insolite ====
  scenario({
    id: 'nuit-insolite',
    titre: 'Appel de nuit inhabituel',
    pitch: 'Bonsoir, désolée de vous déranger à cette heure…',
    appelant: { nom: 'Hélène Marchand.', qualite: 'Je suis sa femme.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 48 ans.', nom: 'Christophe Marchand.' },
    lieu: { type: 'domicile', acces: 'Maison, j\'allume la lumière dehors.' },
    moment: 'nuit',
    reponses: {
      entourage: 'Oui, les enfants dorment.',
      danger: 'Non.',
      antecedents: 'Rien.',
      traitement: 'Rien.',
      allergies: 'Non.',
    },
    variantes: [
      v('somnambule', 'Somnambule tombé dans l\'escalier', 'TRAU01', 'P2', {
        pitch: 'Bonsoir, mon fils est somnambule, il est tombé dans l\'escalier en dormant, il saigne de l\'arcade.',
        bilan: 'Garçon de 13 ans, somnambulisme, chute dans un escalier (4 marches), plaie de l\'arcade sourcilière gauche, pas de perte de connaissance, Glasgow 15, pas de vomissement. Pansement. Transport par VSAV vers les urgences pédiatriques pour suture.',
        r: {
          sexe: 'Mon fils.', age: 'Il a 13 ans.', nom_patient: 'Tom Marchand.', qualite: 'Je suis sa maman.', quoi: 'Il marchait en dormant, il a raté les marches.',
          ou_saigne: 'L\'arcade gauche.', tete: 'Il s\'est cogné l\'arcade.', pc: 'Non, il s\'est réveillé en criant.', oriente: 'Oui, il sait où il est.', vomissements: 'Non.',
          deja_arrive: 'Il est somnambule depuis petit, mais il n\'était jamais tombé.',
        },
        consignes: { compression: 'J\'appuie avec une compresse propre.' },
      }),
      v('dentier', 'Dentier avalé pendant le sommeil', 'RESP05', 'P2', {
        pitch: 'Bonsoir, mon père s\'est réveillé, il dit qu\'il a avalé son bridge dentaire en dormant, il respire bien mais il a mal en avalant.',
        bilan: 'Homme de 79 ans, ingestion d\'une prothèse dentaire partielle pendant le sommeil, odynophagie, pas de dyspnée, pas d\'hypersialorrhée. Risque d\'impaction œsophagienne. Transport par VSAV vers les urgences pour imagerie et endoscopie.',
        r: {
          sexe: 'Mon père.', age: 'Il a 79 ans.', nom_patient: 'Raymond Marchand.', qualite: 'Je suis sa fille, il vit chez nous.', quoi: 'Il avait gardé son bridge pour dormir, il ne l\'a plus.',
          respire: 'Oui, normalement.', parole: 'Il parle normalement.', douleur: 'Il a mal quand il avale, derrière le sternum.', toux: 'Non.',
          antecedents: 'Un infarctus il y a cinq ans.', traitement: 'Kardégic, bisoprolol.', anticoagulants: 'Kardégic.',
        },
        consignes: { jeun: 'Il ne mange rien et ne boit rien.' },
      }),
      v('cauchemar-chute-lit', 'Chute du lit superposé', 'TRAU04', 'P3', {
        pitch: 'Bonsoir, ma fille est tombée de son lit superposé en dormant, elle a une bosse sur la tête, elle pleure.',
        bilan: 'Fille de 6 ans, chute d\'un lit superposé (1,40 m), hématome pariétal, pas de perte de connaissance, pas de vomissement, comportement habituel. Pas de moyen engagé : surveillance à domicile avec consignes, rappel du 15 si vomissements ou somnolence.',
        r: {
          sexe: 'Ma fille.', age: 'Elle a 6 ans.', nom_patient: 'Jade Marchand.', qualite: 'Je suis sa maman.', quoi: 'Elle dort en haut, elle est tombée pendant un cauchemar.',
          hauteur: 'Un mètre quarante.', tete: 'Une bosse sur le côté de la tête.', pc: 'Non, elle a pleuré tout de suite.', vomissements: 'Non.', oriente: 'Oui, elle me parle normalement.',
        },
        consignes: { surveiller: 'D\'accord, je la surveille et je la réveille dans la nuit pour voir si elle me répond bien.' },
      }),
      v('paralysie-sommeil', 'Panique au réveil, persuadé de ne plus pouvoir bouger', 'PSY04', 'P3', {
        pitch: 'Bonsoir, mon mari s\'est réveillé en panique, il dit qu\'il était paralysé et qu\'il y avait quelqu\'un dans la chambre, maintenant il tremble.',
        bilan: 'Homme de 48 ans, épisode de paralysie du sommeil avec hallucinations hypnopompiques, crise d\'angoisse secondaire, examen neurologique normal, constantes normales. Réassurance. Laissé sur place après examen par le VSAV.',
        r: {
          quoi: 'Il s\'est réveillé, il ne pouvait plus bouger pendant une minute, il voyait une ombre.', bouge: 'Oui, maintenant il bouge tout.', parole: 'Il parle normalement.',
          visage: 'Non, son visage est normal.', respire: 'Il respire vite.', palpitations: 'Son cœur bat vite.', deja_arrive: 'Une fois, il y a longtemps.',
        },
        consignes: { calme: 'Il est assis, je lui fais respirer doucement avec moi.' },
      }),
      v('lentille-coincee', 'Lentille coincée sous la paupière', 'DOUL04', 'P3', {
        pitch: 'Bonsoir, je n\'arrive pas à retirer ma lentille, elle est remontée sous la paupière, ça me fait très mal.',
        bilan: 'Femme de 40 ans, lentille de contact souple luxée sous la paupière supérieure, douleur, larmoiement, acuité conservée. Pas de moyen engagé : conseils de lavage au sérum physiologique, consultation ophtalmologique de garde si échec.',
        r: {
          sexe: 'Une femme, c\'est moi.', age: 'J\'ai 40 ans.', entourage: 'Mon mari est là.', nom_patient: 'Hélène Marchand.', qualite: 'C\'est pour moi.', aupres: 'C\'est moi.',
          quoi: 'J\'ai dormi avec mes lentilles, je n\'arrive pas à enlever celle de gauche, elle est remontée.', vision: 'Je vois un peu flou.', douleur: 'Ça frotte, ça fait mal.',
        },
        consignes: { calme: 'Je rince avec du sérum physiologique et je regarde vers le bas.' },
      }),
    ],
  }),

  // ==== 20. Vie quotidienne, adultes ====
  scenario({
    id: 'quotidien-insolite',
    titre: 'Petit pépin du quotidien',
    pitch: 'Bonjour, c\'est un peu bête, mais je me suis fait mal.',
    appelant: { nom: 'Caroline Perrin.', qualite: 'C\'est moi.', aupres: true },
    patient: { sexe: 'F', age: 'J\'ai 37 ans.', nom: 'Caroline Perrin.' },
    lieu: { type: 'appartement', etage: '3e étage', acces: 'Code 1987, 3e étage.' },
    reponses: {
      entourage: 'Mon conjoint est là.',
      danger: 'Non.',
      antecedents: 'Rien.',
      traitement: 'La pilule.',
      allergies: 'Non.',
    },
    variantes: [
      v('fermeture-eclair', 'Fermeture éclair coincée sur la peau', 'TRAU07', 'P3', {
        pitch: 'Bonjour… c\'est gênant… mon fils de 5 ans s\'est coincé la peau dans sa fermeture éclair de pantalon, il hurle, je n\'ose pas tirer.',
        bilan: 'Garçon de 5 ans, incarcération de la peau dans une fermeture éclair, œdème local, pas de saignement. Pas de manœuvre à domicile. Transport par VSAV vers les urgences pédiatriques pour libération sous anesthésie locale.',
        r: {
          qualite: 'Je suis sa maman.', sexe: 'Mon fils.', age: 'Il a 5 ans.', nom_patient: 'Gabin Perrin.', quoi: 'Il a remonté sa fermeture éclair trop vite, la peau est coincée.',
          douleur: 'Il hurle dès qu\'on touche.', ou_saigne: 'Non, ça ne saigne pas.', gonflement: 'Ça gonfle un peu.', traitement: 'Rien.',
        },
        consignes: { calme: 'D\'accord, je ne tire pas, je coupe juste le pantalon autour.' },
      }),
      v('hoquet', 'Hoquet qui dure depuis deux jours', 'DIV01', 'P3', {
        pitch: 'Bonjour, mon mari a le hoquet depuis deux jours, il n\'arrive plus à dormir ni à manger, on ne sait plus quoi faire.',
        bilan: 'Homme de 62 ans, hoquet persistant depuis 48 h, sans autre symptôme, pas de douleur thoracique ni abdominale. Hoquet rebelle nécessitant un bilan. Pas de moyen engagé : consultation chez le médecin traitant ou à la maison médicale de garde dans la journée.',
        r: {
          sexe: 'Mon mari.', age: 'Il a 62 ans.', nom_patient: 'Gérard Perrin.', qualite: 'Je suis sa femme.', aupres: 'Oui, il est à côté.',
          quoi: 'Il a le hoquet sans arrêt depuis avant-hier.', depuis: 'Depuis deux jours.', douleur: 'Non, juste épuisé.', vomissements: 'Non.', mange_boit: 'Il mange peu, ça le gêne.',
          antecedents: 'Du reflux.', traitement: 'Un médicament pour l\'estomac de temps en temps.',
        },
      }),
      v('aspirateur-robot', 'Chute en trébuchant sur l\'aspirateur robot', 'TRAU03', 'P3', {
        pitch: 'Bonjour, ma grand-mère a trébuché sur l\'aspirateur robot, elle est par terre, elle a mal à la hanche.',
        bilan: 'Femme de 84 ans, chute de sa hauteur, douleur de la hanche droite, raccourcissement et rotation externe du membre inférieur. Suspicion de fracture du col fémoral. Immobilisation, transport par VSAV vers les urgences.',
        r: {
          sexe: 'Ma grand-mère.', age: 'Elle a 84 ans.', nom_patient: 'Andrée Perrin.', qualite: 'Je suis sa petite-fille.', quoi: 'Le robot passait dans le couloir, elle ne l\'a pas vu.',
          douleur_ou: 'La hanche droite.', deformation: 'Son pied droit est tourné vers l\'extérieur.', se_lever: 'Elle ne peut pas se relever.', tete: 'Non.',
          antecedents: 'De l\'ostéoporose.', traitement: 'Du calcium, de la vitamine D.', anticoagulants: 'Non.',
        },
        consignes: { ne_pas_bouger: 'On ne la bouge pas, je lui mets un coussin sous la tête.' },
      }),
      v('dissolvant', 'Produit de manucure dans les yeux', 'DOUL04', 'P3', {
        pitch: 'Bonjour, j\'ai reçu du dissolvant dans l\'œil en ouvrant la bouteille, ça brûle.',
        bilan: 'Femme de 37 ans, projection oculaire de dissolvant (acétone), douleur, rougeur, acuité conservée après lavage de 15 minutes. Lavage suffisant. Pas de moyen engagé : consultation ophtalmologique si gêne persistante.',
        r: {
          quoi: 'Le bouchon a sauté, ça a giclé.', produit: 'Du dissolvant pour vernis.', vision: 'Je vois flou de l\'œil gauche.', douleur: 'Ça brûle.',
        },
        consignes: { refroidir: 'Je me rince l\'œil sous l\'eau tiède depuis dix minutes.' },
      }),
      v('epilation', 'Brûlure à la cire chaude', 'CIRC02', 'P3', {
        pitch: 'Bonjour, je me suis brûlée avec de la cire d\'épilation trop chaude sur la jambe, j\'ai une cloque.',
        bilan: 'Femme de 37 ans, brûlure thermique par cire chaude de la face antérieure de la jambe, 2e degré superficiel sur 4 cm. Pas de moyen engagé : refroidissement, pansement gras, consultation en pharmacie ou chez le médecin traitant.',
        r: {
          quoi: 'J\'ai chauffé la cire au micro-ondes, elle était trop chaude.', plaie: 'Une cloque de quatre centimètres.', douleur: 'Ça brûle.', visage: 'Non, juste la jambe.',
        },
        consignes: { refroidir: 'Je passe la jambe sous l\'eau tiède depuis dix minutes.' },
      }),
    ],
  }),
];
