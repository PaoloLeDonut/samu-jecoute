// Lignes partenaires : le CTA-CODIS appelle avec un VSAV déjà sur place
// (« vous engagez un SMUR ? »), la police ou la gendarmerie demande un
// médecin (examen de garde à vue, constat de décès), une ambulance en
// transport programmé appelle parce que son patient s'aggrave, l'unité
// sanitaire d'une prison demande une extraction.
const { scenario, variante: v } = require('../fabrique');

const L = (adresse, commune, lat, lon) => ({ adresse, commune, lat, lon });

module.exports = [
  scenario({
    id: 'codis-renfort',
    titre: 'CTA-CODIS : VSAV sur place, demande d\'avis',
    pitch: 'SAMU, ici le CTA-CODIS 34. On a un VSAV sur place, je vous passe le bilan.',
    appelant: { nom: 'Adjudant Roques, opérateur CTA-CODIS.', qualite: 'Opérateur du CTA-CODIS, le VSAV est sur place.', aupres: false },
    patient: { sexe: 'H', age: 'Il a 45 ans.', nom: 'Monsieur Thierry Vidal.' },
    lieu: { type: 'route', acces: 'Le VSAV est sur place, gyrophares allumés.' },
    soignant: true,
    ligne: 'CODIS',
    surPlace: 'VSAV',
    deja: ['SP'],
    reponses: {
      aupres: 'Non, je suis au CTA ; le chef d\'agrès est avec la victime.',
      autres_secours: 'Le VSAV est sur place, on vous demande si vous engagez un SMUR.',
      danger: 'Non, la zone est balisée par les pompiers.',
      ouvrir: 'Les pompiers sont déjà avec la victime.',
      entourage: 'L\'équipage du VSAV, trois sapeurs-pompiers.',
      dae: 'Oui, le VSAV a son DSA.',
    },
    variantes: [
      v('avp-incarcere', 'AVP avec victime incarcérée', 'AVP03', 'P1', {
        pitch: 'SAMU, CTA-CODIS 34 : VSAV sur un AVP, véhicule contre un platane, conducteur incarcéré. On vous demande un SMUR.',
        flash: 'VSAV sur place : homme de 45 ans incarcéré, conscient, Glasgow 14, douleur thoracique et du bassin, FC 120, TA 95/60, SpO2 93 %. Désincarcération en cours. Demande SMUR.',
        bilan: 'Homme de 45 ans désincarcéré, Glasgow 14, douleur thoracique et du bassin, FC 120, TA 95/60. Suspicion de traumatisme thoracique et pelvien. Transport médicalisé vers un déchocage.',
        r: {
          quoi: 'Véhicule léger contre un arbre, le conducteur est coincé, il est conscient mais il a mal au thorax et au bassin.',
          conscient: 'Oui, Glasgow 14 d\'après le chef d\'agrès.', respire: 'Oui, un peu vite, saturation 93.',
          douleur: 'Oui, au thorax et au bassin.', douleur_ou: 'Au thorax et au bassin.', se_lever: 'Non, il est incarcéré.',
          lieu: 'Sur la route départementale, à la sortie de {commune}.', chute: 'Non, c\'est un accident de voiture.',
        },
      }),
      v('chute-agee', 'Personne âgée relevée', 'TRAU03', 'P3', {
        pitch: 'SAMU, CTA-CODIS 34 : VSAV sur place pour une personne âgée tombée chez elle, on vous passe le bilan pour avis.',
        bilan: 'VSAV : femme de 88 ans, chute de sa hauteur, relevée, pas de perte de connaissance, pas de douleur, marche, constantes normales. Fille sur place. Demande d\'avis : laisser sur place ?',
        r: {
          quoi: 'Une dame de 88 ans tombée dans sa cuisine, on l\'a relevée, elle n\'a rien, elle marche.',
          sexe: 'Une femme.', age: 'Elle a 88 ans.', nom_patient: 'Madame Odette Fabre.',
          douleur: 'Non, elle n\'a mal nulle part.', chute: 'Oui, de sa hauteur.', hauteur: 'De sa hauteur.',
          se_lever: 'Oui, on l\'a relevée, elle marche.', lieu: 'À son domicile.',
        },
      }),
      v('malaise-sport', 'Malaise au stade', 'CARD03', 'P1', {
        pitch: 'SAMU, CTA-CODIS 34 : VSAV sur un malaise au stade, un joueur de 45 ans. On vous passe le bilan, on demande un SMUR.',
        flash: 'VSAV sur place : homme de 45 ans, perte de connaissance brève pendant un match, conscient maintenant, douleur thoracique, sueurs, FC 45 irrégulière. Demande SMUR.',
        bilan: 'Homme de 45 ans, syncope à l\'effort avec douleur thoracique, bradycardie à 45, ECG : BAV de haut degré. Transport médicalisé vers une USIC.',
        r: {
          quoi: 'Un joueur s\'est effondré pendant le match, il a repris connaissance, il a mal à la poitrine.',
          conscient: 'Oui, maintenant il répond.', pc: 'Oui, quelques secondes.', douleur: 'Oui, dans la poitrine.',
          sueurs: 'Oui, il est trempé.', lieu: 'Au stade municipal de {commune}.', activite: 'Il jouait au foot.',
        },
      }),
      v('brule', 'Brûlure grave au barbecue', 'CIRC01', 'P1', {
        pitch: 'SAMU, CTA-CODIS 34 : VSAV sur place, homme brûlé par un retour de flamme de barbecue. On vous demande un SMUR.',
        flash: 'VSAV sur place : homme de 45 ans, brûlures du 2e degré profond visage, cou et bras, environ 25 %, voix rauque. Refroidissement en cours. Demande SMUR.',
        bilan: 'Homme de 45 ans, brûlures 25 % de la surface corporelle dont le visage, suspicion d\'atteinte des voies aériennes. Intubation, transport médicalisé vers un centre de brûlés.',
        r: {
          quoi: 'Retour de flamme en allumant le barbecue avec de l\'alcool, il est brûlé au visage et aux bras.',
          douleur: 'Oui, il a très mal.', douleur_ou: 'Au visage et aux bras.', lieu: 'Dans le jardin, à {commune}.',
          respire: 'Oui, mais il a la voix rauque.', activite: 'Il allumait le barbecue.',
        },
      }),
      v('co-domicile', 'Intoxication au monoxyde de carbone', 'TOX02', 'P2', {
        pitch: 'SAMU, CTA-CODIS 34 : VSAV sur une intoxication au CO dans une maison, chaudière défectueuse. On vous passe le bilan.',
        bilan: 'VSAV : homme de 45 ans, céphalées et nausées, conscient, CO mesuré à 180 ppm dans la pièce, HbCO 18 %. Maison aérée. Demande d\'orientation, avis caisson hyperbare ?',
        r: {
          quoi: 'La chaudière est défectueuse, le monsieur a mal à la tête et des nausées, le détecteur a sonné.',
          douleur: 'Oui, mal à la tête.', douleur_ou: 'À la tête.', lieu: 'Dans une maison, à {commune}.',
          vomissements: 'Il a des nausées.', danger: 'C\'est aéré maintenant, le gaz est coupé.',
        },
      }),
    ],
  }),

  scenario({
    id: 'police-requisition',
    titre: 'Police / gendarmerie : réquisition d\'un médecin',
    pitch: 'Bonjour, ici le commissariat, nous avons besoin d\'un médecin.',
    appelant: { nom: 'Capitaine Moreau.', qualite: 'Officier de police judiciaire.' },
    patient: { sexe: 'H', age: 'Il a 34 ans.', nom: 'Monsieur Karim B.' },
    lieu: { type: 'public', acces: 'Au commissariat, demandez l\'accueil.' },
    soignant: true,
    ligne: 'POLICE',
    deja: ['FDO'],
    reponses: {
      danger: 'Non, aucun danger.', autres_secours: 'Non, nous avons besoin d\'un médecin.',
      entourage: 'Mes collègues sont là.', aupres: 'Oui, il est dans le local à côté.',
    },
    variantes: [
      v('gav-examen', 'Examen de compatibilité de garde à vue', 'DIV02', 'P3', {
        pitch: 'Bonjour, commissariat : un gardé à vue demande à voir un médecin. Il nous faut un examen de compatibilité avec la garde à vue.',
        bilan: 'Homme de 34 ans en garde à vue, sans plainte particulière, traitement habituel (Lévothyrox) apporté. Examen : état compatible avec la garde à vue.',
        r: {
          quoi: 'Il est en garde à vue depuis ce matin, il demande un médecin, c\'est son droit. Il ne se plaint de rien de précis.',
          douleur: 'Non, il ne se plaint pas.', traitement: 'Il prend du Lévothyrox, sa famille l\'a apporté.',
          lieu: 'Au commissariat, en cellule de garde à vue.',
        },
      }),
      v('deces-domicile', 'Décès à domicile, constat', 'ACR05', 'P3', {
        pitch: 'Bonjour, gendarmerie : nous sommes chez une personne âgée retrouvée décédée dans son lit. Il nous faut un médecin pour le certificat de décès.',
        bilan: 'Femme de 91 ans retrouvée décédée dans son lit, rigidité installée, pas d\'élément suspect, antécédents lourds. Certificat de décès établi, pas d\'obstacle médico-légal.',
        r: {
          quoi: 'Une dame de 91 ans retrouvée morte dans son lit par l\'aide à domicile, elle est froide et raide.',
          sexe: 'Une femme.', age: 'Elle a 91 ans.', nom_patient: 'Madame Lucienne Castan.',
          conscient: 'Elle est décédée.', respire: 'Non, elle est décédée depuis plusieurs heures.',
          lieu: 'Chez elle, dans sa chambre.', antecedents: 'Insuffisance cardiaque, d\'après l\'aide à domicile.',
          aupres: 'Oui, nous sommes dans la chambre avec elle.', entourage: 'L\'aide à domicile et mon collègue.',
        },
      }),
      v('blesse-interpellation', 'Blessé lors d\'une interpellation', 'TRAU07', 'P2', {
        pitch: 'Bonjour, police : un individu interpellé s\'est blessé à la main en frappant une vitre. Il faut un avis médical.',
        bilan: 'Homme de 34 ans, plaie de la main droite par bris de vitre, saignement contrôlé, mobilité des doigts conservée. Exploration et suture aux urgences.',
        r: {
          quoi: 'Il a tapé dans une vitre pendant l\'interpellation, il a une coupure à la main, ça saigne un peu.',
          ou_saigne: 'À la main droite.', saigne_abondamment: 'Non, on a mis un pansement, ça saigne un peu.',
          douleur: 'Oui, à la main.', douleur_ou: 'À la main droite.', lieu: 'Dans la rue, devant le bar, à {commune}.',
        },
      }),
      v('gav-asthme', 'Gardé à vue asthmatique', 'RESP03', 'P2', {
        pitch: 'Bonjour, commissariat : un gardé à vue est asthmatique, il n\'a pas sa Ventoline et il commence à siffler.',
        bilan: 'Homme de 34 ans asthmatique en garde à vue, crise d\'asthme modérée, parle en phrases, SpO2 94 %, sibilants. Aérosols, amélioration. Examen médical, maintien de la garde à vue à réévaluer.',
        r: {
          quoi: 'Il est asthmatique, il a laissé sa Ventoline chez lui, il respire de plus en plus mal et ça siffle.',
          respire: 'Il respire mal, ça siffle.', bruit: 'Oui, ça siffle quand il respire.', phrases: 'Oui, il arrive encore à parler.',
          antecedents: 'Il est asthmatique.', traitement: 'De la Ventoline, mais il ne l\'a pas sur lui.', lieu: 'Au commissariat, en cellule.',
        },
      }),
      v('mineur-diabete', 'Mineur diabétique en audition', 'META02', 'P2', {
        pitch: 'Bonjour, gendarmerie : un mineur entendu chez nous est diabétique, il dit qu\'il n\'a pas son insuline et il ne se sent pas bien.',
        bilan: 'Adolescent de 16 ans, diabète de type 1, sans insuline depuis 12 h, glycémie 3,8 g/L, cétonurie, nausées. Transport aux urgences pédiatriques.',
        r: {
          quoi: 'Un jeune de 16 ans, diabétique, il n\'a pas eu son insuline depuis ce matin, il a soif et mal au ventre.',
          sexe: 'Un garçon.', age: 'Il a 16 ans.', diabete: 'Oui, diabète de type 1, sous insuline.',
          ventre: 'Oui, il a mal au ventre.', vomissements: 'Il a des nausées.', lieu: 'À la brigade de gendarmerie.',
          glycemie_mesuree: 'On n\'a pas d\'appareil.',
        },
      }),
    ],
  }),
  scenario({
    id: 'ambulance-transport',
    titre: 'Ambulance en transport programmé : le patient s\'aggrave',
    pitch: 'Allô, le SAMU ? Ambulance privée, on est en transport avec un patient, il ne va pas bien.',
    appelant: { nom: 'Mickaël, ambulancier.', qualite: 'Ambulancier, on fait un transport programmé.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 74 ans.', nom: 'Monsieur Gérard Pons.' },
    lieu: { type: 'route', acces: 'On est arrêtés sur le bas-côté, gyrophare allumé.' },
    soignant: true,
    ligne: 'AMBULANCE',
    surPlace: 'ASSU',
    reponses: {
      aupres: 'Oui, mon collègue est à l\'arrière avec lui, moi je suis au volant.',
      autres_secours: 'Non, c\'est pour ça qu\'on vous appelle : on continue, on va aux urgences ou vous nous envoyez quelqu\'un ?',
      danger: 'Non, on est garés sur le bas-côté.',
      ouvrir: 'On est avec lui dans l\'ambulance.',
      entourage: 'Mon collègue ambulancier et moi.',
      dae: 'Oui, on a un défibrillateur dans l\'ambulance.',
      lieu: 'On est arrêtés sur le bas-côté, {adresse}, à {commune}.',
    },
    variantes: [
      v('dialyse-malaise', 'Retour de dialyse, malaise', 'CARD04', 'P2', {
        pitch: 'Allô, le SAMU ? Ambulance privée : je ramène un monsieur de sa dialyse, il fait un malaise à l\'arrière, il est tout blanc.',
        bilan: 'Homme de 74 ans dialysé, malaise au retour de dialyse, pâle, TA 85/50, FC 100, glycémie 1,1 g/L, conscient. Allongé jambes surélevées, TA 100/60 à 10 min. Transport aux urgences.',
        r: {
          quoi: 'Je le ramène de sa séance de dialyse, et là il a fait un malaise, il est tout blanc, il transpire. On a pris la tension : 8,5 de maximum.',
          conscient: 'Oui, il répond mais il est un peu dans le coaltar.', respire: 'Oui, normalement.',
          antecedents: 'Insuffisance rénale, il est dialysé trois fois par semaine. Diabétique aussi.',
          pc: 'Non, il n\'a pas perdu connaissance.',
          activite: 'On le ramenait chez lui après sa dialyse.',
        },
      }),
      v('douleur-thoracique', 'Douleur thoracique pendant le transport', 'CARD01', 'P1', {
        pitch: 'Allô, le SAMU ? Ambulance privée : on ramène un patient de consultation, il se plaint d\'une douleur dans la poitrine depuis dix minutes, il transpire.',
        flash: 'Ambulance sur place : homme de 74 ans, douleur thoracique constrictive depuis 15 minutes au cours d\'un transport, sueurs, FC 95, TA 150/90, SpO2 95 %. Demande SMUR.',
        bilan: 'Homme de 74 ans, douleur thoracique typique depuis 20 minutes, ECG : sus-décalage du segment ST en inférieur. Prise en charge SMUR, transport vers la salle de coronarographie.',
        ecg: 'st_inf',
        r: {
          quoi: 'On le ramène de chez son cardiologue, et là il dit qu\'il a mal dans la poitrine, ça serre, et il transpire.',
          douleur: 'Oui, dans la poitrine, ça serre.', douleur_ou: 'Au milieu de la poitrine, ça va dans le bras gauche.',
          sueurs: 'Oui, il est trempé.', conscient: 'Oui, il parle.', respire: 'Oui.',
          antecedents: 'Il a déjà fait un infarctus il y a cinq ans, il a des stents.', debut: 'Il y a une dizaine de minutes.',
        },
      }),
      v('sortie-hospitalisation-dyspnee', 'Retour d\'hospitalisation, respire mal', 'RESP02', 'P2', {
        pitch: 'Allô, le SAMU ? Ambulance privée : on ramène une dame chez elle après une hospitalisation, elle respire de plus en plus mal, la saturation baisse.',
        bilan: 'Femme de 81 ans, sortie d\'hospitalisation pour pneumopathie, dyspnée croissante au cours du transport, SpO2 88 % sous 3 L d\'oxygène, FR 26, conscient. Retour aux urgences de l\'hôpital d\'origine.',
        r: {
          quoi: 'On la ramène chez elle, elle sortait de l\'hôpital pour une pneumonie, et là elle respire mal, elle a de plus en plus de mal.',
          sexe: 'Une femme.', age: 'Elle a 81 ans.', nom_patient: 'Madame Simone Arnal.',
          respire: 'Elle respire vite, la saturation est à 88 avec l\'oxygène.', conscient: 'Oui, elle parle, mais par petites phrases.',
          antecedents: 'Elle sortait d\'hospitalisation pour une pneumonie.',
        },
      }),
      v('hypoglycemie', 'Patient diabétique qui ne répond plus bien', 'META01', 'P2', {
        pitch: 'Allô, le SAMU ? Ambulance privée : on ramène un monsieur diabétique de radiothérapie, il ne répond plus bien, il est en sueur.',
        bilan: 'Homme de 74 ans diabétique sous insuline, à jeun depuis le matin, confusion et sueurs pendant le transport, glycémie capillaire 0,38 g/L. Resucré par voie orale, conscient et orienté, glycémie 1,2 g/L. Transport à domicile possible avec surveillance familiale, ou aux urgences.',
        r: {
          quoi: 'Il est diabétique, il n\'a pas mangé depuis ce matin à cause de sa séance, et là il est en sueur, il dit n\'importe quoi.',
          conscient: 'Il répond, mais il est confus.', diabete: 'Oui, sous insuline.', glycemie_mesuree: 'On a un lecteur : 0,38.',
          sueurs: 'Oui, il est trempé.', antecedents: 'Diabète, et un cancer de la prostate, il fait de la radiothérapie.',
        },
      }),
      v('convulsion', 'Patiente qui convulse dans l\'ambulance', 'NEUR02', 'P1', {
        pitch: 'Allô, le SAMU ? Ambulance privée : la dame qu\'on transporte fait une crise, elle convulse depuis deux minutes !',
        flash: 'Ambulance sur place : femme de 68 ans, crise convulsive généralisée depuis plus de 5 minutes au cours d\'un transport, ne reprend pas conscience entre les crises. Demande SMUR.',
        bilan: 'Femme de 68 ans, état de mal épileptique sur métastases cérébrales connues, crises subintrantes, traitement anticonvulsivant par le SMUR. Transport médicalisé vers les urgences.',
        r: {
          quoi: 'Elle tremble de partout, elle convulse, ça fait deux minutes et ça ne s\'arrête pas !',
          sexe: 'Une femme.', age: 'Elle a 68 ans.', nom_patient: 'Madame Josiane Rey.',
          conscient: 'Non, elle ne répond pas, elle convulse.', respire: 'Elle respire fort, elle bave.',
          antecedents: 'Un cancer, avec des métastases au cerveau. On la ramenait de sa chimiothérapie.',
          convulsions: 'Oui, ça dure depuis deux minutes, peut-être plus.',
        },
      }),
    ],
  }),

  scenario({
    id: 'prison-unite-sanitaire',
    titre: 'Prison : l\'unité sanitaire demande une extraction',
    pitch: 'Bonjour, ici l\'unité sanitaire de la maison d\'arrêt, nous avons un détenu qui ne va pas bien.',
    appelant: { nom: 'Claire, infirmière de l\'unité sanitaire.', qualite: 'Infirmière de l\'unité sanitaire en milieu pénitentiaire.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 31 ans.', nom: 'Monsieur Yanis M.' },
    lieu: { type: 'public', acces: 'Présentez-vous au portail principal, avec vos pièces d\'identité : contrôle d\'accès.' },
    soignant: true,
    ligne: 'PRISON',
    reponses: {
      aupres: 'Oui, il est avec moi à l\'unité sanitaire, deux surveillants sont là.',
      autres_secours: 'Non. Pour une extraction, il faudra aussi l\'escorte de police ou de gendarmerie.',
      danger: 'Non, les surveillants sont avec nous.',
      ouvrir: 'Vos équipes passeront par le portail principal, il y a un contrôle d\'accès, comptez quelques minutes.',
      entourage: 'Deux surveillants et moi.',
      dae: 'Oui, on a un défibrillateur à l\'unité sanitaire.',
      lieu: 'À l\'unité sanitaire, {adresse}, à {commune}.',
    },
    variantes: [
      v('douleur-thoracique', 'Détenu avec une douleur thoracique', 'CARD01', 'P1', {
        pitch: 'Bonjour, unité sanitaire du centre pénitentiaire : un détenu de 52 ans a une douleur thoracique depuis une demi-heure, il est en sueur. Le médecin n\'est pas là cet après-midi.',
        flash: 'SMUR attendu : homme de 52 ans, douleur thoracique constrictive depuis 30 minutes, sueurs, FC 100, TA 160/95. Demande SMUR.',
        bilan: 'Homme de 52 ans, fumeur, douleur thoracique typique depuis 40 minutes, ECG : sus-décalage du segment ST en antérieur. Transport médicalisé sous escorte vers la salle de coronarographie.',
        ecg: 'st_ant',
        lieux: [L('Centre pénitentiaire, unité sanitaire', 'Villeneuve-lès-Maguelone', 43.5262, 3.8519)],
        prevenir: ['FDO'],
        r: {
          quoi: 'Il a mal dans la poitrine depuis une demi-heure, ça serre, il est en sueur, il est tout gris. Tension à 16/9.',
          age: 'Il a 52 ans.', douleur: 'Oui, dans la poitrine, ça serre fort.', douleur_ou: 'Au milieu de la poitrine, dans la mâchoire aussi.',
          sueurs: 'Oui.', antecedents: 'Il fume deux paquets par jour, pas de suivi cardiaque.',
        },
      }),
      v('pendaison-cellule', 'Tentative de pendaison en cellule', 'PSY02', 'P0', {
        pitch: 'Unité sanitaire de la maison d\'arrêt, c\'est urgent : un détenu a été trouvé pendu dans sa cellule, les surveillants l\'ont décroché, il respire mais il ne répond pas !',
        flash: 'Homme de 24 ans, pendaison en cellule, décroché par les surveillants, inconscient, Glasgow 6, respiration présente, sillon cervical. Demande SMUR.',
        bilan: 'Homme de 24 ans, pendaison incomplète en cellule, Glasgow 6, intubation par le SMUR, transport médicalisé sous escorte vers la réanimation.',
        lieux: [L('Centre pénitentiaire, quartier maison d\'arrêt', 'Villeneuve-lès-Maguelone', 43.5262, 3.8519)],
        prevenir: ['FDO'],
        r: {
          quoi: 'Il s\'est pendu avec un drap au barreau de la fenêtre de sa cellule, les surveillants l\'ont trouvé à la ronde et l\'ont décroché. Il respire mais il ne répond pas.',
          age: 'Il a 24 ans.', conscient: 'Non, il ne répond pas.', respire: 'Oui, il respire, mais fort, il ronfle.',
          antecedents: 'Il était suivi en psychiatrie, une première tentative le mois dernier.',
        },
      }),
      v('ingestion-lames', 'Ingestion de lames de rasoir', 'PSY02', 'P2', {
        pitch: 'Bonjour, unité sanitaire du centre pénitentiaire de Béziers : un détenu dit qu\'il a avalé des lames de rasoir, il crache un peu de sang.',
        bilan: 'Homme de 31 ans, ingestion volontaire de lames de rasoir, crachats teintés de sang, abdomen souple, constantes normales. Transport sous escorte aux urgences pour radiographie et avis chirurgical.',
        lieux: [L('Centre pénitentiaire, unité sanitaire', 'Béziers', 43.3617, 3.2630)],
        prevenir: ['FDO'],
        r: {
          quoi: 'Il dit qu\'il a avalé deux lames de rasoir, pour protester contre son transfert. Il crache un peu de sang.',
          douleur: 'Il dit qu\'il a mal en avalant.', ventre: 'Non, il n\'a pas mal au ventre pour l\'instant.',
          saigne_abondamment: 'Non, il crache juste un peu de sang.', conscient: 'Oui, il est bien conscient, il est en colère.',
          antecedents: 'Il l\'a déjà fait l\'année dernière.',
        },
      }),
      v('convulsions-sevrage', 'Convulsions de sevrage', 'NEUR02', 'P1', {
        pitch: 'Bonjour, unité sanitaire de la maison d\'arrêt : un détenu arrivé hier vient de faire une crise convulsive en cellule. Il était alcoolique, il est en sevrage.',
        bilan: 'Homme de 45 ans, crise convulsive généralisée de sevrage alcoolique, arrivé en détention la veille, confus, tremblements, FC 115. Transport sous escorte aux urgences.',
        lieux: [L('Centre pénitentiaire, unité sanitaire', 'Villeneuve-lès-Maguelone', 43.5262, 3.8519)],
        prevenir: ['FDO'],
        r: {
          quoi: 'Il a fait une crise, il a convulsé une minute dans sa cellule. Il est arrivé hier, il buvait beaucoup dehors. Là, il tremble beaucoup.',
          age: 'Il a 45 ans.', conscient: 'Il se réveille, il est confus.', convulsions: 'Une crise, une minute, c\'est fini.',
          alcool: 'Il buvait beaucoup avant d\'être incarcéré, il est en sevrage depuis hier.',
        },
      }),
      v('cra-douleur-abdo', 'Centre de rétention : douleur abdominale', 'DIG01', 'P2', {
        pitch: 'Bonjour, ici l\'infirmière du centre de rétention administrative de Sète : un retenu a très mal au ventre depuis ce matin, il vomit.',
        bilan: 'Homme de 27 ans, douleur de la fosse iliaque droite depuis 12 heures, fièvre 38,4, vomissements, défense. Suspicion d\'appendicite, transport sous escorte aux urgences.',
        lieux: [L('Centre de rétention administrative', 'Sète', 43.4036, 3.6966)],
        prevenir: ['FDO'],
        r: {
          quoi: 'Il a mal au ventre depuis ce matin, en bas à droite, il a vomi deux fois, il a de la fièvre.',
          age: 'Il a 27 ans.', qualite: 'Infirmière du centre de rétention administrative.',
          douleur: 'Oui, au ventre.', douleur_ou: 'En bas à droite.', fievre: 'Oui, 38,4.', vomissements: 'Oui, deux fois.',
          autres_secours: 'Non. Pour la sortie à l\'hôpital, la police du centre organise l\'escorte.',
        },
      }),
    ],
  }),
];
