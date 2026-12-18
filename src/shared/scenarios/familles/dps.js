// Grands événements : Feria de Béziers, matchs à Montpellier, festivals et
// concerts. Le dispositif prévisionnel de secours (DPS) sur place appelle
// avec un bilan secouriste, parfois un bilan flash pour demander un médecin
// (VLM, VLSM) ; et le public appelle aussi, l'alcool multipliant les appels.
const { scenario, variante: v } = require('../fabrique');

// Lieux des événements (positions approximatives).
const FERIA = [
  { adresse: 'Poste de secours des allées Paul-Riquet', commune: 'Béziers', lat: 43.3418, lon: 3.2160 },
  { adresse: 'Arènes de Béziers, avenue Émile-Claparède', commune: 'Béziers', lat: 43.3393, lon: 3.2069 },
  { adresse: 'Place Jean-Jaurès, bodegas de la Feria', commune: 'Béziers', lat: 43.3434, lon: 3.2141 },
];
const MOSSON = [{ adresse: 'Stade de la Mosson, avenue de Heidelberg', commune: 'Montpellier', lat: 43.6222, lon: 3.8122 }];
const ARENA = [{ adresse: 'Sud de France Arena, route de la Foire', commune: 'Pérols', lat: 43.5714, lon: 3.9461 }];
const SETE = [{ adresse: 'Théâtre de la Mer, promenade Maréchal-Leclerc', commune: 'Sète', lat: 43.39379, lon: 3.69301 }];

const POSTE = {
  aupres: 'Oui, la victime est au poste de secours, avec mon équipe.',
  entourage: 'Mon équipe de secouristes, quatre personnes.',
  danger: 'Non, on est au poste de secours.',
  ouvrir: 'Le poste est accessible par l\'entrée des secours, un équipier vous attendra avec une chasuble.',
  autres_secours: 'Non, on est le dispositif de secours de l\'événement, on vous demande une évacuation.',
  dae: 'Oui, on a un DAE et de l\'oxygène.',
  secours_place: 'Oui, nous, le poste de secours de l\'association.',
};

