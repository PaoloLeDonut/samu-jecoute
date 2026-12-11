// Lignes partenaires : le CTA-CODIS appelle avec un VSAV déjà sur place
// (« vous engagez un SMUR ? »), la police ou la gendarmerie demande un
// médecin (examen de garde à vue, constat de décès).
const { scenario, variante: v } = require('../fabrique');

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
];
