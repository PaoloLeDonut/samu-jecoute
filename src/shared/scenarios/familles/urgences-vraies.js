// Urgences vitales ou graves « concrètes » : pendaison, électrisation,
// hémorragies, plaies par arme, ensevelissement, hypothermie, amputation,
// piqûres multiples… Appelants paniqués, consignes qui changent l'issue.
const { scenario, variante: v, evolution } = require('../fabrique');

module.exports = [
  scenario({
    id: 'pendaison',
    titre: 'Pendaison',
    pitch: "Venez vite ! Mon fils s'est pendu dans le garage !",
    appelant: { nom: 'Mercier, Claire Mercier.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'H', age: 'Il a 19 ans.', nom: 'Julien Mercier.' },
    lieu: { type: 'domicile', acces: 'Le portail est ouvert, le garage est sur le côté.' },
    reponses: {
      quoi: "Je l'ai trouvé pendu dans le garage, avec une corde, accroché à la poutre !",
      idees_noires: "Il était déprimé depuis sa rupture… je n'ai rien vu venir…",
      suivi_psy: "Il voyait une psychologue depuis un mois.",
      antecedents: 'Une dépression, depuis cet été.',
      aupres: 'Oui, je suis à côté de lui !',
    },
    variantes: [
      v('acr', 'Pendaison, arrêt cardiaque', 'PSY02', 'P0', {
        bilan: "Homme de 19 ans retrouvé pendu, décroché par la mère, en arrêt cardio-respiratoire. RCP débutée par la famille guidée par l'ARM. SMUR.",
        flash: 'Pendaison, ACR, RCP en cours. SMUR.',
        r: {
          conscient: "Non ! Il ne répond pas, il est tout mou !", respire: "Non… non, il ne respire pas !",
          couleur: 'Il est tout violet, le visage gonflé !', levres_bleues: 'Oui, violettes !',
          depuis: "Je ne sais pas, je l'ai trouvé il y a une minute, il était parti il y a une demi-heure.",
          entourage: 'Mon mari est là, il a coupé la corde.',
        },
      }),
      v('decroche-conscient', 'Décroché, conscient', 'PSY02', 'P1', {
        pitch: "Mon fils a essayé de se pendre, mon mari l'a décroché, il respire, il pleure !",
        bilan: "Homme de 19 ans, tentative de pendaison, décroché rapidement, pas de perte de connaissance prolongée, conscient, sillon cervical, dysphonie. Bilan lésionnel cervical, transport médicalisé, évaluation psychiatrique.",
        flash: 'Tentative de pendaison, conscient, sillon cervical, voix rauque. Demande avis.',
        r: {
          quoi: "Il était debout sur un tabouret avec une corde au cou, mon mari l'a attrapé et l'a décroché tout de suite.",
          conscient: 'Oui, il pleure, il nous parle.', respire: 'Oui, il respire vite, il tousse.',
          parole: 'Sa voix est cassée, toute rauque.', nuque: "Il a une marque rouge autour du cou, il a mal au cou.",
          pc: "Non, je ne crois pas, il n'est pas resté pendu.", douleur_ou: 'Au cou.',
        },
      }),
      v('inconscient-respire', 'Décroché, inconscient qui respire', 'PSY02', 'P0', {
        pitch: "Mon fils s'est pendu ! On l'a décroché, il respire mais il ne se réveille pas !",
        bilan: "Homme de 19 ans, pendaison, décroché par la famille, inconscient, respire (ronflement), mis en PLS. SMUR, intubation, scanner cervical et cérébral.",
        flash: 'Pendaison, inconscient, ventilation spontanée. SMUR.',
        clinique: evolution('pls', 60, {
          reponse: "Je le mets sur le côté… voilà… il respire mieux, ça ronfle moins.",
          mieux: { reponses: { respire: 'Oui, il respire, ça ronfle moins sur le côté.' } },
          pire: {
            annonce: "Il respire de plus en plus mal, ça gargouille !",
            reponses: { respire: 'Très mal, ça gargouille, il fait des bruits !', bruit: 'Oui, ça gargouille !' },
            consigne: 'pls', reponseConsigne: "Je le tourne… ça coule de sa bouche… il respire un peu mieux.",
          },
        }),
        r: {
          conscient: "Non, il ne répond pas, il a les yeux fermés.", respire: 'Oui, il respire mais il ronfle fort.',
          bruit: 'Oui, il ronfle.', yeux: 'Non.', bouge: 'Non, il ne bouge pas.',
        },
      }),
      v('deces', 'Pendaison ancienne, décès évident', 'ACR05', 'P1', {
        pitch: "(en pleurs) Mon fils… il est pendu dans le garage… il est froid…",
        bilan: "Homme de 19 ans retrouvé pendu, rigidité cadavérique, décès ancien évident. Pas de RCP. Médecin pour constat, FDO (obstacle médico-légal), soutien de la famille.",
        r: {
          conscient: 'Non… il est mort… il est froid…', respire: 'Non…',
          froid: "Il est glacé… il est tout raide…", depuis: "Il n'est pas rentré hier soir… on le croyait chez un ami…",
          couleur: 'Il est tout gris… violet…',
        },
      }),
      v('telephone', 'Annonce de pendaison au téléphone', 'PSY01', 'P1', {
        pitch: "Mon fils vient de m'appeler, il m'a dit qu'il allait se pendre et il a raccroché !",
        bilan: "Homme de 19 ans annonçant une pendaison au téléphone à sa mère, à son domicile, injoignable. Engagement des secours et des FDO en urgence.",
        r: {
          quoi: "Il m'a appelée en pleurant, il m'a dit adieu, qu'il allait se pendre, et il a raccroché. Il ne répond plus !",
          aupres: "Non ! Il est chez lui, dans son studio, je suis au travail !", conscient: "Je ne sais pas, il ne répond plus !",
          respire: "Je ne sais pas, je ne suis pas avec lui !", adresse: 'Il habite {adresse}, au premier.',
          danger: "Il a dit qu'il avait une corde.",
        },
      }),
    ],
  }),

  scenario({
    id: 'electrisation',
    titre: 'Électrisation',
    pitch: "Il a pris le courant ! Il a pris une décharge !",
    appelant: { nom: 'Roux, Émilie Roux.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 42 ans.', nom: 'Benoît Roux.' },
    reponses: {
      danger: "J'ai coupé le disjoncteur, le courant est coupé.",
      quoi: "Il bricolait l'électricité, il a pris une grosse décharge, il a été projeté !",
    },
    variantes: [
      v('prise', 'Électrisation domestique, conscient', 'CIRC03', 'P2', {
        bilan: "Homme de 42 ans, électrisation 230 V main-main en changeant un luminaire, pas de perte de connaissance, brûlure punctiforme de la main, pas de palpitation. ECG, surveillance aux urgences.",
        r: {
          activite: "Il changeait le lustre du salon, il n'avait pas coupé le courant.",
          conscient: "Oui, il me parle, il est sonné mais ça va.", pc: "Non, il ne s'est pas évanoui.",
          douleur: "Il a mal à la main, il y a une petite marque noire.", douleur_ou: 'À la main droite.',
          palpitations: "Non, il dit que non.", chute: "Il est descendu de l'escabeau tout seul.",
        },
      }),
      v('acr', 'Électrisation, arrêt cardiaque', 'ACR01', 'P0', {
        pitch: "Il a pris le courant ! Il est par terre, il ne bouge plus !",
        bilan: "Homme de 42 ans, électrisation 230 V, arrêt cardiaque (FV probable), RCP par l'épouse guidée, DAE. SMUR.",
        flash: 'Électrisation, ACR, RCP en cours. SMUR.',
        r: {
          conscient: 'Non ! Il ne répond pas !', respire: 'Non, il ne respire pas !', couleur: 'Il est tout gris !',
          activite: "Il réparait une prise dans le garage.", dae: "Je ne sais pas… il y en a un à la mairie, je crois.",
        },
      }),
      v('haute-tension', 'Haute tension, chantier', 'CIRC03', 'P0', {
        pitch: "Un ouvrier a touché une ligne à haute tension avec la grue, il est brûlé, il ne bouge plus !",
        bilan: "Homme de 42 ans, électrisation haute tension (20 000 V), inconscient, brûlures étendues, zone non sécurisée initialement. Coupure ENEDIS, SMUR, centre des brûlés.",
        flash: 'Électrisation haute tension, inconscient, brûlures étendues. SMUR, danger électrique.',
        r: {
          nom_appelant: 'Fabre, Didier Fabre, chef de chantier.', qualite: 'Je suis le chef de chantier.',
          conscient: 'Non, il ne répond pas !', respire: "Je crois… il fait des bruits…",
          danger: "La grue touche encore la ligne ! Personne ne s'approche !", lieu: 'Sur le chantier de la ZAC, à côté du rond-point.',
          douleur_ou: 'Il a des brûlures aux mains et aux pieds.', aupres: "Non, on reste à distance, la ligne est encore là !",
        },
      }),
      v('enfant-prise', 'Enfant qui a mis les doigts dans une prise', 'CIRC03', 'P2', {
        pitch: "Mon fils a mis une fourchette dans la prise ! Il a crié !",
        bilan: "Enfant de 5 ans, électrisation 230 V (fourchette dans une prise), pas de perte de connaissance, petite brûlure des doigts, pleure. ECG et avis aux urgences pédiatriques.",
        r: {
          quoi: "Il a mis une fourchette dans la prise du salon, il y a eu un bruit et une étincelle, il a crié.",
          nom_appelant: 'Roux, Émilie Roux.', qualite: 'Je suis sa maman.', sexe: 'Un garçon.', age: 'Il a 5 ans.',
          nom_patient: 'Gabin Roux.', conscient: 'Oui, il pleure fort, il me parle.', pc: 'Non.',
          douleur_ou: 'Aux doigts, il a une petite marque.', danger: 'Non, il a lâché tout de suite.',
        },
      }),
      v('foudre', 'Foudroiement', 'CIRC03', 'P0', {
        pitch: "La foudre est tombée sur le terrain de foot, un joueur est par terre !",
        bilan: "Homme de 42 ans foudroyé sur un terrain de sport, arrêt cardio-respiratoire, RCP par témoins, DAE du club. SMUR.",
        flash: 'Foudroiement, ACR, RCP + DAE en cours. SMUR.',
        r: {
          nom_appelant: 'Bertrand, l\'entraîneur.', qualite: "Je suis l'entraîneur.",
          conscient: 'Non, il ne bouge pas !', respire: "Non, je ne crois pas !", lieu: 'Au stade municipal.',
          dae: "Oui, il y en a un au club-house, quelqu'un est parti le chercher !", danger: "L'orage est encore là, il pleut fort.",
          entourage: 'Toute l\'équipe est là.',
        },
      }),
    ],
  }),

  scenario({
    id: 'hemorragie-digestive',
    titre: 'Saignement digestif',
    pitch: "Mon mari vomit du sang !",
    appelant: { nom: 'Dupuis, Martine Dupuis.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 63 ans.', nom: 'Alain Dupuis.' },
    reponses: {
      vomit_sang: 'Oui, du sang rouge, plein le lavabo !',
      quoi: "Il a vomi du sang, beaucoup, dans les toilettes.",
      ventre: 'Il a un peu mal au ventre, en haut.',
    },
    variantes: [
      v('cirrhose', 'Hématémèse chez un cirrhotique', 'DIG03', 'P0', {
        bilan: "Homme de 63 ans, cirrhose alcoolique connue, hématémèse de sang rouge abondante, pâleur, FC 125, TA 85/50. Rupture de varices œsophagiennes suspectée. SMUR, endoscopie en urgence.",
        flash: 'Hématémèse abondante, cirrhotique, choc. SMUR.',
        clinique: evolution('pls', 120, {
          reponse: "Je le mets sur le côté pour qu'il ne s'étouffe pas.",
          mieux: { grave: true, reponses: { conscient: 'Oui, il est faible mais il me répond.' } },
          pire: { annonce: 'Il est tout blanc, il ne répond presque plus !', reponses: { conscient: 'Il répond à peine.', couleur: 'Tout blanc.' } },
        }),
        r: {
          antecedents: "Il a une cirrhose, il a beaucoup bu.", alcool: 'Il a arrêté… enfin presque.',
          couleur: "Il est tout blanc, il transpire.", sueurs: 'Oui, il est trempé.', conscient: 'Oui, mais il est très faible.',
          quantite: "Une grande cuvette pleine, rouge vif.",
        },
      }),
      v('melena', 'Selles noires sous anti-inflammatoires', 'DIG03', 'P1', {
        pitch: "Mon mari a des selles toutes noires depuis hier, et là il a fait un malaise en se levant.",
        bilan: "Homme de 63 ans sous AINS (lombalgie), méléna depuis 24 h, malaise orthostatique, pâleur, FC 110. Ulcère hémorragique suspecté. Transport aux urgences, VSAV.",
        r: {
          quoi: "Ses selles sont noires comme du goudron, depuis hier, et tout à l'heure il est tombé dans les pommes en se levant.",
          vomit_sang: 'Non, il n\'a pas vomi.', selles: 'Oui, toutes noires, comme du goudron, et ça sent très fort.',
          traitement: "Il prend de l'ibuprofène pour son dos depuis deux semaines.", pc: 'Oui, quelques secondes, en se levant.',
          couleur: "Il est pâle.", conscient: 'Oui, il est allongé, il me parle.',
        },
      }),
      v('anticoag', 'Saignement digestif sous anticoagulant', 'DIG03', 'P1', {
        pitch: "Mon mari a vomi du sang, et il prend des anticoagulants !",
        bilan: "Homme de 63 ans sous apixaban (FA), hématémèse noirâtre (marc de café), hémodynamique stable, FC 100. Urgences, VSAV.",
        r: {
          vomit_sang: "Oui, c'est marron foncé, comme du marc de café.", anticoagulants: "Oui, de l'Eliquis.",
          traitement: "De l'Eliquis, pour son cœur.", cardiaque: 'Oui, il a une arythmie.', antecedents: "Une fibrillation.",
          conscient: 'Oui, il me parle.', couleur: 'Un peu pâle.',
        },
      }),
      v('betterave', 'Fausse alerte : betteraves', 'DIG02', 'P3', {
        pitch: "Mon mari a vomi tout rouge ! Je crois que c'est du sang !",
        bilan: "Homme de 63 ans, vomissements rouges après un repas de betteraves et de vin rouge, aucun autre symptôme, état général conservé. Réassurance, surveillance.",
        r: {
          quoi: "Il a vomi rouge tout à l'heure… attendez… on a mangé une salade de betteraves à midi, avec du vin rouge…",
          vomit_sang: "C'est rouge… mais il y a des morceaux… des betteraves, je crois.", couleur: 'Il a sa couleur normale.',
          conscient: "Oui, il va bien, il dit qu'il a juste trop mangé.", ventre: "Non, plus maintenant.", selles: 'Normales.',
          activite: "On a fait un bon repas, avec du vin.",
        },
      }),
      v('mallory', 'Vomissements après une soirée arrosée', 'DIG03', 'P2', {
        pitch: "Mon mari a beaucoup vomi après une soirée, et maintenant il y a des filets de sang.",
        bilan: "Homme de 63 ans, vomissements répétés après alcoolisation puis filets de sang rouge (syndrome de Mallory-Weiss probable), constantes stables. Urgences sans caractère vital.",
        r: {
          quoi: "Il a vomi toute la nuit après la fête, et les derniers il y avait des petits filets de sang rouge.",
          vomit_sang: 'Quelques filets de sang, pas beaucoup.', alcool: 'Oui, beaucoup trop hier soir.',
          couleur: 'Normale, un peu fatigué.', conscient: 'Oui, il est réveillé.', quantite: 'Juste des filets.',
        },
      }),
    ],
  }),

  scenario({
    id: 'urologie',
    titre: 'Problème urinaire ou génital',
    pitch: "Bonjour, mon père n'arrive plus à uriner, il a très mal.",
    appelant: { nom: 'Vincent, Marc Vincent.', qualite: 'Je suis son fils.' },
    patient: { sexe: 'H', age: 'Il a 78 ans.', nom: 'Henri Vincent.' },
    reponses: {
      urines: "Il n'a pas uriné depuis ce matin.",
      douleur: 'Oui, il a mal au bas-ventre.', douleur_ou: 'Au bas-ventre.',
    },
    variantes: [
      v('retention', 'Rétention aiguë d\'urine', 'DIG05', 'P2', {
        bilan: "Homme de 78 ans, adénome de prostate, rétention aiguë d'urine depuis 10 h, globe vésical douloureux. Sondage aux urgences ou par médecin.",
        r: {
          quoi: "Il n'a pas pu faire pipi depuis ce matin, il a le ventre gonflé en bas, il a très mal.",
          antecedents: 'Il a une grosse prostate.', ventre: 'Oui, gonflé et dur en bas.', intensite: '8 sur 10.',
          depuis: 'Depuis ce matin, dix heures.', fievre: 'Non.',
        },
      }),
      v('sonde-bouchee', 'Sonde urinaire bouchée', 'DIV04', 'P3', {
        pitch: "Bonjour, mon père a une sonde urinaire et plus rien ne coule depuis cet après-midi.",
        bilan: "Homme de 78 ans porteur d'une sonde à demeure, sonde bouchée, inconfort, pas de fièvre. Infirmier à domicile pour changement de sonde.",
        r: {
          quoi: "Sa sonde ne coule plus, la poche est vide depuis cet après-midi, il commence à avoir mal.",
          urines: "Rien ne coule dans la poche.", antecedents: 'Il a un cancer de la prostate, il a une sonde.',
          fievre: 'Non.', intensite: '4 sur 10.',
        },
      }),
      v('pyelo', 'Infection urinaire fébrile', 'DIG05', 'P2', {
        pitch: "Bonjour, ma mère a de la fièvre et elle dit qu'elle brûle en faisant pipi, et elle a mal dans le dos.",
        bilan: "Femme de 52 ans, pyélonéphrite probable : brûlures mictionnelles, fièvre 39,5, douleur lombaire droite, frissons, pas de signe de choc. Consultation médicale rapide / urgences.",
        r: {
          nom_appelant: 'Vincent, Marc Vincent.', qualite: 'Je suis son fils.', sexe: 'Une femme.', age: 'Elle a 52 ans.',
          nom_patient: 'Sylvie Vincent.', quoi: "Elle a de la fièvre, des frissons, elle brûle en urinant et elle a mal dans le dos à droite.",
          urines: 'Elle brûle quand elle fait pipi, elle y va tout le temps.', temperature: '39,5.', fievre: 'Oui, 39,5 avec des frissons.',
          douleur_ou: 'Dans le dos, à droite, en bas.', douleur: 'Oui, dans le dos à droite.', conscient: 'Oui, elle me parle.',
        },
      }),
      v('torsion', 'Torsion testiculaire', 'DIG05', 'P1', {
        pitch: "Mon fils a une douleur atroce dans les testicules, d'un coup, il vomit !",
        bilan: "Adolescent de 14 ans, douleur scrotale brutale depuis 1 h avec vomissements, testicule ascensionné. Torsion testiculaire suspectée : urgence chirurgicale (< 6 h), transport immédiat.",
        r: {
          qualite: 'Je suis son père.', sexe: 'Un garçon.', age: 'Il a 14 ans.', nom_patient: 'Nathan Vincent.',
          quoi: "Il s'est réveillé avec une douleur horrible aux testicules, il est plié en deux, il a vomi.",
          douleur_ou: 'Aux testicules, à gauche.', debut: "D'un coup, ça l'a réveillé.", vomissements: 'Oui, deux fois.',
          depuis: 'Une heure.', intensite: '10 sur 10, il pleure.', urines: 'Normales.', fievre: 'Non.',
        },
      }),
      v('hematurie', 'Sang dans les urines', 'DIG05', 'P3', {
        pitch: "Bonjour, mon père a du sang dans les urines depuis ce matin, c'est tout rouge.",
        bilan: "Homme de 78 ans sous Kardegic, hématurie macroscopique sans caillot ni rétention, pas de douleur, pas de fièvre. Consultation médicale dans la journée, ECBU.",
        r: {
          urines: "C'est rouge, comme du vin rosé, mais il urine bien.", douleur: "Non, il n'a pas mal.",
          traitement: 'Du Kardegic.', anticoagulants: "Non, juste du Kardegic.", fievre: 'Non.',
          quoi: "Ses urines sont rouges depuis ce matin, sinon il va bien.",
        },
      }),
    ],
  }),

  scenario({
    id: 'hypothermie',
    titre: 'Hypothermie, froid',
    pitch: "Il y a un homme allongé dans le froid, il est gelé !",
    appelant: { nom: 'Collin, Hervé Collin.', qualite: "Je passais, je ne le connais pas." },
    patient: { sexe: 'H', age: 'Je dirais 60 ans.', nom: 'Je ne sais pas, je ne le connais pas.', inconnu: true },
    lieu: { type: 'rue' },
    moment: 'nuit',
    reponses: {
      froid: 'Il est glacé, il fait moins cinq cette nuit.',
      quoi: "Un homme allongé sur un banc, il est tout froid, il tremble.",
    },
    variantes: [
      v('sdf', 'Sans-abri en hypothermie', 'CIRC05', 'P1', {
        bilan: "Homme d'environ 60 ans, sans domicile, découvert sur un banc par -5 °C, somnolent, tremblements, alcoolisation. Hypothermie modérée probable. Couverture, VSAV, urgences.",
        r: {
          conscient: 'Il répond un peu, il marmonne.', oriente: "Non, il ne sait pas où il est.", alcool: "Il y a des bouteilles à côté de lui.",
          respire: 'Oui, lentement.', couleur: 'Tout pâle, les lèvres un peu bleues.', levres_bleues: 'Un peu, oui.',
        },
      }),
      v('agee-sol', 'Personne âgée au sol toute la nuit', 'CIRC05', 'P1', {
        pitch: "Ma mère est tombée chez elle, elle est restée par terre toute la nuit, elle est glacée !",
        bilan: "Femme de 86 ans, chute avec station au sol prolongée (> 10 h) dans un logement non chauffé, hypothermie (32 °C), confusion. Risque de rhabdomyolyse. VSAV, urgences.",
        r: {
          nom_appelant: 'Collin, Marie Collin.', qualite: 'Je suis sa fille.', sexe: 'Une femme.', age: 'Elle a 86 ans.',
          nom_patient: 'Odette Collin.', quoi: "Je l'ai trouvée par terre ce matin dans la cuisine, elle est tombée hier soir, elle est glacée.",
          conscient: 'Oui, mais elle est confuse.', oriente: 'Non, elle croit qu\'on est hier.', chute: 'Oui, hier soir.',
          se_lever: "Non, elle n'arrive pas à se relever.", depuis: 'Toute la nuit, depuis hier soir.', lieu: 'Chez elle, dans la cuisine.',
          aupres: 'Oui, je suis avec elle.', froid: "Elle est glacée, le chauffage était éteint.",
        },
      }),
      v('randonneur', 'Randonneur égaré', 'CIRC05', 'P1', {
        pitch: "Je suis perdu en montagne, il fait nuit, il neige, je ne sens plus mes pieds…",
        bilan: "Homme de 45 ans égaré en montagne, nuit, neige, épuisement, tremblements, gelures débutantes des pieds. Géolocalisation, secours en montagne (PGHM), hélicoptère si météo le permet.",
        r: {
          nom_appelant: 'Collin, Hervé Collin.', qualite: "C'est moi, je suis tout seul.", age: "J'ai 45 ans.",
          quoi: "J'ai perdu le sentier avec la neige, il fait nuit, j'ai froid, je tremble, je ne sens plus mes pieds.",
          conscient: "Oui, mais je suis épuisé.", lieu: "Quelque part sur le sentier du col, je ne sais pas exactement.",
          gps: "J'ai le GPS du téléphone, il me reste 15 % de batterie.", froid: 'Je tremble, je suis trempé.',
          nom_patient: "Hervé Collin, c'est moi.", antecedents: 'Rien de particulier.', traitement: 'Rien.', allergies: 'Non.', naissance: 'Le 3 mai 1981.', medecin: 'Le docteur Martin, à Lunel.',
        },
      }),
      v('noyade-froide', 'Tombé dans l\'eau glacée', 'CIRC04', 'P0', {
        pitch: "Un homme est tombé dans le canal, on l'a sorti, il ne bouge plus, il est glacé !",
        bilan: "Homme d'environ 60 ans, chute dans l'eau à 4 °C, sorti par des témoins, inconscient, respiration lente. Hypothermie sévère, risque d'arrêt. SMUR, manipulation douce.",
        flash: 'Immersion eau glacée, inconscient, hypothermie sévère. SMUR.',
        r: {
          conscient: 'Non, il ne répond pas.', respire: "Oui, très lentement, à peine.", couleur: 'Tout blanc, les lèvres bleues.',
          levres_bleues: 'Oui, toutes bleues.', lieu: 'Le long du canal, près de l\'écluse.', entourage: "Les deux gars qui l'ont sorti.",
        },
      }),
      v('ivresse-froid', 'Fêtard endormi dehors', 'TOX04', 'P2', {
        pitch: "Mon copain s'est endormi dehors après la soirée, il est tout froid, on n'arrive pas à le réveiller vraiment.",
        bilan: "Homme de 22 ans, ivresse aiguë, endormi dehors par 2 °C, réveillable, tremblements. Mise à l'abri, VSAV, surveillance.",
        r: {
          nom_appelant: 'Collin, Théo Collin.', qualite: 'Je suis son pote.', age: 'Il a 22 ans.', nom_patient: 'Maxime.',
          conscient: "Il ouvre les yeux quand on le secoue, il grogne.", alcool: 'Oui, beaucoup, vodka et bières.',
          respire: 'Oui, normalement.', vomissements: 'Il a vomi tout à l\'heure.', aupres: 'Oui, on est avec lui.',
        },
      }),
    ],
  }),

  scenario({
    id: 'ensevelissement',
    titre: 'Ensevelissement, écrasement',
    pitch: "Il y a quelqu'un d'enseveli ! La tranchée s'est effondrée !",
    appelant: { nom: 'Navarro, José Navarro.', qualite: 'Je suis son collègue.' },
    patient: { sexe: 'H', age: 'Il a 38 ans.', nom: 'Kevin Marty.' },
    lieu: { type: 'travail', acces: "Entrée du chantier, rue de l'Industrie." },
    moment: 'jour',
    reponses: {
      danger: "Ça peut encore s'effondrer, la terre est instable.",
      incarcere: 'Oui, il est coincé sous la terre.',
    },
    variantes: [
      v('tranchee', 'Ouvrier enseveli dans une tranchée', 'CIRC07', 'P0', {
        bilan: "Homme de 38 ans enseveli jusqu'au thorax dans une tranchée effondrée, conscient, détresse respiratoire, dégagement en cours par les collègues. Pompiers (sauvetage-déblaiement), SMUR.",
        flash: 'Ensevelissement jusqu\'au thorax, détresse respiratoire. SMUR, SP sauvetage-déblaiement.',
        r: {
          quoi: "Il était au fond de la tranchée, la paroi s'est effondrée, il a de la terre jusqu'à la poitrine !",
          conscient: 'Oui, il crie, il dit qu\'il étouffe.', respire: 'Il respire mal, il dit que ça l\'écrase.',
          phrases: 'Il dit juste quelques mots.', douleur_ou: 'À la poitrine et aux jambes.',
        },
      }),
      v('avalanche', 'Victime d\'avalanche', 'CIRC07', 'P0', {
        pitch: "Avalanche ! Mon ami est sous la neige, on le cherche !",
        bilan: "Skieur de randonnée enseveli sous une avalanche, recherche DVA en cours par ses compagnons. PGHM, hélicoptère, SMUR. Pronostic lié à la durée d'ensevelissement.",
        r: {
          nom_appelant: 'Navarro, Lucie Navarro.', qualite: "Je suis son amie, on skiait ensemble.",
          quoi: "Une plaque est partie, il a été emporté, il est sous la neige, on le cherche avec les DVA !",
          conscient: 'Je ne sais pas, on ne le voit pas !', respire: "Je ne sais pas, il est sous la neige !",
          depuis: 'Cinq minutes.', lieu: 'Sous le col, versant nord, à 2 400 mètres.', aupres: "On le cherche, on a le signal !",
          gps: "J'ai les coordonnées sur ma montre.", incarcere: 'Il est sous la neige.',
        },
      }),
      v('silo', 'Enseveli dans un silo à grain', 'CIRC07', 'P0', {
        pitch: "Mon frère est tombé dans le silo à blé, il s'enfonce !",
        bilan: "Agriculteur de 38 ans tombé dans un silo, enseveli dans le grain jusqu'aux épaules, asphyxie menaçante. Pompiers (GRIMP), SMUR.",
        flash: 'Enseveli dans un silo jusqu\'aux épaules. SMUR, SP spécialisés.',
        r: {
          qualite: 'Je suis son frère.', quoi: "Il est descendu dans le silo pour décoincer le grain, il s'est fait aspirer, il a du blé jusqu'aux épaules !",
          conscient: 'Oui, il crie !', respire: 'Il a du mal, le grain l\'écrase.', lieu: 'À la ferme, au silo derrière le hangar.',
          aupres: 'Je suis en haut, je le tiens avec une corde !',
        },
      }),
      v('ecrase-voiture', 'Écrasé sous une voiture (cric)', 'TRAU06', 'P0', {
        pitch: "Mon mari est coincé sous la voiture, le cric a lâché !",
        bilan: "Homme de 38 ans écrasé sous un véhicule (cric lâché) au niveau du thorax, dégagé par des voisins, détresse respiratoire. SMUR.",
        flash: 'Écrasement thoracique sous un véhicule. SMUR.',
        r: {
          nom_appelant: 'Marty, Laura Marty.', qualite: 'Je suis sa femme.', aupres: 'Oui, je suis à côté de lui !',
          quoi: "Il réparait sous la voiture, le cric a lâché, la voiture lui est tombée sur la poitrine ! Les voisins l'ont soulevée !",
          conscient: 'Oui, mais il gémit.', respire: 'Il respire très mal, il dit qu\'il a mal en respirant.',
          respiration_douleur: 'Oui, ça lui fait très mal.', douleur_ou: 'À la poitrine.', incarcere: "Non, on l'a sorti.",
          lieu: 'Dans notre garage.', danger: 'Non, la voiture est sur les cales maintenant.',
        },
      }),
      v('enfant-sable', 'Enfant enseveli dans le sable', 'CIRC07', 'P1', {
        pitch: "Mon fils a creusé un trou dans le sable, ça s'est effondré sur lui !",
        bilan: "Enfant de 9 ans enseveli sous le sable (trou creusé sur la plage), dégagé en 2 min par les adultes, toux, conscient, respire. Évaluation, surveillance, VSAV.",
        r: {
          nom_appelant: 'Navarro, Paul Navarro.', qualite: 'Je suis son père.', sexe: 'Un garçon.', age: 'Il a 9 ans.',
          nom_patient: 'Hugo Navarro.', quoi: "Il était dans un trou qu'il avait creusé, le sable s'est effondré, on l'a sorti en deux minutes.",
          conscient: 'Oui, il pleure, il tousse.', respire: 'Il tousse beaucoup, il a du sable dans la bouche.',
          incarcere: "Non, on l'a sorti.", lieu: 'Sur la plage, au poste de secours n° 3.', danger: 'Non.',
        },
      }),
    ],
  }),

  scenario({
    id: 'arme-blanche',
    titre: 'Plaie par arme blanche',
    pitch: "Il a reçu un coup de couteau !",
    appelant: { nom: 'Benali, Yassine Benali.', qualite: 'Je suis son ami.' },
    patient: { sexe: 'H', age: 'Il a 24 ans.', nom: 'Rayan.' },
    lieu: { type: 'rue' },
    moment: 'nuit',
    reponses: {
      arme: 'Un couteau.',
      danger: "Le gars est parti en courant.",
      saigne_abondamment: 'Oui, beaucoup !',
    },
    variantes: [
      v('thorax', 'Coup de couteau au thorax', 'TRAU10', 'P0', {
        bilan: "Homme de 24 ans, plaie thoracique gauche par arme blanche lors d'une rixe, dyspnée, pâleur, FC 130, TA 80/50 malgré le remplissage : suspicion de plaie du cœur. SMUR, FDO. Admission directe au bloc opératoire après accord du chirurgien.",
        flash: 'Plaie thoracique par arme blanche, détresse respiratoire, choc. SMUR, FDO.',
        clinique: evolution('compression', 120, {
          reponse: "J'appuie avec mon t-shirt sur la plaie…",
          mieux: { grave: true, reponses: { saigne_abondamment: "Ça saigne moins quand j'appuie." } },
          pire: { annonce: "Il ferme les yeux, il ne me répond plus bien !", reponses: { conscient: 'Il répond à peine.', couleur: 'Tout blanc.' } },
        }),
        r: {
          quoi: "Une bagarre devant la boîte, un mec lui a mis un coup de couteau dans la poitrine !",
          ou_saigne: 'À la poitrine, à gauche.', respire: "Il respire mal, vite.", conscient: 'Oui, il me parle mais il a peur.',
          couleur: 'Il est tout pâle.', douleur_ou: 'À la poitrine.',
        },
      }),
      v('cuisse', 'Plaie de cuisse, hémorragie', 'TRAU08', 'P0', {
        pitch: "On l'a poignardé à la jambe, ça gicle !",
        bilan: "Homme de 24 ans, plaie de cuisse par arme blanche avec hémorragie artérielle, compression puis garrot. SMUR, FDO.",
        flash: 'Hémorragie artérielle de cuisse par arme blanche. Garrot. SMUR.',
        clinique: evolution('compression', 90, {
          reponse: "J'appuie de toutes mes forces avec ma veste… ça gicle moins.",
          mieux: { grave: true, reponses: { saigne_abondamment: "Ça coule moins quand j'appuie fort." } },
          pire: { annonce: "Il devient tout blanc, il s'endort !", reponses: { conscient: "Il ne répond presque plus.", couleur: 'Tout blanc.' } },
        }),
        r: {
          ou_saigne: "À la cuisse, en haut, à l'intérieur.", quantite: 'Ça gicle, il y a une flaque !',
          conscient: 'Oui, il crie.',
        },
      }),
      v('ventre', 'Plaie abdominale', 'TRAU10', 'P1', {
        pitch: "Mon frère a pris un coup de couteau dans le ventre !",
        bilan: "Homme de 24 ans, plaie abdominale par arme blanche, saignement modéré, hémodynamique conservée, douleur abdominale. Transport médicalisé vers le bloc, FDO.",
        flash: 'Plaie abdominale par arme blanche, stable. Demande avis.',
        r: {
          qualite: 'Je suis son frère.', ou_saigne: 'Au ventre, à droite.', saigne_abondamment: 'Ça saigne, mais pas énormément.',
          conscient: 'Oui, il me parle.', ventre: 'Il a mal au ventre.', douleur_ou: 'Au ventre.', arme: 'Un couteau, il est parti avec.',
        },
      }),
      v('cuisine', 'Accident de cuisine', 'TRAU07', 'P3', {
        pitch: "Je me suis coupé avec un couteau de cuisine, ça saigne pas mal.",
        bilan: "Homme de 24 ans, plaie de la paume par couteau de cuisine, saignement contrôlé par compression, mobilité des doigts conservée. Suture aux urgences / médecin.",
        r: {
          nom_appelant: 'Benali, Rayan Benali.', qualite: "C'est moi.", nom_patient: 'Rayan Benali.', age: "J'ai 24 ans.",
          quoi: "J'ai glissé en coupant un avocat, le couteau est rentré dans ma main.", lieu: 'Chez moi, dans la cuisine.',
          danger: 'Non.', arme: "Un couteau de cuisine, c'est un accident.", saigne_abondamment: "Ça saigne, mais quand j'appuie ça s'arrête.",
          ou_saigne: 'À la paume de la main gauche.', bouge: 'Oui, je bouge tous les doigts.',
        },
      }),
      v('auto', 'Automutilation', 'PSY02', 'P1', {
        pitch: "Ma copine s'est ouvert les veines avec un cutter, il y a du sang partout !",
        bilan: "Femme de 20 ans, phlébotomie volontaire des poignets au cutter, saignement veineux contrôlé par compression, conscience normale, idées suicidaires. VSAV, urgences, évaluation psychiatrique.",
        r: {
          qualite: 'Je suis son copain.', sexe: 'Une femme.', age: 'Elle a 20 ans.', nom_patient: 'Camille.',
          quoi: "Elle s'est enfermée dans la salle de bain, elle s'est coupé les poignets avec un cutter !",
          ou_saigne: 'Aux deux poignets.', saigne_abondamment: "Ça coule, j'appuie avec des serviettes.", arme: 'Un cutter, je le lui ai pris.',
          idees_noires: "Elle dit qu'elle veut mourir.", conscient: 'Oui, elle pleure.', danger: "J'ai pris le cutter.",
          lieu: 'Chez nous, dans la salle de bain.',
        },
      }),
    ],
  }),

  scenario({
    id: 'arme-feu',
    titre: 'Plaie par arme à feu',
    pitch: "Il y a eu un coup de feu ! Il est blessé !",
    appelant: { nom: 'Girard, Pascal Girard.', qualite: 'Je suis son ami.' },
    patient: { sexe: 'H', age: 'Il a 51 ans.', nom: 'Bernard Lacroix.' },
    lieu: { type: 'nature' },
    reponses: {
      arme: 'Un fusil de chasse.',
      saigne_abondamment: 'Oui !',
    },
    variantes: [
      v('chasse', 'Accident de chasse', 'TRAU11', 'P0', {
        bilan: "Homme de 51 ans, accident de chasse, plaie par balle de la cuisse avec hémorragie, garrot posé par les chasseurs. SMUR, hélicoptère si accès difficile, gendarmerie.",
        flash: 'Accident de chasse, plaie par balle de cuisse, hémorragie, garrot. SMUR.',
        r: {
          quoi: "Accident de chasse, il a pris une balle dans la cuisse, on lui a fait un garrot avec une ceinture !",
          ou_saigne: 'À la cuisse droite.', conscient: 'Oui, il est conscient, il a très mal.', couleur: 'Il est pâle.',
          lieu: "Dans le bois de la Garrigue, au bout du chemin forestier.", acces: "On vous attend au parking du chemin forestier.",
          danger: "Les fusils sont déchargés, la battue est arrêtée.",
        },
      }),
      v('plombs', 'Blessé par des plombs', 'TRAU11', 'P2', {
        pitch: "Un chasseur a tiré, j'ai reçu des plombs dans le dos !",
        bilan: "Homme de 51 ans, plombs de chasse à distance dans le dos et le bras, plaies superficielles, pas de détresse. Urgences, gendarmerie.",
        r: {
          nom_appelant: 'Lacroix, Bernard Lacroix.', qualite: "C'est moi.", age: "J'ai 51 ans.",
          quoi: "Je me promenais, un chasseur a tiré de loin, j'ai pris des plombs dans le dos et le bras.",
          ou_saigne: 'Dans le dos, des petits trous.', saigne_abondamment: 'Non, ça saigne un peu.', respire: 'Oui, normalement.',
          conscient: 'Oui, ça va, je marche.', danger: 'Le chasseur est venu, il a arrêté.', arme: 'Des plombs de fusil de chasse.',
        },
      }),
      v('rixe', 'Fusillade en ville', 'TRAU11', 'P0', {
        pitch: "Il y a eu des coups de feu dans la cité ! Un jeune est par terre !",
        bilan: "Homme de 24 ans, plaie par balle thoraco-abdominale, inconscient, respire mal. Zone non sécurisée : FDO en premier, SMUR en attente au point de regroupement.",
        flash: 'Plaie par balle thoraco-abdominale, inconscient. Zone non sécurisée, FDO.',
        r: {
          nom_appelant: 'Je préfère pas dire.', qualite: "J'habite là, je l'ai vu de ma fenêtre.", age: 'Il a 20, 25 ans.',
          nom_patient: 'Je sais pas, un jeune du quartier.', conscient: "Il bouge plus !", respire: 'Je sais pas, je suis pas à côté !',
          danger: "Ils sont partis en scooter, mais j'ai peur qu'ils reviennent !", aupres: "Non, je suis chez moi, j'ose pas descendre !",
          lieu: 'En bas du bâtiment C, dans la cité.', arme: 'Je sais pas, une arme, plusieurs coups.',
        },
      }),
      v('suicide', 'Tentative de suicide par arme', 'PSY02', 'P0', {
        pitch: "Mon père s'est tiré une balle ! Il respire encore !",
        bilan: "Homme de 51 ans, tentative de suicide par arme à feu (plaie faciale), conscient, saignement important, voies aériennes menacées. SMUR, gendarmerie.",
        flash: 'Plaie par balle faciale, voies aériennes menacées. SMUR, FDO.',
        r: {
          qualite: 'Je suis sa fille.', quoi: "Il s'est enfermé dans le garage avec son fusil, on a entendu le coup, il est blessé au visage !",
          conscient: 'Oui, il bouge, il fait des bruits.', respire: "Il respire mal, ça gargouille, il y a du sang.",
          ou_saigne: 'Au visage, à la mâchoire.', idees_noires: 'Il était très déprimé depuis son licenciement.',
          danger: "Le fusil est par terre, je l'ai poussé.", lieu: 'À la maison, dans le garage.', aupres: 'Oui, je suis à côté de lui.',
        },
      }),
      v('nettoyage', 'Coup parti en nettoyant l\'arme', 'TRAU11', 'P1', {
        pitch: "Mon mari nettoyait son fusil, le coup est parti, il a la main en sang !",
        bilan: "Homme de 51 ans, plaie délabrante de la main par arme de chasse, hémorragie contrôlée par compression, conscient. Transport vers SOS Mains, gendarmerie.",
        r: {
          nom_appelant: 'Lacroix, Annie Lacroix.', qualite: 'Je suis sa femme.', aupres: 'Oui, je suis avec lui.',
          quoi: "Il nettoyait son fusil dans la cuisine, le coup est parti, il a la main toute déchiquetée !",
          ou_saigne: 'À la main gauche.', saigne_abondamment: "Oui, mais j'appuie avec un torchon, ça coule moins.",
          conscient: 'Oui, il crie.', lieu: 'Chez nous, dans la cuisine.', danger: "Non, j'ai rangé le fusil.",
        },
      }),
    ],
  }),

  scenario({
    id: 'amputation',
    titre: 'Amputation, doigt coupé',
    pitch: "Il s'est coupé le doigt ! Le doigt est par terre !",
    appelant: { nom: 'Perrin, Stéphanie Perrin.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 47 ans.', nom: 'Laurent Perrin.' },
    reponses: {
      saigne_abondamment: 'Oui, ça saigne beaucoup.',
      ou_saigne: 'À la main.',
      douleur_ou: 'À la main.',
    },
    variantes: [
      v('scie', 'Doigt amputé à la scie circulaire', 'TRAU09', 'P1', {
        bilan: "Homme de 47 ans, amputation de l'index droit à la scie circulaire, compression efficace, fragment conservé (sac + glace). Transport vers SOS Mains pour réimplantation.",
        r: {
          quoi: "Il coupait une planche avec la scie circulaire, il s'est coupé l'index, le doigt est tombé dans la sciure !",
          activite: 'Il bricolait dans le garage.', conscient: 'Oui, il est assis, il est blanc mais il me parle.',
          couleur: 'Il est pâle.', quantite: 'Ça saigne beaucoup, j\'appuie avec un torchon.',
        },
      }),
      v('tondeuse', 'Pied dans la tondeuse', 'TRAU09', 'P1', {
        pitch: "Mon mari s'est passé le pied sous la tondeuse, il a des orteils coupés !",
        bilan: "Homme de 47 ans, plaie délabrante du pied par tondeuse autoportée, amputation de deux orteils, saignement important. VSAV, SMUR selon bilan, chirurgie orthopédique.",
        r: {
          quoi: "Il a glissé sur la pente, son pied est passé sous la tondeuse, il a deux orteils coupés !",
          ou_saigne: 'Au pied gauche.', douleur_ou: 'Au pied.', conscient: 'Oui, il hurle.', lieu: 'Dans le jardin.',
        },
      }),
      v('porte', 'Enfant : doigt coincé dans une porte', 'TRAU09', 'P2', {
        pitch: "Ma fille s'est coincé le doigt dans la porte, le bout du doigt est coupé !",
        bilan: "Enfant de 3 ans, amputation de la pulpe du majeur dans une porte, saignement contrôlé. Fragment conservé. Urgences mains pédiatriques.",
        r: {
          qualite: 'Je suis sa maman.', sexe: 'Une petite fille.', age: 'Elle a 3 ans.', nom_patient: 'Emma Perrin.',
          quoi: "La porte s'est refermée sur sa main avec le vent, elle a le bout du doigt coupé, je l'ai ramassé.",
          ou_saigne: 'Au bout du doigt du milieu.', saigne_abondamment: "Ça saigne mais j'appuie avec une compresse.",
          conscient: 'Oui, elle hurle.', aupres: 'Oui, elle est dans mes bras.',
        },
      }),
      v('bague', 'Doigt arraché par une bague', 'TRAU09', 'P2', {
        pitch: "Je me suis arraché le doigt avec ma bague en sautant d'un mur !",
        bilan: "Homme de 47 ans, désinsertion (« ring finger ») de l'annulaire par l'alliance, dégantage, saignement modéré. SOS Mains.",
        r: {
          nom_appelant: 'Perrin, Laurent Perrin.', qualite: "C'est moi.", age: "J'ai 47 ans.",
          quoi: "J'ai sauté d'un muret, mon alliance s'est accrochée au grillage, ça m'a arraché la peau du doigt !",
          ou_saigne: "À l'annulaire gauche.", saigne_abondamment: 'Ça saigne, mais pas en jet.', conscient: 'Oui, ça va, j\'ai mal.',
        },
      }),
      v('machine', 'Main prise dans une machine', 'CIRC08', 'P0', {
        pitch: "Un ouvrier a la main prise dans la presse ! Il a le bras écrasé !",
        bilan: "Homme de 47 ans, main et avant-bras écrasés dans une presse industrielle, incarcéré, hémorragie, choc débutant. Pompiers pour désincarcération, SMUR.",
        flash: 'Main et avant-bras écrasés dans une presse, incarcéré, hémorragie. SMUR, SP.',
        r: {
          nom_appelant: 'Perrin, Serge, chef d\'atelier.', qualite: "Je suis le chef d'atelier.",
          quoi: "Sa main est restée prise dans la presse, on a coupé la machine mais on n'arrive pas à le sortir !",
          incarcere: 'Oui, sa main est encore dans la machine.', conscient: 'Oui, il hurle.', couleur: 'Il est tout blanc.',
          lieu: "À l'usine, atelier 2.", danger: 'La machine est arrêtée, consignée.', ou_saigne: "À l'avant-bras.",
        },
      }),
    ],
  }),

  scenario({
    id: 'piqures',
    titre: 'Piqûres d\'insectes',
    pitch: "Il s'est fait piquer par des guêpes !",
    appelant: { nom: 'Fontaine, Isabelle Fontaine.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 55 ans.', nom: 'Jacques Fontaine.' },
    moment: 'jour',
    reponses: {
      allergies: 'Pas que je sache.',
      stylo_adrenaline: "Non, il n'a pas de stylo, il n'est pas allergique.",
    },
    variantes: [
      v('essaim', 'Piqûres multiples par un essaim', 'TRAU12', 'P1', {
        bilan: "Homme de 55 ans, plus de 30 piqûres de guêpes en taillant une haie, malaise, nausées, pas de signe respiratoire. Risque toxique. VSAV, surveillance aux urgences.",
        r: {
          quoi: "Il taillait la haie, il a coupé dans un nid, il a été piqué partout, au moins trente piqûres !",
          conscient: 'Oui, mais il ne se sent pas bien.', vomissements: 'Il a des nausées.', respire: 'Oui, normalement.',
          visage: 'Il a des piqûres sur le visage et le cou.', couleur: 'Il est pâle.',
        },
      }),
      v('anaphylaxie', 'Choc anaphylactique (allergique connu)', 'META05', 'P0', {
        pitch: "Mon mari s'est fait piquer par une guêpe, il est allergique, il gonfle et il respire mal !",
        bilan: "Homme de 55 ans allergique aux hyménoptères connu, piqué il y a 5 min, œdème du visage, dyspnée, malaise. Adrénaline auto-injectée sur consigne. SMUR.",
        flash: 'Choc anaphylactique après piqûre de guêpe, adrénaline faite. SMUR.',
        r: {
          allergies: "Oui, il est allergique aux guêpes, il a fait un choc il y a dix ans.",
          stylo_adrenaline: "Oui, il a un stylo dans la boîte à gants, je l'ai !",
          traitement: "Il a un stylo d'adrénaline pour son allergie.",
          respire: 'Il respire mal, ça siffle.', visage: 'Il a les lèvres et les yeux tout gonflés !',
          couleur: 'Il est rouge, plein de plaques.', conscient: "Oui, mais il dit qu'il va tomber.",
        },
      }),
      v('bouche', 'Piqûre dans la bouche', 'TRAU12', 'P1', {
        pitch: "Mon mari a avalé une guêpe avec son soda, elle l'a piqué dans la gorge !",
        bilan: "Homme de 55 ans, piqûre de guêpe dans l'oropharynx, gêne à la déglutition débutante, pas de dyspnée. Risque d'œdème obstructif : VSAV, urgences, surveillance.",
        r: {
          quoi: "Il buvait une canette, il y avait une guêpe dedans, elle l'a piqué au fond de la gorge !",
          respire: "Oui, pour l'instant il respire bien.", phrases: 'Oui, il parle, mais il dit que ça gonfle dans la gorge.',
          visage: 'Non, pas de gonflement du visage.', parole: "Sa voix est un peu changée.",
        },
      }),
      v('enfant', 'Enfant piqué par une abeille', 'TRAU12', 'P3', {
        pitch: "Mon fils s'est fait piquer par une abeille au pied, il pleure beaucoup.",
        bilan: "Enfant de 6 ans, piqûre d'abeille au pied, réaction locale, pas de signe général. Retrait du dard, froid, surveillance.",
        r: {
          qualite: 'Je suis sa maman.', sexe: 'Un garçon.', age: 'Il a 6 ans.', nom_patient: 'Louis Fontaine.',
          quoi: "Il marchait pieds nus dans l'herbe, une abeille l'a piqué sous le pied, c'est rouge et gonflé.",
          conscient: 'Oui, il pleure.', respire: 'Oui, normalement.', visage: 'Non, rien au visage.',
          douleur_ou: 'Au pied.', aupres: 'Oui, il est sur mes genoux.',
        },
      }),
      v('frelon', 'Piqûres de frelons, personne âgée', 'TRAU12', 'P2', {
        pitch: "Ma mère s'est fait piquer trois fois par des frelons, elle a 88 ans, elle a très mal.",
        bilan: "Femme de 88 ans sous bêtabloquant, 3 piqûres de frelon asiatique, douleur intense, pas de signe allergique. Surveillance médicale (âge, bêtabloquant), médecin ou VSAV.",
        r: {
          qualite: 'Je suis sa fille.', sexe: 'Une femme.', age: 'Elle a 88 ans.', nom_patient: 'Yvonne Fontaine.',
          quoi: "Elle étendait le linge, il y avait un nid de frelons dans le cerisier, elle a été piquée trois fois au bras.",
          traitement: 'Un bêtabloquant pour le cœur, du bisoprolol.', cardiaque: 'Oui, de la tension et le cœur un peu fatigué.',
          respire: 'Oui, ça va.', visage: 'Non.', conscient: 'Oui, elle me parle.', douleur_ou: 'Au bras droit.',
        },
      }),
    ],
  }),
];
