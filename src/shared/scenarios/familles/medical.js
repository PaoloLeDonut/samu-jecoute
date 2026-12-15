// Appels médicaux : respiration, fièvre, cœur, allergies, diabète, douleurs.
const { scenario, variante: v, evolution } = require('../fabrique');

module.exports = [
  scenario({
    id: 'dyspnee-agee',
    titre: 'Personne âgée qui respire mal',
    pitch: 'Ma grand-mère respire très mal, elle étouffe.',
    appelant: { nom: 'Perrin, Léa Perrin.', qualite: 'Je suis sa petite-fille.' },
    patient: { sexe: 'F', age: 'Elle a 88 ans.', nom: 'Marcelle Perrin.', naissance: 'Le 2 février 1938.', medecin: 'Le docteur Blanc.' },
    reponses: { respire: 'Oui, mais très mal.', respire_normal: 'Non, elle respire très vite.', phrases: 'Non, elle dit deux mots et elle s\'arrête.', frequence: 'Oui, très vite.' },
    variantes: [
      v('oap', 'Œdème aigu du poumon', 'RESP01', 'P1', {
        bilan: 'Femme de 88 ans, insuffisante cardiaque, détresse respiratoire, crépitants bilatéraux, orthopnée, SpO2 82 %, TA 190/100. Mise demi-assise, O2. Demande SMUR.',
        flash: 'OAP, SpO2 82 %. Demande SMUR.',
        clinique: evolution('demi_assis', 240, {
          reponse: 'Voilà, je l\'ai assise dans son lit… elle respire un peu mieux.',
          mieux: { reponses: { respire_normal: 'C\'est un peu mieux assise.' } },
          pire: { annonce: 'Elle devient toute bleue ! Elle fait des bruits de bulles !', reponses: { couleur: 'Bleue ! Les lèvres sont bleues !', conscient: 'Elle me répond à peine.' } },
        }),
        r: { bruit: 'Oui, ça gargouille.', position: 'Elle est allongée dans son lit.', cardiaque: 'Oui, elle a le cœur fatigué.', jambes: 'Oui, elles sont très gonflées.' },
      }),
      v('bpco', 'Décompensation de BPCO', 'RESP04', 'P1', {
        bilan: 'Femme de 88 ans, BPCO sous O2 2 L/min, toux grasse et dyspnée majorée depuis 3 jours, SpO2 84 % sous O2, somnolente, FR 32. Demande SMUR.',
        r: { antecedents: 'Elle a les poumons malades, elle a de l\'oxygène.', toux: 'Oui, elle crache jaune.', tabac: 'Elle a fumé toute sa vie.', bruit: 'Ça siffle.' },
      }),
      v('pneumopathie', 'Pneumopathie', 'RESP07', 'P2', {
        bilan: 'Femme de 88 ans, toux fébrile à 38,8 °C depuis 4 jours, crépitants base droite, SpO2 91 %, FR 26, TA 115/70. Orientation urgences.',
        r: { toux: 'Oui, depuis plusieurs jours.', froid: 'Elle a de la fièvre et des frissons.', phrases: 'Elle s\'essouffle mais elle parle.' },
      }),
      v('embolie', 'Embolie pulmonaire', 'RESP01', 'P1', {
        bilan: 'Femme de 88 ans, alitée depuis une fracture du poignet, dyspnée brutale, douleur thoracique, tachycardie 125, SpO2 86 %, mollet gauche douloureux. Suspicion d\'embolie pulmonaire. Demande SMUR.',
        r: { debut: 'D\'un coup, ce matin.', douleur: 'Oui, elle a mal dans la poitrine en respirant.', respiration_douleur: 'Oui.', jambes: 'Son mollet gauche est gonflé.', activite: 'Elle ne se lève plus depuis sa chute.' },
      }),
      v('angoisse', 'Anxiété', 'PSY04', 'P3', {
        bilan: 'Femme de 88 ans, sensation d\'oppression dans un contexte de deuil récent, SpO2 98 %, FR 20, auscultation normale. Rassurée, laissée sur place avec sa petite-fille, médecin traitant demain.',
        r: { phrases: 'Oui, elle parle normalement en fait.', respire_normal: 'Elle respire vite quand elle s\'inquiète.', activite: 'Son mari est décédé la semaine dernière.' },
      }),
    ],
  }),

  scenario({
    id: 'fievre-adulte',
    titre: 'Fièvre chez un adulte',
    pitch: 'Mon mari a beaucoup de fièvre, il ne va pas bien du tout.',
    appelant: { nom: 'Robin, Élodie Robin.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 52 ans.', nom: 'Stéphane Robin.', naissance: 'Le 8 avril 1974.', medecin: 'Le docteur Henry.' },
    reponses: { froid: 'Il a des frissons.', depuis: 'Depuis hier.', quoi: 'Il a 40 de fièvre.' },
    variantes: [
      v('purpura', 'Purpura fulminans', 'META03', 'P0', {
        bilan: 'Homme de 52 ans, fièvre 40 °C, purpura extensif nécrotique des membres inférieurs, TA 80/40, FC 135, marbrures. Purpura fulminans. Antibiothérapie par l\'équipe, demande SMUR.',
        flash: 'Purpura fulminans, choc. Demande SMUR.',
        r: { jambes: 'Il a des taches violettes qui grandissent sur les jambes !', couleur: 'Il est tout marbré.', oriente: 'Il est un peu à côté.' },
      }),
      v('grippe', 'Syndrome grippal', 'META03', 'P3', {
        bilan: 'Homme de 52 ans, syndrome grippal depuis 48 h, courbatures, toux sèche, constantes normales, pas de signe de gravité. Conseil, médecin traitant.',
        r: { toux: 'Un peu.', douleur: 'Il a mal partout, des courbatures.', phrases: 'Oui oui.' },
      }),
      v('pyelonephrite', 'Pyélonéphrite', 'META03', 'P2', {
        bilan: 'Homme de 52 ans, fièvre 39,5 °C, douleur lombaire droite, brûlures urinaires, TA 125/75, FC 105. Orientation urgences.',
        r: { douleur_ou: 'Dans le dos à droite.', douleur: 'Oui, dans le dos.' },
      }),
      v('covid', 'Infection respiratoire désaturante', 'RESP07', 'P2', {
        bilan: 'Homme de 52 ans, infection virale depuis 7 jours, dyspnée d\'aggravation progressive, SpO2 89 %, FR 28. Orientation urgences, O2.',
        r: { respire: 'Il est essoufflé, il respire vite.', respire_normal: 'Il s\'essouffle beaucoup.', phrases: 'Il doit s\'arrêter pour reprendre son souffle.', toux: 'Oui, sèche.', depuis: 'Ça fait une semaine, mais là ça empire.' },
      }),
      v('paludisme', 'Fièvre au retour de voyage', 'META03', 'P2', {
        bilan: 'Homme de 52 ans, retour de Côte d\'Ivoire il y a 10 jours sans prophylaxie, fièvre 39,8 °C, frissons, céphalées. Constantes stables. Suspicion de paludisme : orientation urgences.',
        r: { activite: 'Il est rentré d\'Afrique la semaine dernière.', antecedents: 'Rien, il revient de voyage.' },
      }),
    ],
  }),

  scenario({
    id: 'palpitations',
    titre: 'Cœur qui s\'emballe',
    pitch: 'J\'ai le cœur qui bat super vite, ça ne s\'arrête pas.',
    appelant: { nom: 'Mercier, Laura Mercier.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 38 ans.', nom: 'Laura Mercier.', naissance: 'Le 30 novembre 1988.', medecin: 'Le docteur Brunet.' },
    reponses: { conscient: 'Oui, c\'est moi qui vous parle.', palpitations: 'Oui, ça tape très fort.', aupres: 'C\'est moi.', sexe: 'Je suis une femme.' },
    variantes: [
      v('tachycardie', 'Tachycardie jonctionnelle', 'CARD02', 'P2', {
        bilan: 'Femme de 38 ans, tachycardie régulière à 190 depuis 1 h, début et fin brutaux habituels, bien tolérée, TA 115/70. Manœuvre vagale inefficace. Orientation urgences.',
        r: { deja_arrive: 'Oui, ça m\'arrive, mais d\'habitude ça passe vite.', debut: 'D\'un coup.', douleur: 'Non.' },
      }),
      v('fa', 'Fibrillation atriale', 'CARD02', 'P2', {
        pitch: 'Mon cœur bat n\'importe comment depuis ce matin.',
        bilan: 'Femme de 38 ans, palpitations irrégulières depuis 6 h, ECG : fibrillation atriale à 135, TA 120/80, pas de douleur. Orientation cardiologie.',
        r: { deja_arrive: 'Non, jamais.', depuis: 'Depuis ce matin.', alcool: 'J\'ai fait une soirée hier.' },
      }),
      v('panique', 'Attaque de panique', 'PSY04', 'P3', {
        bilan: 'Femme de 38 ans, crise d\'angoisse avec palpitations, paresthésies des mains, FC 105 sinusale, ECG normal. Calmée, laissée sur place.',
        consignes: { calme: 'D\'accord… j\'inspire… je souffle… ça va un peu mieux.' },
        r: { activite: 'Je venais de me disputer au téléphone.', respire_normal: 'Je respire très vite, j\'ai des fourmis dans les mains.', deja_arrive: 'Oui, quand je suis stressée.' },
      }),
      v('infarctus', 'Syndrome coronarien atypique', 'CARD01', 'P1', {
        bilan: 'Femme de 38 ans, tabagique, sous pilule, palpitations puis oppression thoracique, ECG : sus-décalage inférieur. Demande SMUR, alerte salle de coronarographie.',
        flash: 'SCA ST+ chez une femme de 38 ans. Demande SMUR.',
        r: { douleur: 'Oui, ça me serre dans la poitrine aussi.', douleur_ou: 'Au milieu de la poitrine.', sueurs: 'Oui, je transpire.', tabac: 'Oui, un paquet par jour.' },
      }),
      v('bav', 'Malaise sur trouble de conduction', 'CARD03', 'P1', {
        pitch: 'Je viens de tomber dans les pommes, et mon cœur fait n\'importe quoi.',
        bilan: 'Femme de 38 ans, syncope avec chute, FC 40, ECG : BAV de haut degré. TA 95/60. Demande SMUR.',
        r: { pc: 'Oui, je me suis réveillée par terre.', palpitations: 'J\'ai l\'impression qu\'il bat très lentement, avec des sauts.' },
      }),
    ],
  }),

  scenario({
    id: 'allergie',
    titre: 'Réaction allergique',
    pitch: 'Je fais une réaction allergique, je suis tout gonflé !',
    appelant: { nom: 'Girard, Mehdi Girard.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'H', age: 'J\'ai 29 ans.', nom: 'Mehdi Girard.', naissance: 'Le 17 mai 1997.', medecin: 'Je n\'en ai pas.' },
    reponses: { conscient: 'Oui, c\'est moi.', aupres: 'C\'est moi.', allergies: 'Je suis allergique aux crevettes.', activite: 'Je mangeais au restaurant.', sexe: 'Un homme.' },
    variantes: [
      v('urticaire', 'Urticaire', 'META04', 'P3', {
        bilan: 'Homme de 29 ans, urticaire généralisée après repas, sans atteinte muqueuse ni respiratoire, constantes normales. Antihistaminique, conseil.',
        r: { respire_normal: 'Oui, ça va.', quoi: 'J\'ai des plaques rouges partout, ça gratte.' },
      }),
      v('quincke', 'Œdème de Quincke', 'META05', 'P1', {
        bilan: 'Homme de 29 ans, œdème du visage et des lèvres, voix modifiée, dysphagie, SpO2 96 %. Adrénaline IM administrée. Demande SMUR.',
        flash: 'Œdème de Quincke avec atteinte laryngée. Demande SMUR.',
        clinique: evolution('traitement', 150, {
          reponse: 'J\'ai un stylo… je l\'ai fait dans la cuisse… ça commence à dégonfler un peu.',
          mieux: { reponses: { respire_normal: 'Ça va un peu mieux.' } },
          pire: { annonce: 'J\'arrive… plus… à respirer…', reponses: { respire: 'Très mal…', phrases: 'Non…', bruit: 'Ça siffle…' }, flash: 'Œdème laryngé, détresse respiratoire. SMUR urgent.' },
        }),
        r: { quoi: 'Mes lèvres et ma langue gonflent.', bruit: 'Ma voix est bizarre.', phrases: 'Oui, mais j\'ai du mal à avaler.' },
      }),
      v('anaphylaxie', 'Choc anaphylactique', 'META05', 'P0', {
        pitch: 'Mon ami fait une allergie, il est tombé par terre !',
        bilan: 'Homme de 29 ans, choc anaphylactique après ingestion de crustacés, TA 65/30, FC 140, bronchospasme, érythème diffus. Adrénaline IM ×2, remplissage. SMUR sur place.',
        flash: 'Choc anaphylactique. SMUR en urgence.',
        r: {
          conscient: 'Il répond à peine !', respire: 'Il siffle, très mal.', couleur: 'Il est tout rouge, plein de plaques.', aupres: 'Oui, je suis à côté de lui.', qualite: 'Je suis son ami.',
          nom_appelant: 'Sofiane Amrani.', age: 'Il a 29 ans.', activite: 'On mangeait au restaurant, il a pris un plat aux crevettes.',
          quoi: 'Il a mangé des crevettes, il a gonflé de partout, il a du mal à respirer et il est tombé par terre !',
          allergies: 'Il est allergique aux crustacés, il me l\'avait dit, il ne savait pas qu\'il y en avait dans le plat.',
          lieu: 'Au restaurant, en terrasse.', etage: 'Au rez-de-chaussée, en terrasse.', medecin: 'Je ne sais pas, moi.',
          entourage: 'Oui, le serveur et le patron sont avec moi.', froid: 'Oui, ses mains sont froides.', palpitations: 'Je ne sais pas… son cœur bat super vite, je crois.',
          dae: 'Le patron dit qu\'il y en a un à la pharmacie d\'à côté.',
        },
      }),
      v('guepe', 'Piqûre d\'hyménoptère', 'TRAU12', 'P3', {
        pitch: 'Je me suis fait piquer par une guêpe, ma main gonfle.',
        bilan: 'Homme de 29 ans, piqûre de guêpe à la main, réaction locale étendue, pas de signe général. Conseil, glace, antihistaminique.',
        r: { quoi: 'Une guêpe m\'a piqué la main, elle est toute gonflée.', allergies: 'Pas que je sache.', respire_normal: 'Oui.' },
      }),
      v('medicament', 'Allergie médicamenteuse', 'META04', 'P2', {
        bilan: 'Homme de 29 ans, éruption diffuse et prurit 2 h après la première prise d\'amoxicilline, œdème palpébral, pas d\'atteinte respiratoire. Corticoïdes, surveillance.',
        r: { quoi: 'J\'ai pris un antibiotique et je suis couvert de boutons.', traitement: 'De l\'amoxicilline, depuis ce midi.', allergies: 'Je ne savais pas.' },
      }),
    ],
  }),

  scenario({
    id: 'diabetique',
    titre: 'Diabétique qui ne va pas bien',
    pitch: 'Mon mari est diabétique et il ne va pas bien du tout.',
    appelant: { nom: 'Chevalier, Brigitte Chevalier.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 63 ans.', nom: 'Bernard Chevalier.', naissance: 'Le 1er septembre 1963.', medecin: 'Le docteur Colin.' },
    reponses: { diabete: 'Oui, depuis 20 ans.', antecedents: 'Le diabète, la tension.', traitement: 'De l\'insuline et des cachets.' },
    variantes: [
      v('hypo', 'Hypoglycémie', 'META01', 'P1', {
        bilan: 'Homme de 63 ans diabétique insulinotraité, hypoglycémie à 0,35 g/L, resucré, glycémie de contrôle 1,30 g/L, Glasgow 15. Laissé sur place, conseils.',
        clinique: evolution('resucrer', 200, {
          reponse: 'Il boit le jus… il me regarde… il revient !',
          mieux: { grave: false, reponses: { conscient: 'Oui, il va mieux.', oriente: 'Oui.' } },
          pire: { annonce: 'Il ne répond plus du tout !', reponses: { conscient: 'Non, il ne répond plus !' }, flash: 'Coma hypoglycémique. Demande SMUR.' },
        }),
        r: { sueurs: 'Oui, il est trempé.', oriente: 'Non, il ne me reconnaît pas bien.', parole: 'Il est agressif, il dit n\'importe quoi.' },
      }),
      v('acidocetose', 'Acidocétose', 'META02', 'P1', {
        bilan: 'Homme de 63 ans diabétique, polyurie, vomissements, respiration de Kussmaul, haleine cétonique, glycémie « HI », cétonémie 5,2. Glasgow 14. Demande SMUR.',
        r: { respire_normal: 'Il respire fort et profond.', evolution: 'Il vomit et il boit sans arrêt.', depuis: 'Depuis deux jours.', oriente: 'Il est fatigué, il dort tout le temps.' },
      }),
      v('hyperglycemie', 'Hyperglycémie simple', 'META02', 'P3', {
        bilan: 'Homme de 63 ans diabétique, glycémie 3,20 g/L après repas de fête, pas de cétose, asymptomatique. Conseil, correction selon protocole, médecin traitant.',
        r: { quoi: 'Son appareil affiche 3,20, ça nous inquiète.', conscient: 'Oui, il va bien sinon.' },
      }),
      v('pied', 'Plaie du pied infectée', 'META03', 'P3', {
        bilan: 'Homme de 63 ans diabétique, mal perforant plantaire infecté, fièvre 38,2 °C, pas de signe de gravité. Orientation consultation spécialisée dans la journée.',
        r: { quoi: 'Il a une plaie sous le pied qui sent mauvais.', jambes: 'Le pied est rouge et gonflé.' },
      }),
      v('ischemie-silencieuse', 'Syndrome coronarien sans douleur', 'CARD01', 'P1', {
        bilan: 'Homme de 63 ans diabétique, malaise avec sueurs et dyspnée sans douleur, ECG : sus-décalage antérieur. Demande SMUR, alerte coronarographie.',
        flash: 'SCA ST+ indolore chez un diabétique. Demande SMUR.',
        r: { sueurs: 'Oui, il est tout moite.', douleur: 'Non, il dit qu\'il n\'a pas mal.', respire_normal: 'Il s\'essouffle.', couleur: 'Il est gris.' },
      }),
    ],
  }),

  scenario({
    id: 'epistaxis',
    titre: 'Saignement de nez',
    pitch: 'Mon père saigne du nez et ça ne s\'arrête pas.',
    appelant: { nom: 'Faure, Sébastien Faure.', qualite: 'Je suis son fils.' },
    patient: { sexe: 'H', age: 'Il a 74 ans.', nom: 'Henri Faure.', naissance: 'Le 19 décembre 1951.', medecin: 'Le docteur Guerin.' },
    reponses: { ou_saigne: 'Du nez.', saigne_abondamment: 'Oui, pas mal.', depuis: 'Ça fait une demi-heure.' },
    variantes: [
      v('simple', 'Épistaxis simple', 'DOUL05', 'P3', {
        bilan: 'Homme de 74 ans, épistaxis antérieure de 30 min, arrêtée par compression, constantes normales. Conseils, ORL si récidive.',
        consignes: { compression: 'D\'accord, il pince son nez, ça s\'arrête.' },
        r: { quantite: 'Ça coule, mais pas tant que ça.', anticoagulants: 'Non.' },
      }),
      v('avk', 'Épistaxis sous anticoagulant', 'DOUL05', 'P2', {
        bilan: 'Homme de 74 ans sous AVK, épistaxis abondante depuis 1 h, INR 5,8, FC 100, TA 130/80. Méchage, orientation ORL.',
        r: { anticoagulants: 'Oui, du Previscan.', quantite: 'Beaucoup, une serviette entière.' },
      }),
      v('hta', 'Épistaxis sur poussée hypertensive', 'CARD05', 'P2', {
        bilan: 'Homme de 74 ans, épistaxis avec TA 220/110, céphalées. Compression, avis médecin régulateur, orientation.',
        r: { antecedents: 'Il a de la tension, il ne prend pas ses cachets.' },
      }),
      v('hemorragie-digestive', 'Hémorragie digestive', 'DIG03', 'P1', {
        pitch: 'Mon père crache du sang, je ne sais pas d\'où ça vient !',
        bilan: 'Homme de 74 ans, cirrhotique, hématémèse abondante (initialement prise pour une épistaxis), TA 85/50, FC 125. Demande SMUR.',
        flash: 'Hématémèse abondante, choc. Demande SMUR.',
        r: { ou_saigne: 'Il vomit du sang, ce n\'est pas que le nez !', vomit_sang: 'Oui, beaucoup.', alcool: 'Il boit beaucoup.', couleur: 'Il est très pâle.' },
      }),
      v('plaie-cuir-chevelu', 'Plaie du cuir chevelu', 'TRAU07', 'P3', {
        pitch: 'Mon père s\'est cogné la tête, ça saigne beaucoup.',
        bilan: 'Homme de 74 ans, plaie du cuir chevelu de 3 cm sur choc contre un placard, pas de perte de connaissance, pas d\'anticoagulant. Pansement compressif, suture en maison médicale.',
        r: { ou_saigne: 'À la tête, sur le haut du crâne.', tete: 'Oui, contre le placard de la cuisine.', pc: 'Non.' },
      }),
    ],
  }),

  scenario({
    id: 'mal-au-dos',
    titre: 'Mal de dos',
    pitch: 'J\'ai tellement mal au dos que je ne peux plus bouger.',
    appelant: { nom: 'Roussel, Philippe Roussel.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'H', age: 'J\'ai 58 ans.', nom: 'Philippe Roussel.', naissance: 'Le 25 mars 1968.', medecin: 'Le docteur Morel.' },
    reponses: { conscient: 'Oui, c\'est moi.', aupres: 'C\'est moi.', douleur: 'Oui, au dos.', douleur_ou: 'Dans le bas du dos.', sexe: 'Un homme.' },
    variantes: [
      v('lumbago', 'Lumbago', 'DOUL01', 'P3', {
        bilan: 'Homme de 58 ans, lombalgie aiguë après port de charge, sans déficit ni trouble sphinctérien. Conseil, antalgiques, médecin de garde.',
        r: { activite: 'J\'ai soulevé un sac de ciment.', irradiation: 'Non.', intensite: '7 sur 10.' },
      }),
      v('colique-nephretique', 'Colique néphrétique', 'DIG04', 'P2', {
        bilan: 'Homme de 58 ans, douleur lombaire gauche brutale irradiant vers l\'aine, agitation, hématurie, apyrétique. Antalgie, orientation urologie.',
        r: { douleur_ou: 'Dans le dos à gauche, ça va vers l\'aine.', position: 'Je ne tiens pas en place.', intensite: '10 sur 10 !' },
      }),
      v('dissection', 'Dissection aortique', 'CARD07', 'P0', {
        bilan: 'Homme de 58 ans hypertendu, douleur dorsale déchirante brutale, asymétrie tensionnelle (170/90 à droite, 120/70 à gauche). Suspicion de dissection aortique. SMUR, chirurgie cardiaque.',
        flash: 'Suspicion de dissection aortique. Demande SMUR.',
        r: { debut: 'D\'un coup, comme un coup de couteau.', douleur_type: 'Comme si on me déchirait.', douleur_ou: 'Entre les omoplates, et ça descend.', antecedents: 'J\'ai de la tension.', sueurs: 'Oui, je transpire.' },
      }),
      v('queue-de-cheval', 'Lombosciatique déficitaire', 'DOUL01', 'P2', {
        bilan: 'Homme de 58 ans, sciatique droite, faiblesse du pied, anesthésie en selle, rétention d\'urines. Suspicion de syndrome de la queue de cheval : orientation neurochirurgie urgente.',
        r: { irradiation: 'Oui, dans la jambe droite.', jambes: 'Je n\'arrive plus à lever le pied droit.', quoi: 'J\'ai mal au dos, et je n\'arrive plus à uriner.' },
      }),
      v('tassement', 'Fracture vertébrale', 'TRAU06', 'P2', {
        bilan: 'Homme de 58 ans sous corticoïdes au long cours, douleur dorsale brutale en se baissant, sans déficit. Suspicion de tassement vertébral, transport en position allongée.',
        r: { traitement: 'De la cortisone, depuis des années.', activite: 'Je me suis baissé pour ramasser un truc.' },
      }),
    ],
  }),

  scenario({
    id: 'jambe-gonflee',
    titre: 'Jambe gonflée',
    pitch: 'Ma jambe est gonflée et j\'ai très mal.',
    appelant: { nom: 'Petit, Sandrine Petit.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 47 ans.', nom: 'Sandrine Petit.', naissance: 'Le 6 juin 1979.', medecin: 'Le docteur Renard.' },
    reponses: { conscient: 'Oui, c\'est moi.', aupres: 'C\'est moi.', jambes: 'Oui, la gauche.', douleur: 'Oui.', douleur_ou: 'Au mollet gauche.', sexe: 'Une femme.' },
    variantes: [
      v('phlebite', 'Phlébite', 'CARD06', 'P2', {
        bilan: 'Femme de 47 ans, retour de vol long-courrier, mollet gauche douloureux et œdématié, pas de dyspnée. Suspicion de thrombose veineuse : écho-doppler dans la journée.',
        r: { activite: 'Je suis rentrée d\'un voyage en avion il y a trois jours.', respire_normal: 'Oui.' },
      }),
      v('embolie', 'Embolie pulmonaire', 'RESP01', 'P1', {
        bilan: 'Femme de 47 ans, phlébite non traitée, dyspnée brutale, douleur thoracique, FC 130, SpO2 87 %, TA 95/60. Demande SMUR.',
        flash: 'Suspicion d\'embolie pulmonaire grave. Demande SMUR.',
        r: { respire_normal: 'Et là, d\'un coup, j\'ai du mal à respirer !', respiration_douleur: 'Oui, ça fait mal quand j\'inspire.', phrases: 'Difficile…' },
      }),
      v('ischemie', 'Ischémie aiguë de membre', 'CARD07', 'P1', {
        pitch: 'Ma jambe est toute froide et blanche, j\'ai très mal !',
        bilan: 'Femme de 47 ans en FA non traitée, ischémie aiguë du membre inférieur gauche : membre froid, pâle, pouls absents, paresthésies. Orientation chirurgie vasculaire urgente.',
        r: { jambes: 'Elle est blanche et glacée.', froid: 'Ma jambe est gelée.', debut: 'D\'un coup.', palpitations: 'J\'ai le cœur qui bat irrégulièrement parfois.' },
      }),
      v('erysipele', 'Érysipèle', 'META03', 'P3', {
        bilan: 'Femme de 47 ans, placard inflammatoire de la jambe gauche, fièvre 38,5 °C, porte d\'entrée (intertrigo). Pas de signe de gravité. Médecin de garde.',
        r: { jambes: 'Elle est rouge, chaude, gonflée.', froid: 'J\'ai de la fièvre.' },
      }),
      v('kyste', 'Rupture de kyste poplité', 'DOUL02', 'P3', {
        bilan: 'Femme de 47 ans, gonarthrose, douleur brutale du mollet après effort, kyste poplité connu. Doppler à programmer, conseils.',
        r: { antecedents: 'J\'ai de l\'arthrose au genou, un kyste derrière.', debut: 'D\'un coup en montant l\'escalier.' },
      }),
    ],
  }),
];
