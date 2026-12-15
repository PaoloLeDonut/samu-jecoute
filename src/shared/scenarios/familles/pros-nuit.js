// Professionnels de santé qui appellent : l'infirmière d'EHPAD seule la nuit
// (pas de médecin sur place, il faut décider pour elle), l'infirmière
// libérale en tournée, le médecin généraliste au cabinet ou en visite. Ils
// donnent un bilan technique déjà fait : constantes, antécédents, traitements.
const { scenario, variante: v } = require('../fabrique');

const EHPAD = {
  aupres: 'Oui, je suis dans la chambre avec elle.',
  entourage: 'Je suis seule avec une aide-soignante pour 80 résidents.',
  danger: 'Non.',
  ouvrir: 'Oui, sonnez à l\'entrée principale, je descends vous ouvrir, le code c\'est 2580.',
  dae: 'Oui, on a un défibrillateur à l\'accueil.',
  autres_secours: 'Non, le médecin coordonnateur n\'est pas là la nuit.',
  medecin: 'Le médecin coordonnateur, le docteur Rey, mais il n\'est pas joignable la nuit.',
  etage: 'Au premier étage, chambre 114.',
  acces: 'Entrée principale de la résidence, je vous ouvre.',
};

module.exports = [
  scenario({
    id: 'ehpad-nuit',
    titre: 'Infirmière d\'EHPAD seule la nuit',
    pitch: 'Bonsoir, je suis l\'infirmière de nuit de l\'EHPAD Les Oliviers, j\'ai une résidente qui ne va pas bien, je n\'ai pas de médecin sur place.',
    appelant: { nom: 'Céline Martinez, infirmière.', qualite: 'Je suis l\'infirmière de nuit de l\'EHPAD.' },
    patient: { sexe: 'F', age: 'Elle a 89 ans.', nom: 'Madame Yvette Bertrand.', naissance: 'Le 2 mai 1937.', medecin: 'Le docteur Rey, médecin coordonnateur.' },
    lieu: { type: 'sante', etage: 'Au premier étage, chambre 114.', acces: 'Entrée principale de la résidence, je vous ouvre.' },
    soignant: true,
    moment: 'nuit',
    reponses: {
      ...EHPAD,
      antecedents: 'Démence type Alzheimer, insuffisance cardiaque, fibrillation atriale.',
      traitement: 'Apixaban, furosémide, bisoprolol, donépézil.',
      anticoagulants: 'Oui, apixaban.',
      adresse: '{adresse}.',
    },
    variantes: [
      v('dyspnee', 'Détresse respiratoire, OAP probable', 'RESP01', 'P1', {
        pitch: 'Bonsoir, infirmière de nuit à l\'EHPAD Les Oliviers. Une résidente de 89 ans est très essoufflée, elle sature à 84 %, elle crépite des deux côtés. Je n\'ai pas de médecin.',
        bilan: 'Femme de 89 ans, insuffisante cardiaque, dyspnée de repos d\'apparition progressive, polypnée 32/min, SpO2 84 % en air, crépitants bilatéraux, TA 170/95, FC 110 irrégulière, œdèmes des membres inférieurs. OAP. Directives anticipées : pas de réanimation lourde mais traitement de l\'épisode. SMUR, transport aux urgences.',
        flash: 'Résidente d\'EHPAD en OAP, SpO2 84 %, polypnée. Demande SMUR.',
        r: {
          quoi: 'Elle est très essoufflée depuis une heure, elle sature à 84 % en air, elle crépite jusqu\'en haut aux deux bases.',
          respire: 'Elle respire très vite, à 32 par minute, elle tire.', conscient: 'Oui, elle est consciente, angoissée.',
          couleur: 'Elle est grise, un peu cyanosée aux lèvres.', position: 'Je l\'ai assise au fauteuil.',
          oxygene: 'Je lui ai mis 3 litres aux lunettes, elle remonte à 88.', sueurs: 'Oui, elle est en sueurs.',
          jambes: 'Oui, elle a les jambes gonflées, plus que d\'habitude.', phrases: 'Elle dit deux mots et elle s\'arrête.',
          depuis: 'Ça a commencé vers 22 h, c\'est de pire en pire.',
        },
        consignes: { demi_assis: 'Oui, elle est assise au fauteuil, jambes pendantes.' },
      }),
      v('chute-anticoag', 'Chute sous anticoagulant, plaie du crâne', 'TRAU04', 'P2', {
        pitch: 'Bonsoir, EHPAD Les Oliviers, infirmière de nuit. Une résidente sous apixaban est tombée de son lit, elle a une plaie du cuir chevelu qui saigne. Elle est consciente.',
        bilan: 'Femme de 89 ans sous apixaban, chute du lit, plaie occipitale de 2 cm, pas de perte de connaissance constatée, Glasgow 14 (désorientation habituelle), pas de déficit, constantes normales. Traumatisme crânien sous anticoagulant : transport aux urgences pour scanner cérébral.',
        r: {
          quoi: 'Elle est tombée de son lit, l\'aide-soignante l\'a trouvée par terre. Elle a une plaie derrière la tête qui saigne un peu.',
          conscient: 'Oui, Glasgow 14, elle est désorientée comme d\'habitude.', pc: 'On ne sait pas, personne ne l\'a vue tomber.',
          tete: 'Oui, une plaie occipitale de 2 centimètres.', ou_saigne: 'Le cuir chevelu, derrière.',
          quantite: 'Ça saigne un peu, j\'ai fait un pansement compressif.', se_lever: 'On l\'a recouchée, elle bouge les quatre membres.',
          vomissements: 'Non.', oriente: 'Comme d\'habitude : elle ne sait pas la date.', chute: 'Oui, de son lit.',
        },
      }),
      v('fin-de-vie', 'Fin de vie attendue, directives anticipées', 'DIV01', 'P3', {
        pitch: 'Bonsoir, infirmière de nuit de l\'EHPAD. Une résidente en fin de vie a une respiration qui change, des pauses. Elle a des directives anticipées : pas d\'hospitalisation. Je voudrais un avis.',
        bilan: 'Femme de 89 ans en fin de vie connue (démence évoluée, dénutrition), directives anticipées et décision collégiale de soins palliatifs : pas d\'hospitalisation. Respiration de Cheyne-Stokes, encombrement, confortable. Conseil médical : soins de confort, prescription anticipée (scopolamine) à appliquer, famille prévenue. Pas de moyen engagé.',
        r: {
          quoi: 'Elle est en fin de vie, ça on le savait, mais sa respiration a changé, elle fait des pauses et elle est encombrée.',
          conscient: 'Elle ne répond plus depuis hier, mais elle a l\'air calme.', respire: 'Avec des pauses, puis ça repart, et elle est encombrée.',
          antecedents: 'Alzheimer très évolué, dénutrition, elle est en soins palliatifs.',
          traitement: 'On a une prescription anticipée : scopolamine si encombrement, morphine si inconfort.',
          douleur: 'Elle n\'a pas l\'air d\'avoir mal, elle est calme.', entourage: 'Sa fille sait, elle est d\'accord, elle va venir.',
        },
      }),
      v('hypoglycemie', 'Diabétique : hypoglycémie sévère', 'META01', 'P1', {
        pitch: 'Bonsoir, EHPAD Les Oliviers. Un résident diabétique est très somnolent, sa glycémie capillaire est à 0,35. Il n\'arrive pas à avaler.',
        bilan: 'Homme de 86 ans diabétique sous insuline et sulfamide, hypoglycémie à 0,35 g/L, somnolent, ne peut pas avaler. Glucagon injecté par l\'infirmière : réveil partiel. Risque de récidive (sulfamide). SMUR puis transport aux urgences pour resucrage IV et surveillance.',
        flash: 'Hypoglycémie sévère sous sulfamide chez un résident d\'EHPAD, glucagon fait. Demande SMUR.',
        r: {
          sexe: 'C\'est un monsieur.', age: 'Il a 86 ans.', nom_patient: 'Monsieur André Vidal.',
          quoi: 'Il est très somnolent, glycémie capillaire à 0,35, il n\'arrive pas à avaler le sucre.',
          conscient: 'Il ouvre les yeux à la douleur, il marmonne.', diabete: 'Oui, insuline et Diamicron.',
          traitement: 'Lantus le soir, Diamicron 60 le matin.', glycemie_mesuree: 'Oui, 0,35 g/L.',
          sueurs: 'Oui, il est trempé.', mange_boit: 'Il a très peu mangé ce soir.',
          antecedents: 'Diabète, insuffisance rénale, AVC ancien.',
        },
        consignes: { resucrer: 'Il n\'avale pas, je lui ai fait le glucagon en intramusculaire, il ouvre un peu plus les yeux.' },
      }),
      v('douleur-thoracique', 'Douleur thoracique, ECG fait par l\'infirmière', 'CARD01', 'P1', {
        pitch: 'Bonsoir, infirmière de nuit à l\'EHPAD. Un résident a une douleur thoracique depuis 30 minutes, j\'ai fait l\'ECG, je peux vous le faxer.',
        bilan: 'Homme de 82 ans, douleur thoracique constrictive depuis 30 minutes, sueurs, TA 145/85, FC 92. ECG fait par l\'infirmière : sus-décalage du segment ST en antérieur. Alerte cathétérisme, SMUR.',
        flash: 'Douleur thoracique avec sus-décalage ST antérieur sur l\'ECG de l\'EHPAD. Demande SMUR.',
        r: {
          sexe: 'C\'est un monsieur.', age: 'Il a 82 ans.', nom_patient: 'Monsieur Louis Fabre.',
          quoi: 'Il a une douleur dans la poitrine depuis 30 minutes, il serre le poing sur le sternum, il est en sueurs.',
          douleur: 'Oui, il a très mal, 7 sur 10.', douleur_ou: 'Au milieu de la poitrine, ça part dans la mâchoire.',
          douleur_type: 'Comme un étau.', sueurs: 'Oui, il est moite.', trinitrine: 'Je n\'ai pas de prescription de Natispray pour lui.',
          antecedents: 'Hypertension, diabète, tabagisme ancien.', anticoagulants: 'Non, il a juste du Kardégic.',
          traitement: 'Kardégic, amlodipine, metformine.', conscient: 'Oui, il est bien conscient.',
        },
        consignes: { demi_assis: 'Oui, je l\'ai mis demi-assis, sous le scope de la salle de soins.', jeun: 'D\'accord, il reste à jeun.' },
      }),
    ],
  }),

  scenario({
    id: 'soignant-liberal',
    titre: 'Infirmière libérale ou médecin généraliste',
    pitch: 'Bonjour, je suis infirmière libérale, je suis chez un patient, j\'aurais besoin d\'un avis du régulateur.',
    appelant: { nom: 'Sophie Roux, infirmière libérale.', qualite: 'Je suis l\'infirmière libérale du patient.' },
    patient: { sexe: 'H', age: 'Il a 78 ans.', nom: 'Monsieur Marcel Blanc.', naissance: 'Le 21 juin 1948.', medecin: 'Le docteur Navarro, à {commune}.' },
    lieu: { type: 'domicile' },
    soignant: true,
    reponses: {
      aupres: 'Oui, je suis à côté de lui.',
      danger: 'Non.',
      ouvrir: 'Oui, la porte est ouverte, je vous attends.',
      entourage: 'Sa femme est là.',
      autres_secours: 'Non, c\'est moi qui vous appelle.',
    },
    variantes: [
      v('ide-sepsis', 'Infirmière : fièvre et hypotension chez un patient sondé', 'META03', 'P1', {
        pitch: 'Bonjour, infirmière libérale. Je suis chez un patient de 78 ans porteur d\'une sonde urinaire : 39,6, TA 85/50, FC 118, il est marbré aux genoux.',
        bilan: 'Homme de 78 ans porteur d\'une sonde urinaire à demeure, fièvre 39,6 °C, TA 85/50, FC 118, FR 26, marbrures des genoux, confusion récente. Sepsis grave d\'origine urinaire probable. SMUR, transport aux urgences.',
        flash: 'Choc septique probable d\'origine urinaire, TA 85/50, marbrures. Demande SMUR.',
        r: {
          quoi: 'Il est sondé à demeure, il a 39,6, il est confus, sa tension est à 85/50 et il commence à marbrer.',
          conscient: 'Oui, mais il est confus, ce n\'est pas lui.', oriente: 'Non, il ne sait plus quel jour on est.',
          temperature: '39,6 au tympan.', fievre: 'Oui, depuis hier soir, et ça monte.', couleur: 'Marbré aux genoux, pâle.',
          respire: 'Il respire vite, à 26.', urines: 'Les urines sont troubles et sentent fort dans la poche.',
          antecedents: 'Adénome de prostate avec sonde à demeure, diabète, insuffisance cardiaque.',
          traitement: 'Metformine, furosémide, ramipril.',
        },
      }),
      v('ide-hypo', 'Infirmière : patient diabétique en hypoglycémie', 'META01', 'P2', {
        pitch: 'Bonjour, infirmière libérale, je passe pour l\'insuline, le patient est confus, glycémie à 0,45. Il avale bien, je le resucre. Je voulais votre avis pour la suite.',
        bilan: 'Homme de 78 ans diabétique sous insuline seule, hypoglycémie à 0,45 g/L par erreur de dose, resucré per os par l\'infirmière, glycémie à 1,20 g/L à 15 minutes, conscience normale. Conseils : collation, contrôle glycémique, surveillance par l\'épouse. Pas de moyen.',
        r: {
          quoi: 'Il s\'est trompé de stylo ce matin, il a fait la rapide à la place de la lente. Il était confus, 0,45 ; je l\'ai resucré, il remonte.',
          conscient: 'Oui, maintenant il est bien.', glycemie_mesuree: 'Elle était à 0,45, et là elle est à 1,20.',
          diabete: 'Oui, insuline lente et rapide.', mange_boit: 'Oui, il mange un gâteau et boit un jus.',
          traitement: 'Lantus et Novorapid.', oriente: 'Oui, il est bien orienté maintenant.',
        },
        consignes: { resucrer: 'C\'est fait, deux morceaux de sucre et un jus, il est à 1,20.' },
      }),
      v('mg-avc', 'Médecin en visite : AVC dans les délais', 'NEUR01', 'P0', {
        pitch: 'Bonjour, docteur Navarro, médecin généraliste, je suis en visite : patient de 78 ans, hémiplégie droite et aphasie apparues il y a 40 minutes devant sa femme. Il faut une alerte thrombolyse.',
        bilan: 'Homme de 78 ans, déficit brutal hémicorps droit et aphasie depuis 40 minutes (heure de début certaine, témoin), NIHSS estimé à 14, TA 175/95, glycémie 1,10 g/L, pas d\'anticoagulant. Alerte thrombolyse : admission directe en imagerie à l\'UNV.',
        flash: 'AVC hémiplégique depuis 40 minutes, heure de début certaine. Alerte thrombolyse.',
        filiere: 'THROMBOLYSE',
        r: {
          nom_appelant: 'Docteur Navarro, médecin généraliste.', qualite: 'Je suis son médecin traitant, je suis en visite.',
          quoi: 'Hémiplégie droite et aphasie depuis 40 minutes, je l\'examine, c\'est un AVC.',
          conscient: 'Oui, Glasgow 14, il ne parle pas.', parole: 'Il ne peut plus parler, il comprend un peu.',
          visage: 'Paralysie faciale droite.', bras_leves: 'Le bras droit retombe tout de suite.',
          heure_debut: 'Il y a 40 minutes, sa femme l\'a vu, c\'était à la fin du repas.', debut: 'D\'un coup, devant sa femme.',
          anticoagulants: 'Non, il n\'a pas d\'anticoagulant.', glycemie_mesuree: 'Oui, 1,10.',
          antecedents: 'Hypertension, dyslipidémie.', traitement: 'Amlodipine, atorvastatine.',
        },
      }),
      v('mg-cabinet-asthme', 'Médecin au cabinet : asthme aigu grave', 'RESP03', 'P1', {
        pitch: 'Bonjour, docteur Navarro, je suis au cabinet avec une jeune patiente asthmatique en crise grave : elle parle par mots, sature à 89 %, pas d\'amélioration après deux nébulisations.',
        bilan: 'Femme de 24 ans asthmatique, crise grave au cabinet médical, parle par mots, FR 32, SpO2 89 % sous oxygène, DEP non mesurable, silence auscultatoire débutant, deux nébulisations de salbutamol et corticoïdes sans amélioration. Asthme aigu grave : SMUR, transport aux urgences.',
        flash: 'Asthme aigu grave au cabinet médical, résistant aux nébulisations. Demande SMUR.',
        r: {
          sexe: 'Une jeune femme.', age: 'Elle a 24 ans.', nom_patient: 'Mademoiselle Léa Garcia.',
          nom_appelant: 'Docteur Navarro, médecin généraliste.', qualite: 'Je suis médecin, elle est dans mon cabinet.',
          quoi: 'Crise d\'asthme grave : elle parle par mots, 89 % sous oxygène, deux nébulisations sans effet.',
          respire: 'Mal, elle tire, 32 par minute, ça siffle à peine.', phrases: 'Elle dit un ou deux mots.',
          ventoline: 'Deux nébulisations de salbutamol, plus du Solupred.', oxygene: 'J\'ai une bouteille, elle est sous 6 litres.',
          conscient: 'Oui, mais elle s\'épuise.', couleur: 'Pâle, les lèvres un peu bleues.',
          antecedents: 'Asthme depuis l\'enfance, une hospitalisation en réanimation à 16 ans.',
          aupres: 'Oui, elle est dans mon cabinet.', ouvrir: 'Oui, c\'est le cabinet médical, au rez-de-chaussée.',
        },
      }),
      v('ide-plaie', 'Infirmière : pansement qui saigne, rien de grave', 'TRAU07', 'P3', {
        pitch: 'Bonjour, infirmière libérale. Un patient sous anticoagulant a un ulcère de jambe qui a un peu saigné au pansement, c\'est contrôlé. Je voulais savoir s\'il faut l\'envoyer aux urgences.',
        bilan: 'Homme de 78 ans sous anticoagulant, saignement modéré d\'un ulcère veineux de jambe, contrôlé par pansement compressif, constantes normales, pas de pâleur. Conseil médical : surveillance, contrôle de l\'INR par le médecin traitant. Pas de moyen.',
        r: {
          quoi: 'Un ulcère de jambe qui a saigné quand j\'ai refait le pansement, j\'ai comprimé, ça ne saigne plus.',
          saigne_abondamment: 'Non, c\'est arrêté avec le pansement compressif.', quantite: 'Quelques compresses, pas plus.',
          anticoagulants: 'Oui, Previscan, son dernier INR était à 3,2.', couleur: 'Il a une bonne couleur.',
          conscient: 'Oui, très bien.', douleur: 'Un peu, comme d\'habitude avec son ulcère.', ou_saigne: 'Sur la jambe gauche, au niveau de l\'ulcère.',
        },
      }),
    ],
  }),
];

// L'EHPAD Les Oliviers est un établissement remarquable (fiche dans le logiciel).
const { lieu } = require('../../etablissements');
for (const v of module.exports.find((s) => s.id === 'ehpad-nuit').variantes) v.lieux = v.lieux || [lieu('EHPAD_OLIVIERS')];