module.exports = [
  scenario({
    id: 'dps-bilan',
    titre: 'Poste de secours d\'un grand événement : bilan secouriste',
    pitch: 'SAMU, bonjour, chef de poste du DPS, je vous passe un bilan pour une évacuation.',
    appelant: { nom: 'Julien Faure, chef de poste.', qualite: 'Je suis chef de poste du dispositif de secours (Protection civile).' },
    patient: { sexe: 'H', age: 'Il a 25 ans.', nom: 'On a ses papiers : monsieur Lucas Ferrer.' },
    lieu: { type: 'public', acces: 'Entrée des secours, un équipier vous attend avec une chasuble.' },
    soignant: true,
    reponses: { ...POSTE },
    variantes: [
      v('feria-coma-ethylique', 'Feria : coma éthylique', 'TOX05', 'P2', {
        pitch: 'SAMU, chef de poste DPS de la Feria, allées Paul-Riquet : une jeune femme de 19 ans en coma éthylique, Glasgow 10, je vous passe le bilan.',
        lieux: FERIA,
        bilan: 'Femme de 19 ans, alcoolisation massive à la Feria, Glasgow 10 (Y2 V3 M5), PLS, ventilation 14/min, SpO2 97 %, TA 110/70, FC 100, glycémie 0,95 g/L, température 35,8 °C, pas de traumatisme visible. Évacuation vers les urgences par VSAV ou ASSU.',
        r: {
          sexe: 'Une jeune femme.', age: 'Elle a 19 ans d\'après sa carte d\'identité.', nom_patient: 'Mademoiselle Chloé Mas.',
          quoi: 'Coma éthylique, ses amies l\'ont amenée au poste, Glasgow 10.', conscient: 'Glasgow 10 : elle ouvre les yeux à la douleur, elle grogne.',
          respire: 'Oui, 14 par minute, ample, SpO2 97 %.', alcool: 'Oui, ses amies disent bouteille de vodka et bières depuis 17 h.',
          vomissements: 'Elle a vomi deux fois, on l\'a mise en PLS.', glycemie_mesuree: 'Oui, 0,95.',
          tete: 'Pas de trace de traumatisme.', froid: 'Un peu, 35,8, on l\'a couverte.',
        },
      }),
      v('mosson-douleur-thoracique', 'Match à la Mosson : douleur thoracique, demande de médecin', 'CARD01', 'P1', {
        pitch: 'SAMU, poste de secours du stade de la Mosson, bilan flash : un supporter de 52 ans, douleur thoracique depuis 20 minutes, sueurs. On demande un médecin.',
        lieux: MOSSON,
        bilan: 'Homme de 52 ans, douleur thoracique constrictive depuis 20 minutes en tribune, irradiant au bras gauche, sueurs, TA 160/95, FC 96, SpO2 96 %, antécédents de tabagisme. Pas d\'ECG au poste. Demande d\'un moyen médicalisé.',
        flash: 'Supporter de 52 ans, douleur thoracique typique depuis 20 minutes, sueurs. Demande VLM.',
        r: {
          age: 'Il a 52 ans.', nom_patient: 'Monsieur Didier Combes.',
          quoi: 'Une douleur dans la poitrine pendant le match, il serre, ça part dans le bras gauche, il transpire.',
          douleur: 'Oui, 7 sur 10, constrictive.', douleur_ou: 'Rétrosternale, irradie au bras gauche.',
          sueurs: 'Oui, il est trempé.', antecedents: 'Fumeur, un paquet par jour, sinon rien de connu.',
          conscient: 'Oui, conscient et orienté.', respire: 'Oui, 18 par minute.', tabac: 'Oui, un paquet par jour.',
        },
        consignes: { demi_assis: 'Il est demi-assis sur le brancard, sous oxygène.', jeun: 'Oui, il reste à jeun.' },
      }),
      v('festival-mdma', 'Festival : hyperthermie après ecstasy', 'TOX06', 'P1', {
        pitch: 'SAMU, poste de secours du festival au Théâtre de la Mer, bilan flash : un jeune de 22 ans très agité, 40 de température, il a pris des cachets. Demande de médecin.',
        lieux: SETE,
        bilan: 'Homme de 22 ans, prise d\'ecstasy (MDMA) au festival, agitation, hyperthermie à 40,2 °C, FC 150, TA 165/100, mydriase, sueurs profuses. Refroidissement en cours. Demande d\'un moyen médicalisé.',
        flash: 'Jeune de 22 ans, MDMA, hyperthermie à 40,2 °C, tachycarde à 150, agité. Demande VLM.',
        r: {
          age: 'Il a 22 ans.', quoi: 'Il a pris des cachets, de l\'ecsta d\'après ses potes, il est brûlant et très agité.',
          conscient: 'Oui, mais très agité, il dit des choses incohérentes.', temperature: '40,2 au tympan.',
          produit: 'De l\'ecstasy, deux cachets d\'après ses amis.', heure_prise: 'Vers 23 h, il y a deux heures.',
          sueurs: 'Il transpire énormément.', respire: 'Vite, 28 par minute.', alcool: 'Oui, des bières aussi.',
        },
        consignes: { refroidir: 'On le refroidit, il est à l\'ombre, on le mouille et on le ventile.' },
      }),
      v('feria-plaie-couteau', 'Feria : plaie abdominale par arme blanche', 'TRAU10', 'P0', {
        pitch: 'SAMU, chef de poste de la Feria, bilan flash : un homme poignardé au ventre dans une bodega, il est pâle, il saigne. Demande SMUR en urgence !',
        lieux: FERIA,
        bilan: 'Homme de 27 ans, plaie par arme blanche du flanc gauche lors d\'une rixe, pâleur, TA 85/50, FC 130, compression en cours. Police sur place. Choc hémorragique : SMUR, transport vers un déchocage.',
        flash: 'Plaie abdominale par arme blanche, TA 85/50, FC 130. Demande SMUR urgent.',
        prevenir: ['FDO'],
        r: {
          age: 'Il a 27 ans.', quoi: 'Rixe dans une bodega, il a pris un coup de couteau dans le ventre, à gauche.',
          ou_saigne: 'Le flanc gauche, on comprime.', saigne_abondamment: 'Oui, ça saigne beaucoup, on comprime fort.',
          conscient: 'Oui, mais il est pâle et il s\'agite.', couleur: 'Très pâle, il a froid.',
          danger: 'La police est arrivée, l\'agresseur est parti.', arme: 'Un couteau, l\'agresseur est parti avec.',
          alcool: 'Oui, il a beaucoup bu.',
        },
        consignes: { compression: 'On comprime avec un pansement compressif, ça saigne moins.' },
      }),
      v('arena-entorse', 'Concert : entorse de cheville', 'TRAU05', 'P3', {
        pitch: 'SAMU, poste de secours de la Sud de France Arena, un bilan pour une évacuation non urgente : jeune femme, traumatisme de cheville dans les gradins.',
        lieux: ARENA,
        bilan: 'Femme de 23 ans, chute dans les gradins, traumatisme de la cheville droite, œdème, impossibilité d\'appui, pas de déformation, pouls pédieux perçu, constantes normales. Immobilisée par attelle. Évacuation non médicalisée vers les urgences.',
        r: {
          sexe: 'Une jeune femme.', age: 'Elle a 23 ans.', nom_patient: 'Mademoiselle Manon Viala.',
          quoi: 'Elle a raté une marche dans les gradins, elle s\'est tordu la cheville, elle ne peut plus poser le pied.',
          douleur: 'Oui, 6 sur 10.', douleur_ou: 'La cheville droite.', deformation: 'Non, c\'est gonflé mais pas déformé.',
          se_lever: 'Non, elle ne peut pas poser le pied.', conscient: 'Oui, parfaitement.', alcool: 'Un verre ou deux, pas plus.',
          chute: 'Oui, une marche ratée dans les gradins.',
        },
      }),
    ],
  }),

  scenario({
    id: 'feria-public',
    titre: 'Grand événement : le public appelle',
    pitch: 'Allô ?! Il y a un problème, il y a trop de monde, venez !',
    appelant: { nom: 'Maxime.', qualite: 'Je suis son pote.' },
    patient: { sexe: 'H', age: 'Il a 20 ans.', nom: 'Mon pote, Hugo.' },
    lieu: { type: 'rue', acces: 'On est au milieu de la foule, je vais faire des signes.' },
    moment: 'nuit',
    reponses: {
      aupres: 'Oui, je suis avec lui.',
      entourage: 'Il y a plein de monde, ça fait la fête partout.',
      danger: 'Non… enfin il y a beaucoup de monde.',
      alcool: 'Oui, on a bu, c\'est la fête.',
      secours_place: 'Il y a un poste de secours quelque part, mais je sais pas où.',
    },
    variantes: [
      v('ami-ivre', 'Ami ivre qui ne se réveille pas', 'TOX05', 'P2', {
        pitch: 'Allô ?! Mon pote il est par terre, il se réveille pas, il a trop bu, on est à la Feria !',
        lieux: FERIA,
        bilan: 'Homme de 20 ans, ivresse aiguë à la Feria, Glasgow 12, vomissements, respiration normale, pas de traumatisme. Pris en charge par le poste de secours puis évacuation aux urgences.',
        r: {
          quoi: 'Il est par terre, il a trop bu, il se réveille pas quand on le secoue.',
          conscient: 'Il grogne quand on le secoue, il ouvre pas les yeux.', respire: 'Oui, il respire, il ronfle.',
          vomissements: 'Oui, il a vomi partout.', alcool: 'Oui, il a bu toute l\'après-midi, des sangrias, des shots.',
          tete: 'Je sais pas, je crois pas qu\'il s\'est cogné.', lieu: 'Sur les allées, près d\'une bodega.',
        },
        consignes: { pls: 'Je l\'ai mis sur le côté, comme vous dites.' },
      }),
      v('coup-chaleur', 'Malaise dans la foule, coup de chaleur', 'CIRC06', 'P2', {
        pitch: 'Allô, une dame a fait un malaise dans la foule devant les arènes, elle est toute rouge, elle a très chaud !',
        lieux: FERIA,
        bilan: 'Femme de 66 ans, malaise sans perte de connaissance dans la foule en pleine chaleur, température 38,9 °C, déshydratation, constantes stables après réhydratation. Évacuation aux urgences.',
        r: {
          sexe: 'Une dame.', age: 'Elle a dans les 65 ans.', nom_patient: 'Je la connais pas.', qualite: 'Je suis à côté d\'elle, dans la foule.',
          quoi: 'Elle a eu un malaise, elle est toute rouge, elle a très chaud, elle tient plus debout.',
          conscient: 'Oui, elle me parle.', pc: 'Non, elle est pas tombée dans les pommes.', froid: 'Non, elle est brûlante.',
          sueurs: 'Elle transpire beaucoup.', alcool: 'Non, elle a pas bu, elle.', mange_boit: 'Elle dit qu\'elle a pas bu d\'eau depuis midi.',
        },
        consignes: { refroidir: 'On l\'a mise à l\'ombre, on lui mouille la nuque avec une bouteille.' },
      }),
      v('mosson-bousculade', 'Match : supporter tombé d\'une barrière', 'TRAU02', 'P1', {
        pitch: 'Allô ?! À la sortie du stade, un supporter est tombé d\'une barrière, de haut, il bouge plus beaucoup !',
        lieux: MOSSON,
        bilan: 'Homme de 31 ans, chute de 3 mètres d\'une barrière en sortie de match, alcoolisé, Glasgow 13, douleur du rachis lombaire, pas de déficit. Immobilisation, transport vers les urgences.',
        flash: 'Chute de 3 m, Glasgow 13, douleur rachidienne. Demande SMUR.',
        r: {
          age: 'Il a la trentaine.', quoi: 'Il était monté sur une barrière pour chanter, il est tombé de l\'autre côté, en bas.',
          hauteur: 'Trois mètres, peut-être plus.', conscient: 'Il répond un peu, il est sonné.',
          douleur: 'Il a mal au dos.', douleur_ou: 'Dans le bas du dos.', bouge: 'Il bouge les jambes un peu.',
          se_lever: 'Non, il arrive pas à se lever.', lieu: 'Devant le stade de la Mosson, côté parking.',
        },
        consignes: { ne_pas_bouger: 'D\'accord, on le bouge pas, je lui tiens la tête.' },
      }),
      v('festival-bad-trip', 'Festival : jeune angoissé après du cannabis', 'PSY04', 'P3', {
        pitch: 'Allô… mon amie fait une crise, elle a fumé un space cake, elle dit qu\'elle va mourir, son cœur bat trop vite…',
        lieux: SETE,
        bilan: 'Femme de 21 ans, crise d\'angoisse après ingestion de cannabis (space cake), tachycardie 110, constantes normales par ailleurs, calmée par les secouristes du festival. Laissée sur place avec ses amis.',
        r: {
          sexe: 'C\'est mon amie.', age: 'Elle a 21 ans.', nom_patient: 'Camille.',
          quoi: 'Elle a mangé un space cake, et là elle panique, elle dit que son cœur va exploser.',
          conscient: 'Oui, elle parle, elle pleure.', respire: 'Elle respire très vite.', palpitations: 'Oui, elle dit que son cœur bat vite.',
          produit: 'Un space cake, au cannabis.', alcool: 'Un peu de bière.', douleur: 'Elle dit qu\'elle a mal au cœur, enfin qu\'il bat fort.',
        },
        consignes: { calme: 'Je lui parle doucement… elle respire un peu mieux.' },
      }),
      v('arena-perdu-ami', 'Concert : ami disparu et ivre', 'TOX05', 'P3', {
        pitch: 'Allô, on a perdu notre pote dans le concert, il était complètement bourré, il répond plus au téléphone…',
        lieux: ARENA,
        bilan: 'Ami ivre perdu de vue dans un concert, pas de victime localisée. Conseil : prévenir le poste de secours et la sécurité de la salle, rappeler en cas de problème. Pas de moyen engagé.',
        r: {
          quoi: 'On a perdu notre pote dans la foule, il était très bourré, il répond plus.',
          conscient: 'Je sais pas, on le trouve pas !', respire: 'Je sais pas, on le voit pas.',
          aupres: 'Non, on le cherche.', lieu: 'À la Sud de France Arena, au concert.',
          danger: 'Je sais pas, il est quelque part dans la salle.', nb_victimes: 'Personne de blessé, on le trouve pas, c\'est tout.',
        },
      }),
    ],
  }),
];
