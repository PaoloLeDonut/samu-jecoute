// Pédiatrie et obstétrique.
const { scenario, variante: v, evolution } = require('../fabrique');

const ENFANT = { tabac: 'Non, c\'est un enfant.', alcool: 'Non !', diabete: 'Non.', operation: 'Non.' };

module.exports = [
  scenario({
    id: 'bebe-fievre',
    titre: 'Fièvre du nourrisson',
    pitch: 'Mon bébé a beaucoup de fièvre, je suis inquiète.',
    appelant: { nom: 'Michel, Camille Michel.', qualite: 'Je suis sa maman.' },
    patient: { sexe: 'H', age: 'Il a 9 mois.', nom: 'Noah Michel.', naissance: 'Le 10 mars 2026.', medecin: 'Le docteur Roche, le pédiatre.' },
    reponses: { ...ENFANT, quoi: 'Il a 39,5 de fièvre.', conscient: 'Oui, il pleure.', depuis: 'Depuis cette nuit.', enceinte: 'C\'est un bébé !' },
    variantes: [
      v('simple', 'Fièvre bien tolérée', 'PED01', 'P3', {
        bilan: 'Nourrisson de 9 mois, fièvre 39,5 °C depuis 12 h, rhinite, boit bien, tonique, pas de signe de gravité. Conseils, médecin dans les 24 h.',
        r: { evolution: 'Il joue quand le Doliprane fait effet.', couleur: 'Normal, un peu rouge.' },
      }),
      v('purpura', 'Purpura fébrile', 'PED01', 'P0', {
        bilan: 'Nourrisson de 9 mois, fièvre 40 °C, purpura extensif ne s\'effaçant pas, geignard, TRC 4 s. Purpura fulminans : antibiothérapie, demande SMUR pédiatrique.',
        flash: 'Purpura fulminans chez un nourrisson. SMUR pédiatrique.',
        r: { jambes: 'Il a des petites taches violettes, elles ne partent pas quand j\'appuie !', couleur: 'Il est pâle et marbré.', conscient: 'Il est tout mou, il geint.' },
      }),
      v('bronchiolite', 'Bronchiolite', 'RESP06', 'P2', {
        bilan: 'Nourrisson de 9 mois, bronchiolite, tirage modéré, FR 55, SpO2 93 %, prises alimentaires diminuées de moitié. Orientation urgences pédiatriques.',
        r: { respire: 'Il respire vite, on voit son ventre qui se creuse.', respire_normal: 'Il respire vite, on voit ses côtes.', toux: 'Oui, beaucoup.', bruit: 'Ça siffle un peu.', evolution: 'Il boit moins de la moitié de ses biberons.' },
      }),
      v('deshydratation', 'Gastro-entérite avec déshydratation', 'PED04', 'P2', {
        bilan: 'Nourrisson de 9 mois, gastro-entérite, 10 selles liquides, vomissements, perte de poids estimée 7 %, yeux creux, somnolent. Orientation urgences pédiatriques.',
        r: { evolution: 'Il vomit tout, il a la diarrhée, il n\'a pas mouillé sa couche depuis ce matin.', conscient: 'Il dort beaucoup.' },
      }),
      v('convulsion', 'Convulsion fébrile', 'PED02', 'P1', {
        bilan: 'Nourrisson de 9 mois, convulsion fébrile généralisée de 3 min, résolutive, phase post-critique, fièvre 39,8 °C. Orientation urgences pédiatriques.',
        r: { convulsions: 'Il a tremblé de partout, les yeux révulsés !', conscient: 'Il est tout mou maintenant.', deja_arrive: 'Jamais !' },
      }),
    ],
  }),

  scenario({
    id: 'enfant-convulse',
    titre: 'Enfant qui convulse',
    pitch: 'Ma fille convulse, elle ne répond plus !',
    appelant: { nom: 'Leroy, Mathieu Leroy.', qualite: 'Je suis son père.' },
    patient: { sexe: 'F', age: 'Elle a 3 ans.', nom: 'Jade Leroy.', naissance: 'Le 4 mai 2023.', medecin: 'Le docteur Simon.' },
    reponses: { ...ENFANT, convulsions: 'Oui, elle tremble de partout !', conscient: 'Non, elle ne répond pas !', enceinte: 'Elle a 3 ans !' },
    variantes: [
      v('febrile-simple', 'Convulsion fébrile simple', 'PED02', 'P2', {
        bilan: 'Enfant de 3 ans, convulsion fébrile généralisée de 2 min, fièvre 39,6 °C (otite), réveil complet, examen normal. Orientation urgences pédiatriques pour surveillance.',
        clinique: evolution('pls', 180, {
          reponse: 'Elle est sur le côté… ça s\'arrête… elle respire.',
          mieux: { grave: false, reponses: { convulsions: 'C\'est fini.', conscient: 'Elle se réveille, elle pleure.' } },
          pire: { annonce: 'Ça ne s\'arrête pas !', reponses: { convulsions: 'Elle tremble toujours !' }, flash: 'Convulsion prolongée chez une enfant de 3 ans. SMUR pédiatrique.' },
        }),
        r: { froid: 'Elle est brûlante.' },
      }),
      v('prolongee', 'Convulsion prolongée', 'PED02', 'P0', {
        bilan: 'Enfant de 3 ans, convulsion fébrile de plus de 10 min, cyanose, midazolam buccal. SMUR pédiatrique sur place.',
        flash: 'État de mal convulsif chez une enfant. SMUR pédiatrique.',
        r: { depuis: 'Ça fait 10 minutes que ça dure !', couleur: 'Ses lèvres sont bleues !' },
      }),
      v('epilepsie', 'Crise chez une enfant épileptique', 'NEUR02', 'P2', {
        bilan: 'Enfant de 3 ans épileptique connue, crise typique de 4 min, Buccolam administré par le père, réveil progressif. Laissée sur place, neuropédiatre.',
        r: { antecedents: 'Elle est épileptique, elle a un traitement.', traitement: 'Du Buccolam en cas de crise.', deja_arrive: 'Oui.' },
      }),
      v('meningite', 'Convulsion et méningite', 'PED01', 'P1', {
        bilan: 'Enfant de 3 ans, convulsion fébrile, somnolence persistante, raideur de nuque, fièvre 40 °C. Suspicion de méningite : SMUR pédiatrique.',
        r: { nuque: 'Elle crie quand je lui relève la tête.', evolution: 'Elle ne se réveille pas vraiment.' },
      }),
      v('intoxication', 'Intoxication médicamenteuse', 'TOX03', 'P1', {
        bilan: 'Enfant de 3 ans, convulsion après ingestion probable de comprimés de tramadol de la grand-mère. Somnolente, myosis. Centre antipoison contacté, SMUR pédiatrique.',
        r: { quoi: 'J\'ai trouvé la boîte de médicaments de mamie ouverte par terre.', froid: 'Non, elle n\'a pas de fièvre.' },
      }),
    ],
  }),

  scenario({
    id: 'enfant-avale',
    titre: 'Enfant qui a avalé quelque chose',
    pitch: 'Mon fils a avalé quelque chose !',
    appelant: { nom: 'Marchand, Julie Marchand.', qualite: 'Je suis sa maman.' },
    patient: { sexe: 'H', age: 'Il a 2 ans.', nom: 'Lucas Marchand.', naissance: 'Le 15 janvier 2024.', medecin: 'Le docteur Lemoine.' },
    reponses: { ...ENFANT, conscient: 'Oui, il pleure.', enceinte: 'Il a 2 ans !' },
    variantes: [
      v('pile-bouton', 'Ingestion de pile bouton', 'TOX03', 'P1', {
        bilan: 'Enfant de 2 ans, ingestion de pile bouton lithium il y a 30 min, asymptomatique. Miel donné. Orientation urgences pédiatriques pour radio et endoscopie urgente.',
        r: { quoi: 'Il a avalé une pile de la télécommande, une petite ronde.' },
      }),
      v('medicaments', 'Ingestion de médicaments', 'TOX03', 'P1', {
        bilan: 'Enfant de 2 ans, ingestion de 4 comprimés de bêtabloquant, somnolence, FC 70. Centre antipoison, transport médicalisé.',
        r: { quoi: 'Il a mangé les cachets de son grand-père, pour le cœur.', conscient: 'Il est un peu endormi.' },
      }),
      v('produit-menager', 'Ingestion de produit ménager', 'TOX03', 'P2', {
        bilan: 'Enfant de 2 ans, ingestion d\'une gorgée de liquide vaisselle, toux transitoire, asymptomatique. Avis centre antipoison : surveillance à domicile.',
        consignes: { jeun: 'D\'accord, je ne lui donne rien.' },
        r: { quoi: 'Il a bu du liquide vaisselle.' },
      }),
      v('etouffement', 'Corps étranger, étouffement', 'RESP05', 'P0', {
        pitch: 'Mon fils s\'étouffe, il a avalé un bonbon !',
        bilan: 'Enfant de 2 ans, inhalation de corps étranger (bonbon), désobstrué par manœuvre de Heimlich par la mère. Toux résiduelle, SpO2 97 %. Surveillance hospitalière.',
        clinique: evolution('desobstruction', 60, {
          reponse: 'Je tape… je tape… il l\'a craché ! Il pleure !',
          mieux: { grave: false, reponses: { respire: 'Oui, il pleure, il respire.', conscient: 'Oui, il hurle !' } },
          pire: { annonce: 'Il ne bouge plus ! Il est tout bleu !', reponses: { conscient: 'Non !', respire: 'Non !' }, flash: 'Enfant de 2 ans en arrêt respiratoire sur corps étranger. SMUR.' },
        }),
        r: { respire: 'Non ! Il n\'arrive plus à respirer !', conscient: 'Oui, mais il devient bleu !', couleur: 'Il devient tout bleu !' },
      }),
      v('piece', 'Pièce de monnaie avalée', 'DIV01', 'P3', {
        bilan: 'Enfant de 2 ans, ingestion d\'une pièce de 10 centimes, asymptomatique, mange et boit normalement. Conseil : radiographie en différé.',
        r: { quoi: 'Il a avalé une pièce de monnaie.', respire_normal: 'Oui, ça va, il joue.' },
      }),
    ],
  }),

  scenario({
    id: 'enfant-tombe',
    titre: 'Chute d\'un enfant',
    pitch: 'Mon fils est tombé, il s\'est fait mal !',
    appelant: { nom: 'Dupont, Aurélie Dupont.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'H', age: 'Il a 6 ans.', nom: 'Hugo Dupont.', naissance: 'Le 22 août 2020.', medecin: 'Le docteur Perez.' },
    reponses: { ...ENFANT, chute: 'Oui.', enceinte: 'Il a 6 ans !' },
    variantes: [
      v('fenetre', 'Défenestration', 'TRAU02', 'P0', {
        pitch: 'Mon fils est tombé par la fenêtre !',
        bilan: 'Enfant de 6 ans, chute du 2e étage (6 m), Glasgow 11, déformation de cuisse, abdomen sensible. Polytraumatisé : SMUR pédiatrique, trauma center.',
        flash: 'Défenestration d\'un enfant, Glasgow 11. SMUR.',
        r: { hauteur: 'Du deuxième étage !', conscient: 'Il gémit, il ne parle pas.', deformation: 'Sa cuisse est tordue.' },
      }),
      v('trampoline', 'Fracture de l\'avant-bras', 'TRAU05', 'P2', {
        bilan: 'Enfant de 6 ans, chute de trampoline, déformation de l\'avant-bras droit, pouls radial présent, EVA 6. Immobilisation, orientation urgences pédiatriques.',
        r: { hauteur: 'Du trampoline.', deformation: 'Son bras fait une bosse bizarre.', douleur: 'Oui, au bras.' },
      }),
      v('tc', 'Traumatisme crânien', 'TRAU04', 'P1', {
        bilan: 'Enfant de 6 ans, chute de vélo sans casque, perte de connaissance brève, vomissements ×3, somnolence. Glasgow 13. Orientation scanner, urgences pédiatriques.',
        r: { tete: 'Oui, il n\'avait pas son casque.', pc: 'Oui, quelques secondes.', evolution: 'Il a vomi trois fois et il veut dormir.' },
      }),
      v('table-a-langer', 'Chute d\'un nourrisson', 'TRAU04', 'P2', {
        pitch: 'Mon bébé est tombé de la table à langer !',
        bilan: 'Nourrisson de 4 mois, chute de 1 m de la table à langer, bosse pariétale, pleurs immédiats, tonique, boit. Orientation urgences pédiatriques pour surveillance.',
        r: { age: 'Il a 4 mois.', tete: 'Oui, il a une bosse sur le côté.', pc: 'Non, il a pleuré tout de suite.' },
      }),
      v('arcade', 'Plaie de l\'arcade', 'TRAU07', 'P3', {
        bilan: 'Enfant de 6 ans, plaie de l\'arcade sourcilière de 1 cm sur coin de table, pas de perte de connaissance. Orientation maison médicale pour suture.',
        r: { tete: 'Il s\'est cogné contre la table.', ou_saigne: 'Au-dessus de l\'œil.', quantite: 'Ça a beaucoup saigné mais là ça va.' },
      }),
    ],
  }),

  scenario({
    id: 'nourrisson-pleure',
    titre: 'Nourrisson qui pleure',
    pitch: 'Mon bébé pleure sans arrêt depuis des heures.',
    appelant: { nom: 'Gauthier, Sarah Gauthier.', qualite: 'Je suis sa maman.' },
    patient: { sexe: 'F', age: 'Elle a 2 mois.', nom: 'Lina Gauthier.', naissance: 'Le 1er octobre 2026.', medecin: 'Le docteur Robert.' },
    reponses: { ...ENFANT, conscient: 'Oui, elle hurle.', enceinte: 'C\'est un bébé !' },
    variantes: [
      v('coliques', 'Coliques du nourrisson', 'PED03', 'P3', {
        bilan: 'Nourrisson de 2 mois, pleurs vespéraux, bon état général, apyrétique, prise de poids correcte. Conseils, réassurance, pédiatre.',
        r: { evolution: 'Elle se calme quand je la porte.' },
      }),
      v('invagination', 'Invagination intestinale', 'PED04', 'P2', {
        pitch: 'Mon bébé fait des crises de pleurs terribles et elle vomit.',
        bilan: 'Nourrisson de 7 mois, accès de pleurs paroxystiques avec pâleur, vomissements, selles glairo-sanglantes. Suspicion d\'invagination : urgences pédiatriques.',
        r: { age: 'Elle a 7 mois.', evolution: 'Elle a des crises, devient toute pâle, puis se calme, puis ça recommence.', ventre: 'Oui, elle se tortille.' },
      }),
      v('secoue', 'Suspicion de bébé secoué', 'PED03', 'P1', {
        bilan: 'Nourrisson de 2 mois, malaise avec hypotonie et vomissements, ecchymoses des bras, récit fluctuant. Glasgow pédiatrique 12. SMUR pédiatrique, signalement.',
        r: { conscient: 'Elle ne pleure plus, elle est toute molle…', quoi: 'Elle pleurait, et maintenant elle est molle, je ne sais pas…' },
      }),
      v('hernie', 'Hernie inguinale étranglée', 'PED04', 'P2', {
        bilan: 'Nourrisson de 2 mois, tuméfaction inguinale droite dure et douloureuse, irréductible, vomissements. Orientation chirurgie pédiatrique.',
        r: { quoi: 'Elle a une boule dure à l\'aine.', ventre: 'Elle a une boule en bas du ventre.' },
      }),
      v('otite', 'Otite fébrile', 'PED01', 'P3', {
        bilan: 'Nourrisson de 5 mois, pleurs avec fièvre 38,8 °C, rhinite, se touche l\'oreille, bon état général. Médecin de garde dans la journée.',
        r: { age: 'Elle a 5 mois.', froid: 'Elle a 38,8.', evolution: 'Elle se tient l\'oreille.' },
      }),
    ],
  }),

  scenario({
    id: 'enfant-respire-mal',
    titre: 'Enfant qui respire mal',
    pitch: 'Ma fille a du mal à respirer !',
    appelant: { nom: 'Morel, Karim Morel.', qualite: 'Je suis son papa.' },
    patient: { sexe: 'F', age: 'Elle a 7 ans.', nom: 'Inès Morel.', naissance: 'Le 3 mars 2019.', medecin: 'Le docteur Fournier.' },
    reponses: { ...ENFANT, respire_normal: 'Non, elle respire mal.', enceinte: 'Elle a 7 ans !' },
    variantes: [
      v('asthme', 'Crise d\'asthme', 'RESP03', 'P1', {
        bilan: 'Enfant de 7 ans asthmatique, crise sévère, parle par mots, tirage, SpO2 90 %. Ventoline ×3 sans effet, aérosols. Demande SMUR pédiatrique.',
        clinique: evolution('traitement', 200, {
          reponse: 'Je lui donne la Ventoline… quatre bouffées… elle respire un peu mieux.',
          mieux: { reponses: { phrases: 'Elle arrive à faire une phrase.', bruit: 'Ça siffle moins.' } },
          pire: { annonce: 'Elle n\'arrive plus à parler du tout !', reponses: { phrases: 'Non, plus du tout.', couleur: 'Elle devient bleue autour de la bouche.' }, flash: 'Asthme aigu grave chez une enfant. SMUR.' },
        }),
        r: { respire: 'Très mal, ça siffle, elle n\'arrive plus à parler.', antecedents: 'Elle est asthmatique.', traitement: 'De la Ventoline.', bruit: 'Ça siffle très fort.', phrases: 'Elle dit un mot à la fois.' },
      }),
      v('laryngite', 'Laryngite', 'RESP02', 'P2', {
        bilan: 'Enfant de 7 ans, toux rauque aboyante nocturne, stridor au repos, SpO2 96 %. Corticoïdes, urgences pédiatriques.',
        r: { toux: 'Une toux bizarre, comme un chien qui aboie.', bruit: 'Elle fait un bruit en inspirant.' },
      }),
      v('epiglottite', 'Épiglottite', 'RESP01', 'P0', {
        bilan: 'Enfant de 7 ans non vaccinée, fièvre 40 °C, hypersalivation, position assise penchée en avant, voix étouffée. Ne pas allonger. SMUR pédiatrique, ORL.',
        flash: 'Suspicion d\'épiglottite. SMUR pédiatrique, ne pas allonger.',
        r: { position: 'Elle reste assise penchée en avant, elle bave.', froid: 'Elle a 40 de fièvre.', parole: 'Sa voix est toute étouffée.' },
      }),
      v('arachide', 'Anaphylaxie à l\'arachide', 'META05', 'P0', {
        bilan: 'Enfant de 7 ans allergique à l\'arachide, ingestion accidentelle, œdème des lèvres, sibilants, urticaire, TA 75/40. Adrénaline IM par le père. SMUR.',
        flash: 'Anaphylaxie chez une enfant. SMUR.',
        consignes: { traitement: 'J\'ai son stylo d\'adrénaline… je le plante dans la cuisse… voilà !' },
        r: { allergies: 'Elle est allergique aux cacahuètes !', quoi: 'Elle a mangé un gâteau à un anniversaire et elle gonfle.', couleur: 'Elle a des plaques rouges partout.' },
      }),
      v('corps-etranger', 'Inhalation de corps étranger', 'RESP05', 'P1', {
        bilan: 'Enfant de 7 ans, syndrome de pénétration en mangeant des cacahuètes, toux persistante, sibilant unilatéral, SpO2 95 %. Orientation pour bronchoscopie.',
        r: { quoi: 'Elle mangeait des cacahuètes, elle s\'est étouffée et elle tousse depuis.', toux: 'Oui, elle n\'arrête pas.' },
      }),
    ],
  }),

  scenario({
    id: 'nourrisson-malaise',
    titre: 'Malaise du nourrisson',
    pitch: 'Mon bébé est devenu tout mou et tout bleu !',
    appelant: { nom: 'Rousseau, Manon Rousseau.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'H', age: 'Il a 3 mois.', nom: 'Gabriel Rousseau.', naissance: 'Le 5 septembre 2026.', medecin: 'Le docteur Noël.' },
    reponses: { ...ENFANT, enceinte: 'C\'est un bébé !' },
    variantes: [
      v('malaise-resolu', 'Malaise grave du nourrisson résolutif', 'PED04', 'P1', {
        bilan: 'Nourrisson de 3 mois, épisode de cyanose et hypotonie de 30 s pendant le biberon, résolutif spontanément. Examen normal. Hospitalisation pour surveillance.',
        r: { conscient: 'Là il a repris, il me regarde.', couleur: 'Il est redevenu rose.' },
      }),
      v('mort-inattendue', 'Mort inattendue du nourrisson', 'ACR03', 'P0', {
        bilan: 'Nourrisson de 3 mois retrouvé en arrêt cardio-respiratoire dans son lit, en décubitus ventral. RCP en cours. SMUR pédiatrique sur place.',
        flash: 'ACR nourrisson. SMUR pédiatrique en urgence.',
        consignes: { rcp: 'Avec deux doigts… d\'accord… un, deux, trois…' },
        r: { conscient: 'Non ! Il ne bouge pas du tout !', respire: 'Non, je crois pas !', couleur: 'Il est tout gris !', position: 'Je l\'ai trouvé sur le ventre dans son lit.' },
      }),
      v('rgo', 'Régurgitation, fausse route', 'PED04', 'P2', {
        bilan: 'Nourrisson de 3 mois, épisode de fausse route lors d\'une régurgitation, toux, cyanose brève. Tonique, rose. Consultation pédiatrique.',
        r: { conscient: 'Oui, il pleure.', quoi: 'Il a vomi son lait et il s\'est étouffé.' },
      }),
      v('hypothermie', 'Hypothermie du nourrisson', 'PED04', 'P2', {
        bilan: 'Nourrisson de 3 mois, logement non chauffé, température 35 °C, hypotonie, mauvaise prise alimentaire. Réchauffement, urgences pédiatriques.',
        r: { froid: 'Il est tout froid.', conscient: 'Il dort, il est mou.' },
      }),
      v('bronchiolite-apnee', 'Bronchiolite avec apnées', 'RESP06', 'P1', {
        bilan: 'Nourrisson de 3 mois, bronchiolite, apnées avec cyanose, SpO2 88 %, tirage. SMUR pédiatrique.',
        r: { toux: 'Il tousse depuis deux jours.', respire: 'Il s\'arrête de respirer par moments !' },
      }),
    ],
  }),

  scenario({
    id: 'accouchement',
    titre: 'Accouchement',
    pitch: 'Ma femme va accoucher, elle a des contractions !',
    appelant: { nom: 'Bertrand, Nicolas Bertrand.', qualite: 'Je suis son mari.' },
    patient: { sexe: 'F', age: 'Elle a 31 ans.', nom: 'Émilie Bertrand.', naissance: 'Le 12 juin 1995.', medecin: 'Le docteur Aubert, sa gynéco.' },
    reponses: { enceinte: 'Oui, de 39 semaines.', douleur: 'Oui, des contractions.', ventre: 'Oui, des contractions.', antecedents: 'C\'est son deuxième.' },
    variantes: [
      v('imminent', 'Accouchement imminent', 'OBS01', 'P0', {
        bilan: 'Femme de 31 ans, 2e pare, 39 SA, contractions toutes les 2 min, envie de pousser, poche rompue, tête visible. SMUR + sage-femme. Maternité prévenue.',
        flash: 'Accouchement imminent. Demande SMUR.',
        r: { quoi: 'Elle dit qu\'elle a envie de pousser !', evolution: 'Les contractions sont toutes les deux minutes.' },
      }),
      v('debut', 'Début de travail', 'OBS02', 'P2', {
        bilan: 'Femme de 31 ans, 1re pare, 39 SA, contractions toutes les 10 min depuis 2 h, poche intacte. Transport en maternité par ses propres moyens possible.',
        r: { antecedents: 'C\'est son premier.', evolution: 'Toutes les 10 minutes.' },
      }),
      v('procidence', 'Procidence du cordon', 'OBS01', 'P0', {
        bilan: 'Femme de 31 ans, 38 SA, rupture de la poche, procidence du cordon. Position genu-pectorale, refoulement. SMUR, maternité alertée pour césarienne en urgence.',
        flash: 'Procidence du cordon. SMUR.',
        r: { quoi: 'Elle a perdu les eaux et il y a quelque chose qui sort, comme un tuyau !' },
      }),
      v('ne', 'Naissance à domicile', 'OBS01', 'P1', {
        pitch: 'Ma femme vient d\'accoucher à la maison !',
        bilan: 'Accouchement inopiné à domicile, nouveau-né à terme, Apgar 9, séché et réchauffé, cordon non clampé. Mère sans saignement anormal. Transport en maternité.',
        r: { quoi: 'Le bébé est sorti tout seul, dans la salle de bain !', saigne_abondamment: 'Non, ça va.' },
      }),
      v('premature', 'Menace d\'accouchement prématuré', 'OBS02', 'P1', {
        bilan: 'Femme de 31 ans, 30 SA, contractions régulières toutes les 5 min, col modifié. Transport médicalisé vers maternité de niveau 3.',
        r: { enceinte: 'De 30 semaines seulement !' },
      }),
    ],
  }),

  scenario({
    id: 'enceinte-saigne',
    titre: 'Saignement pendant la grossesse',
    pitch: 'Je suis enceinte et je saigne.',
    appelant: { nom: 'Lefèvre, Amandine Lefèvre.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 28 ans.', nom: 'Amandine Lefèvre.', naissance: 'Le 7 février 1998.', medecin: 'La sage-femme, madame Vincent.' },
    reponses: { conscient: 'Oui, c\'est moi.', aupres: 'C\'est moi.', ou_saigne: 'En bas, des pertes de sang.', sexe: 'Une femme.' },
    variantes: [
      v('fausse-couche', 'Fausse couche', 'OBS04', 'P2', {
        bilan: 'Femme de 28 ans, grossesse de 9 SA, métrorragies et douleurs pelviennes, constantes stables. Orientation urgences gynécologiques.',
        r: { enceinte: 'Oui, de deux mois.', quantite: 'Comme des règles abondantes.' },
      }),
      v('geu', 'Grossesse extra-utérine', 'OBS04', 'P1', {
        bilan: 'Femme de 28 ans, aménorrhée de 6 semaines, douleur pelvienne latéralisée intense, malaise, TA 85/50, FC 120. Suspicion de GEU rompue : SMUR, bloc gynécologique.',
        flash: 'Suspicion de GEU rompue, choc. Demande SMUR.',
        r: { enceinte: 'Je crois, j\'ai du retard.', douleur: 'Oui ! J\'ai très mal à droite, en bas.', couleur: 'Je suis toute blanche.', pc: 'J\'ai failli tomber dans les pommes.' },
      }),
      v('praevia', 'Placenta praevia', 'OBS04', 'P1', {
        bilan: 'Femme de 28 ans, 33 SA, placenta praevia connu, métrorragies de sang rouge indolores abondantes. Transport médicalisé vers maternité de niveau 3.',
        r: { enceinte: 'De 33 semaines. Ils m\'avaient dit que mon placenta était bas.', quantite: 'Beaucoup, du sang rouge.' },
      }),
      v('hrp', 'Hématome rétroplacentaire', 'OBS04', 'P0', {
        bilan: 'Femme de 28 ans, 35 SA, prééclampsie, douleur abdominale brutale, utérus de bois, métrorragies noirâtres, TA 160/100. SMUR, césarienne en urgence.',
        flash: 'Suspicion d\'HRP. SMUR, maternité alertée.',
        r: { enceinte: 'De 35 semaines.', douleur: 'Mon ventre est tout dur, j\'ai horriblement mal.', quantite: 'Du sang foncé.' },
      }),
      v('minime', 'Saignement minime', 'OBS04', 'P3', {
        bilan: 'Femme de 28 ans, 14 SA, spotting après rapport, sans douleur. Conseil : consultation gynécologique dans la journée.',
        r: { enceinte: 'De trois mois et demi.', quantite: 'Quelques gouttes.', douleur: 'Non.' },
      }),
    ],
  }),

  scenario({
    id: 'enceinte-malaise',
    titre: 'Femme enceinte qui ne va pas bien',
    pitch: 'Ma femme est enceinte et elle ne va pas bien.',
    appelant: { nom: 'Vincent, Thomas Vincent.', qualite: 'Je suis son mari.' },
    patient: { sexe: 'F', age: 'Elle a 35 ans.', nom: 'Marion Vincent.', naissance: 'Le 18 juillet 1991.', medecin: 'Le docteur Lucas.' },
    reponses: { enceinte: 'Oui, de 34 semaines.' },
    variantes: [
      v('preeclampsie', 'Prééclampsie', 'OBS06', 'P1', {
        bilan: 'Femme de 35 ans, 34 SA, céphalées, phosphènes, barre épigastrique, TA 175/110, œdèmes. Prééclampsie sévère : transport médicalisé maternité niveau 3.',
        r: { quoi: 'Elle a mal à la tête et elle voit des étoiles.', douleur_ou: 'À la tête et au creux de l\'estomac.', jambes: 'Elle est toute gonflée.' },
      }),
      v('eclampsie', 'Éclampsie', 'OBS06', 'P0', {
        bilan: 'Femme de 35 ans, 34 SA, crise convulsive généralisée, TA 190/120. SMUR, sulfate de magnésium, maternité niveau 3.',
        flash: 'Éclampsie. SMUR.',
        r: { convulsions: 'Oui, elle a convulsé !', conscient: 'Elle ne répond pas bien.' },
      }),
      v('poche', 'Rupture de la poche des eaux', 'OBS03', 'P2', {
        bilan: 'Femme de 35 ans, 34 SA, rupture prématurée des membranes, liquide clair, pas de contraction. Transport allongée vers la maternité.',
        r: { quoi: 'Elle a perdu les eaux.', douleur: 'Non.' },
      }),
      v('mouvements', 'Diminution des mouvements actifs fœtaux', 'OBS06', 'P2', {
        bilan: 'Femme de 35 ans, 34 SA, ne sent plus bouger le bébé depuis ce matin. Constantes normales. Orientation maternité pour monitoring.',
        r: { quoi: 'Elle ne sent plus le bébé bouger depuis ce matin.' },
      }),
      v('pyelonephrite', 'Pyélonéphrite gravidique', 'META03', 'P2', {
        bilan: 'Femme de 35 ans, 34 SA, fièvre 39,2 °C, douleur lombaire droite, brûlures mictionnelles. Orientation maternité.',
        r: { froid: 'Elle a de la fièvre, des frissons.', douleur_ou: 'Dans le dos, à droite.' },
      }),
    ],
  }),

  scenario({
    id: 'saignement-gyneco',
    titre: 'Saignement gynécologique',
    pitch: 'Je saigne énormément, je ne comprends pas.',
    appelant: { nom: 'Roux, Charlotte Roux.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 33 ans.', nom: 'Charlotte Roux.', naissance: 'Le 11 novembre 1993.', medecin: 'Le docteur Marie.' },
    reponses: { conscient: 'Oui.', aupres: 'C\'est moi.', ou_saigne: 'En bas.', sexe: 'Une femme.' },
    variantes: [
      v('post-partum', 'Hémorragie du post-partum', 'OBS05', 'P1', {
        bilan: 'Femme de 33 ans, accouchement il y a 8 jours, hémorragie abondante avec caillots, FC 115, TA 100/60. Transport vers la maternité.',
        r: { enceinte: 'J\'ai accouché il y a une semaine.', quantite: 'Je remplis une serviette toutes les 20 minutes.' },
      }),
      v('menorragies', 'Règles abondantes', 'OBS05', 'P3', {
        bilan: 'Femme de 33 ans, fibrome connu, règles abondantes sans signe de mauvaise tolérance. Conseil, gynécologue.',
        r: { quantite: 'Plus que d\'habitude, mais ça va.', antecedents: 'J\'ai un fibrome.' },
      }),
      v('torsion', 'Torsion d\'annexe', 'DIG01', 'P2', {
        pitch: 'J\'ai une douleur horrible dans le bas du ventre.',
        bilan: 'Femme de 33 ans, douleur pelvienne gauche brutale avec vomissements, kyste ovarien connu. Suspicion de torsion : urgences gynécologiques.',
        r: { douleur: 'Oui, horrible, à gauche en bas.', debut: 'D\'un coup.', quantite: 'Non, en fait je ne saigne pas trop.' },
      }),
      v('kyste-rompu', 'Rupture de kyste hémorragique', 'DIG01', 'P2', {
        bilan: 'Femme de 33 ans, douleur pelvienne brutale après rapport, FC 100, TA 110/70. Échographie aux urgences gynécologiques.',
        r: { douleur: 'Oui, au bas-ventre.', activite: 'C\'est arrivé pendant un rapport.' },
      }),
      v('ivg', 'Saignement après IVG médicamenteuse', 'OBS05', 'P2', {
        bilan: 'Femme de 33 ans, IVG médicamenteuse il y a 2 jours, saignements abondants persistants, FC 105. Orientation centre d\'orthogénie / urgences gynécologiques.',
        r: { traitement: 'J\'ai pris les comprimés pour l\'IVG avant-hier.', quantite: 'Beaucoup, des caillots.' },
      }),
    ],
  }),
];
