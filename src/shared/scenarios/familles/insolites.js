// Appels qui sortent de l'ordinaire, sans grande urgence vitale : un VSAV
// ou une ambulance (ASSU) suffit le plus souvent. Animaux, bricolage,
// objets coincés, loisirs, soirées, personnes âgées, touristes, métiers,
// enfants, accidents domestiques.
const { scenario, variante: v } = require('../fabrique');
const {
  PLAGES, CAMPINGS, CLUBS, RUES, SALLES_FETES, CENTRES_COMMERCIAUX, FETES,
} = require('../lieux-erp');

module.exports = [
  // ==== 1. Animaux ====
  scenario({
    id: 'animaux',
    titre: 'Morsure, piqûre ou chute : un animal en cause',
    pitch: 'Bonjour, c\'est pour une blessure… à cause d\'un animal.',
    appelant: { nom: 'Corinne Vidal.', qualite: 'Je suis sa femme.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 52 ans.', nom: 'Patrick Vidal.' },
    lieu: { type: 'domicile', acces: 'C\'est une maison avec un portail vert, je vous ouvre.' },
    reponses: {
      entourage: 'Oui, je suis avec lui.',
      danger: 'Non, l\'animal est enfermé.',
      antecedents: 'Rien de particulier, il est en bonne santé.',
      traitement: 'Rien.',
      allergies: 'Pas à ma connaissance.',
      vaccins: 'Le tétanos, je ne sais plus trop… il y a peut-être dix ans.',
    },
    variantes: [
      v('chien-voisin', 'Morsure par le chien du voisin', 'TRAU12', 'P3', {
        pitch: 'Bonjour, mon mari s\'est fait mordre par le chien du voisin en allant récupérer le ballon des enfants, il saigne au mollet.',
        bilan: 'Homme de 52 ans, morsure de chien au mollet droit, plaies punctiformes et une plaie de 3 cm, saignement arrêté, pas de déficit. Statut antitétanique incertain. Transport par VSAV vers les urgences pour lavage, parage et antibioprophylaxie.',
        r: {
          quoi: 'Il est passé par-dessus la clôture pour le ballon, le berger allemand du voisin lui a sauté dessus.',
          ou_saigne: 'Au mollet droit.', quantite: 'Ça a pas mal saigné, mais là ça coule plus trop.', plaie: 'Il y a des trous de crocs et une plaie plus grande.',
          douleur: 'Oui, ça lui fait mal, il boite.', se_lever: 'Il marche, mais il boite.', piqure: 'Non, une morsure.',
        },
        consignes: { compression: 'J\'appuie avec une serviette propre, ça ne saigne presque plus.' },
      }),
      v('vipere', 'Morsure de vipère dans le jardin', 'TRAU12', 'P2', {
        pitch: 'Allô, mon mari s\'est fait mordre par un serpent en ramassant du bois, je crois que c\'est une vipère ! Sa main gonfle !',
        bilan: 'Homme de 52 ans, morsure de vipère à la main droite il y a 30 minutes, œdème remontant au poignet, douleur, pas de signe général, TA 135/80. Immobilisation, transport par VSAV vers les urgences pour surveillance (grade 1).',
        r: {
          quoi: 'Il ramassait du bois derrière la remise, il a senti une piqûre, il a vu un serpent filer.',
          gonflement: 'Oui, la main gonfle, ça remonte vers le poignet.', douleur: 'Très mal à la main.', plaie: 'Deux petits points rouges sur le dos de la main.',
          vertiges: 'Non.', nausees: 'Un peu barbouillé, il dit que c\'est la peur.', depuis: 'Il y a une demi-heure à peu près.',
        },
        consignes: { calme: 'Il est assis, la main posée, il ne bouge plus. J\'ai enlevé son alliance.' },
      }),
      v('cheval', 'Chute de cheval au centre équestre', 'CIRC09', 'P2', {
        pitch: 'Bonjour, j\'appelle du centre équestre, une cavalière est tombée, elle a mal au poignet et un peu au dos.',
        lieux: CLUBS,
        bilan: 'Femme de 16 ans, chute de cheval au trot, casque porté, pas de perte de connaissance, déformation du poignet gauche, douleur lombaire sans déficit. Immobilisation, transport par VSAV vers les urgences pédiatriques.',
        r: {
          sexe: 'Une jeune fille.', age: 'Elle a 16 ans.', nom_patient: 'Clara Fontaine.', qualite: 'Je suis la monitrice.', danger: 'Non, le cheval est attaché.', entourage: 'Oui, il y a d\'autres cavaliers.',
          quoi: 'Le cheval a fait un écart, elle est tombée sur la main.', protection: 'Oui, casque et gilet.', pc: 'Non, elle a parlé tout de suite.',
          deformation: 'Oui, le poignet fait une marche.', douleur_ou: 'Le poignet gauche et un peu le bas du dos.', se_lever: 'Elle s\'est relevée toute seule.',
          antecedents: 'Rien, elle est en pleine forme.', traitement: 'Rien.', vaccins: 'Je pense qu\'ils sont à jour, je préviens ses parents.',
        },
        consignes: { ne_pas_bouger: 'Elle est assise sur une botte de paille, on lui tient le bras contre elle.' },
      }),
      v('meduse', 'Piqûres de méduse chez un enfant', 'TRAU12', 'P3', {
        pitch: 'Bonjour, ma fille s\'est fait piquer par une méduse, elle a des traces rouges sur toute la jambe et elle hurle.',
        lieux: PLAGES,
        bilan: 'Fille de 8 ans, envenimation par méduse sur la face externe de la jambe droite, lésions linéaires, douleur intense, pas de signe général. Rinçage à l\'eau de mer, antalgiques. Laissée sur place avec ses parents après examen par le VSAV du poste de secours.',
        r: {
          sexe: 'Ma fille.', age: 'Elle a 8 ans.', nom_patient: 'Inès Vidal.', qualite: 'Je suis sa maman.', danger: 'Non, elle est sortie de l\'eau.', vaccins: 'Oui, elle est à jour.',
          quoi: 'Elle se baignait, elle est sortie en criant, il y a des filaments rouges sur sa jambe.', plaques: 'Des traînées rouges, comme des coups de fouet.',
          gonflement: 'Ça gonfle un peu en relief.', respire: 'Oui, normalement.', douleur: 'Elle dit que ça brûle très fort.',
          allergies: 'Non, aucune.', antecedents: 'Rien.', traitement: 'Rien.',
        },
        consignes: { refroidir: 'On rince à l\'eau de mer, pas à l\'eau douce, d\'accord.' },
      }),
      v('chat-griffure', 'Griffure de chat infectée', 'META03', 'P3', {
        pitch: 'Bonjour, ma mère s\'est fait griffer par son chat il y a trois jours, sa main est rouge et gonflée, et elle a de la fièvre.',
        bilan: 'Femme de 81 ans, plaie de griffure du dos de la main il y a 72 h, lymphangite remontant à l\'avant-bras, fièvre à 38,6 °C, sous anticoagulant. Transport sanitaire (ambulance) vers les urgences pour antibiothérapie.',
        r: {
          sexe: 'Ma mère.', age: 'Elle a 81 ans.', nom_patient: 'Odette Vidal.', qualite: 'Je suis sa fille.',
          quoi: 'Son chat l\'a griffée en jouant, ça a rougi, et là il y a une traînée rouge qui monte.', fievre: 'Oui, 38,6.', temperature: '38,6.',
          gonflement: 'La main est gonflée et chaude.', plaques: 'Une traînée rouge qui monte vers le coude.',
          antecedents: 'De la tension et une arythmie.', traitement: 'Eliquis et un médicament pour la tension.', anticoagulants: 'Oui, de l\'Eliquis.',
          vit_seul: 'Elle vit seule, je suis passée la voir.',
        },
      }),
    ],
  }),

  // ==== 2. Bricolage, jardinage ====
  scenario({
    id: 'bricolage',
    titre: 'Bricolage et jardinage : le week-end tourne mal',
    pitch: 'Bonjour, mon mari s\'est blessé en bricolant.',
    appelant: { nom: 'Sandrine Mercier.', qualite: 'Je suis sa femme.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 47 ans.', nom: 'Laurent Mercier.' },
    lieu: { type: 'domicile', acces: 'Maison individuelle, le garage est ouvert.' },
    reponses: {
      entourage: 'Oui, il y a moi et les enfants.',
      danger: 'Non, j\'ai débranché l\'outil.',
      antecedents: 'Rien de particulier.',
      traitement: 'Rien.',
      allergies: 'Non.',
    },
    variantes: [
      v('cloueur', 'Clou de pistolet planté dans la cuisse', 'TRAU07', 'P2', {
        pitch: 'Allô, mon mari s\'est tiré un clou dans la cuisse avec la cloueuse ! Le clou est encore dedans !',
        bilan: 'Homme de 47 ans, clou de 7 cm planté dans la face antérieure de la cuisse gauche, pas de saignement actif, pas de déficit, pouls distal présent. Corps étranger laissé en place et immobilisé. Transport par VSAV vers les urgences.',
        r: {
          quoi: 'Il fixait des planches sur la terrasse, le pistolet a ripé, le clou est parti dans sa cuisse.', objet_plante: 'Oui, le clou est planté dans la cuisse, on voit la tête.',
          ou_saigne: 'Un peu autour du clou.', quantite: 'Très peu.', douleur: 'Oui, il a mal, mais il plaisante.', se_lever: 'Il est assis, il n\'ose pas bouger la jambe.',
          vaccins: 'Le tétanos, je crois que c\'est à jour, il s\'était coupé l\'an dernier.',
        },
        consignes: { ne_pas_bouger: 'D\'accord, on ne touche pas au clou, il reste assis.' },
      }),
      v('echelle-haie', 'Chute d\'échelle en taillant la haie', 'TRAU01', 'P2', {
        pitch: 'Bonjour, mon mari est tombé de l\'escabeau en taillant la haie, il a mal à la cheville et il ne peut pas se relever.',
        bilan: 'Homme de 47 ans, chute d\'un escabeau de 1,50 m, réception sur le pied droit, déformation et œdème de la cheville, pas de traumatisme crânien, pas de douleur rachidienne. Attelle, transport par VSAV vers les urgences.',
        r: {
          quoi: 'L\'escabeau a basculé sur la terre meuble, il est tombé sur le pied.', hauteur: 'Un mètre cinquante à peu près.', tete: 'Non, il ne s\'est pas cogné la tête.',
          deformation: 'La cheville est tordue, toute gonflée.', douleur_ou: 'La cheville droite.', se_lever: 'Non, il ne peut pas poser le pied.', pc: 'Non.',
          nuque: 'Non, pas mal au dos ni au cou.',
        },
        consignes: { ne_pas_bouger: 'Il reste assis dans l\'herbe, je lui ai mis un coussin sous le pied.' },
      }),
      v('colle-paupiere', 'Colle forte dans l\'œil', 'DOUL04', 'P3', {
        pitch: 'Bonjour, c\'est un peu bête, mon mari a reçu de la colle forte dans l\'œil, ses paupières sont collées.',
        bilan: 'Homme de 47 ans, projection de colle cyanoacrylate, paupières gauches collées, pas de douleur oculaire vive, pas de baisse de vision rapportée de l\'autre œil. Pas de manipulation forcée. Transport sanitaire (ambulance) vers les urgences ophtalmologiques.',
        r: {
          quoi: 'Le tube a éclaté quand il a appuyé dessus, ça a giclé.', vision: 'Il ne peut pas ouvrir l\'œil gauche, l\'autre voit bien.', douleur: 'Ça tire, ça pique un peu.',
          plaie: 'Non, pas de plaie.', produit: 'De la colle forte, une colle instantanée.',
        },
        consignes: { calme: 'D\'accord, on ne tire pas sur les cils, on attend.' },
      }),
      v('tronconneuse', 'Coup de tronçonneuse dans le mollet', 'TRAU07', 'P2', {
        pitch: 'Allô, mon mari s\'est coupé avec la tronçonneuse, au mollet, ça saigne beaucoup mais j\'appuie dessus.',
        bilan: 'Homme de 47 ans, plaie du mollet gauche par tronçonneuse, 8 cm, saignement contrôlé par compression, pas de déficit moteur, pas de signe de choc, TA 130/80, FC 95. Pansement compressif, transport par VSAV vers les urgences pour exploration.',
        r: {
          quoi: 'Il coupait une branche, la tronçonneuse a rebondi sur sa jambe.', ou_saigne: 'Le mollet gauche.', quantite: 'Ça a beaucoup saigné, là j\'appuie et ça se calme.',
          saigne_abondamment: 'Ça a saigné fort, mais avec la serviette ça coule moins.', plaie: 'Une grande entaille, une dizaine de centimètres.', protection: 'Il n\'avait pas le pantalon de protection.',
          couleur: 'Il est un peu pâle.', conscient: 'Oui, il me parle.',
        },
        consignes: { compression: 'J\'appuie fort avec une serviette, ça ne traverse plus.' },
      }),
      v('debroussailleuse', 'Caillou projeté par la débroussailleuse', 'DOUL04', 'P3', {
        pitch: 'Bonjour, un petit caillou a été projeté dans l\'œil de mon mari pendant qu\'il débroussaillait, il pleure de l\'œil et voit flou.',
        bilan: 'Homme de 47 ans, projection d\'un gravier dans l\'œil droit par une débroussailleuse sans lunettes, larmoiement, baisse de vision modérée, pas de plaie palpébrale. Œil protégé. Transport sanitaire (ambulance) vers les urgences ophtalmologiques.',
        r: {
          quoi: 'Il n\'avait pas mis ses lunettes, un caillou lui a sauté dans l\'œil.', vision: 'Il voit flou de l\'œil droit.', douleur: 'Ça le brûle et il ne peut pas garder l\'œil ouvert.',
          protection: 'Non, pas de lunettes.', plaie: 'Je ne vois pas de plaie, l\'œil est tout rouge.',
        },
        consignes: { calme: 'Il ne se frotte pas l\'œil, je lui ai mis une compresse dessus.' },
      }),
    ],
  }),

  // ==== 3. Objets coincés ou avalés ====
  scenario({
    id: 'objet-coince',
    titre: 'Objet coincé ou avalé',
    pitch: 'Bonjour, c\'est un peu particulier… il y a quelque chose de coincé.',
    appelant: { nom: 'Julie Ferrand.', qualite: 'Je suis sa maman.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 4 ans.', nom: 'Léo Ferrand.' },
    lieu: { type: 'appartement', etage: '2e étage', acces: 'Interphone « Ferrand », 2e étage.' },
    reponses: {
      entourage: 'Oui, son père est là aussi.',
      danger: 'Non.',
      antecedents: 'Rien du tout.',
      traitement: 'Rien.',
      allergies: 'Non.',
      respire: 'Oui, normalement.',
      conscient: 'Oui, il joue, il parle.',
    },
    variantes: [
      v('bague', 'Bague coincée sur un doigt qui gonfle', 'DOUL02', 'P3', {
        pitch: 'Bonjour, je n\'arrive plus à enlever ma bague, mon doigt a doublé de volume et devient violet.',
        bilan: 'Femme de 38 ans, bague incarcérée à l\'annulaire droit après un traumatisme du doigt, œdème important, doigt violacé, sensibilité conservée. Transport par VSAV vers les urgences pour section de la bague.',
        r: {
          sexe: 'Une femme, c\'est moi.', age: 'J\'ai 38 ans.', conscient: 'Oui, c\'est moi qui vous parle.', entourage: 'Mon mari est là.', nom_patient: 'Julie Ferrand.', qualite: 'C\'est pour moi.', aupres: 'C\'est moi.',
          quoi: 'Je me suis coincé le doigt dans la portière ce matin, depuis il gonfle et la bague ne passe plus.', gonflement: 'Énormément, le doigt est tout boudiné.',
          couleur: 'Le bout du doigt devient violet.', douleur: 'Ça lance de plus en plus.', membre_froid: 'Le bout du doigt est un peu froid.',
        },
        consignes: { calme: 'Je lève la main au-dessus du cœur, d\'accord.' },
      }),
      v('aimants', 'Enfant qui a avalé des petits aimants', 'PED04', 'P2', {
        pitch: 'Bonjour, mon fils de 4 ans a avalé des petites billes aimantées, je crois qu\'il en a avalé plusieurs !',
        bilan: 'Garçon de 4 ans, ingestion de plusieurs microbilles magnétiques il y a 1 h, asymptomatique, abdomen souple. Risque de perforation digestive : radiographie et avis chirurgical pédiatrique. Transport par VSAV vers les urgences pédiatriques.',
        r: {
          quoi: 'Il jouait avec le jeu de billes aimantées de son grand frère, il en manque quatre ou cinq, il dit qu\'il les a mangées.', quantite_prise: 'Quatre ou cinq petites billes.',
          heure_prise: 'Il y a une heure à peu près.', douleur: 'Non, il n\'a pas mal.', vomissements: 'Non.', ventre_dur: 'Non, son ventre est souple.',
        },
        consignes: { jeun: 'D\'accord, je ne lui donne rien à manger ni à boire.' },
      }),
      v('petit-pois-nez', 'Petit pois dans le nez', 'PED04', 'P3', {
        pitch: 'Bonjour, mon fils s\'est mis un petit pois dans le nez, il est tout au fond, je n\'arrive pas à l\'enlever.',
        bilan: 'Garçon de 4 ans, corps étranger (petit pois) dans la narine droite, pas de gêne respiratoire, pas de saignement. Pas de manœuvre à domicile. Consultation aux urgences pédiatriques par les moyens des parents, transport sanitaire non nécessaire.',
        r: {
          quoi: 'Il a mis un petit pois dans son nez pendant le repas, il est remonté au fond.', saigne_abondamment: 'Non, ça ne saigne pas.', respire: 'Oui, il respire par la bouche et l\'autre narine.',
          douleur: 'Non, il rigole, il trouve ça drôle.',
        },
        consignes: { calme: 'D\'accord, je n\'essaie pas avec une pince à épiler.' },
      }),
      v('tete-barreaux', 'Enfant la tête coincée entre des barreaux', 'TRAU07', 'P3', {
        pitch: 'Bonjour, mon fils a la tête coincée entre les barreaux du balcon, il pleure, on n\'arrive pas à le sortir !',
        bilan: 'Garçon de 4 ans, tête incarcérée entre deux barreaux de balcon, désincarcération par les sapeurs-pompiers (écartement des barreaux), dermabrasions des oreilles, pas d\'autre lésion. Laissé sur place avec ses parents après examen par le VSAV.',
        prevenir: ['SP'],
        r: {
          quoi: 'Il a passé la tête entre les barreaux pour regarder les voitures, et ça ne repasse plus.', douleur: 'Il dit que ses oreilles lui font mal.', respire: 'Oui, il respire bien, il pleure fort.',
          danger: 'Non, il est sur le balcon, je le tiens.',
        },
        consignes: { calme: 'Je lui parle doucement, je lui tiens la main, on ne tire plus.' },
      }),
      v('pile-bouton', 'Pile bouton avalée', 'PED04', 'P2', {
        pitch: 'Allô, mon fils a avalé une pile ronde, une pile de télécommande, il y a dix minutes !',
        bilan: 'Garçon de 4 ans, ingestion d\'une pile bouton lithium il y a 15 minutes, asymptomatique. Urgence : radiographie et extraction endoscopique si pile œsophagienne. Miel donné sur conseil du régulateur. Transport par VSAV vers les urgences pédiatriques du CHU.',
        r: {
          quoi: 'Il jouait avec la télécommande de la lumière, le petit couvercle était ouvert, la pile n\'y est plus, il dit qu\'il l\'a avalée.', heure_prise: 'Il y a dix minutes.',
          quantite_prise: 'Une pile, une petite ronde plate.', douleur: 'Non, il ne se plaint pas.', vomissements: 'Non.', toux: 'Non, il ne tousse pas.',
        },
        consignes: { jeun: 'D\'accord. Pas à manger… du miel, une cuillère, vous êtes sûr ? D\'accord, je lui en donne.' },
      }),
    ],
  }),

  // ==== 4. Loisirs ====
  scenario({
    id: 'loisirs-insolites',
    titre: 'Loisirs : trampoline, trottinette, paddle…',
    pitch: 'Bonjour, il y a eu un petit accident pendant qu\'on s\'amusait.',
    appelant: { nom: 'Mehdi Lambert.', qualite: 'Je suis son copain.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 24 ans.', nom: 'Romain Teixeira.' },
    lieu: { type: 'public', acces: 'On est sur le parking, je vous fais signe.' },
    reponses: {
      entourage: 'Oui, on est plusieurs copains.',
      danger: 'Non.',
      antecedents: 'Non, rien.',
      traitement: 'Non.',
      allergies: 'Pas que je sache.',
    },
    variantes: [
      v('trampoline', 'Enfant blessé sur un trampoline', 'TRAU05', 'P3', {
        pitch: 'Bonjour, ma fille est tombée du trampoline dans le jardin, elle a très mal au bras.',
        bilan: 'Fille de 7 ans, chute d\'un trampoline sur le bras droit, déformation de l\'avant-bras, pas de traumatisme crânien, pouls radial présent. Attelle, transport par VSAV vers les urgences pédiatriques.',
        r: {
          sexe: 'Ma fille.', age: 'Elle a 7 ans.', nom_patient: 'Zoé Lambert.', qualite: 'Je suis son papa.', aupres: 'Oui, je suis à côté d\'elle.',
          quoi: 'Elle sautait avec son cousin, ils se sont cognés et elle est tombée par-dessus le filet.', deformation: 'Oui, le bras fait une bosse bizarre.',
          tete: 'Non, elle est tombée sur le bras.', pc: 'Non.', douleur: 'Elle pleure, elle a très mal.',
        },
        consignes: { ne_pas_bouger: 'Elle tient son bras contre elle avec un coussin.' },
      }),
      v('trottinette', 'Chute de trottinette électrique', 'AVP02', 'P2', {
        pitch: 'Allô, mon copain est tombé de sa trottinette électrique, il a la figure en sang et il a mal au poignet.',
        lieux: RUES,
        bilan: 'Homme de 24 ans, chute de trottinette électrique à 25 km/h sans casque, plaie de l\'arcade et dermabrasions du visage, perte de connaissance brève non certaine, Glasgow 15, traumatisme du poignet droit. Transport par VSAV vers les urgences.',
        r: {
          quoi: 'La roue s\'est bloquée dans un trou, il est passé par-dessus le guidon.', protection: 'Non, pas de casque.', pc: 'Je ne sais pas, peut-être deux secondes, il était sonné.',
          ou_saigne: 'Le front et l\'arcade.', plaie: 'L\'arcade est ouverte.', douleur_ou: 'Le poignet droit et le visage.', vomissements: 'Non.', alcool: 'Il a bu deux bières.',
          conscient: 'Oui, il parle, il se répète un peu.',
        },
        consignes: { compression: 'J\'appuie sur l\'arcade avec un mouchoir.' },
      }),
      v('paddle', 'Épaule déboîtée au paddle', 'TRAU05', 'P3', {
        pitch: 'Bonjour, mon ami s\'est déboîté l\'épaule en tombant du paddle, ça lui est déjà arrivé, il a très mal.',
        lieux: PLAGES,
        bilan: 'Homme de 24 ans, luxation antéro-interne récidivante de l\'épaule droite après une chute de paddle, déformation en épaulette, sensibilité du moignon de l\'épaule conservée. Immobilisation coude au corps, transport par VSAV vers les urgences pour réduction.',
        r: {
          quoi: 'Il est tombé du paddle en se rattrapant avec le bras, l\'épaule est sortie.', deja_arrive: 'Oui, c\'est la troisième fois.', deformation: 'L\'épaule est carrée, bizarre.',
          douleur: 'Très mal, il ne peut pas bouger le bras.', douleur_ou: 'L\'épaule droite.',
        },
        consignes: { ne_pas_bouger: 'Il tient son bras avec l\'autre main, on ne tire pas dessus.' },
      }),
      v('karting', 'Choc au karting, douleur au thorax', 'CIRC09', 'P3', {
        pitch: 'Bonjour, on est au karting, un client a tapé le mur de pneus, il a mal aux côtes.',
        lieux: CLUBS,
        bilan: 'Homme de 24 ans, choc frontal de kart contre une protection en pneus, contusion costale gauche par le volant, pas de dyspnée, SpO2 98 %, pas de trouble de conscience. Transport par VSAV vers les urgences pour radiographie.',
        r: {
          qualite: 'Je suis le responsable de la piste.', quoi: 'Il a raté le virage et tapé les pneus de face, le volant lui est rentré dans les côtes.',
          douleur_ou: 'Les côtes à gauche.', respiration_douleur: 'Ça fait mal quand il respire fort.', respire: 'Oui, normalement.', tete: 'Il avait le casque, il ne s\'est pas cogné.',
          cinetique: 'Le kart roulait à 40 à peu près.', airbags: 'Non, c\'est un kart.',
        },
      }),
      v('parapente', 'Parapentiste posé dans un arbre', 'CIRC09', 'P2', {
        pitch: 'Bonjour, mon ami parapentiste s\'est posé dans un arbre, il est suspendu à cinq mètres, il va bien mais il ne peut pas descendre.',
        bilan: 'Homme de 24 ans, parapentiste suspendu dans un pin à 5 mètres, descendu par les sapeurs-pompiers (GRIMP), contusion de la cuisse droite, pas d\'autre lésion. Laissé sur place après examen par le VSAV.',
        prevenir: ['SP'],
        r: {
          quoi: 'Le vent a tourné à l\'atterrissage, sa voile s\'est prise dans un grand pin.', hauteur: 'Il est à cinq mètres du sol.', douleur: 'Juste la cuisse, à cause de la sellette.',
          conscient: 'Oui, il me parle, il est même un peu vexé.', danger: 'Il ne faut pas qu\'il tente de descendre seul, la branche craque.',
        },
        consignes: { calme: 'Je lui dis de ne pas bouger et d\'attendre les pompiers.' },
      }),
    ],
  }),

  // ==== 5. Soirées et fêtes ====
  scenario({
    id: 'soirees',
    titre: 'Soirée, enterrement de vie de garçon, anniversaire',
    pitch: 'Allô, on est en soirée, il y a eu un souci…',
    appelant: { nom: 'Kevin Roussel.', qualite: 'Je suis un ami.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 29 ans.', nom: 'Thibault Marchand.' },
    lieu: { type: 'public', acces: 'Devant la salle, on vous attend dehors.' },
    moment: 'nuit',
    reponses: {
      entourage: 'Oui, il y a tout le groupe.',
      danger: 'Non.',
      antecedents: 'Non, rien.',
      traitement: 'Rien.',
      alcool: 'Oui, on a pas mal bu…',
    },
    variantes: [
      v('evjf-cheville', 'Talon cassé et cheville tordue à un EVJF', 'TRAU05', 'P3', {
        pitch: 'Allô, c\'est un enterrement de vie de jeune fille, la future mariée s\'est tordu la cheville en dansant sur ses talons, elle ne peut plus marcher.',
        lieux: SALLES_FETES,
        bilan: 'Femme de 31 ans, entorse de la cheville gauche en dansant, œdème latéral, appui impossible, pas de déformation. Alcoolisation légère. Attelle, transport par VSAV vers les urgences pour radiographie.',
        r: {
          sexe: 'La future mariée.', age: 'Elle a 31 ans.', nom_patient: 'Margaux Leroy.', qualite: 'Je suis sa témoin.',
          quoi: 'Elle dansait sur la table avec ses talons, le talon a cassé, la cheville a tourné.', deformation: 'Non, mais ça gonfle à vue d\'œil.',
          se_lever: 'Elle ne peut pas poser le pied.', douleur_ou: 'La cheville gauche.', alcool: 'Un peu, deux ou trois coupes.',
        },
        consignes: { ne_pas_bouger: 'Elle est assise, le pied sur une chaise avec de la glace.' },
      }),
      v('mascotte', 'Homme déguisé en mascotte qui fait un malaise', 'CIRC06', 'P2', {
        pitch: 'Bonjour, notre ami est déguisé en mascotte géante pour son enterrement de vie de garçon, il fait 35 degrés, il ne se sent pas bien, il est tout rouge.',
        lieux: FETES,
        bilan: 'Homme de 29 ans, coup de chaleur d\'effort dans un costume de mascotte intégral, température 39,4 °C, nausées, confusion légère régressive après déshabillage et refroidissement. Transport par VSAV vers les urgences.',
        r: {
          quoi: 'Il est dans un costume de lapin géant depuis trois heures en plein soleil, il a dit qu\'il allait tomber.', temperature: 'Il est brûlant.',
          sueurs: 'Il est trempé.', conscient: 'Oui, mais il est un peu dans le coaltar.', nausees: 'Oui, il a envie de vomir.', alcool: 'Quelques bières.',
        },
        consignes: { refroidir: 'On lui a enlevé le costume, il est à l\'ombre, on le mouille.' },
      }),
      v('fontaine', 'Fêtard tombé dans une fontaine', 'TOX05', 'P2', {
        pitch: 'Allô, notre pote a voulu se baigner dans la fontaine de la place, il a glissé, il s\'est ouvert le menton et il est complètement saoul.',
        lieux: RUES,
        bilan: 'Homme de 29 ans, ivresse aiguë, chute dans une fontaine (50 cm d\'eau), plaie du menton de 2 cm, pas de perte de connaissance rapportée, Glasgow 14, frissons. Réchauffement, transport par VSAV vers les urgences.',
        prevenir: ['FDO'],
        r: {
          quoi: 'Il a voulu faire le malin, il est monté sur le rebord et il est tombé dedans.', plaie: 'Le menton est ouvert.', ou_saigne: 'Le menton.',
          conscient: 'Oui, il rigole et il chante.', froid: 'Il est trempé, il grelotte.', vomissements: 'Il a vomi une fois.', alcool: 'Beaucoup, il est vraiment saoul.',
        },
        consignes: { pls: 'Il est assis, on lui a mis nos vestes.' },
      }),
      v('bougie-gateau', 'Cheveux qui prennent feu aux bougies', 'CIRC02', 'P3', {
        pitch: 'Bonjour, mon amie s\'est penchée sur le gâteau d\'anniversaire, ses cheveux ont pris feu, on a éteint, elle a une brûlure au cou.',
        lieux: SALLES_FETES,
        bilan: 'Femme de 27 ans, brûlure du 1er et 2e degré superficiel de la nuque et du cou, environ 2 %, pas d\'atteinte du visage ni des voies aériennes. Refroidissement. Transport par VSAV vers les urgences pour pansement.',
        r: {
          sexe: 'Une amie.', age: 'Elle a 27 ans.', nom_patient: 'Lucie Garnier.', qualite: 'Je suis une amie.',
          quoi: 'Elle s\'est penchée pour souffler les bougies, ses cheveux ont pris feu, on a tapé avec une serviette.', plaie: 'Le cou est rouge avec deux petites cloques.',
          visage: 'Non, le visage n\'a rien.', parole: 'Non, sa voix est normale.', douleur: 'Ça la brûle beaucoup.', fumee: 'C\'est éteint.',
        },
        consignes: { refroidir: 'On passe de l\'eau tiède sur son cou depuis dix minutes.' },
      }),
      v('evg-stripteaseur', 'Malaise vagal en pleine fête', 'CARD04', 'P3', {
        pitch: 'Bonjour, mon cousin a fait un malaise pendant l\'enterrement de vie de garçon, il est revenu à lui mais il est tout blanc.',
        lieux: SALLES_FETES,
        bilan: 'Homme de 29 ans, malaise vagal dans une salle surchauffée après un repas copieux et de l\'alcool, perte de connaissance de quelques secondes, constantes normales, glycémie 1,02 g/L, ECG normal. Laissé sur place accompagné après examen par le VSAV.',
        r: {
          quoi: 'Il était debout, il faisait très chaud, il est devenu blanc et il s\'est effondré doucement.', pc: 'Quelques secondes.', conscient: 'Oui, il parle normalement maintenant.',
          douleur: 'Non.', palpitations: 'Non.', deja_arrive: 'Oui, quand il fait chaud.', couleur: 'Pâle, mais ça revient.', convulsions: 'Non.',
        },
        consignes: { calme: 'Il est allongé, les jambes en l\'air, il reprend des couleurs.' },
      }),
    ],
  }),

  // ==== 6. Personnes âgées : situations insolites ====
  scenario({
    id: 'seniors-insolites',
    titre: 'Personne âgée en difficulté, situation inhabituelle',
    pitch: 'Bonjour, j\'appelle pour ma mère, elle est dans une drôle de situation.',
    appelant: { nom: 'Dominique Barre.', qualite: 'Je suis son fils.', aupres: true },
    patient: { sexe: 'F', age: 'Elle a 86 ans.', nom: 'Jeanne Barre.' },
    lieu: { type: 'domicile', acces: 'Maison de plain-pied, j\'ai la clé.' },
    reponses: {
      entourage: 'Je suis là, je suis arrivé tout à l\'heure.',
      danger: 'Non.',
      antecedents: 'De la tension, de l\'arthrose, un peu de diabète.',
      traitement: 'Amlodipine, metformine, Doliprane.',
      allergies: 'Non.',
      vit_seul: 'Elle vit seule, je passe tous les jours.',
    },
    variantes: [
      v('baignoire', 'Coincée dans sa baignoire depuis la nuit', 'TRAU03', 'P3', {
        pitch: 'Bonjour, ma mère est coincée dans sa baignoire depuis hier soir, elle n\'arrive pas à se relever, elle est gelée.',
        bilan: 'Femme de 86 ans, restée 12 h dans une baignoire vide sans pouvoir se relever, pas de traumatisme, frissons, température 35,6 °C, CPK à doser. Relevage, réchauffement, transport par VSAV vers les urgences.',
        r: {
          quoi: 'Elle voulait prendre son bain hier soir, elle a glissé dans la baignoire, elle n\'a pas pu ressortir.', depuis: 'Depuis hier soir, 21 heures.', froid: 'Elle est gelée, elle tremble.',
          tete: 'Non, elle ne s\'est pas cogné.', douleur: 'Elle a mal partout d\'être restée là.', conscient: 'Oui, elle me parle.', se_lever: 'On n\'arrive pas à la sortir.',
        },
        consignes: { calme: 'Je lui ai mis des serviettes et une couverture dessus.' },
      }),
      v('fauteuil-releveur', 'Bloquée par son fauteuil releveur en panne', 'TRAU03', 'P3', {
        pitch: 'Bonjour, le fauteuil releveur de ma mère est tombé en panne en position haute, elle a glissé par terre et elle ne peut pas se relever.',
        bilan: 'Femme de 86 ans, glissade du fauteuil releveur, au sol depuis 1 h, pas de douleur de hanche, pas de traumatisme crânien, constantes normales. Relevage par le VSAV, laissée à domicile avec son fils.',
        r: {
          quoi: 'Le fauteuil est resté bloqué incliné, elle a glissé doucement sur le tapis.', depuis: 'Une heure à peu près.', douleur: 'Non, elle dit qu\'elle n\'a pas mal.',
          tete: 'Non.', se_lever: 'Je n\'arrive pas à la relever seul, elle est lourde.', conscient: 'Oui, elle rigole même.',
        },
      }),
      v('dehors-chemise', 'Enfermée dehors en chemise de nuit', 'CIRC05', 'P2', {
        pitch: 'Allô, une voisine âgée est sur son perron en chemise de nuit, la porte a claqué derrière elle, elle est là depuis je ne sais combien de temps, elle est glacée.',
        bilan: 'Femme de 86 ans, exposition au froid en chemise de nuit sur son perron, porte claquée, température 34,8 °C, confusion modérée. Réchauffement, ouverture de porte par les sapeurs-pompiers, transport par VSAV vers les urgences.',
        prevenir: ['SP'],
        r: {
          qualite: 'Je suis la voisine d\'en face.', nom_appelant: 'Monique Ruiz.', quoi: 'Elle est sortie mettre la poubelle, la porte a claqué, elle n\'a pas de clé.',
          froid: 'Elle est glacée, elle tremble beaucoup.', oriente: 'Elle est un peu perdue, elle ne sait plus l\'heure.', depuis: 'Elle dit depuis le début de soirée.',
          antecedents: 'Je ne sais pas trop, du cœur peut-être.', traitement: 'Je ne sais pas.',
        },
        consignes: { calme: 'Je l\'ai fait rentrer chez moi, sous une couverture.' },
      }),
      v('champignons', 'Champignons cueillis et mangés', 'TOX03', 'P2', {
        pitch: 'Bonjour, mon père a mangé des champignons qu\'il a ramassés lui-même, depuis il vomit et il a la diarrhée.',
        bilan: 'Homme de 82 ans, syndrome digestif 10 h après ingestion de champignons de cueillette (identification incertaine), vomissements et diarrhée, déshydratation modérée. Délai d\'apparition tardif : suspicion de syndrome phalloïdien. Avis du centre antipoison, transport par VSAV vers les urgences.',
        conference: {
          partenaire: 'CAP',
          appelant: 'Mon père a mangé hier soir une omelette avec des champignons qu\'il a ramassés au bois, il vomit et il a la diarrhée depuis ce matin.',
          question: 'Les troubles ont commencé combien d\'heures après le repas ? D\'autres personnes en ont mangé ? Il vous reste des champignons ?',
          reponse: 'Une dizaine d\'heures après, vers six heures du matin. Il a mangé seul. Il reste quelques champignons crus dans le panier.',
          avis: 'Un délai de plus de six heures, c\'est inquiétant : il faut éliminer un champignon de type amanite phalloïde. Il doit aller aux urgences pour un bilan hépatique. Gardez les champignons restants et apportez-les.',
          resume: 'champignons, troubles à 10 h du repas : suspicion de syndrome phalloïdien, urgences avec les restes',
        },
        r: {
          sexe: 'Mon père.', age: 'Il a 82 ans.', nom_patient: 'Marcel Barre.', antecedents: 'Une prothèse de hanche, rien d\'autre.', traitement: 'Rien.',
          quoi: 'Il a fait une omelette avec des champignons ramassés hier au bois, il vomit depuis ce matin.', vomissements: 'Oui, plein de fois.', selles: 'Oui, beaucoup.',
          heure_prise: 'Hier soir, au dîner, vers 20 heures.', produit: 'Des champignons, il pensait que c\'étaient des rosés des prés.', dernier_repas: 'L\'omelette hier soir.',
        },
        consignes: { calme: 'D\'accord, je garde les restes des champignons pour les montrer.' },
      }),
      v('parti-voiture', 'Retrouvé désorienté au volant', 'NEUR04', 'P2', {
        pitch: 'Bonjour, mon père est parti avec sa voiture ce matin, les gendarmes l\'ont retrouvé à 60 kilomètres, il ne sait pas ce qu\'il fait là.',
        bilan: 'Homme de 84 ans, désorientation temporo-spatiale d\'apparition subaiguë, pas de déficit neurologique focal, glycémie 1,30 g/L, fièvre à 38,2 °C, brûlures mictionnelles. Suspicion de confusion sur infection urinaire. Transport par VSAV vers les urgences.',
        prevenir: ['FDO'],
        r: {
          sexe: 'Mon père.', age: 'Il a 84 ans.', nom_patient: 'Henri Barre.', aupres: 'Non, je suis au téléphone avec les gendarmes, ils sont avec lui.',
          quoi: 'Il a pris la voiture pour aller au pain, les gendarmes l\'ont arrêté sur une petite route, il ne savait plus où il habitait.', oriente: 'Non, il ne sait pas où il est.',
          visage: 'Les gendarmes disent que non.', parole: 'Il parle normalement, mais il raconte n\'importe quoi.', fievre: 'Je ne sais pas, il était un peu chaud hier.',
          brulures_urines: 'Il se plaignait d\'aller souvent aux toilettes.', antecedents: 'Prostate, tension.', traitement: 'Xatral et Coversyl.',
        },
      }),
    ],
  }),

  // ==== 7. Touristes ====
  scenario({
    id: 'touristes',
    titre: 'Touriste en difficulté',
    pitch: 'Hello… Bonjour, je suis touriste, j\'ai besoin d\'aide.',
    appelant: { nom: 'Emma Schneider.', qualite: 'Je suis avec mon mari.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 58 ans.', nom: 'Klaus Schneider.' },
    lieu: { type: 'public', acces: 'Nous sommes à l\'entrée, à côté de l\'accueil.' },
    reponses: {
      entourage: 'Oui, je suis avec lui.',
      danger: 'Non.',
      antecedents: 'Il a de la tension.',
      traitement: 'Un médicament pour la tension, je ne sais pas le nom en français.',
      allergies: 'Non.',
      medecin: 'Notre médecin est en Allemagne.',
    },
    variantes: [
      v('coup-soleil', 'Coup de soleil sévère', 'CIRC02', 'P3', {
        pitch: 'Bonjour… mon mari, il a dormi au soleil sur la plage, tout le dos est brûlé, avec des cloques, il a de la fièvre.',
        lieux: PLAGES,
        bilan: 'Homme de 58 ans, brûlure solaire du 2e degré superficiel du dos et des cuisses, environ 15 %, fièvre à 38,3 °C, déshydratation légère. Refroidissement, hydratation. Transport par VSAV vers les urgences pour soins.',
        r: {
          quoi: 'Il s\'est endormi trois heures au soleil, sans crème.', plaie: 'Le dos est rouge foncé, avec des grosses cloques.', fievre: 'Oui, il a chaud, il frissonne.',
          douleur: 'Il a très mal, il ne peut pas s\'allonger.', nausees: 'Un peu.', temperature: '38,3, nous avons un thermomètre.',
        },
        consignes: { refroidir: 'Il est à l\'ombre, on met de l\'eau fraîche sur le dos.' },
      }),
      v('guepe-touriste', 'Piqûre de guêpe dans la bouche', 'META04', 'P2', {
        pitch: 'Hello, my husband… mon mari, une guêpe dans la canette, il est piqué dans la bouche, ça gonfle un peu !',
        lieux: CAMPINGS,
        bilan: 'Homme de 58 ans, piqûre d\'hyménoptère de la face interne de la lèvre inférieure, œdème localisé, pas d\'atteinte de la langue ni de la luette, pas de dyspnée, pas d\'urticaire généralisée. Glace, antihistaminique, surveillance. Transport par VSAV vers les urgences pour surveillance.',
        r: {
          quoi: 'Il a bu dans la canette de soda, une guêpe était dedans, elle l\'a piqué dans la lèvre.', gonflement: 'La lèvre est gonflée, la langue non.',
          respire: 'Oui, ça va.', parole: 'Sa voix est normale.', plaques: 'Non, pas de plaques sur le corps.', allergies: 'Non, jamais eu de problème.',
        },
        consignes: { surveiller: 'Il suce un glaçon, je surveille sa langue.' },
      }),
      v('randonneur-cheville', 'Randonneur à la cheville tordue sur un sentier', 'TRAU05', 'P2', {
        pitch: 'Bonjour, nous faisons une randonnée, mon mari s\'est tordu la cheville sur les cailloux, il ne peut plus marcher, nous sommes loin de la voiture.',
        bilan: 'Homme de 58 ans, traumatisme de la cheville droite sur un sentier, impotence fonctionnelle, œdème sans déformation, pas d\'autre lésion. Brancardage par les sapeurs-pompiers sur 800 m, transport par VSAV vers les urgences.',
        prevenir: ['SP'],
        r: {
          quoi: 'Il a marché sur une pierre qui roulait, sa cheville a tourné.', se_lever: 'Il ne peut pas poser le pied.', deformation: 'Non, mais c\'est très gonflé.',
          douleur_ou: 'La cheville droite.', acces: 'Nous sommes sur le sentier, à 20 minutes de marche du parking des Cascades.', reperes: 'Il y a un panneau jaune « GR » et un vieux pont en pierre.',
        },
        consignes: { ne_pas_bouger: 'Il est assis à l\'ombre, la chaussure reste mise.' },
      }),
      v('camping-car-gastro', 'Touristes tous malades en camping-car', 'DIG02', 'P3', {
        pitch: 'Bonjour, nous sommes en camping-car, mon mari vomit depuis cette nuit, il ne peut plus rien garder, il est très fatigué.',
        lieux: CAMPINGS,
        bilan: 'Homme de 58 ans, gastro-entérite aiguë depuis 12 h, vomissements incoercibles, diarrhée, déshydratation modérée, TA 105/65, FC 105. Hydratation impossible per os. Transport sanitaire (ambulance) vers les urgences pour réhydratation.',
        r: {
          quoi: 'Il a mangé des huîtres hier midi, depuis cette nuit il vomit sans arrêt.', vomissements: 'Toute la nuit, dix fois au moins.', selles: 'Oui, aussi.',
          dernier_repas: 'Des huîtres, hier midi.', mange_boit: 'Il vomit même l\'eau.', fievre: 'Un peu chaud.', conscient: 'Oui, mais très fatigué.',
        },
      }),
      v('touriste-perdu-ivre', 'Touriste ivre qui ne retrouve plus son hôtel', 'TOX04', 'P3', {
        pitch: 'Bonjour, il y a un touriste anglais assis par terre, il a trop bu, il a perdu ses amis et il saigne un peu de la main.',
        lieux: RUES,
        bilan: 'Homme de 22 ans, touriste britannique, ivresse, plaie superficielle de la paume sur un verre cassé, Glasgow 14, désorienté, pas de traumatisme crânien. Pansement. Transport par VSAV vers les urgences, police informée.',
        prevenir: ['FDO'],
        r: {
          qualite: 'Je suis un passant, je parle un peu anglais.', nom_appelant: 'Hugo Pérez.', sexe: 'Un jeune homme.', age: 'Une vingtaine d\'années.', nom_patient: 'Il dit qu\'il s\'appelle Jack.',
          quoi: 'Il était assis contre un mur, il a cassé sa bouteille et il s\'est coupé.', ou_saigne: 'La main.', quantite: 'Un peu.', alcool: 'Beaucoup, il sent très fort.',
          oriente: 'Il ne sait pas où est son hôtel.', antecedents: 'Je ne sais pas, je ne le connais pas.', traitement: 'Je ne sais pas.',
        },
      }),
    ],
  }),

  // ==== 8. Métiers ====
  scenario({
    id: 'metiers',
    titre: 'Accident ou malaise au travail, métier inattendu',
    pitch: 'Bonjour, un collègue s\'est blessé au travail.',
    appelant: { nom: 'Stéphane Durand.', qualite: 'Je suis son collègue.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 43 ans.', nom: 'Fabien Morel.' },
    lieu: { type: 'travail', acces: 'Je vous attends devant l\'entrée.' },
    reponses: {
      entourage: 'Oui, des collègues.',
      danger: 'Non.',
      antecedents: 'Je ne crois pas.',
      traitement: 'Je ne sais pas.',
      responsable: 'Oui, le patron arrive.',
    },
    variantes: [
      v('facteur-chien', 'Factrice mordue par un chien', 'TRAU12', 'P3', {
        pitch: 'Bonjour, je suis factrice, un chien vient de me mordre à la main par-dessus le portail, ça saigne.',
        lieux: RUES,
        bilan: 'Femme de 39 ans, morsure de chien à la main gauche, deux plaies punctiformes du dos de la main, mobilité des doigts conservée. Accident du travail. Transport par VSAV vers les urgences pour lavage et antibioprophylaxie.',
        r: {
          sexe: 'Une femme, c\'est moi.', age: 'J\'ai 39 ans.', entourage: 'Je suis seule dans la rue.', nom_patient: 'Nathalie Petit.', qualite: 'C\'est moi, la factrice.', aupres: 'C\'est moi.',
          quoi: 'J\'ai passé le courrier dans la boîte, le chien a sauté par-dessus le portail et m\'a mordu la main.', ou_saigne: 'La main gauche.', quantite: 'Ça saigne un peu.',
        },
      }),
      v('boulanger-four', 'Boulanger brûlé par le four', 'CIRC02', 'P3', {
        pitch: 'Bonjour, mon patron boulanger s\'est brûlé l\'avant-bras contre la porte du four, il y a une grosse cloque.',
        bilan: 'Homme de 43 ans, brûlure thermique de contact de l\'avant-bras droit, 2e degré superficiel, environ 1 %, pas de zone fonctionnelle. Refroidissement. Transport sanitaire vers les urgences pour pansement, accident du travail.',
        r: {
          qualite: 'Je suis son apprenti.', quoi: 'Il a sorti les plaques, son bras a touché la porte du four à 250 degrés.', plaie: 'Une cloque grande comme une carte bancaire.',
          douleur: 'Ça le brûle beaucoup.', visage: 'Non, juste le bras.',
        },
        consignes: { refroidir: 'Il a le bras sous l\'eau tiède depuis dix minutes.' },
      }),
      v('coiffeuse', 'Cliente qui fait un malaise chez le coiffeur', 'CARD04', 'P3', {
        pitch: 'Bonjour, une cliente fait un malaise sous le casque chauffant dans mon salon de coiffure, elle est toute pâle.',
        lieux: CENTRES_COMMERCIAUX,
        bilan: 'Femme de 68 ans, malaise sans perte de connaissance sous un casque chauffant, à jeun depuis le matin, TA 110/70, glycémie 0,78 g/L, ECG normal. Resucrage, récupération complète. Laissée sur place avec sa fille après examen par le VSAV.',
        r: {
          qualite: 'Je suis la coiffeuse.', sexe: 'Une femme, une cliente.', age: 'Elle a 68 ans.', nom_patient: 'Madame Colette Arnaud.',
          quoi: 'Elle était sous le casque depuis vingt minutes, elle a dit qu\'elle voyait des étoiles.', pc: 'Non, elle n\'est pas tombée.', conscient: 'Oui, elle me parle.',
          dernier_repas: 'Elle n\'a rien mangé ce matin.', douleur: 'Non.', sueurs: 'Oui, un peu.', antecedents: 'Elle dit qu\'elle a de la tension.',
        },
        consignes: { resucrer: 'Elle boit un jus d\'orange avec du sucre.' },
      }),
      v('livreur-portiere', 'Livreur à vélo percuté par une portière', 'AVP02', 'P2', {
        pitch: 'Allô, un livreur à vélo vient de se prendre une portière de voiture, il est par terre, il a mal à l\'épaule.',
        lieux: RUES,
        bilan: 'Homme de 26 ans, cycliste percuté par l\'ouverture d\'une portière à 20 km/h, casque porté, pas de perte de connaissance, douleur et déformation de la clavicule droite. Écharpe, transport par VSAV vers les urgences.',
        r: {
          qualite: 'Je suis la conductrice, j\'ai ouvert la porte sans regarder.', nom_appelant: 'Sophie Lemaire.', age: 'Il a 26 ans à peu près.', nom_patient: 'Il s\'appelle Moussa.',
          quoi: 'J\'ai ouvert ma portière, il est arrivé à vélo, il a tapé dedans et il est tombé.', protection: 'Oui, il avait un casque.', pc: 'Non, il a parlé tout de suite.',
          deformation: 'L\'épaule fait une bosse.', douleur_ou: 'L\'épaule droite.', circulation: 'On est sur le côté, les voitures passent.', antecedents: 'Il dit que non.',
        },
      }),
      v('jardinier-guepes', 'Jardinier attaqué par un nid de guêpes', 'META04', 'P2', {
        pitch: 'Bonjour, notre jardinier municipal a coupé un nid de guêpes avec la taille-haie, il est piqué partout, une quinzaine de piqûres !',
        lieux: FETES,
        bilan: 'Homme de 43 ans, envenimation par une quinzaine de piqûres de guêpes, réaction locale étendue, pas de signe respiratoire ni hémodynamique, TA 135/85. Surveillance, antihistaminique. Transport par VSAV vers les urgences pour surveillance (nombre de piqûres).',
        r: {
          quoi: 'Il taillait la haie du parc, il a coupé dans un nid, elles lui ont sauté dessus.', piqure: 'Partout, sur les bras, le cou, le visage, une quinzaine.',
          gonflement: 'Ça gonfle là où il est piqué.', respire: 'Oui, normalement.', parole: 'Normale.', plaques: 'Des boutons là où il est piqué, pas ailleurs.',
          allergies: 'Il dit qu\'il n\'est pas allergique.',
        },
        consignes: { surveiller: 'Il est à l\'abri dans le local, on surveille sa respiration.' },
      }),
    ],
  }),

  // ==== 9. Enfants : petits accidents ====
  scenario({
    id: 'enfants-insolites',
    titre: 'Enfant : petit accident inhabituel',
    pitch: 'Bonjour, c\'est pour mon enfant, il s\'est fait mal.',
    appelant: { nom: 'Aurélie Blanc.', qualite: 'Je suis sa maman.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 9 ans.', nom: 'Hugo Blanc.' },
    lieu: { type: 'domicile', acces: 'Maison avec un grand portail blanc.' },
    reponses: {
      entourage: 'Oui, toute la famille.',
      danger: 'Non.',
      antecedents: 'Rien du tout.',
      traitement: 'Rien.',
      allergies: 'Non.',
      vaccins: 'Oui, à jour.',
    },
    variantes: [
      v('cabane', 'Chute de la cabane dans l\'arbre', 'TRAU05', 'P2', {
        pitch: 'Allô, mon fils est tombé de sa cabane dans l\'arbre, il a très mal à la jambe, il ne peut pas bouger.',
        bilan: 'Garçon de 9 ans, chute de 2,5 m d\'une cabane dans un arbre, déformation de la jambe droite (suspicion de fracture de jambe), pas de traumatisme crânien ni rachidien. Attelle, antalgie, transport par VSAV vers les urgences pédiatriques.',
        r: {
          quoi: 'Il est monté dans sa cabane, l\'échelle de corde a lâché, il est tombé.', hauteur: 'Deux mètres cinquante environ.', deformation: 'Oui, sa jambe est tordue en dessous du genou.',
          tete: 'Non, il est tombé sur les pieds puis sur le côté.', pc: 'Non, il a crié tout de suite.', nuque: 'Non, pas mal au dos.', se_lever: 'Non, il ne bouge pas la jambe.',
        },
        consignes: { ne_pas_bouger: 'Il est allongé dans l\'herbe, on ne le bouge pas, je lui tiens la main.' },
      }),
      v('caillou-oreille', 'Caillou dans l\'oreille', 'PED04', 'P3', {
        pitch: 'Bonjour, ma fille s\'est mis un petit caillou dans l\'oreille, elle a mal et je ne le vois plus.',
        bilan: 'Fille de 5 ans, corps étranger (gravier) du conduit auditif externe droit, otalgie modérée, pas de saignement. Pas de manœuvre à domicile. Consultation aux urgences pédiatriques par les moyens des parents, pas de transport sanitaire.',
        r: {
          sexe: 'Ma fille.', age: 'Elle a 5 ans.', nom_patient: 'Rose Blanc.', quoi: 'Elle jouait dans le gravier, elle s\'est mis un caillou dans l\'oreille.',
          douleur: 'Un peu mal.', saigne_abondamment: 'Non, ça ne saigne pas.',
        },
        consignes: { calme: 'D\'accord, je n\'essaie pas de l\'enlever avec un coton-tige.' },
      }),
      v('liquide-vaisselle', 'Gorgée de liquide vaisselle', 'TOX03', 'P3', {
        pitch: 'Bonjour, mon fils de 3 ans a bu une gorgée de liquide vaisselle, il a craché, il tousse un peu.',
        bilan: 'Garçon de 3 ans, ingestion d\'une gorgée de liquide vaisselle (tensioactif), toux brève, pas de détresse respiratoire, pas de vomissements. Avis du centre antipoison : surveillance à domicile. Laissé sur place après examen par le VSAV.',
        conference: {
          partenaire: 'CAP',
          appelant: 'Mon fils de 3 ans a bu une gorgée de liquide vaisselle au goulot il y a cinq minutes, il a recraché et toussé un peu.',
          question: 'Il tousse encore ? Il a vomi ? Il respire normalement ?',
          reponse: 'Non, il ne tousse plus, il n\'a pas vomi, il respire bien.',
          avis: 'Le liquide vaisselle, une gorgée, c\'est peu toxique : il peut mousser. Ne le faites pas vomir, rincez-lui la bouche, donnez-lui un peu d\'eau. S\'il tousse beaucoup ou respire mal, rappelez le 15.',
          resume: 'liquide vaisselle, une gorgée : faible toxicité, surveillance à domicile',
        },
        r: {
          age: 'Il a 3 ans.', nom_patient: 'Timéo Blanc.', quoi: 'J\'avais laissé la bouteille sur l\'évier, il a bu au goulot.', produit: 'Du liquide vaisselle.',
          quantite_prise: 'Une gorgée, il a recraché le reste.', heure_prise: 'Il y a cinq minutes.', toux: 'Il a toussé un peu, ça s\'est calmé.', vomissements: 'Non.',
          respire: 'Oui, normalement.',
        },
        consignes: { calme: 'D\'accord, je ne le fais pas vomir, je lui rince la bouche.' },
      }),
      v('piercing-ado', 'Malaise d\'une ado au piercing', 'CARD04', 'P3', {
        pitch: 'Bonjour, ma fille de 15 ans s\'est évanouie chez le perceur, elle s\'est vite réveillée, elle est blanche.',
        lieux: CENTRES_COMMERCIAUX,
        bilan: 'Fille de 15 ans, malaise vagal avec perte de connaissance de 5 secondes lors d\'un piercing de l\'oreille, pas de mouvement anormal, récupération complète, constantes normales. Laissée sur place avec sa mère après examen par le VSAV.',
        r: {
          sexe: 'Ma fille.', age: 'Elle a 15 ans.', nom_patient: 'Lou Blanc.', quoi: 'Il venait de percer, elle est devenue toute blanche et elle s\'est effondrée sur le fauteuil.',
          pc: 'Quelques secondes.', conscient: 'Oui, elle parle, elle a honte.', convulsions: 'Non.', dernier_repas: 'Elle n\'a pas mangé à midi.', deja_arrive: 'Oui, une fois, à une prise de sang.',
        },
        consignes: { resucrer: 'Elle mange des bonbons et boit du coca.' },
      }),
      v('portiere-doigt', 'Doigts écrasés dans la portière', 'TRAU07', 'P3', {
        pitch: 'Bonjour, j\'ai fermé la portière sur les doigts de mon fils, il hurle, ses doigts saignent sous l\'ongle.',
        bilan: 'Garçon de 9 ans, écrasement des doigts II et III de la main gauche dans une portière, hématome sous-unguéal, plaie de la pulpe, mobilité conservée. Transport par VSAV vers les urgences pédiatriques pour radiographie et soins.',
        r: {
          quoi: 'Je n\'ai pas vu sa main, j\'ai claqué la portière.', ou_saigne: 'Le bout des doigts, sous les ongles.', douleur: 'Il hurle.', deformation: 'Les doigts sont gonflés, pas tordus.',
        },
        consignes: { refroidir: 'Je mets de la glace dans un torchon sur ses doigts.' },
      }),
    ],
  }),

  // ==== 10. Accidents domestiques insolites ====
  scenario({
    id: 'maison-insolite',
    titre: 'Accident domestique inhabituel',
    pitch: 'Bonjour, il y a eu un petit accident à la maison.',
    appelant: { nom: 'Philippe Girard.', qualite: 'C\'est moi.', aupres: true },
    patient: { sexe: 'H', age: 'J\'ai 61 ans.', nom: 'Philippe Girard.' },
    lieu: { type: 'domicile', acces: 'C\'est une maison, la porte est ouverte.' },
    reponses: {
      entourage: 'Ma femme est là.',
      danger: 'Non.',
      antecedents: 'J\'ai du cholestérol.',
      traitement: 'Une statine.',
      allergies: 'Non.',
    },
    variantes: [
      v('chat-escalier', 'Chute dans l\'escalier en évitant le chat', 'TRAU01', 'P2', {
        pitch: 'Bonjour, j\'ai voulu éviter le chat dans l\'escalier, je suis tombé sur plusieurs marches, j\'ai mal au poignet et aux côtes.',
        bilan: 'Homme de 61 ans, chute dans un escalier (5 marches), traumatisme du poignet gauche avec déformation, contusion costale droite sans dyspnée, pas de traumatisme crânien. Immobilisation, transport par VSAV vers les urgences.',
        r: {
          quoi: 'Le chat s\'est mis dans mes jambes, j\'ai raté les marches.', hauteur: 'Cinq ou six marches.', tete: 'Non, je ne me suis pas cogné la tête.',
          deformation: 'Le poignet est tordu.', douleur_ou: 'Le poignet gauche et les côtes à droite.', respiration_douleur: 'Un peu quand je respire fort.', anticoagulants: 'Non.',
        },
      }),
      v('ventilateur', 'Doigt coupé par un ventilateur', 'TRAU07', 'P3', {
        pitch: 'Bonjour, je me suis coupé le doigt dans le ventilateur en voulant le réparer, ça saigne pas mal.',
        bilan: 'Homme de 61 ans, plaie de la pulpe de l\'index droit par une pale de ventilateur, saignement contrôlé, pas de section tendineuse apparente. Pansement compressif. Transport sanitaire vers les urgences pour suture.',
        r: {
          quoi: 'Je l\'ai démonté sans le débrancher, les pales ont tourné.', ou_saigne: 'L\'index droit.', quantite: 'Ça saigne, mais j\'appuie.', plaie: 'Une entaille au bout du doigt.',
          douleur: 'Ça fait mal.', vaccins: 'Oui, je crois.',
        },
        consignes: { compression: 'J\'appuie avec une compresse, la main en l\'air.' },
      }),
      v('grille-pain', 'Châtaigne avec le grille-pain', 'CIRC03', 'P2', {
        pitch: 'Bonjour, ma femme a pris une décharge électrique en voulant décoincer une tranche de pain avec un couteau dans le grille-pain.',
        bilan: 'Femme de 58 ans, électrisation domestique 230 V main droite, secousse sans perte de connaissance, petite brûlure punctiforme du pouce, pas de palpitation, ECG normal. Surveillance. Transport par VSAV vers les urgences pour surveillance cardiaque.',
        r: {
          sexe: 'Ma femme.', age: 'Elle a 58 ans.', nom_patient: 'Martine Girard.', qualite: 'Je suis son mari.', aupres: 'Oui, je suis avec elle.',
          quoi: 'Elle a mis un couteau dans le grille-pain branché, ça a fait une étincelle, elle a été secouée.', pc: 'Non, elle est restée debout.', palpitations: 'Elle dit que son cœur bat vite.',
          plaie: 'Une petite marque noire sur le pouce.', danger: 'J\'ai débranché le grille-pain.', antecedents: 'Rien de spécial.', traitement: 'Rien.',
        },
      }),
      v('lumbago-sol', 'Coincé par un lumbago, bloqué au sol', 'DOUL01', 'P3', {
        pitch: 'Bonjour, j\'ai attrapé un tour de reins en ramassant mes chaussettes, je suis bloqué par terre, je n\'arrive pas à me relever.',
        bilan: 'Homme de 61 ans, lombalgie aiguë mécanique sans traumatisme, sans signe neurologique ni trouble sphinctérien, au sol depuis 30 minutes. Relevage et antalgie. Transport sanitaire (ambulance) vers les urgences à la demande du patient.',
        r: {
          quoi: 'Je me suis penché, ça a fait crac dans le bas du dos, je suis tombé à genoux.', douleur_ou: 'Le bas du dos.', se_lever: 'Impossible, ça me bloque.',
          membre_froid: 'Non.', urines: 'Non, pas de problème pour uriner.', deja_arrive: 'Oui, il y a deux ans.',
        },
      }),
      v('verre-pied', 'Pied entaillé sur un vase cassé', 'TRAU07', 'P3', {
        pitch: 'Bonjour, j\'ai marché pieds nus sur un vase cassé, j\'ai une grosse entaille sous le pied, ça saigne.',
        bilan: 'Homme de 61 ans, plaie plantaire de 4 cm sur un éclat de verre, saignement contrôlé, pas de corps étranger visible, sensibilité conservée. Pansement compressif. Transport par VSAV vers les urgences pour exploration et suture.',
        r: {
          quoi: 'Le vase est tombé, j\'ai marché dessus en voulant ramasser.', ou_saigne: 'Sous le pied droit.', quantite: 'Pas mal, mais j\'appuie et ça se calme.', plaie: 'Une entaille de quatre centimètres.',
          objet_plante: 'Je ne crois pas qu\'il reste du verre dedans.', se_lever: 'Je ne peux pas poser le pied.',
        },
        consignes: { compression: 'J\'appuie avec un torchon propre, le pied surélevé.' },
      }),
    ],
  }),
];
