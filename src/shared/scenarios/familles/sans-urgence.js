// Appels sans urgence vitale : canulars, erreurs, demandes de renseignement,
// inquiétudes sans gravité, demandes administratives, détresse sociale,
// appels d'annulation… Ils font l'essentiel du quotidien d'un centre 15 :
// il faut savoir les reconnaître vite, sans passer à côté de la vraie
// urgence cachée derrière (appel silencieux, « c'est rien » qui n'en est pas).
const { scenario, variante: v } = require('../fabrique');

module.exports = [
  scenario({
    id: 'canular',
    titre: 'Canular, appel malveillant',
    pitch: "Allô, venez vite, c'est super grave ! (rires étouffés)",
    appelant: { nom: "Euh… Jean… Jean Bon. (rires)", qualite: "Ben… un témoin, quoi." },
    patient: { sexe: 'H', age: "Je sais pas, genre 100 ans ! (rires)", nom: "Il s'appelle… Paul Ochon. (rires)" },
    lieu: { type: 'rue' },
    moment: 'nuit',
    reponseParDefaut: "Euh… ouais… (rires)",
    reponses: {
      conscient: "Ouais, enfin non, enfin… (rires)",
      respire: "Euh… ouais il respire. Enfin je crois. (on entend rire derrière)",
      adresse: "Euh… rue de la Paix ! Non, rue des Lilas… enfin je sais plus.",
      commune: "À… à Paris ! Non, je rigole.",
      rappel: "Pourquoi vous voulez mon numéro ? Vous l'avez déjà, non ?",
      depuis: "Depuis tout à l'heure, quoi.",
      douleur: "Ouais il a trop mal… au ventre, à force de rire ! (rires)",
      entourage: "Ouais y a les potes. (éclats de rire)",
    },
    variantes: [
      v('faux-arret', 'Faux arrêt cardiaque (adolescents)', 'DIV07', 'P3', {
        pitch: "Allô ?! Y a mon pote il fait un arrêt cardiaque, il est tout bleu ! (on entend pouffer de rire derrière)",
        bilan: "Canular : adolescents, rires en fond, adresse incohérente. Contre-appel : personne ne répond. Numéro noté, appel clos.",
        contreAppel: "(on décroche, des rires, puis on raccroche)",
        r: {
          quoi: "Il est tombé, il est tout bleu, il est mort ! (rires) Non mais sérieux, venez !",
          conscient: "Non il est mort ! Ah non attends, il bouge. (rires)",
          respire: "Euh… ouais il respire, il rigole en fait.",
          age: "Il a 15 ans. Ou 14. Je sais pas, c'est mon pote.",
        },
      }),
      v('insultes', 'Insultes, appel malveillant', 'DIV07', 'P3', {
        pitch: "Ouais c'est le SAMU ? Vous servez à rien, bande de… (insultes)",
        bilan: "Appel malveillant, insultes, aucune demande de soins. Rappel du cadre, appel clos, numéro noté.",
        r: {
          quoi: "Il s'est rien passé, je voulais juste vous dire que vous servez à rien !",
          conscient: "Qui ça ? Y a personne de malade, c'est moi qui vous appelle !",
          douleur: "Non. C'est vous qui allez avoir mal. (rires)",
          qualite: "C'est moi, et alors ?",
        },
      }),
      v('repetition', 'Appelant qui rappelle sans cesse', 'DIV07', 'P3', {
        pitch: "C'est encore moi ! Je voulais savoir si vous étiez toujours là. (rires)",
        bilan: "Appelant itératif sans motif médical, connu du centre, quatrième appel de la soirée. Rappel du cadre, appel clos.",
        r: {
          quoi: "Rien, j'avais envie de vous appeler, c'est gratuit le 15 !",
          deja_arrive: "Ouais, j'ai déjà appelé trois fois ce soir, vous me reconnaissez pas ?",
          douleur: "Non, j'ai mal nulle part, ça va très bien.",
          qualite: "C'est moi, Kevin ! Vous me connaissez maintenant !",
          alcool: "Ouais, deux trois bières, comme d'hab'.",
        },
      }),
      v('fausse-adresse', 'Fausse adresse pour faire déplacer les secours', 'DIV07', 'P3', {
        pitch: "Venez vite au 12 rue Victor-Hugo, y a un monsieur par terre qui saigne de partout !",
        bilan: "Appel suspect : description changeante, rires en fond, l'adresse n'existe pas. Contre-appel sans réponse. Pas d'engagement, numéro noté, FDO informées.",
        r: {
          quoi: "Y a un monsieur par terre, il saigne… euh… de la tête. Ou du bras. Enfin il saigne quoi !",
          saigne_abondamment: "Ouais, y a du sang partout ! (on entend rire)",
          ou_saigne: "De… de la jambe. Non, de la tête.",
          conscient: "Euh… ouais. Non. Je sais pas, je suis pas à côté.",
          aupres: "Non, je suis… je suis chez moi, je l'ai vu par la fenêtre.",
        },
      }),
      v('defi', 'Défi entre enfants', 'DIV07', 'P3', {
        pitch: "Allô… euh… c'est la police ? Euh, le SAMU ? (chuchotements : « vas-y, dis-le ! »)",
        bilan: "Enfants en train de jouer (défi), aucune urgence. Rappel de l'usage du 15, demande de passer un adulte. Appel clos.",
        contreAppel: "Allô ? Oui… pardon, c'est les enfants qui ont joué avec le téléphone, je suis désolée, je vais leur parler.",
        r: {
          quoi: "Euh… mon copain il a dit que j'osais pas vous appeler. (rires d'enfants)",
          qualite: "Je suis Théo, j'ai 9 ans.", nom_appelant: "Théo.",
          age: "Personne est malade… j'ai 9 ans, moi.",
          conscient: "Ben… personne est malade.",
          entourage: "Y a mes copains. Ma maman est dans la cuisine.",
        },
      }),
    ],
  }),

  scenario({
    id: 'renseignement',
    titre: 'Demande de renseignement',
    pitch: "Bonjour, excusez-moi de vous déranger, ce n'est pas grave du tout, c'est juste une question.",
    appelant: { nom: 'Fournier, Michèle Fournier.', qualite: "C'est pour moi." },
    patient: { sexe: 'F', age: "J'ai 62 ans.", nom: 'Michèle Fournier.' },
    reponses: {
      conscient: "Oui oui, je vais très bien, c'est juste une question.",
      douleur: "Non, je n'ai mal nulle part.",
      depuis: "Ce n'est pas un problème de santé, c'est une question.",
      quoi: "Ce n'est rien de grave, j'ai juste une question à vous poser.",
    },
    variantes: [
      v('pharmacie-garde', 'Pharmacie de garde', 'DIV02', 'P3', {
        pitch: "Bonjour, je voudrais savoir quelle est la pharmacie de garde ce soir, s'il vous plaît, j'ai une ordonnance pour mon mari.",
        bilan: "Demande de pharmacie de garde, ordonnance pour un antibiotique. Orientée vers le 3237 / le site des pharmacies de garde.",
        r: {
          quoi: "Mon mari a vu le médecin cet après-midi, il a une angine, il lui faut son antibiotique et tout est fermé.",
          traitement: "C'est de l'amoxicilline, sur l'ordonnance.",
        },
      }),
      v('numero-medecin', 'Cherche le numéro du médecin de garde', 'DIV02', 'P3', {
        pitch: "Bonjour, je cherche le numéro du médecin de garde, mon médecin est en vacances et je dois renouveler mon traitement pour la tension.",
        bilan: "Demande de médecin pour renouvellement de traitement antihypertenseur, 3 jours de réserve. Orientée vers un médecin généraliste / téléconsultation en heures ouvrables.",
        r: {
          quoi: "Il me reste trois jours de comprimés pour la tension et mon médecin est fermé jusqu'à lundi.",
          traitement: "De l'amlodipine, 5 mg le matin.", antecedents: "Juste de la tension.",
          cardiaque: "Non, juste de la tension, bien équilibrée.",
        },
      }),
      v('notice', 'Question sur un médicament', 'DIV01', 'P3', {
        pitch: "Bonjour, j'ai une question sur un médicament : est-ce que je peux prendre du Doliprane avec mon antibiotique ?",
        bilan: "Question sur une association médicamenteuse (paracétamol + amoxicilline) : pas d'interaction. Conseils donnés.",
        r: {
          quoi: "On m'a donné de l'amoxicilline pour une sinusite, et j'ai mal à la tête, je voulais savoir si je peux prendre du Doliprane avec.",
          traitement: "De l'amoxicilline depuis hier.", douleur: "Un peu mal à la tête, rien de méchant.",
          douleur_ou: "Au front, c'est la sinusite.", fievre: "Non, plus depuis ce matin.", allergies: "Non, aucune.",
        },
      }),
      v('vaccin', 'Question sur un vaccin', 'DIV01', 'P3', {
        pitch: "Bonjour, mon petit-fils a été vacciné ce matin et il a un peu de fièvre, c'est normal ?",
        bilan: "Enfant de 2 ans, fièvre à 38,2 après un vaccin, bon état général, mange et joue. Réassurance, paracétamol, surveillance, médecin traitant si persiste.",
        r: {
          quoi: "Il a eu son vaccin ce matin, là il a 38,2, mais il joue, il a mangé, il est comme d'habitude.",
          qualite: "Je suis sa grand-mère, je le garde.", sexe: 'Un petit garçon.', age: 'Il a 2 ans.',
          nom_patient: 'Noah Fournier.', temperature: '38,2.', fievre: 'Un peu, 38,2.',
          conscient: 'Oui, il joue avec ses petites voitures.', tonus: 'Oui, il est tonique, il court partout.',
          mange_boit: 'Oui, il a bien mangé.', taches: "Non, rien du tout sur la peau.", vaccins: "Oui, il a eu le rappel ce matin.",
        },
      }),
      v('analyses', 'Résultats d\'analyses', 'DIV01', 'P3', {
        pitch: "Bonjour, j'ai reçu mes résultats de prise de sang sur internet et il y a des chiffres en rouge, je m'inquiète.",
        bilan: "Résultats d'analyses légèrement anormaux (cholestérol), asymptomatique. Orientée vers son médecin traitant, pas d'urgence.",
        r: {
          quoi: "Le cholestérol est en rouge, 2,6 je crois, et je ne sais pas si c'est grave.",
          antecedents: 'Rien de particulier.', traitement: 'Rien.',
          douleur: "Non, je n'ai rien, je me sens très bien, c'est juste les chiffres.",
        },
      }),
    ],
  }),

  scenario({
    id: 'mauvais-service',
    titre: 'Appel pour un autre service',
    pitch: "Bonjour, je ne sais pas trop qui appeler, alors j'appelle le 15.",
    appelant: { nom: 'Garcia, Antoine Garcia.', qualite: "C'est pour moi, enfin pour chez moi." },
    patient: { sexe: 'H', age: "Personne n'est malade.", nom: "Personne n'est blessé." },
    reponses: {
      conscient: "Personne n'est malade, ce n'est pas pour ça.",
      respire: "Tout le monde va bien, c'est pas médical.",
      douleur: "Non, personne n'a mal.",
      sexe: "Il n'y a pas de malade.",
      quoi: "Ce n'est pas vraiment médical, mais je ne savais pas qui appeler.",
    },
    variantes: [
      v('guepes', 'Nid de guêpes', 'DIV06', 'P3', {
        pitch: "Bonjour, j'ai un nid de guêpes énorme sous le toit, il faut que quelqu'un vienne l'enlever !",
        bilan: "Nid de guêpes, personne de piqué, pas d'allergie. Réorienté vers un désinsectiseur (les pompiers ne se déplacent plus pour ça).",
        r: {
          quoi: "Il y a un nid de guêpes sous la toiture, elles rentrent dans la maison, personne n'a été piqué pour l'instant.",
          allergies: "Non, personne n'est allergique.",
        },
      }),
      v('bruit', 'Tapage chez les voisins', 'DIV06', 'P3', {
        pitch: "Oui, bonsoir, mes voisins font la fête depuis 22 heures, la musique est à fond, je n'arrive pas à dormir !",
        bilan: "Tapage nocturne, aucune personne malade ou blessée. Réorienté vers le 17.",
        r: {
          quoi: "Les voisins du dessus font une fête, il y a du bruit, des cris, ça dure depuis des heures.",
          danger: "Non, c'est juste le bruit, personne ne se bat.",
        },
      }),
      v('chat', 'Chat coincé dans un arbre', 'DIV06', 'P3', {
        pitch: "Bonjour, mon chat est coincé en haut d'un arbre depuis ce matin, il miaule, il faut que quelqu'un vienne !",
        bilan: "Animal coincé, aucun blessé. Conseils, réorienté vers les associations / un élagueur.",
        r: { quoi: "Mon chat est monté dans le chêne du jardin et il n'arrive plus à descendre, ça fait des heures." },
      }),
      v('panne-courant', 'Panne de courant, personne sous oxygène', 'DIV04', 'P2', {
        pitch: "Bonjour, il y a une panne de courant dans le quartier et ma mère a un concentrateur d'oxygène, il s'est arrêté !",
        bilan: "Femme de 79 ans sous oxygène à domicile (2 L/min), coupure de courant, bouteille de secours disponible pour 3 h. Pas de détresse. Conseils : bouteille de secours, appeler le prestataire d'oxygène ; rappeler si gêne.",
        r: {
          quoi: "Le courant est coupé et le concentrateur de ma mère ne marche plus. Elle a de l'oxygène tout le temps.",
          qualite: 'Je suis son fils.', sexe: 'Une femme.', age: 'Elle a 79 ans.', nom_patient: 'Rosa Garcia.',
          conscient: 'Oui, elle va bien pour l\'instant, elle me parle.', respire: "Oui, pour l'instant elle respire bien.",
          oxygene: "Elle a 2 litres en permanence, on a une petite bouteille de secours.",
          antecedents: 'Elle a une insuffisance respiratoire, elle a beaucoup fumé.',
          douleur: 'Non.', levres_bleues: 'Non, elle a sa couleur normale.',
        },
      }),
      v('serrurier', 'Porte claquée, enfant à l\'intérieur', 'CIRC12', 'P2', {
        pitch: "Bonjour, j'ai claqué la porte et mon bébé de 8 mois est à l'intérieur, il dort, je ne peux plus rentrer !",
        bilan: "Porte claquée, nourrisson de 8 mois seul à l'intérieur, endormi dans son lit, pas de danger immédiat (pas de cuisson, pas de bain). Transfert aux pompiers pour ouverture de porte.",
        r: {
          quoi: "La porte a claqué avec les clés dedans, mon bébé est dans son lit, il dort. J'étais sortie mettre la poubelle.",
          qualite: 'Je suis sa maman.', sexe: 'Un petit garçon.', age: 'Il a 8 mois.', nom_patient: 'Lucas Garcia.',
          nom_appelant: 'Garcia, Inès Garcia.', conscient: "Il dort, je l'entends pas pleurer.",
          respire: "Je pense, il dormait tranquillement.", danger: "Non, rien sur le feu, pas de bain qui coule.",
          aupres: "Non, je suis devant la porte, dehors.",
        },
      }),
    ],
  }),

  // Appels pour les sapeurs-pompiers arrivés au 15 : personne de malade ni de
  // blessé, la bonne réponse est le transfert au 18 (CTA-CODIS).
  scenario({
    id: 'pour-les-pompiers',
    titre: 'Appel qui relève des pompiers',
    pitch: "Bonjour, je ne sais pas si c'est vous qu'il faut appeler, mais il se passe quelque chose chez moi.",
    appelant: { nom: 'Lambert, Sophie Lambert.', qualite: "J'habite là, c'est moi qui ai vu." },
    patient: { sexe: 'F', age: "Personne n'est malade.", nom: "Personne n'est blessé." },
    reponses: {
      conscient: "Personne n'est malade, ce n'est pas pour ça.",
      respire: "Oui, tout le monde va bien.",
      douleur: "Non, personne n'a mal.",
      sexe: "Il n'y a pas de malade.",
      saigne_abondamment: "Non, personne n'est blessé.",
      quoi: "Personne n'est blessé, mais il faut que quelqu'un vienne.",
    },
    variantes: [
      v('gaz', 'Odeur de gaz dans l\'immeuble', 'DIV06', 'P2', {
        pitch: "Bonjour, ça sent très fort le gaz dans la cage d'escalier, je ne sais pas qui appeler !",
        bilan: "Forte odeur de gaz dans les parties communes d'un immeuble, personne de malade ni de blessé. Transfert aux pompiers (CTA) ; conseils : ne pas toucher aux interrupteurs, aérer, sortir de l'immeuble.",
        r: {
          quoi: "Ça sent le gaz dans tout l'escalier, surtout au deuxième. Personne n'est malade, mais ça m'inquiète.",
          danger: "Je ne sais pas… ça sent vraiment fort. Je suis sortie sur le palier.",
          entourage: "Il y a d'autres gens dans l'immeuble, oui, des familles.",
        },
      }),
      v('fumee', 'Fumée chez le voisin absent', 'DIV06', 'P2', {
        pitch: "Bonjour, il y a de la fumée qui sort de sous la porte de mon voisin, il est parti en vacances !",
        bilan: "Fumée sortant d'un appartement inoccupé (voisin en vacances), personne à l'intérieur selon l'appelante, personne d'incommodé. Transfert aux pompiers (CTA) ; conseils : ne pas ouvrir, s'éloigner, fermer sa porte.",
        r: {
          quoi: "Ça fume sous sa porte, ça sent le brûlé dans le couloir. Il est parti hier, il n'y a personne chez lui.",
          danger: "Je ne sais pas si c'est grave, je n'ai pas ouvert. Ça sent le brûlé.",
          respire: "Moi oui, ça va, je suis dans le couloir, ça pique un peu les yeux.",
        },
      }),
      v('cave-inondee', 'Cave inondée', 'DIV06', 'P3', {
        pitch: "Bonjour, ma cave est inondée, il y a quarante centimètres d'eau, il faut pomper !",
        bilan: "Cave inondée après un orage, personne de blessé, pas d'électricité à proximité de l'eau. Transfert aux pompiers (CTA).",
        r: {
          quoi: "Avec l'orage, l'eau est rentrée dans la cave, il y en a jusqu'aux genoux. Personne n'est blessé.",
          danger: "Non, j'ai coupé le courant au disjoncteur, je ne descends pas.",
        },
      }),
      v('arbre', 'Arbre tombé sur la route', 'DIV06', 'P3', {
        pitch: "Bonjour, avec le vent un gros platane est tombé en travers de la route devant chez moi !",
        bilan: "Arbre tombé en travers de la chaussée après un coup de vent, aucun véhicule touché, personne de blessé. Transfert aux pompiers (CTA).",
        r: {
          quoi: "Le platane est couché sur toute la route, les voitures ne passent plus. Il n'y avait personne dessous.",
          danger: "Les voitures arrivent vite dans le virage, il fait nuit, elles risquent de taper dedans.",
        },
      }),
      v('feu-garrigue', 'Fumée dans la garrigue', 'DIV06', 'P2', {
        pitch: "Bonjour, je vois de la fumée dans la garrigue derrière le lotissement, ça a l'air de grossir !",
        bilan: "Départ de feu de végétation aperçu à environ 500 m des habitations, personne de menacé pour l'instant, personne de blessé. Transfert aux pompiers (CTA) ; conseils : rester chez soi, fermer les volets, ne pas aller voir.",
        r: {
          quoi: "Il y a une colonne de fumée blanche, puis grise, dans les pins derrière les maisons. Le vent pousse vers nous.",
          danger: "Pour l'instant c'est loin, cinq cents mètres peut-être. Mais ça grossit.",
          entourage: "Mon mari est là, et les voisins sont sortis regarder.",
        },
      }),
    ],
  }),

  scenario({
    id: 'inquiet',
    titre: 'Inquiétude sans gravité',
    pitch: "Bonjour, je suis désolé d'appeler pour ça, mais je m'inquiète.",
    appelant: { nom: 'Lambert, Hugo Lambert.', qualite: "C'est pour moi." },
    patient: { sexe: 'H', age: "J'ai 28 ans.", nom: 'Hugo Lambert.' },
    reponses: {
      conscient: 'Oui oui, je vais bien, je vous parle.',
      respire: 'Oui, normalement.',
      antecedents: 'Rien du tout, je suis en bonne santé.',
      traitement: 'Rien.',
      evolution: "C'est pareil, ça ne bouge pas.",
    },
    variantes: [
      v('internet', 'A lu des choses sur internet', 'DIV01', 'P3', {
        pitch: "Bonjour, j'ai un bouton sur le bras, j'ai regardé sur internet et ils disent que ça peut être un cancer, j'ai peur !",
        bilan: "Homme de 28 ans, lésion cutanée banale depuis 3 jours, aucun signe de gravité. Anxiété. Réassurance, médecin traitant.",
        r: {
          quoi: "J'ai un petit bouton rouge sur le bras depuis trois jours, j'ai lu sur internet que ça pouvait être grave et je n'arrive plus à dormir.",
          depuis: 'Trois jours.', douleur: "Non, ça gratte un peu, c'est tout.", fievre: 'Non.',
          douleur_ou: 'Au bras, mais ça ne fait pas vraiment mal.',
        },
      }),
      v('rhume', 'Rhume', 'META03', 'P3', {
        pitch: "Bonjour, j'ai le nez qui coule, je tousse un peu, et je voulais savoir si je devais aller aux urgences.",
        bilan: "Homme de 28 ans, rhinopharyngite depuis 2 jours, 37,8, bon état général. Conseils, pas de consultation en urgence.",
        r: {
          quoi: "J'ai le nez bouché, je tousse un peu, j'ai 37,8, je suis un peu fatigué.",
          depuis: 'Deux jours.', temperature: '37,8.', fievre: 'Un peu, 37,8.',
          toux: 'Oui, un peu, une toux sèche.', douleur: 'Un peu mal à la gorge.', douleur_ou: 'À la gorge.',
        },
      }),
      v('moustique', 'Piqûre de moustique', 'TRAU12', 'P3', {
        pitch: "Bonjour, je me suis fait piquer par un moustique et ça a fait une grosse plaque rouge, c'est dangereux ?",
        bilan: "Réaction locale à une piqûre d'insecte (plaque de 4 cm), aucun signe général. Conseils : froid, antihistaminique, surveillance.",
        r: {
          quoi: "Une piqûre de moustique sur le mollet, c'est rouge et gonflé, grand comme une pièce de deux euros, ça gratte.",
          depuis: 'Ce matin.', allergies: 'Non, aucune.', respire: "Oui, très bien, je n'ai rien d'autre.",
          douleur: "Ça gratte surtout.", douleur_ou: 'Au mollet.', visage: "Non, rien au visage.",
        },
      }),
      v('coeur-bat', 'Sent son cœur battre après un café', 'CARD02', 'P3', {
        pitch: "Bonjour, je sens mon cœur battre fort depuis tout à l'heure, j'ai bu trois cafés, j'ai peur de faire une crise cardiaque.",
        bilan: "Homme de 28 ans, palpitations après excès de caféine, pouls régulier à 95, pas de douleur ni malaise. Réassurance, conseils, consultation si récidive.",
        r: {
          quoi: "J'ai bu trois grands cafés pour réviser, et là je sens mon cœur qui tape, ça m'a fait peur.",
          palpitations: "Oui, je le sens battre, mais c'est régulier.", douleur: 'Non, pas de douleur.',
          frequence: 'Je compte 95 à peu près, régulier.', sueurs: 'Non.', pc: 'Non.', depuis: 'Une heure.',
        },
      }),
      v('cauchemar', 'Angoisse au réveil', 'PSY04', 'P3', {
        pitch: "Bonjour… j'ai fait un cauchemar, je me suis réveillé en sueur, et j'ai peur d'être malade.",
        bilan: "Homme de 28 ans, réveil anxieux après un cauchemar, aucun symptôme physique, s'est calmé pendant l'appel. Réassurance.",
        r: {
          quoi: "Je me suis réveillé en sursaut, j'avais le cœur qui battait, j'étais en sueur. Là ça va mieux mais j'avais peur.",
          sueurs: "C'était au réveil, là ça va.", douleur: 'Non.', evolution: "Ça va déjà mieux en vous parlant.",
          depuis: "Un quart d'heure.", palpitations: "Au réveil, oui. Là c'est calmé.",
        },
      }),
    ],
  }),

  scenario({
    id: 'administratif',
    titre: 'Demande administrative ou de soins programmés',
    pitch: "Bonjour, j'appelle pour une démarche, je ne sais pas si c'est le bon numéro.",
    appelant: { nom: 'Petit, Nadine Petit.', qualite: "C'est pour moi." },
    patient: { sexe: 'F', age: "J'ai 47 ans.", nom: 'Nadine Petit.' },
    reponses: {
      conscient: 'Oui, je vais bien.',
      douleur: "Non, ce n'est pas pour une douleur.",
      quoi: "Ce n'est pas une urgence, c'est pour une démarche.",
    },
    variantes: [
      v('ordonnance', 'Renouvellement d\'ordonnance', 'DIV02', 'P3', {
        pitch: "Bonjour, je voudrais qu'un médecin me refasse mon ordonnance, j'ai oublié de la renouveler.",
        bilan: "Demande de renouvellement d'ordonnance (traitement thyroïdien), réserve de 5 jours. Orientée vers médecin traitant / pharmacien (dépannage).",
        r: { quoi: "Je prends du Lévothyrox, il me reste cinq comprimés, et mon ordonnance est périmée.", traitement: 'Lévothyrox 75.' },
      }),
      v('certificat', 'Certificat médical pour le sport', 'DIV01', 'P3', {
        pitch: "Bonjour, il me faut un certificat médical pour le club de foot de mon fils pour demain, vous pouvez m'en faire un ?",
        bilan: "Demande de certificat de non contre-indication au sport. Pas du ressort du 15, orientée vers le médecin traitant.",
        r: {
          quoi: "Le club demande un certificat pour demain, sinon il ne peut pas jouer le match.",
          qualite: 'Je suis sa maman.', sexe: 'Un garçon.', age: 'Il a 11 ans.', nom_patient: 'Enzo Petit.',
        },
      }),
      v('arret-travail', 'Arrêt de travail', 'DIV01', 'P3', {
        pitch: "Bonjour, j'ai une gastro depuis hier, il me faudrait un arrêt de travail pour mon patron.",
        bilan: "Gastro-entérite depuis 24 h, boit, pas de signe de déshydratation. Conseils, orientée vers son médecin / téléconsultation pour l'arrêt de travail.",
        r: {
          quoi: "J'ai eu la diarrhée toute la nuit, j'ai vomi deux fois, là ça va un peu mieux mais je ne peux pas aller travailler.",
          vomissements: 'Deux fois hier soir, plus depuis.', selles: 'Oui, de la diarrhée, plusieurs fois.',
          mange_boit: "Je bois de l'eau, oui, je garde.", fievre: 'Non.', depuis: 'Depuis hier soir.',
          douleur: 'Un peu mal au ventre.', douleur_ou: 'Au ventre.', ventre: 'Un peu de crampes.',
        },
      }),
      v('transport-rdv', 'Transport pour un rendez-vous', 'DIV03', 'P3', {
        pitch: "Bonjour, j'ai une IRM demain matin à l'hôpital et je n'ai personne pour m'emmener, vous pouvez m'envoyer une ambulance ?",
        bilan: "Demande de transport pour une consultation programmée. Pas d'urgence, orientée vers les sociétés d'ambulances / taxi conventionné avec prescription médicale.",
        r: {
          quoi: "J'ai mon IRM du genou demain à 9 heures, je ne conduis pas et mon fils travaille.",
          douleur: 'Un peu au genou, comme d\'habitude.', douleur_ou: 'Au genou droit.',
          se_lever: 'Oui, je marche avec une canne.',
        },
      }),
      v('dossier', 'Demande de son dossier médical', 'DIV01', 'P3', {
        pitch: "Bonjour, vous êtes venus chez ma mère la semaine dernière, je voudrais savoir ce que le médecin a dit.",
        bilan: "Demande de communication d'un dossier de régulation. Orientée vers la procédure écrite (secret médical, demande au service).",
        r: {
          quoi: "Le SAMU est venu chez ma mère mardi, elle est rentrée de l'hôpital, je voudrais savoir ce qui s'est passé.",
          qualite: "Je suis sa fille.", sexe: 'Une femme.', age: 'Elle a 81 ans.',
        },
      }),
    ],
  }),

  scenario({
    id: 'detresse-sociale',
    titre: 'Détresse sociale',
    pitch: "Bonjour… je ne sais plus qui appeler…",
    appelant: { nom: 'Moreau, Patrick Moreau.', qualite: "C'est pour moi." },
    patient: { sexe: 'H', age: "J'ai 54 ans.", nom: 'Patrick Moreau.' },
    lieu: { type: 'rue' },
    moment: 'nuit',
    reponses: {
      conscient: 'Oui, je vous parle.',
      douleur: "Non, j'ai pas mal… c'est pas ça.",
      antecedents: 'Rien de spécial.',
    },
    variantes: [
      v('froid-dehors', 'Sans-abri qui a froid', 'DIV05', 'P3', {
        pitch: "Bonsoir… je dors dehors, il fait trop froid cette nuit, le 115 ne répond pas…",
        bilan: "Homme de 54 ans sans domicile, pas de plainte somatique, conscient, cohérent, pas d'hypothermie. Mise en relation avec le 115 / maraude.",
        r: {
          quoi: "Je dors dehors depuis deux mois, cette nuit il gèle, j'ai appelé le 115 mais c'est toujours occupé.",
          froid: "J'ai froid mais ça va, j'ai des couvertures.", alcool: 'Une bière, pas plus.',
          lieu: 'Sous l\'abri de bus, devant la gare.',
        },
      }),
      v('expulse', 'Expulsé de son logement', 'DIV05', 'P3', {
        pitch: "Bonjour, on m'a expulsé de mon appartement aujourd'hui, je suis à la rue avec mes affaires, je ne sais pas où aller.",
        bilan: "Homme de 54 ans, expulsion locative, pas de problème médical, pas d'idée suicidaire. Orienté vers le 115 et le CCAS.",
        r: {
          quoi: "L'huissier est venu ce matin, ils ont changé la serrure, je suis dehors avec deux valises.",
          idees_noires: "Non, je veux pas mourir, je veux juste un endroit pour dormir.",
        },
      }),
      v('faim', 'N\'a pas mangé depuis deux jours', 'DIV05', 'P3', {
        pitch: "Bonjour… j'ai pas mangé depuis deux jours, j'ai plus d'argent, je me sens faible.",
        bilan: "Homme de 54 ans, précarité, jeûne de 48 h, asthénie, pas de malaise ni de signe de gravité. Orienté vers les restos du cœur / maraude, rappel si malaise.",
        r: {
          quoi: "J'ai plus rien, j'ai pas mangé depuis avant-hier, je suis fatigué, j'ai la tête qui tourne un peu quand je me lève.",
          diabete: 'Non.', pc: 'Non, je suis pas tombé.', mange_boit: "Je bois de l'eau à la fontaine.",
        },
      }),
      v('isolement', 'Personne isolée qui veut parler', 'PSY05', 'P3', {
        pitch: "Bonsoir… excusez-moi… je suis tout seul depuis que ma femme est partie, j'avais besoin de parler à quelqu'un.",
        bilan: "Homme de 54 ans isolé après une séparation, tristesse, pas d'idée suicidaire, pas de plainte somatique. Écoute, orientation médecin traitant et ligne d'écoute.",
        r: {
          quoi: "Ma femme est partie il y a un mois, je suis seul le soir, je tourne en rond… j'avais juste besoin d'entendre quelqu'un.",
          idees_noires: "Non… non, je ne ferais pas de bêtise. J'ai mes enfants.", lieu: 'Chez moi, dans mon appartement.',
          suivi_psy: 'Non, jamais.', alcool: 'Un verre de vin ce soir.',
        },
      }),
      v('violence-rue', 'Femme à la rue avec enfants', 'DIV05', 'P2', {
        pitch: "Bonsoir, je suis dehors avec mes deux enfants, mon mari nous a mis à la porte, il fait nuit, il fait froid…",
        bilan: "Femme de 34 ans et deux enfants (4 et 7 ans) mis à la porte par le conjoint, pas de blessé, enfants couverts. Orientation 115 en urgence, FDO informées (violences intrafamiliales).",
        r: {
          quoi: "Mon mari a crié, il nous a jetés dehors, les enfants pleurent, on n'a nulle part où aller.",
          nom_appelant: 'Moreau, Samia Moreau.', qualite: "C'est pour moi et mes enfants.", sexe: 'Une femme.',
          age: "J'ai 34 ans, mes enfants 4 et 7 ans.", nom_patient: 'Samia Moreau.',
          saigne_abondamment: "Non, il ne nous a pas frappés ce soir.", danger: "Il est à l'intérieur, on est devant l'immeuble.",
          entourage: 'Mes deux enfants sont avec moi.',
        },
      }),
    ],
  }),

  scenario({
    id: 'annulation',
    titre: 'Rappel pour annuler ou rassurer',
    pitch: "Allô, oui, j'ai appelé tout à l'heure, en fait ça va mieux.",
    appelant: { nom: 'Robert, Christine Robert.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 58 ans.', nom: 'Gérard Robert.' },
    reponses: {
      conscient: 'Oui, il est conscient, il me parle normalement.',
      evolution: "Ça va beaucoup mieux, c'est passé.",
      deja_arrive: "Oui, j'ai déjà appelé tout à l'heure, mais ça a coupé.",
    },
    variantes: [
      v('malaise-passe', 'Malaise passé, veut annuler', 'CARD04', 'P2', {
        pitch: "Allô, j'ai appelé il y a dix minutes pour mon mari qui avait fait un malaise, mais c'est bon, il est debout, vous pouvez annuler.",
        bilan: "Homme de 58 ans, malaise avec perte de connaissance brève il y a 15 min, récupéré, mais antécédent d'infarctus et douleur thoracique avant le malaise. Évaluation par un médecin nécessaire malgré l'amélioration.",
        r: {
          quoi: "Il est tombé dans les pommes à table, quelques secondes, et là il est debout, il dit que ça va.",
          pc: 'Oui, quelques secondes.', douleur: "Il dit qu'il avait un peu mal à la poitrine avant, mais là plus.",
          douleur_ou: "À la poitrine, avant le malaise.", antecedents: 'Il a fait un infarctus il y a cinq ans, il a un stent.',
          cardiaque: 'Oui, un infarctus, il a un stent.', traitement: 'Kardegic et bisoprolol.',
        },
      }),
      v('enfant-rendormi', 'Enfant qui s\'est rendormi', 'PED01', 'P3', {
        pitch: "Allô, j'ai appelé tout à l'heure pour ma fille qui avait de la fièvre, elle a pris son Doliprane et elle s'est rendormie, je voulais vous dire que ça va.",
        bilan: "Enfant de 3 ans, fièvre à 39 ayant cédé sous paracétamol, rendormie calmement, réveillable, sans signe de gravité. Conseils de surveillance, médecin traitant demain.",
        r: {
          quoi: "Elle avait 39 tout à l'heure, je lui ai donné du Doliprane, là elle dort tranquille.",
          qualite: 'Je suis sa maman.', sexe: 'Une petite fille.', age: 'Elle a 3 ans.', nom_patient: 'Jade Robert.',
          conscient: "Elle dort, mais elle s'est réveillée quand je l'ai touchée, elle m'a regardée.",
          taches: 'Non, je l\'ai regardée, rien.', temperature: 'Là 38, elle avait 39.', fievre: 'Oui, ça baisse.',
          tonus: "Elle se réveille bien, elle râle quand je la touche.",
        },
      }),
      v('retrouve', 'Personne âgée retrouvée', 'NEUR04', 'P3', {
        pitch: "Allô, c'est pour annuler, on a retrouvé mon père, il était chez la voisine.",
        bilan: "Homme âgé désorienté retrouvé chez une voisine, sans blessure, comme d'habitude selon la famille. Annulation de la recherche, conseils.",
        r: {
          quoi: "Il était parti faire un tour, il s'est perdu, la voisine l'a fait rentrer chez elle. Il va bien.",
          qualite: 'Je suis sa fille.', age: 'Il a 84 ans.', oriente: "Pas trop, mais c'est son état habituel, il a Alzheimer.",
          antecedents: "Il a la maladie d'Alzheimer.", chute: "Non, il n'est pas tombé.",
        },
      }),
      v('glycemie', 'Hypoglycémie resucrée', 'META01', 'P3', {
        pitch: "Allô, j'avais appelé pour mon mari diabétique qui était bizarre, je lui ai donné du jus d'orange, il va mieux, il me parle normalement.",
        bilan: "Homme de 58 ans, diabétique insuliné, hypoglycémie resucrée par l'entourage, glycémie remontée à 1,40, conscient et orienté. Conseils : collation, surveillance, rappel si récidive.",
        r: {
          quoi: "Il était tout bizarre, en sueur, je lui ai donné un grand verre de jus d'orange et un morceau de pain, il est redevenu normal.",
          diabete: 'Oui, sous insuline.', glycemie_mesuree: '1,40 maintenant, il était à 0,45.',
          oriente: 'Oui, il sait où il est, il plaisante même.', sueurs: "Il était en sueur, plus maintenant.",
          traitement: "De l'insuline, Lantus et Novorapid.",
        },
      }),
      v('dispute', 'Dispute terminée', 'VIOL01', 'P3', {
        pitch: "Allô, j'avais appelé parce que mes voisins se battaient, c'est fini, ils sont rentrés chez eux.",
        bilan: "Rixe entre voisins terminée, pas de blessé visible selon le témoin. Annulation, FDO informées.",
        r: {
          quoi: "Ils se sont disputés dans la cour, ils se sont un peu poussés, et là ils sont rentrés chacun chez eux.",
          qualite: 'Je suis la voisine.', aupres: "Non, je les ai vus de ma fenêtre.", saigne_abondamment: "Non, j'ai pas vu de sang.",
          conscient: 'Oui, ils sont rentrés chez eux en marchant.',
        },
      }),
    ],
  }),

  scenario({
    id: 'appel-silencieux',
    titre: 'Appel silencieux ou difficile',
    pitch: '… (silence, respiration) …',
    appelant: { nom: '… (pas de réponse) …', qualite: '… (silence) …' },
    patient: { sexe: 'F', age: '… (silence) …', nom: '… (pas de réponse) …' },
    reponseParDefaut: '… (silence) …',
    reponses: {
      conscient: '… (une respiration) …',
      respire: '… (on entend respirer) …',
      quoi: '… (silence) …',
    },
    variantes: [
      v('violences', 'Femme en danger qui ne peut pas parler (répond en tapotant)', 'VIOL02', 'P1', {
        pitch: "… (silence… une respiration retenue… au loin, une voix d'homme qui crie) …",
        bilan: "Femme de 31 ans victime de violences conjugales, ne peut pas parler, conjoint présent et armé (couteau), blessée au visage. Code oui/non par tapotements, questions fermées, localisation par géolocalisation. FDO engagées en urgence, consigne de rester cachée.",
        prevenir: ['FDO'],
        contreAppel: "… (on décroche… silence… une respiration… puis on raccroche) …",
        autres: "… (silence… une respiration retenue) …",
        // Elle ne peut que tapoter (1 coup : oui, 2 coups : non), une fois le code donné.
        tapote: {
          conscient: 'oui', respire: 'oui', respire_normal: 'oui', danger: 'oui', arme: 'oui', douleur: 'oui',
          saigne_abondamment: 'non', quantite: 'non', tete: 'oui', pc: 'non', chute: 'oui', ventre: 'oui', se_lever: 'oui',
          entourage: 'oui', aupres: 'oui', autres_secours: 'non', ouvrir: 'non', secours_place: 'non',
          enceinte: 'non', alcool: 'non', deja_arrive: 'oui', evolution: 'oui', idees_noires: 'non', vomit_sang: 'non',
          'p:cachee': 'oui', 'p:enfants': 'oui', 'p:sortir': 'non', 'p:armee_lui': 'oui', 'p:il_a_bu': 'oui', 'p:porte': 'oui',
        },
        precisions: [
          { id: 'cachee', label: 'Cachée, à l\'abri ?', texte: 'Êtes-vous dans une pièce à l\'abri, enfermée ?', reponse: '(toc)' },
          { id: 'enfants', label: 'Des enfants ?', texte: 'Y a-t-il des enfants dans le logement ?', reponse: '(toc)' },
          { id: 'sortir', label: 'Pouvez-vous sortir ?', texte: 'Pouvez-vous sortir du logement sans danger ?', reponse: '(toc… toc)' },
          { id: 'armee_lui', label: 'Il est armé ?', texte: 'Est-ce que lui, il a une arme ? Un couteau ?', reponse: '(toc)' },
          { id: 'il_a_bu', label: 'Il a bu ?', texte: 'Est-ce qu\'il a bu ?', reponse: '(toc)' },
          { id: 'porte', label: 'Porte d\'entrée fermée ?', texte: 'La porte d\'entrée est-elle fermée à clé ?', reponse: '(toc)' },
        ],
        r: {
          quoi: "… (silence : elle ne peut pas répondre ; une voix d'homme crie au loin) …",
          conscient: '(toc)', respire: '(toc)', danger: '(toc)', arme: '(toc)', douleur: '(toc)',
          saigne_abondamment: '(toc… toc)', ou_saigne: '… (silence) …', nom_appelant: '… (silence) …', qualite: '… (silence) …',
          age: '… (silence) …', sexe: '… (silence) …', adresse: '… (silence : elle ne peut pas le dire) …', commune: '… (silence) …',
          douleur_ou: '… (silence) …', entourage: '(toc)', aupres: '(toc)',
        },
      }),
      v('aphasie', 'AVC : ne peut plus parler', 'NEUR01', 'P0', {
        pitch: "… (des sons incompréhensibles) … mmh… ah… …",
        bilan: "Femme de 67 ans seule à domicile, aphasie brutale, appel téléphonique sans parole intelligible, localisée par l'opérateur téléphonique. Suspicion d'AVC, alerte thrombolyse, SMUR.",
        autres: '… mmh… ah… (aucun mot ne sort) …',
        r: {
          adresse: "… (elle n'arrive pas à le dire ; l'opérateur téléphonique localise la ligne : {adresse}) …",
          commune: "… (localisation de la ligne : {commune}) …",
          quoi: '… mmh… ah… (des sons qui ne forment pas des mots) …',
          conscient: '… mmh… oui… (elle essaie de répondre) …', parole: '… ah… euh… (aucun mot ne sort) …',
          respire: '… (on entend une respiration normale) …', age: '… mmh… (elle ne peut pas le dire) …',
          nom_appelant: '… (des sons) …', qualite: '… (elle tape sur le téléphone) …',
        },
      }),
      v('poche-nuit', 'Appel de poche en soirée', 'DIV07', 'P3', {
        pitch: "… (musique forte, des voix, des rires) …",
        bilan: "Appel de poche (bar, musique). Contre-appel : la personne s'excuse, tout va bien.",
        contreAppel: "Allô ? Hein ? Ah… non non, j'ai rien appelé, ça a dû partir dans ma poche, désolée ! Bonne soirée !",
        autres: '… (musique, des voix au loin, des rires) …',
        r: {
          quoi: '… (musique, des verres qui trinquent) …', conscient: '… (des éclats de rire) …',
          respire: '… (de la musique) …',
        },
      }),
      v('sourde', 'Personne sourde', 'DIV01', 'P2', {
        pitch: "(une voix forte et difficile à comprendre) Je suis sourde ! Mon mari… tombé ! Écrivez SMS !",
        bilan: "Homme de 72 ans tombé à domicile, conscient, douleur de hanche, appel passé par son épouse sourde (communication difficile). Bascule vers le 114 (SMS/visio), VSAV engagé.",
        r: {
          quoi: '(voix forte) Mon mari… tombé ! Il a mal… la hanche ! Je n\'entends pas, je suis sourde !',
          qualite: '(voix forte) Sa femme ! Sourde !', sexe: '(voix forte) Mon mari !', age: '(voix forte) 72 !',
          conscient: '(voix forte) Oui… il parle !', douleur: '(voix forte) Oui ! La hanche !', douleur_ou: '(voix forte) La hanche !',
          se_lever: '(voix forte) Non ! Pas debout !', chute: '(voix forte) Oui ! Tombé !',
        },
      }),
      v('enfant-cache', 'Enfant caché qui chuchote', 'VIOL01', 'P1', {
        pitch: "(chuchoté, une petite voix) … allô… papa il crie… il tape maman…",
        bilan: "Enfant de 8 ans caché dans sa chambre, violences en cours entre les parents, mère frappée. Adresse obtenue, FDO engagées en urgence, consigne de rester caché.",
        r: {
          quoi: "(chuchoté) Papa il a bu… il crie… il a tapé maman… elle pleure…",
          qualite: "(chuchoté) Je suis Léo…", nom_appelant: '(chuchoté) Léo…', age: "(chuchoté) Maman elle a 35 ans… moi j'ai 8 ans…",
          sexe: '(chuchoté) Maman…', danger: '(chuchoté) Oui… il est très en colère…', aupres: '(chuchoté) Non… je suis caché dans ma chambre…',
          conscient: "(chuchoté) Je sais pas… elle pleure…", adresse: '(chuchoté) {adresse}…', commune: '(chuchoté) {commune}…',
        },
      }),
    ],
  }),

  scenario({
    id: 'dentaire',
    titre: 'Problème dentaire',
    pitch: "Bonjour, j'ai une rage de dents, je n'en peux plus, aucun dentiste ne répond.",
    appelant: { nom: 'Leroy, Mathieu Leroy.', qualite: "C'est pour moi." },
    patient: { sexe: 'H', age: "J'ai 36 ans.", nom: 'Mathieu Leroy.' },
    reponses: {
      conscient: "Oui, mais j'ai vraiment mal.",
      douleur: "Oui, une douleur atroce, ça lance.",
      douleur_ou: 'À une dent du fond, en bas à droite.',
      antecedents: 'Rien.',
    },
    variantes: [
      v('rage', 'Rage de dents', 'DOUL03', 'P3', {
        bilan: "Homme de 36 ans, pulpite (rage de dents) depuis la veille, pas de fièvre ni gonflement. Conseils antalgiques, orienté vers le dentiste de garde (numéro départemental).",
        r: {
          quoi: "J'ai une dent qui me lance depuis hier, j'ai pris du Doliprane mais ça ne fait rien, je ne dors pas.",
          intensite: '8 sur 10.', fievre: 'Non.', visage: "Non, ce n'est pas gonflé.", depuis: 'Depuis hier soir.',
        },
      }),
      v('abces', 'Abcès dentaire avec joue gonflée', 'DOUL03', 'P2', {
        pitch: "Bonjour, j'ai la joue qui a gonflé d'un coup, ça descend vers le cou, j'ai du mal à ouvrir la bouche et j'ai de la fièvre.",
        bilan: "Homme de 36 ans, cellulite cervico-faciale d'origine dentaire, trismus, fièvre 39, gonflement s'étendant au cou. Urgences (chirurgie maxillo-faciale) rapidement.",
        r: {
          quoi: "J'avais mal à une dent depuis une semaine, et depuis hier ma joue a gonflé, maintenant ça descend dans le cou et j'ai du mal à avaler.",
          temperature: '39.', fievre: 'Oui, 39.', visage: 'Oui, la joue droite est énorme, ça descend sur le cou.',
          respire: "Oui, je respire, mais j'ai du mal à avaler ma salive.", phrases: 'Oui, mais je parle mal, je n\'arrive pas à ouvrir la bouche.',
        },
      }),
      v('dent-cassee', 'Dent cassée (chute à vélo)', 'TRAU04', 'P3', {
        pitch: "Bonjour, mon fils est tombé de vélo, il s'est cassé une dent de devant, il y a un peu de sang.",
        bilan: "Enfant de 12 ans, chute de vélo avec casque, fracture d'une incisive, pas de perte de connaissance, saignement minime. Conseils (conserver le fragment dans du lait), dentiste rapidement.",
        r: {
          quoi: "Il est tombé de vélo devant la maison, il avait son casque, il s'est cassé la moitié d'une dent de devant.",
          qualite: 'Je suis son père.', sexe: 'Un garçon.', age: 'Il a 12 ans.', nom_patient: 'Tom Leroy.',
          conscient: 'Oui, il pleure un peu, il a mal à la bouche.',
          pc: "Non, il s'est relevé tout de suite, il pleurait.", tete: "Il avait son casque, il ne s'est pas tapé la tête.",
          saigne_abondamment: "Non, juste un peu à la gencive.", ou_saigne: 'À la gencive.', douleur_ou: 'À la bouche, à la dent.',
          chute: 'Oui, de son vélo.', aupres: 'Oui, il est à côté de moi.',
        },
      }),
      v('saigne-extraction', 'Saignement après extraction dentaire', 'DOUL03', 'P2', {
        pitch: "Bonjour, je me suis fait arracher une dent ce matin et ça ne s'arrête pas de saigner, je suis sous anticoagulants.",
        bilan: "Homme de 36 ans sous anticoagulant (Xarelto pour une phlébite), saignement persistant après extraction dentaire. Compression par compresse mordue 20 min ; si persistance, urgences / chirurgien-dentiste.",
        r: {
          quoi: "On m'a enlevé une dent de sagesse ce matin, et depuis ça saigne, je crache du sang, ça ne s'arrête pas.",
          saigne_abondamment: "Ça coule, pas énormément, mais ça ne s'arrête pas.", ou_saigne: 'Dans la bouche, là où il y avait la dent.',
          anticoagulants: "Oui, du Xarelto, j'ai fait une phlébite l'an dernier.", traitement: 'Du Xarelto.',
          antecedents: "Une phlébite l'année dernière.", douleur: 'Un peu, ça va.', intensite: '3 sur 10.',
        },
      }),
      v('appareil', 'Bague d\'appareil qui blesse', 'DOUL03', 'P3', {
        pitch: "Bonjour, ma fille a le fil de son appareil dentaire qui s'est détaché et qui lui pique la joue, elle pleure.",
        bilan: "Enfant de 13 ans, fil d'appareil orthodontique détaché irritant la joue, pas de saignement important. Conseils (cire orthodontique), orthodontiste dès que possible.",
        r: {
          quoi: "Le fil de son appareil est sorti de la bague, ça lui rentre dans la joue, elle a mal.",
          qualite: 'Je suis son père.', sexe: 'Une fille.', age: 'Elle a 13 ans.', nom_patient: 'Lina Leroy.',
          douleur_ou: "À la joue, à l'intérieur.", saigne_abondamment: 'Non, ça a juste un peu saigné.',
          conscient: 'Oui, elle est à côté de moi.', aupres: 'Oui, elle est à côté de moi.', intensite: '4 sur 10.',
        },
      }),
    ],
  }),

  scenario({
    id: 'erreur-medicament',
    titre: 'Erreur de médicament',
    pitch: "Bonjour, je crois que j'ai fait une erreur avec les médicaments, je m'inquiète.",
    appelant: { nom: 'Blanc, Sylvie Blanc.', qualite: 'Je suis sa fille.' },
    patient: { sexe: 'F', age: 'Elle a 83 ans.', nom: 'Jeanne Blanc.' },
    reponses: {
      conscient: 'Oui, elle est consciente, elle me parle normalement.',
      vomissements: 'Non.',
      depuis: 'Il y a une demi-heure.',
    },
    variantes: [
      v('double-dose', 'Double dose de traitement habituel', 'TOX01', 'P3', {
        pitch: "Bonjour, j'ai donné ses médicaments du matin à ma mère, et l'infirmière les lui avait déjà donnés, elle a pris deux fois sa dose.",
        bilan: "Femme de 83 ans, prise double de son traitement du matin (amlodipine 5 mg, Lévothyrox, Doliprane 1 g) sans symptôme. Avis : pas de gravité attendue, surveillance tension et vigilance, rappel si malaise.",
        r: {
          quoi: "L'infirmière lui a donné son pilulier à 8 heures, et moi je ne savais pas, je lui ai redonné à 9 heures.",
          traitement: "De l'amlodipine pour la tension, du Lévothyrox, et un Doliprane le matin.",
          produit: "Ses médicaments du matin : amlodipine, Lévothyrox, Doliprane.", quantite_prise: 'Deux fois la dose du matin.',
          heure_prise: 'À 8 heures et à 9 heures.', anticoagulants: 'Non, pas d\'anticoagulant.',
        },
      }),
      v('enfant-sirop', 'Enfant : dose de sirop en trop', 'TOX03', 'P3', {
        pitch: "Bonjour, j'ai donné du Doliprane à mon fils, et mon mari lui en a redonné une heure après sans savoir.",
        bilan: "Enfant de 4 ans (16 kg), deux doses-poids de paracétamol à une heure d'intervalle (total 30 mg/kg). Sous le seuil toxique. Réassurance, pas de nouvelle dose avant 6 h.",
        r: {
          quoi: "Il avait de la fièvre, je lui ai donné sa dose de Doliprane à 18 heures, et mon mari lui a redonné à 19 heures.",
          qualite: 'Je suis sa maman.', sexe: 'Un garçon.', age: 'Il a 4 ans.', nom_patient: 'Arthur Blanc.',
          produit: 'Du Doliprane sirop, la dose pour 16 kilos.', quantite_prise: 'Deux doses de 16 kilos.',
          heure_prise: 'À 18 heures et 19 heures.', conscient: 'Oui, il joue, il va bien.', temperature: '38,5 tout à l\'heure.',
        },
      }),
      v('anticoag', 'Double prise d\'anticoagulant', 'TOX01', 'P2', {
        pitch: "Bonjour, ma mère a pris deux fois son Previscan aujourd'hui, elle s'est trompée de jour dans son pilulier.",
        bilan: "Femme de 83 ans sous AVK (Previscan), double prise, aucun saignement. Contrôle de l'INR dans les 24-48 h, surveillance des saignements, avis du médecin traitant.",
        r: {
          quoi: "Elle a pris son Previscan ce matin, et ce soir elle l'a repris, elle s'est trompée de case.",
          anticoagulants: 'Oui, du Previscan.', traitement: 'Du Previscan, pour son cœur qui bat de travers.',
          produit: 'Previscan, un comprimé.', quantite_prise: 'Deux comprimés au lieu d\'un.',
          saigne_abondamment: 'Non, elle ne saigne pas.', antecedents: "De l'arythmie, une fibrillation.",
          cardiaque: 'Oui, une fibrillation.',
        },
      }),
      v('mauvais-pilulier', 'A pris les médicaments de son mari', 'TOX01', 'P2', {
        pitch: "Bonjour, ma mère a pris les médicaments de mon père par erreur, dont un pour le cœur, elle se sent un peu bizarre.",
        bilan: "Femme de 83 ans, ingestion des médicaments de son conjoint (bisoprolol 10 mg, Kardegic) il y a 1 h, sensation de fatigue, pouls à 52. Surveillance médicale, avis centre antipoison, VSAV/médecin.",
        r: {
          quoi: "Elle s'est trompée de pilulier, elle a pris ceux de mon père il y a une heure, et là elle dit qu'elle se sent fatiguée.",
          produit: 'Du bisoprolol 10 et du Kardegic, ceux de mon père.', quantite_prise: 'Un de chaque.',
          heure_prise: 'Il y a une heure.', frequence: 'Je compte 52.', depuis: 'Une heure.',
          evolution: 'Elle est un peu plus fatiguée.', sueurs: 'Non.', douleur: 'Non.',
        },
      }),
      v('pilule', 'Oubli de pilule', 'DIV01', 'P3', {
        pitch: "Bonjour, j'ai oublié ma pilule hier soir, qu'est-ce que je dois faire ?",
        bilan: "Femme de 24 ans, oubli de pilule de moins de 12 h. Conseils : la prendre maintenant, continuer normalement, avis pharmacien si doute.",
        r: {
          quoi: "J'ai oublié ma pilule hier soir, je m'en rends compte maintenant, je ne sais pas si je suis protégée.",
          nom_appelant: 'Blanc, Léa Blanc.', qualite: "C'est pour moi.", sexe: 'Une femme.', age: "J'ai 24 ans.",
          nom_patient: 'Léa Blanc.', conscient: 'Oui, je vais bien.', traitement: 'Juste la pilule.',
          enceinte: "Non, enfin je ne pense pas, c'est pour ça que j'appelle.",
        },
      }),
    ],
  }),
];
