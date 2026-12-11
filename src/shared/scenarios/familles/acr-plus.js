// Arrêts cardio-respiratoires : dans un lieu public (supermarché, salle de
// sport, piscine, gare, terrasse) avec un défibrillateur souvent à portée de
// main, et à domicile (sujet jeune, arrêt pendant l'appel, surdosage,
// décès ancien). Massage guidé, DAE, relance du témoin qui s'épuise.
const { scenario, variante: v } = require('../fabrique');
const { blocAcr } = require('../acr');

/** Variante en arrêt cardiaque dès le début de l'appel. */
const arret = (patient) => ({ initial: 'acr', ...blocAcr({ de: 'acr', apresS: 0, annonce: null, patient }) });

/** Variante qui fait son arrêt pendant l'appel (état initial `de`). */
const arretPendant = (de, apresS, annonce, patient) => {
  const b = blocAcr({ de, apresS, annonce, patient });
  return { initial: de, etats: { [de]: {}, ...b.etats }, regles: b.regles };
};

const ACR = {
  conscient: 'Non ! Il répond pas, il bouge plus du tout !',
  respire: 'Je… je sais pas… il fait des hoquets, de temps en temps.',
  respire_normal: 'Non, c\'est pas normal, il fait des gros soupirs.',
  bouge: 'Non, rien.',
  couleur: 'Il est tout gris, les lèvres violettes !',
  pc: 'Oui, il est tombé d\'un coup, comme une masse.',
};

