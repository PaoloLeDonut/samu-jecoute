// Toxicologie, psychiatrie et appels divers.
const { scenario, variante: v, evolution } = require('../fabrique');

module.exports = [
  scenario({
    id: 'intox-medicaments',
    titre: 'Intoxication médicamenteuse',
    pitch: 'Ma fille a avalé tous ses médicaments !',
    appelant: { nom: 'Brun, Martine Brun.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'F', age: 'Elle a 19 ans.', nom: 'Océane Brun.', naissance: 'Le 23 février 2007.', medecin: 'Le docteur Giraud.' },
    reponses: { quoi: 'J\'ai trouvé les boîtes vides dans sa chambre.', antecedents: 'Elle est suivie pour une dépression.', depuis: 'Je ne sais pas, peut-être une heure.' },
    variantes: [
      v('benzodiazepines', 'Benzodiazépines', 'TOX01', 'P1', {
        bilan: 'Femme de 19 ans, IMV de benzodiazépines (30 cp de bromazépam), somnolente, Glasgow 12, FR 14, SpO2 95 %. Transport urgences, avis psychiatrique.',
        clinique: evolution('pls', 300, {
          reponse: 'Elle est sur le côté, elle respire.',
          mieux: { reponses: { position: 'Elle est sur le côté.' } },
          pire: { annonce: 'Elle ronfle très fort, elle ne se réveille plus du tout !', reponses: { conscient: 'Non, plus du tout.' } },
        }),
        r: { conscient: 'Elle est très endormie.', traitement: 'Du Lexomil.' },
      }),
      v('paracetamol', 'Paracétamol', 'TOX01', 'P2', {
        bilan: 'Femme de 19 ans, ingestion de 16 g de paracétamol il y a 2 h, asymptomatique. N-acétylcystéine, dosage, urgences.',
        r: { conscient: 'Oui, elle pleure.', traitement: 'Du Doliprane, deux boîtes.' },
      }),
      v('tricycliques', 'Antidépresseurs tricycliques', 'TOX01', 'P0', {
        bilan: 'Femme de 19 ans, IMV d\'amitriptyline, Glasgow 8, convulsion, QRS large à l\'ECG. Bicarbonates molaires, SMUR.',
        flash: 'IMV tricycliques, QRS large. SMUR.',
        r: { conscient: 'Elle ne répond plus.', convulsions: 'Elle a tremblé tout à l\'heure.', traitement: 'Du Laroxyl.' },
      }),
      v('insuline', 'Insuline', 'TOX01', 'P1', {
        bilan: 'Femme de 19 ans diabétique, injection volontaire de 100 UI d\'insuline rapide, glycémie 0,30 g/L, confuse. Resucrage IV, hospitalisation.',
        r: { diabete: 'Oui, elle est diabétique.', traitement: 'Elle s\'est injecté tout son stylo d\'insuline.', sueurs: 'Elle transpire.' },
      }),
      v('elle-meme', 'Appel de la patiente', 'TOX01', 'P1', {
        pitch: 'J\'ai… j\'ai pris tous mes cachets…',
        bilan: 'Femme de 19 ans, appelle elle-même après IMV (anxiolytiques et alcool), somnolente. Localisation difficile. Transport urgences, psychiatrie.',
        r: { qualite: 'C\'est moi…', conscient: 'Je… je m\'endors…', aupres: 'C\'est moi…', nom_appelant: 'Océane…', alcool: 'J\'ai bu aussi.', age: 'J\'ai… 19 ans…', antecedents: 'Je suis… suivie… pour une dépression…', nom_patient: 'C\'est moi… Océane…' },
      }),
    ],
  }),

  scenario({
    id: 'alcool',
    titre: 'Ami alcoolisé',
    pitch: 'Mon pote a trop bu, il ne se réveille pas.',
    appelant: { nom: 'Lucas, Enzo Lucas.', qualite: 'Je suis son ami.' },
    patient: { sexe: 'H', age: 'Il a 20 ans.', nom: 'Théo Martin.' },
    lieu: { type: 'appartement', etage: 'Au quatrième, c\'est une soirée.' },
    reponses: { alcool: 'Oui, beaucoup, de la vodka.', activite: 'On faisait une soirée.' },
    variantes: [
      v('coma-ethylique', 'Coma éthylique', 'TOX05', 'P1', {
        bilan: 'Homme de 20 ans, coma éthylique, Glasgow 9, vomissements, PLS. Alcoolémie estimée 3 g/L. Transport urgences.',
        clinique: evolution('pls', 180, {
          reponse: 'Voilà, il est sur le côté… il a vomi par terre.',
          mieux: { reponses: { position: 'Il est sur le côté.' } },
          pire: { annonce: 'Il a vomi et il fait des bruits bizarres en respirant !', reponses: { bruit: 'Ça gargouille.' } },
        }),
        r: { conscient: 'Il grogne un peu quand on le secoue.', position: 'Sur le dos, sur le canapé.' },
      }),
      v('ghb', 'Soumission chimique', 'TOX06', 'P1', {
        pitch: 'Mon amie ne va pas bien du tout, je crois qu\'on a mis un truc dans son verre.',
        bilan: 'Femme de 20 ans, coma brutal après 2 verres, suspicion de GHB, Glasgow 8. Transport urgences, prélèvements toxicologiques, signalement.',
        r: { sexe: 'C\'est une fille.', alcool: 'Elle n\'a bu que deux verres !', conscient: 'Non, elle ne répond pas.' },
      }),
      v('ivresse', 'Ivresse simple', 'TOX05', 'P3', {
        bilan: 'Homme de 20 ans, ivresse, réveillable, Glasgow 14, entouré d\'amis sobres. Conseils de surveillance.',
        r: { conscient: 'Si, il répond, mais il est complètement saoul.' },
      }),
      v('tc-alcool', 'Traumatisme crânien alcoolisé', 'TRAU04', 'P1', {
        bilan: 'Homme de 20 ans alcoolisé, chute dans l\'escalier, plaie occipitale, Glasgow 11 non expliqué par l\'alcool seul. Scanner en urgence.',
        r: { chute: 'Il est tombé dans l\'escalier.', tete: 'Oui, il saigne derrière la tête.' },
      }),
      v('hypothermie', 'Hypothermie après soirée', 'CIRC05', 'P2', {
        pitch: 'On a retrouvé mon pote endormi dehors, il est gelé.',
        bilan: 'Homme de 20 ans alcoolisé, endormi dehors, température 33,5 °C, Glasgow 13. Réchauffement, urgences.',
        r: { froid: 'Il est glacé.', lieu: 'Dehors, dans le parc.' },
      }),
    ],
  }),

  scenario({
    id: 'drogue',
    titre: 'Consommation de drogue',
    pitch: 'Mon copain a pris de la drogue et il est bizarre.',
    appelant: { nom: 'Mallet, Inès Mallet.', qualite: 'Je suis sa copine.' },
    patient: { sexe: 'H', age: 'Il a 26 ans.', nom: 'Alexis Riviere.' },
    reponses: { antecedents: 'Il prend des trucs de temps en temps.' },
    variantes: [
      v('opiaces', 'Overdose d\'opiacés', 'TOX06', 'P0', {
        bilan: 'Homme de 26 ans, overdose d\'héroïne, coma, myosis, FR 4. Naloxone, ventilation. SMUR.',
        flash: 'Overdose opiacés. SMUR.',
        r: { conscient: 'Il ne répond plus !', respire: 'Presque pas !', couleur: 'Il est bleu !' },
      }),
      v('cocaine', 'Douleur thoracique sous cocaïne', 'TOX06', 'P1', {
        bilan: 'Homme de 26 ans, douleur thoracique 1 h après prise de cocaïne, FC 130, TA 180/100, ECG : sus-décalage. SMUR.',
        r: { douleur: 'Il a mal à la poitrine.', douleur_ou: 'Au milieu de la poitrine.', sueurs: 'Il transpire beaucoup.' },
      }),
      v('cannabis', 'Bad trip au cannabis', 'TOX06', 'P3', {
        bilan: 'Homme de 26 ans, attaque de panique après space cake, FC 110, constantes normales. Réassurance, surveillance par l\'entourage.',
        consignes: { calme: 'D\'accord, je respire avec lui.' },
        r: { quoi: 'Il a mangé un space cake et il panique.', conscient: 'Oui, mais il a peur de mourir.' },
      }),
      v('sevrage', 'Syndrome de sevrage', 'TOX06', 'P2', {
        bilan: 'Homme de 26 ans, sevrage aux opiacés, agitation, sueurs, diarrhée, mydriase. Orientation urgences / CSAPA.',
        r: { quoi: 'Il n\'a rien pris depuis deux jours, il est en manque.', sueurs: 'Oui, il transpire.' },
      }),
      v('ecstasy', 'Hyperthermie sous MDMA', 'TOX06', 'P1', {
        bilan: 'Homme de 26 ans, MDMA en festival, hyperthermie 41 °C, agitation, convulsion. Refroidissement, SMUR.',
        r: { quoi: 'On est en festival, il a pris des ecsta.', froid: 'Il est brûlant.', lieu: 'Au festival, près de la scène.' },
      }),
    ],
  }),

  scenario({
    id: 'suicide',
    titre: 'Menace suicidaire',
    pitch: 'Mon fils veut se suicider !',
    appelant: { nom: 'Gerard, Hélène Gerard.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'H', age: 'Il a 23 ans.', nom: 'Bastien Gerard.', naissance: 'Le 8 mars 2003.', medecin: 'Le docteur Royer.' },
    reponses: { antecedents: 'Il est suivi par un psychiatre.', danger: 'Je ne sais pas…' },
    variantes: [
      v('idees', 'Idées suicidaires', 'PSY01', 'P2', {
        bilan: 'Homme de 23 ans, idées suicidaires avec scénario, sans passage à l\'acte, accepte une évaluation. Orientation urgences psychiatriques.',
        r: {
          quoi: 'Il dit qu\'il veut en finir, il a écrit une lettre.',
          crise_ecoute: 'Il est enfermé dans sa chambre depuis ce matin. Il a laissé une lettre sur la table, il dit qu\'il est un poids pour nous.',
          crise_prenom: 'Bastien.', crise_intention: 'Oui, il me l\'a dit, il a dit « ce soir ».',
          crise_moyen: 'Je ne sais pas… il y a mes médicaments dans la salle de bains. Et les couteaux de la cuisine.',
          crise_deja: 'Je ne crois pas. Je l\'entends marcher dans sa chambre.',
          crise_proche: 'Sa sœur, il l\'adore. Elle est à Montpellier, elle peut venir.',
          crise_raisons: 'Sa sœur, et son chien. Il dit toujours qu\'il ne pourrait pas laisser son chien.',
          crise_eloigner: 'D\'accord, je prends mes médicaments et je les mets dans ma voiture.',
          crise_ou: 'Il est dans sa chambre, à la maison, avec moi.', crise_rester: 'D\'accord, je reste avec vous.',
          ssc_accepte: 'Il a dit qu\'il voulait bien voir quelqu\'un… mais il ne sort pas de sa chambre.',
          ssc_tiers: 'Moi, je suis sa mère. Je signerai ce qu\'il faut.',
        },
      }),
      v('pendaison', 'Pendaison', 'PSY02', 'P0', {
        pitch: 'Mon fils s\'est pendu !',
        bilan: 'Homme de 23 ans, pendaison, dépendu par la mère, ACR, RCP en cours. SMUR.',
        flash: 'Pendaison en ACR. SMUR.',
        consignes: { rcp: 'Je masse… un, deux, trois…' },
        r: { conscient: 'Non ! Il ne bouge pas !', respire: 'Non !' },
      }),
      v('phlebotomie', 'Phlébotomie', 'PSY02', 'P1', {
        bilan: 'Homme de 23 ans, plaies des poignets au cutter, saignement contrôlé par compression, TA 110/70. Urgences, avis psychiatrique.',
        consignes: { compression: 'J\'appuie avec des serviettes.' },
        r: { ou_saigne: 'Aux poignets, il s\'est coupé.', saigne_abondamment: 'Ça saigne beaucoup.' },
      }),
      v('pont', 'Menace de saut', 'PSY01', 'P1', {
        bilan: 'Homme de 23 ans sur le parapet d\'un pont, négociation par la police et les pompiers. SMUR en attente à proximité.',
        r: { quoi: 'Il m\'a envoyé un SMS, il est sur un pont.', lieu: 'Sur un pont, au-dessus de l\'Hérault.', aupres: 'Non, je suis chez moi.' },
      }),
      v('defenestration', 'Défenestration', 'TRAU02', 'P0', {
        pitch: 'Mon fils a sauté par la fenêtre !',
        bilan: 'Homme de 23 ans, défenestration du 4e étage, Glasgow 6, fractures multiples. SMUR, trauma center.',
        flash: 'Défenestration 4e étage, Glasgow 6. SMUR.',
        r: { hauteur: 'Du quatrième étage.', conscient: 'Il ne répond pas.' },
      }),
    ],
  }),

  scenario({
    id: 'agitation',
    titre: 'Agitation',
    pitch: 'Mon frère est complètement agité, il casse tout.',
    appelant: { nom: 'Riviere, Samir Riviere.', qualite: 'Je suis son frère.' },
    patient: { sexe: 'H', age: 'Il a 32 ans.', nom: 'Yanis Riviere.' },
    reponses: { danger: 'Il est violent, il casse des choses.', oriente: 'Non, il dit des choses bizarres.' },
    variantes: [
      v('psychose', 'Décompensation psychotique', 'PSY03', 'P2', {
        bilan: 'Homme de 32 ans schizophrène, arrêt de traitement, délire de persécution, agitation. Police présente, orientation psychiatrie (SDT).',
        r: {
          antecedents: 'Il est schizophrène, il a arrêté son traitement.',
          ssc_accepte: 'Non, il hurle qu\'il n\'ira nulle part.', ssc_danger: 'Il casse tout, j\'ai peur qu\'il frappe quelqu\'un.',
          ssc_tiers: 'Je suis son frère, je peux signer.', ssc_mesure: 'Oui, une fois, il y a trois ans.',
          ssc_suivi: 'Il était suivi au CMP, il n\'y va plus.', ssc_voie_publique: 'Non, il est à la maison.',
          ssc_securite: 'D\'accord, je sors de la pièce, je ne le retiens pas.',
        },
      }),
      v('delirium', 'Delirium tremens', 'TOX06', 'P1', {
        bilan: 'Homme de 32 ans, sevrage alcoolique depuis 3 jours, hallucinations, tremblements, sueurs, fièvre 38,5 °C, FC 130. SMUR.',
        r: { alcool: 'Il buvait beaucoup, il a arrêté il y a trois jours.', quoi: 'Il voit des insectes partout.', sueurs: 'Il est trempé.' },
      }),
      v('hypoglycemie', 'Hypoglycémie', 'META01', 'P1', {
        bilan: 'Homme de 32 ans diabétique, agitation sur hypoglycémie 0,30 g/L, resucré, calme. Laissé avec la famille.',
        r: { diabete: 'Oui, il est diabétique !', sueurs: 'Il transpire.' },
      }),
      v('meningo', 'Confusion fébrile', 'META03', 'P1', {
        bilan: 'Homme de 32 ans, agitation, fièvre 40 °C, raideur de nuque. Suspicion de méningo-encéphalite. SMUR.',
        r: { froid: 'Il est brûlant de fièvre.', nuque: 'Il se tient la nuque.' },
      }),
      v('violent', 'Agitation violente', 'PSY03', 'P1', {
        bilan: 'Homme de 32 ans, agitation extrême après prise de cocaïne, menaçant. Police, sédation par le SMUR.',
        r: { danger: 'Il a un couteau, il menace tout le monde !', quoi: 'Il a pris de la cocaïne.' },
      }),
    ],
  }),

  scenario({
    id: 'peur-mourir',
    titre: 'Sensation d\'étouffement',
    pitch: 'Je n\'arrive plus à respirer, j\'ai peur de mourir !',
    appelant: { nom: 'Duval, Emma Duval.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 27 ans.', nom: 'Emma Duval.', naissance: 'Le 12 avril 1999.', medecin: 'Le docteur Joly.' },
    reponses: { conscient: 'Oui.', aupres: 'C\'est moi.', respire_normal: 'Non, je respire très vite.', sexe: 'Une femme.' },
    variantes: [
      v('panique', 'Attaque de panique', 'PSY04', 'P3', {
        bilan: 'Femme de 27 ans, attaque de panique, hyperventilation, paresthésies, SpO2 99 %, examen normal. Calmée, conseils.',
        consignes: { calme: 'On inspire… on souffle… oui, ça va un peu mieux.' },
        r: { deja_arrive: 'Oui, quand je suis stressée.', phrases: 'Oui, mais j\'ai des fourmis dans les doigts.' },
      }),
      v('embolie', 'Embolie pulmonaire', 'RESP01', 'P1', {
        bilan: 'Femme de 27 ans sous pilule, retour de voyage, dyspnée brutale, FC 125, SpO2 88 %. SMUR.',
        r: { traitement: 'La pilule.', activite: 'Je suis rentrée de Thaïlande hier.', respiration_douleur: 'Oui, ça fait mal quand j\'inspire.' },
      }),
      v('sca', 'Infarctus jeune', 'CARD01', 'P1', {
        bilan: 'Femme de 27 ans, tabagique, douleur thoracique constrictive, ECG : sus-décalage. SMUR.',
        r: { douleur: 'Oui, ça serre dans la poitrine.', tabac: 'Oui, beaucoup.', sueurs: 'Oui.' },
      }),
      v('asthme', 'Crise d\'asthme', 'RESP03', 'P2', {
        bilan: 'Femme de 27 ans asthmatique, crise modérée, sibilants, SpO2 94 %, amélioration sous Ventoline. Orientation urgences.',
        consignes: { traitement: 'Je prends ma Ventoline…' },
        r: { antecedents: 'Je suis asthmatique.', bruit: 'Ça siffle.' },
      }),
      v('pneumothorax', 'Pneumothorax', 'RESP01', 'P1', {
        bilan: 'Femme de 27 ans, grande et mince, douleur thoracique latérale brutale, dyspnée, abolition du murmure vésiculaire. Urgences.',
        r: { debut: 'D\'un coup.', respiration_douleur: 'Oui, sur le côté droit.' },
      }),
    ],
  }),
];
