// Circonstances : noyade, brûlure, incendie, CO, chaleur, personne à la rue.
const { scenario, variante: v, evolution } = require('../fabrique');

module.exports = [
  scenario({
    id: 'noyade',
    titre: 'Noyade',
    pitch: 'Quelqu\'un s\'est noyé, on l\'a sorti de l\'eau !',
    appelant: { nom: 'Boyer, Céline Boyer.', qualite: 'Je suis maître-nageuse.' },
    patient: { sexe: 'H', age: 'Une trentaine d\'années.', inconnu: true },
    lieu: { type: 'public', acces: 'Au poste de secours de la plage.' },
    reponses: { activite: 'Il se baignait.', danger: 'Non, il est sorti de l\'eau.', dae: 'Oui, on en a un au poste.' },
    variantes: [
      v('enfant-piscine', 'Noyade d\'un enfant en piscine', 'CIRC04', 'P0', {
        pitch: 'Mon fils est tombé dans la piscine, il ne respire plus !',
        bilan: 'Enfant de 3 ans, noyade en piscine privée, immersion 3-5 min, arrêt cardio-respiratoire, RCP par les parents. SMUR pédiatrique.',
        flash: 'Noyade enfant en ACR. SMUR pédiatrique.',
        consignes: { rcp: 'D\'accord… cinq insufflations… puis j\'appuie…' },
        r: { age: 'Il a 3 ans.', qualite: 'Je suis sa mère.', conscient: 'Non !', respire: 'Non !', couleur: 'Il est tout bleu !', lieu: 'Dans notre jardin.' },
      }),
      v('mer-conscient', 'Noyade stade 2', 'CIRC04', 'P1', {
        bilan: 'Homme de 30 ans, noyade en mer, conscient, toux, crépitants, SpO2 89 %, hypothermie 35,5 °C. O2, transport urgences.',
        r: { respire: 'Il tousse beaucoup, il a du mal à respirer.', conscient: 'Oui, il tousse beaucoup.', respire_normal: 'Il respire vite, il tousse.', froid: 'Il est gelé.' },
      }),
      v('plongeon', 'Plongeon en eau peu profonde', 'TRAU06', 'P0', {
        bilan: 'Homme de 20 ans, plongeon dans 1 m d\'eau, tétraplégie, respiration diaphragmatique. Immobilisation, SMUR, hélicoptère vers centre rachis.',
        flash: 'Traumatisme rachidien avec tétraplégie. SMUR.',
        consignes: { ne_pas_bouger: 'D\'accord, je lui tiens la tête.' },
        r: { age: 'Il a 20 ans.', quoi: 'Il a plongé et il ne bougeait plus dans l\'eau.', bouge: 'Il ne bouge ni les bras ni les jambes !' },
      }),
      v('hydrocution', 'Hydrocution', 'CIRC04', 'P0', {
        bilan: 'Homme de 55 ans, perte de connaissance en entrant dans l\'eau froide, ACR, RCP par la maître-nageuse, DAE : 1 choc, RACS. SMUR.',
        flash: 'ACR sur hydrocution. SMUR.',
        consignes: { rcp: 'On masse !', dae: 'On a posé le défibrillateur, il analyse !' },
        r: { age: 'La cinquantaine.', conscient: 'Non !', respire: 'Non !' },
      }),
      v('peu-grave', 'Noyade stade 1', 'CIRC04', 'P2', {
        bilan: 'Enfant de 10 ans, a bu la tasse, toux transitoire, auscultation normale, SpO2 98 %. Surveillance, consignes aux parents.',
        r: { age: 'Un enfant, 10 ans.', conscient: 'Oui, il pleure.', toux: 'Il a toussé un peu.' },
      }),
    ],
  }),

  scenario({
    id: 'brulure',
    titre: 'Brûlure',
    pitch: 'Je me suis brûlé !',
    appelant: { nom: 'Huet, Valérie Huet.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 39 ans.', nom: 'Valérie Huet.', naissance: 'Le 13 octobre 1987.', medecin: 'Le docteur Barbier.' },
    reponses: { conscient: 'Oui.', aupres: 'C\'est moi.', douleur: 'Oui, ça brûle.', sexe: 'Une femme.' },
    variantes: [
      v('enfant-eau', 'Ébouillantement d\'un enfant', 'CIRC01', 'P1', {
        pitch: 'Mon fils s\'est renversé la casserole d\'eau bouillante dessus !',
        bilan: 'Enfant de 2 ans, brûlure par eau bouillante du thorax et du bras, 2e degré, 12 % de surface. Refroidissement, antalgie, centre des brûlés pédiatrique.',
        flash: 'Brûlure étendue chez un enfant. Avis centre des brûlés.',
        clinique: evolution('refroidir', 120, {
          reponse: 'Je le mets sous la douche… l\'eau tiède… il hurle mais je tiens.',
          mieux: { reponses: { evolution: 'Il pleure moins sous l\'eau.' } },
          pire: { annonce: 'Il y a des grosses cloques partout !', reponses: { evolution: 'Les cloques grossissent, il hurle.' } },
        }),
        r: { age: 'Il a 2 ans.', qualite: 'Je suis sa maman.', aupres: 'Oui, je le tiens dans mes bras.', sexe: 'Un petit garçon.', nom_patient: 'Théo Huet.', activite: 'Il jouait dans la cuisine pendant que je faisais les pâtes.', entourage: 'Non, je suis toute seule avec lui.' },
      }),
      v('main', 'Brûlure de la main', 'CIRC02', 'P3', {
        bilan: 'Femme de 39 ans, brûlure du 1er degré de la paume par une poêle, 1 %, refroidie. Conseils, pharmacie.',
        consignes: { refroidir: 'Oui, je la passe sous l\'eau.' },
        r: { quoi: 'J\'ai attrapé la poêle par le manche chaud.', douleur_ou: 'La paume de la main.' },
      }),
      v('barbecue', 'Brûlure du visage au barbecue', 'CIRC01', 'P1', {
        pitch: 'Mon mari s\'est brûlé le visage en allumant le barbecue !',
        bilan: 'Homme de 45 ans, retour de flamme (alcool à brûler), brûlures du visage 2e degré, sourcils et vibrisses brûlés, voix rauque. Risque d\'inhalation : SMUR.',
        flash: 'Brûlure faciale avec suspicion d\'atteinte des voies aériennes. SMUR.',
        r: { qualite: 'Je suis sa femme.', sexe: 'Mon mari.', age: 'Il a 45 ans.', parole: 'Sa voix est bizarre, rauque.', nom_patient: 'Patrick Huet.', activite: 'Il allumait le barbecue avec de l\'alcool à brûler.', aupres: 'Oui, je suis avec lui dans le jardin.', entourage: 'Les enfants sont là, ils pleurent.' },
      }),
      v('coup-de-soleil', 'Coup de soleil', 'CIRC02', 'P3', {
        bilan: 'Femme de 39 ans, coup de soleil étendu du dos, 1er degré, sans signe général. Conseils.',
        r: { quoi: 'J\'ai un énorme coup de soleil sur le dos.' },
      }),
      v('friteuse', 'Brûlure à l\'huile', 'CIRC01', 'P1', {
        bilan: 'Femme de 39 ans, renversement de friteuse sur les jambes, 2e degré profond, 15 %. Refroidissement, SMUR, centre des brûlés.',
        consignes: { refroidir: 'Je mets mes jambes sous l\'eau de la douche…' },
        r: { quoi: 'La friteuse s\'est renversée sur mes jambes !', douleur_ou: 'Les deux jambes.', intensite: '10 sur 10 !' },
      }),
    ],
  }),

  scenario({
    id: 'incendie',
    titre: 'Incendie',
    pitch: 'Il y a le feu dans l\'immeuble !',
    appelant: { nom: 'Rolland, Agnès Rolland.', qualite: 'J\'habite l\'immeuble.' },
    patient: { sexe: 'H', age: 'Mon voisin, il a 70 ans.', inconnu: true },
    lieu: { type: 'appartement', etage: 'Au premier étage.' },
    reponses: { danger: 'Oui, il y a de la fumée partout !', autres_secours: 'Les pompiers arrivent je crois.' },
    variantes: [
      v('fumees', 'Intoxication aux fumées', 'CIRC10', 'P1', {
        bilan: 'Homme de 70 ans évacué d\'un appartement enfumé, toux, crachats noirâtres, SpO2 90 %, Glasgow 15. Hydroxocobalamine discutée, O2.',
        r: { toux: 'Il tousse beaucoup.', couleur: 'Il a du noir autour du nez.' },
      }),
      v('brule', 'Victime brûlée', 'CIRC01', 'P0', {
        bilan: 'Homme de 70 ans, brûlures 2e et 3e degré 30 %, inhalation de fumées, Glasgow 13. SMUR, centre des brûlés.',
        flash: 'Brûlé grave 30 %. SMUR.',
        r: { quoi: 'Les pompiers l\'ont sorti, il est brûlé de partout !' },
      }),
      v('co', 'Intoxication au CO', 'TOX02', 'P1', {
        bilan: 'Famille de 4 personnes, feu de cheminée, céphalées et vomissements, HbCO 20 à 30 %. O2 haut débit, avis caisson.',
        r: { quoi: 'Ma famille a mal à la tête, il y a eu un feu de cheminée.' },
      }),
      v('explosion', 'Explosion de gaz', 'CIRC11', 'P0', {
        pitch: 'Il y a eu une explosion, l\'immeuble s\'est effondré en partie !',
        bilan: 'Explosion de gaz dans un immeuble, effondrement partiel, 3 victimes dégagées dont 1 urgence absolue (blast), plusieurs disparus. Demande renforts SMUR.',
        flash: 'Explosion de gaz, effondrement, victimes multiples. Renforts.',
        r: { quoi: 'Ça a explosé, il y a des gens sous les décombres !' },
      }),
      v('sans-victime', 'Pas de victime', 'DIV06', 'P3', {
        bilan: 'Feu de poubelle dans le local, éteint par les pompiers, aucune victime. Pas de moyen SAMU nécessaire.',
        r: { quoi: 'Ça brûle dans le local poubelles.', conscient: 'Personne n\'est blessé je crois.' },
      }),
    ],
  }),

  scenario({
    id: 'famille-malade',
    titre: 'Toute la famille malade',
    pitch: 'Toute la famille a mal à la tête et vomit.',
    appelant: { nom: 'Perret, Fabrice Perret.', qualite: 'Je suis le père.' },
    patient: { sexe: 'F', age: 'Ma femme a 40 ans, les enfants 8 et 12 ans.', nom: 'La famille Perret.' },
    reponses: { douleur: 'Mal à la tête.', douleur_ou: 'À la tête.', entourage: 'On est quatre à la maison.' },
    variantes: [
      v('co', 'Intoxication au monoxyde de carbone', 'TOX02', 'P1', {
        bilan: 'Famille de 4 personnes, céphalées, nausées, vertiges, chauffe-eau au gaz défectueux, CO ambiant 200 ppm, HbCO 15 à 25 %. Évacuation, O2, avis caisson pour la mère (perte de connaissance).',
        flash: 'Intoxication au CO familiale, 4 victimes. Renfort.',
        clinique: evolution('aerer', 150, {
          reponse: 'On ouvre tout… on sort dans le jardin… les enfants pleurent mais ça va.',
          mieux: { reponses: { evolution: 'Ça va un peu mieux dehors.' } },
          pire: { annonce: 'Ma femme est tombée dans les pommes !', reponses: { conscient: 'Ma femme ne répond plus !' }, flash: 'Intoxication CO avec perte de connaissance. SMUR.' },
        }),
        r: { quoi: 'On a tous mal à la tête, ça a commencé quand on a allumé le chauffage.', activite: 'Le chauffe-eau fait du bruit.' },
      }),
      v('gastro', 'Gastro-entérite familiale', 'DIG02', 'P3', {
        bilan: 'Famille de 4 personnes, gastro-entérite, pas de déshydratation, pas de céphalée. Conseils.',
        r: { quoi: 'On a tous la diarrhée et on vomit.', douleur_ou: 'Au ventre.', depuis: 'Depuis hier soir.' },
      }),
      v('co-grave', 'CO avec victime inconsciente', 'TOX02', 'P0', {
        bilan: 'Famille intoxiquée au CO (groupe électrogène dans le garage), enfant de 8 ans inconscient, Glasgow 7. SMUR, caisson hyperbare.',
        flash: 'CO, enfant inconscient. SMUR + caisson.',
        r: { conscient: 'Mon fils ne se réveille pas !', quoi: 'On a un groupe électrogène dans le garage.' },
      }),
      v('tiac', 'Toxi-infection alimentaire', 'SSE04', 'P2', {
        bilan: 'Toxi-infection après un repas de famille de 15 personnes : vomissements, diarrhées, 2 personnes âgées déshydratées. Transport pour 2, conseils pour les autres, déclaration ARS.',
        r: { quoi: 'On était 15 au repas, tout le monde est malade.', douleur_ou: 'Au ventre.' },
      }),
      v('grippe', 'Épidémie de grippe', 'META03', 'P3', {
        bilan: 'Famille avec syndrome grippal, fièvre et céphalées, pas de signe de gravité. Conseils, médecin de garde.',
        r: { quoi: 'On a tous de la fièvre et mal à la tête.', froid: 'Oui, de la fièvre.' },
      }),
    ],
  }),

  scenario({
    id: 'personne-a-terre',
    titre: 'Personne allongée dans la rue',
    pitch: 'Il y a un homme allongé par terre, il ne bouge pas.',
    appelant: { nom: 'Caron, Lucie Caron.', qualite: 'Je passais par là.' },
    patient: { sexe: 'H', age: 'Je dirais 50 ans.', inconnu: true },
    lieu: { type: 'rue' },
    reponses: { conscient: 'Il grogne quand je lui parle.', quoi: 'Il est allongé sur le trottoir.', aupres: 'Je suis à deux mètres, je n\'ose pas trop.' },
    variantes: [
      v('ivresse', 'Ivresse', 'TOX04', 'P3', {
        bilan: 'Homme de 50 ans en état d\'ivresse, Glasgow 14, réveillable, sans lésion traumatique, glycémie normale. Pris en charge par la police.',
        r: { alcool: 'Ça sent fort l\'alcool, il y a des bouteilles.' },
      }),
      v('hypothermie', 'Hypothermie', 'CIRC05', 'P1', {
        bilan: 'Homme de 50 ans sans domicile, hypothermie à 31 °C, Glasgow 12, bradycardie. Réchauffement passif, manipulation douce, SMUR.',
        r: { froid: 'Il est glacé, il fait zéro degré cette nuit.', conscient: 'Il répond à peine.' },
      }),
      v('overdose', 'Overdose d\'opiacés', 'TOX06', 'P0', {
        bilan: 'Homme de 30 ans, coma, myosis serré, bradypnée à 4/min, seringue à côté. Naloxone, ventilation. SMUR.',
        flash: 'Overdose opiacés, bradypnée. SMUR.',
        r: { age: 'Jeune, 30 ans.', respire: 'Très lentement, presque pas.', couleur: 'Les lèvres sont bleues.', quoi: 'Il y a une seringue par terre à côté de lui.' },
      }),
      v('hypoglycemie', 'Coma hypoglycémique', 'META01', 'P1', {
        bilan: 'Homme de 50 ans, coma hypoglycémique (0,20 g/L), carte de diabétique dans le portefeuille, resucrage IV, réveil. Transport urgences.',
        r: { sueurs: 'Il est trempé de sueur.', diabete: 'Il y a une carte de diabétique dans son portefeuille.' },
      }),
      v('decede', 'Décès', 'ACR05', 'P1', {
        bilan: 'Homme de 60 ans retrouvé décédé sur la voie publique, rigidité cadavérique. Pas de réanimation. Police, obstacle médico-légal.',
        r: { conscient: 'Non, il ne réagit pas du tout.', respire: 'Non…', froid: 'Il est tout raide et froid.' },
      }),
    ],
  }),

  scenario({
    id: 'canicule',
    titre: 'Malaise par forte chaleur',
    pitch: 'Ma grand-mère est brûlante, il fait 40 degrés chez elle.',
    appelant: { nom: 'Arnaud, Maxime Arnaud.', qualite: 'Je suis son petit-fils.' },
    patient: { sexe: 'F', age: 'Elle a 91 ans.', nom: 'Germaine Arnaud.', naissance: 'Le 1er mai 1935.', medecin: 'Le docteur Dumas.' },
    reponses: { froid: 'Non, elle est brûlante.', activite: 'Il fait une chaleur terrible, elle ne boit pas.' },
    variantes: [
      v('coup-chaleur', 'Coup de chaleur', 'CIRC06', 'P1', {
        bilan: 'Femme de 91 ans, coup de chaleur, température 40,8 °C, confusion, peau sèche, TA 95/55. Refroidissement, SMUR.',
        r: { oriente: 'Non, elle dit n\'importe quoi.', conscient: 'Elle est somnolente.' },
      }),
      v('deshydratation', 'Déshydratation', 'META06', 'P2', {
        bilan: 'Femme de 91 ans, déshydratation, asthénie, température 37,9 °C, TA 105/60. Orientation urgences.',
        r: { evolution: 'Elle est très fatiguée, elle ne mange plus.' },
      }),
      v('vagal', 'Malaise vagal à la chaleur', 'CARD04', 'P3', {
        pitch: 'Ma grand-mère a fait un petit malaise avec la chaleur.',
        bilan: 'Femme de 91 ans, malaise sans perte de connaissance, récupéré, constantes normales après réhydratation. Conseils canicule.',
        r: { conscient: 'Oui, ça va mieux maintenant.', froid: 'Non, normale.' },
      }),
      v('enfant', 'Insolation d\'un enfant', 'CIRC06', 'P2', {
        pitch: 'Mon fils a passé la journée au soleil et il vomit.',
        bilan: 'Enfant de 6 ans, insolation, céphalées, vomissements, température 38,8 °C, sans trouble de conscience. Mise au frais, hydratation, surveillance.',
        r: { age: 'Il a 6 ans.', qualite: 'Je suis sa mère.', sexe: 'Un garçon.' },
      }),
      v('btp', 'Coup de chaleur au travail', 'CIRC08', 'P1', {
        pitch: 'Un ouvrier s\'est effondré sur le chantier, il fait une chaleur…',
        bilan: 'Homme de 35 ans, ouvrier du BTP, coup de chaleur d\'exercice, 41 °C, convulsion. Refroidissement, SMUR.',
        r: { age: 'Il a 35 ans.', sexe: 'Un homme.', qualite: 'Je suis son collègue.', convulsions: 'Il a tremblé un peu.', lieu: 'Sur un chantier.' },
      }),
    ],
  }),
];