module.exports = [
  scenario({
    id: 'acr-public',
    titre: 'Arrêt cardiaque dans un lieu public',
    pitch: 'Venez vite, un monsieur s\'est effondré, il bouge plus !',
    appelant: { nom: 'Kevin Roussel.', qualite: 'Je suis employé ici.', aupres: true },
    patient: { sexe: 'H', age: 'Je sais pas, dans les 60 ans.', nom: 'Je le connais pas.', inconnu: true },
    lieu: { type: 'public', acces: 'À l\'entrée principale, quelqu\'un vous attendra.' },
    reponses: {
      ...ACR,
      entourage: 'Il y a plein de monde autour, des clients.',
      danger: 'Non.',
      autres_secours: 'Non, personne n\'est arrivé.',
    },
    variantes: [
      v('supermarche', 'Effondré en caisse de supermarché', 'ACR01', 'P0', {
        pitch: 'Allô ?! Un client s\'est effondré à la caisse, il bouge plus, il respire bizarre ! On a un défibrillateur à l\'accueil !',
        bilan: 'Homme d\'environ 60 ans, ACR devant témoins en supermarché, massage par l\'employé, DAE du magasin : 1 choc. RCP en cours. Demande SMUR.',
        clinique: arret('Homme d\'environ 60 ans (supermarché)'),
        r: {
          quoi: 'Il payait à la caisse, il s\'est effondré d\'un coup, il bouge plus.',
          dae: 'Oui, il y en a un à l\'accueil, la collègue va le chercher !', lieu: 'Au supermarché, à la caisse 4.',
          activite: 'Il payait ses courses.',
        },
      }),
      v('salle-sport', 'Malaise sur un tapis de course', 'ACR01', 'P0', {
        pitch: 'Allô, salle de sport, un adhérent est tombé du tapis de course, il respire plus ! Le coach commence à masser !',
        bilan: 'Homme de 48 ans, ACR à l\'effort sur tapis de course, massage immédiat par le coach, DAE de la salle : FV, 2 chocs, RCP en cours. Demande SMUR.',
        clinique: arret('Homme de 48 ans (salle de sport)'),
        r: {
          quoi: 'Il courait sur le tapis, il est tombé d\'un coup, il bouge plus, il fait des bruits bizarres.',
          age: 'Il a 48 ans, c\'est un habitué.', nom_patient: 'Monsieur Philippe Arnaud, c\'est un adhérent.',
          dae: 'Oui, on a un défibrillateur à côté de l\'accueil.', activite: 'Il courait sur le tapis, assez vite.',
          lieu: 'Dans la salle de sport, au premier étage.', antecedents: 'Je sais pas, il avait l\'air en forme.',
          sueurs: 'Il était trempé, il courait.',
        },
      }),
      v('piscine', 'Nageur sorti inanimé du bassin', 'CIRC04', 'P0', {
        pitch: 'Allô ?! Piscine municipale, on a sorti un nageur du fond du bassin, il respire pas ! Le maître-nageur masse !',
        bilan: 'Homme de 35 ans retrouvé au fond du bassin, sorti par le maître-nageur après 2 à 3 minutes, ACR hypoxique, insufflations et massage immédiats, DAE : rythme non choquable. RCP en cours. Demande SMUR.',
        clinique: arret('Homme de 35 ans (noyade en piscine)'),
        r: {
          quoi: 'On l\'a trouvé au fond du grand bain, le maître-nageur l\'a sorti, il respire pas.',
          age: 'Une trentaine d\'années.', activite: 'Il nageait des longueurs.',
          lieu: 'À la piscine municipale, au bord du grand bassin.', dae: 'Oui, le maître-nageur l\'a branché.',
          couleur: 'Il est tout bleu, les lèvres violettes !', pc: 'Je sais pas, on l\'a trouvé au fond.',
          danger: 'Non, il est sorti de l\'eau.',
        },
      }),
      v('gare', 'Voyageur effondré sur le quai', 'ACR01', 'P0', {
        pitch: 'Allô, ici la gare, un voyageur s\'est écroulé sur le quai, il respire plus ! Un agent va chercher le défibrillateur !',
        bilan: 'Homme d\'environ 70 ans, ACR sur un quai de gare, massage par un agent SNCF et un voyageur, DAE de la gare : FV, 1 choc. RCP en cours. Demande SMUR.',
        clinique: arret('Homme d\'environ 70 ans (gare)'),
        r: {
          quoi: 'Il attendait le train, il s\'est écroulé, il bouge plus.',
          age: 'Âgé, 70 ans peut-être.', lieu: 'En gare, sur le quai 2.', dae: 'Oui, il y en a un dans le hall, mon collègue court le chercher.',
          qualite: 'Je suis agent d\'escale à la gare.', activite: 'Il attendait son train avec sa valise.',
          entourage: 'Plein de voyageurs, un monsieur dit qu\'il est infirmier.',
        },
      }),
      v('terrasse', 'Arrêt cardiaque en terrasse de café', 'ACR01', 'P0', {
        pitch: 'Allô ?! Un client est tombé de sa chaise en terrasse, il est par terre, il bouge plus, il est tout gris !',
        bilan: 'Homme de 58 ans, ACR en terrasse de café, massage débuté par un témoin après guidage téléphonique, DAE de la pharmacie voisine : FV, 2 chocs, reprise d\'activité cardiaque. Demande SMUR.',
        clinique: arret('Homme de 58 ans (terrasse de café)'),
        r: {
          quoi: 'Il buvait son café, il a mis la main sur sa poitrine et il est tombé de sa chaise.',
          age: 'Il a la cinquantaine.', lieu: 'En terrasse du café, sur la place.',
          dae: 'Il y en a un à la pharmacie d\'à côté, quelqu\'un y va !', qualite: 'Je suis le serveur.',
          douleur: 'Juste avant, il s\'est tenu la poitrine.', activite: 'Il était assis, il buvait un café.',
        },
      }),
    ],
  }),

  scenario({
    id: 'acr-domicile',
    titre: 'Arrêt cardiaque à domicile',
    pitch: 'Venez vite, mon mari est par terre, il répond plus !',
    appelant: { nom: 'Madame Morel.', qualite: 'Je suis sa femme.', aupres: true },
    patient: { sexe: 'H', age: 'Il a 64 ans.', nom: 'Monsieur Alain Morel.', naissance: 'Le 9 septembre 1962.', medecin: 'Le docteur Pons, à {commune}.' },
    lieu: { type: 'domicile' },
    reponses: {
      ...ACR,
      entourage: 'Je suis toute seule avec lui.',
      danger: 'Non.',
      ouvrir: 'Je laisse la porte ouverte !',
      dae: 'Non, on n\'a pas de défibrillateur.',
      antecedents: 'Il a de la tension, du cholestérol.',
      traitement: 'Un médicament pour la tension, je sais plus le nom.',
    },
    variantes: [
      v('sujet-jeune', 'Homme jeune, arrêt brutal au réveil', 'ACR01', 'P0', {
        pitch: 'Allô ?! Mon compagnon fait des bruits bizarres dans le lit, il se réveille pas, il est tout raide !',
        bilan: 'Homme de 36 ans sans antécédent, ACR au lit devant sa compagne (gasps), massage guidé par téléphone dès la 2e minute, FV au DSA : 3 chocs, RCP en cours. Demande SMUR.',
        clinique: arret('Homme de 36 ans'),
        r: {
          quoi: 'Il dormait, il s\'est mis à faire un bruit de ronflement bizarre, et là il se réveille pas !',
          age: 'Il a 36 ans.', nom_patient: 'Thomas Morel.', naissance: 'Le 4 mars 1990.', qualite: 'Je suis sa compagne.',
          antecedents: 'Rien du tout, il fait du sport, il est jamais malade.', traitement: 'Aucun.',
          position: 'Il est sur le lit, sur le dos.', activite: 'Il dormait.',
        },
        consignes: { rcp: 'Je… je le mets par terre… j\'appuie… un, deux, trois… c\'est dur !' },
      }),
      v('apres-douleur', 'Douleur thoracique puis arrêt pendant l\'appel', 'CARD01', 'P0', {
        pitch: 'Allô, mon mari a très mal à la poitrine depuis une demi-heure, il transpire, il est tout pâle…',
        bilan: 'Homme de 64 ans, douleur thoracique constrictive depuis 30 minutes puis ACR devant son épouse pendant l\'appel, massage guidé immédiat, FV au DSA : 2 chocs. RCP en cours. Demande SMUR.',
        clinique: arretPendant('douleur', 60, 'Attendez… il s\'effondre ! Il répond plus ! Il respire plus !', 'Homme de 64 ans (douleur thoracique initiale)'),
        r: {
          quoi: 'Il a mal à la poitrine depuis une demi-heure, il serre son poing là, il est tout pâle.',
          conscient: 'Oui, il me parle, mais il a très mal.', respire: 'Oui, il souffle fort.', respire_normal: 'Il souffle un peu vite.',
          bouge: 'Il est assis, il bouge pas, il a trop mal.', pc: 'Non, il est conscient.',
          couleur: 'Il est tout pâle, gris.', douleur: 'Oui, très fort, au milieu de la poitrine.',
          douleur_ou: 'Au milieu de la poitrine, ça part dans le bras gauche.', sueurs: 'Oui, il est trempé.',
        },
      }),
      v('surdosage', 'Surdosage d\'opiacés, arrêt respiratoire', 'ACR01', 'P0', {
        pitch: 'Allô ?! Mon frère, il a pris un truc, il est tout bleu, il respire plus ! Il bouge plus !',
        bilan: 'Homme de 28 ans, surdosage aux opiacés (héroïne), arrêt respiratoire puis cardiaque, massage débuté par son frère, pas de naloxone sur place. RCP en cours. Demande SMUR.',
        clinique: arret('Homme de 28 ans (surdosage aux opiacés)'),
        r: {
          quoi: 'Il s\'est piqué, je crois, il est tombé, il est tout bleu, il respire plus !',
          age: 'Il a 28 ans.', nom_patient: 'Kevin Morel.', naissance: 'Le 17 novembre 1998.', qualite: 'Je suis son frère.',
          antecedents: 'Il est toxico depuis des années, il est sous méthadone… normalement.',
          traitement: 'De la méthadone.', alcool: 'Il a bu aussi, oui.',
          produit: 'De l\'héroïne, je crois, il y a une seringue par terre.',
          stylo_adrenaline: 'Non… on a pas de Nalscue, rien.',
        },
      }),
      v('salle-de-bain', 'Retrouvé dans la salle de bain', 'ACR01', 'P0', {
        pitch: 'Allô ?! J\'ai entendu un grand bruit, mon mari est par terre dans la salle de bain, il bouge plus, il est tout violet !',
        bilan: 'Homme de 77 ans, ACR dans la salle de bain, découvert après un bruit de chute (délai inconnu, moins de 5 minutes), massage guidé par téléphone, rythme non choquable au DSA. RCP en cours. Demande SMUR.',
        clinique: arret('Homme de 77 ans (salle de bain)'),
        r: {
          quoi: 'J\'ai entendu un grand boum, il était dans la salle de bain, il est par terre, il bouge plus.',
          age: 'Il a 77 ans.', naissance: 'Le 12 juin 1949.', position: 'Par terre, coincé entre la baignoire et les toilettes.',
          antecedents: 'Il a eu un infarctus il y a 10 ans, il a des stents.', traitement: 'Kardégic, bisoprolol, une statine.',
          pc: 'Je sais pas, je l\'ai pas vu tomber, j\'ai juste entendu le bruit.',
        },
        consignes: { rcp: 'Il est coincé… j\'arrive pas à le tirer… voilà, je l\'ai tiré dans le couloir… j\'appuie !' },
      }),
      v('deces-ancien', 'Décès ancien, signes de mort évidente', 'ACR05', 'P2', {
        pitch: 'Allô… je crois que mon voisin est mort… on l\'a trouvé dans son fauteuil, il est tout froid et tout raide…',
        bilan: 'Homme de 82 ans retrouvé décédé dans son fauteuil par un voisin, rigidité cadavérique et lividités : décès ancien de plusieurs heures. Pas de réanimation. Médecin pour le constat de décès, police prévenue (mort au domicile, personne seule).',
        prevenir: ['FDO'],
        r: {
          quoi: 'On l\'a trouvé dans son fauteuil, il est froid, tout raide, il a les yeux ouverts.',
          conscient: 'Non… il est mort, je crois.', respire: 'Non, rien.', respire_normal: 'Non, il respire plus du tout.',
          couleur: 'Il est tout blanc, et violet en dessous, sur les jambes.', bouge: 'Non, il est tout raide.',
          pc: 'Je sais pas, on l\'a trouvé comme ça.', age: 'Il avait 82 ans.', nom_patient: 'Monsieur Joseph Morel.',
          naissance: 'Le 1er février 1944.', qualite: 'Je suis son voisin.', nom_appelant: 'Monsieur Garcia, le voisin.',
          froid: 'Oui, il est tout froid, glacé.', depuis: 'Personne l\'a vu depuis hier matin.',
          entourage: 'Il vivait seul, on a ouvert avec le double des clés.',
        },
        consignes: { rcp: 'Masser ? Mais… il est tout raide, il est froid, il est mort depuis longtemps…' },
      }),
    ],
  }),
];
