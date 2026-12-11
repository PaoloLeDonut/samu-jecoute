// Transports secondaires : un service de soins (urgences, clinique,
// maternité…) demande le transfert d'un patient vers un autre établissement.
// L'ARM prend la demande et la transmet au médecin régulateur, qui décide :
// AR (SMUR transporteur), ASSU + VLM, ASSU seule, ou hélicoptère.
//
// Le lieu de l'appel est l'établissement demandeur (voir `origines`).
const { scenario, variante: v } = require('../fabrique');

// Établissements demandeurs (sans plateau technique complet).
const PERIPHERIE = ['CH_SET', 'CH_BEZ', 'CH_LUN', 'CH_CLE', 'CH_LOD', 'CH_PEZ', 'CH_BED', 'CH_AGD', 'CH_GAN', 'CL_STH', 'CL_CHA'];
const MATERNITES = ['CH_SET', 'CH_BEZ', 'CL_SRO', 'CL_CHA'];
const SOIGNANT = { aupres: 'Oui, je suis dans le box avec lui.', entourage: 'Oui, toute l\'équipe est là.', danger: 'Non, on est à l\'hôpital.', ouvrir: 'Oui, entrez par les urgences, on vous attend.', dae: 'Oui, on a tout le matériel.', autres_secours: 'Non, je vous appelle pour organiser le transfert.' };

module.exports = [
  scenario({
    id: 'transfert-cardio',
    titre: 'Transfert pour coronarographie',
    pitch: 'Bonjour, médecin des urgences, j\'appelle pour organiser un transfert vers la cardio du CHU.',
    appelant: { nom: 'Docteur Vidal, urgentiste.', qualite: 'Je suis le médecin des urgences de {adresse}.' },
    patient: { sexe: 'H', age: 'Il a 62 ans.', nom: 'Monsieur Gérard Lopez.', naissance: 'Le 3 mars 1964.', medecin: 'Le docteur Marty, à {commune}.' },
    lieu: { type: 'sante', etage: 'Aux urgences, box de déchocage.', acces: 'Entrée des urgences, on vous attend au box.' },
    origines: PERIPHERIE,
    soignant: true,
    reponses: { ...SOIGNANT, antecedents: 'Hypertendu, diabétique, fumeur.', traitement: 'Metformine, ramipril.', depuis: 'Il est arrivé aux urgences il y a une heure.', adresse: '{adresse}, service des urgences.' },
    variantes: [
      v('stemi', 'SCA ST+ à transférer', 'CARD01', 'P1', {
        bilan: 'Homme de 62 ans, SCA ST+ inférieur depuis 2 h, aspirine et héparine faites aux urgences, TA 125/80, FC 72, SpO2 97 %, douleur 4/10. Transfert médicalisé vers la salle de coronarographie du CHU.',
        r: { quoi: 'Un infarctus, sus-décalage en inférieur, il faut l\'emmener en salle de cathé.', douleur: 'Oui, il a encore un peu mal.', douleur_ou: 'À la poitrine.', intensite: 'Quatre sur dix maintenant.' },
      }),
      v('stemi-choc', 'SCA ST+ compliqué de choc', 'CARD01', 'P0', {
        bilan: 'Homme de 62 ans, SCA ST+ antérieur étendu, choc cardiogénique : TA 80/50 sous noradrénaline, FC 115, SpO2 90 % sous O2, marbrures. Transfert médicalisé urgent vers le CHU (coronarographie, assistance circulatoire).',
        flash: 'SCA ST+ en choc cardiogénique, sous amines. Transfert médicalisé urgent.',
        r: { quoi: 'Infarctus antérieur, il est en choc, on l\'a mis sous noradrénaline. Il faut qu\'il parte tout de suite.', conscient: 'Oui, mais il est un peu ralenti.', couleur: 'Il est marbré, très pâle.', douleur: 'Oui, il a très mal.' },
      }),
      v('nstemi', 'SCA sans sus-décalage stable', 'CARD01', 'P2', {
        bilan: 'Homme de 62 ans, SCA sans sus-décalage, troponine positive, asymptomatique sous traitement, constantes stables. Transfert vers l\'USIC du CHU, coronarographie dans les 24 h.',
        r: { quoi: 'Un SCA sans sus-décalage, la troponine monte. Il n\'a plus mal, il est stable, il a une place en USIC.', douleur: 'Non, plus maintenant.' },
      }),
      v('bav', 'BAV complet, pose de pacemaker', 'CARD03', 'P1', {
        bilan: 'Homme de 62 ans, BAV complet à 35/min, syncopes, sous isoprénaline, TA 100/60. Transfert médicalisé vers la rythmologie du CHU pour stimulation.',
        r: { quoi: 'Un BAV complet, il fait des syncopes, il est sous Isuprel. Il faut une sonde de stimulation au CHU.' },
      }),
      v('dissection', 'Dissection aortique', 'CARD07', 'P0', {
        bilan: 'Homme de 62 ans, dissection aortique de type A au scanner, douleur thoracique, TA 160/90 sous nicardipine. Transfert médicalisé urgent en chirurgie cardiaque au CHU.',
        flash: 'Dissection aortique type A. Transfert médicalisé urgent, chirurgie cardiaque.',
        r: { quoi: 'Une dissection aortique de type A au scanner, il faut qu\'il parte en chirurgie cardiaque, vite.', douleur: 'Oui, très mal dans le dos.', douleur_ou: 'Entre les omoplates.' },
      }),
    ],
  }),

  scenario({
    id: 'transfert-neuro',
    titre: 'Transfert vers la neurochirurgie / UNV',
    pitch: 'Bonjour, ici les urgences, j\'ai besoin d\'un transfert pour un patient neurologique.',
    appelant: { nom: 'Docteur Morel.', qualite: 'Je suis le médecin des urgences de {adresse}.' },
    patient: { sexe: 'F', age: 'Elle a 71 ans.', nom: 'Madame Jeanne Fabre.', naissance: 'Le 12 octobre 1955.' },
    lieu: { type: 'sante', etage: 'Aux urgences, salle d\'accueil des urgences vitales.', acces: 'Entrée des urgences.' },
    origines: PERIPHERIE,
    soignant: true,
    reponses: { ...SOIGNANT, aupres: 'Oui, je suis à côté d\'elle.', antecedents: 'Hypertension, fibrillation atriale.', traitement: 'Apixaban, bisoprolol.', anticoagulants: 'Oui, apixaban.', adresse: '{adresse}, service des urgences.' },
    variantes: [
      v('avc-thrombectomie', 'AVC pour thrombectomie', 'NEUR01', 'P0', {
        bilan: 'Femme de 71 ans, AVC ischémique sylvien gauche, occlusion de l\'artère cérébrale moyenne au scanner, début à 14 h, NIHSS 16. Thrombolyse débutée. Transfert médicalisé urgent pour thrombectomie au CHU (Gui de Chauliac).',
        flash: 'AVC avec occlusion proximale, thrombolyse en cours. Transfert urgent pour thrombectomie.',
        r: { quoi: 'Un AVC avec une occlusion de la sylvienne, on a commencé la thrombolyse, il faut une thrombectomie au CHU, vite.', conscient: 'Oui, mais elle ne parle plus.', parole: 'Non, elle est aphasique.', bouge: 'Elle ne bouge plus le côté droit.' },
      }),
      v('hematome', 'Hématome sous-dural sous anticoagulant', 'TRAU04', 'P1', {
        bilan: 'Femme de 71 ans sous apixaban, chute, hématome sous-dural aigu au scanner avec effet de masse, Glasgow 13, antagonisation faite. Transfert médicalisé en neurochirurgie.',
        r: { quoi: 'Elle est tombée chez elle, elle a un hématome sous-dural au scanner, la neurochirurgie veut la voir.', conscient: 'Elle est somnolente.', tete: 'Oui, hématome au front.' },
      }),
      v('hsa', 'Hémorragie méningée', 'NEUR05', 'P0', {
        bilan: 'Femme de 71 ans, hémorragie sous-arachnoïdienne au scanner, céphalée brutale, Glasgow 14, TA 170/95. Transfert médicalisé en neurochirurgie / neuroradiologie interventionnelle.',
        flash: 'Hémorragie méningée. Transfert médicalisé urgent.',
        r: { quoi: 'Une hémorragie méningée au scanner, il faut la transférer en neurochirurgie pour l\'artériographie.', douleur: 'Oui, très mal à la tête.' },
      }),
      v('avc-stable', 'AVC stable vers l\'UNV', 'NEUR01', 'P2', {
        bilan: 'Femme de 71 ans, AVC ischémique mineur vu hors délai de thrombolyse, déficit stable du membre supérieur gauche, constantes stables. Transfert vers l\'UNV en ambulance.',
        r: { quoi: 'Un petit AVC, hors délai, le déficit est stable. L\'UNV du CHU a une place.', bouge: 'Elle bouge un peu moins le bras gauche.' },
      }),
      v('coma', 'Coma à intuber', 'NEUR03', 'P0', {
        bilan: 'Femme de 71 ans, coma sur hématome intracérébral, Glasgow 7, intubée et ventilée aux urgences. Transfert médicalisé en neurochirurgie / réanimation.',
        flash: 'Coma, patiente intubée ventilée. Transfert médicalisé.',
        r: { quoi: 'Un hématome cérébral, elle est dans le coma, on l\'a intubée. Il faut une équipe SMUR pour le transfert.', conscient: 'Non, elle est intubée, sédatée.', respire: 'Elle est ventilée.' },
      }),
    ],
  }),

  scenario({
    id: 'transfert-rea',
    titre: 'Transfert vers la réanimation',
    pitch: 'Bonjour, j\'ai un patient qui s\'aggrave, il lui faut une place en réanimation.',
    appelant: { nom: 'Docteur Garnier.', qualite: 'Je suis le médecin de garde de {adresse}.' },
    patient: { sexe: 'H', age: 'Il a 68 ans.', nom: 'Monsieur Paul Arnaud.', naissance: 'Le 27 juin 1958.' },
    lieu: { type: 'sante', etage: 'Au deuxième étage, service de médecine, chambre 214.', acces: 'Entrée principale, on vous attend au deuxième.' },
    origines: [...PERIPHERIE, 'CL_MIL', 'CL_SJE', 'CL_BSO'],
    soignant: true,
    reponses: { ...SOIGNANT, aupres: 'Oui, je suis à côté de lui.', antecedents: 'BPCO, insuffisance cardiaque.', adresse: '{adresse}, service de médecine.' },
    variantes: [
      v('sepsis', 'Choc septique', 'META03', 'P0', {
        bilan: 'Homme de 68 ans, choc septique d\'origine urinaire, TA 75/40 malgré remplissage, noradrénaline 1 mg/h, lactates 5, FC 125, Glasgow 14. Transfert médicalisé en réanimation.',
        flash: 'Choc septique sous amines. Transfert médicalisé en réanimation.',
        r: { quoi: 'Un choc septique, il est sous noradrénaline, la tension ne tient pas.', couleur: 'Il est marbré.', froid: 'Oui, les extrémités sont froides.' },
      }),
      v('detresse-respi', 'Détresse respiratoire', 'RESP01', 'P0', {
        bilan: 'Homme de 68 ans, décompensation de BPCO, acidose respiratoire (pH 7,22, PaCO2 75), échec de la VNI, somnolent. Transfert médicalisé en réanimation, intubation à discuter.',
        flash: 'Détresse respiratoire, échec de VNI. Transfert médicalisé.',
        r: { quoi: 'Sa BPCO décompense, la ventilation non invasive ne suffit pas, il s\'endort.', conscient: 'Il est somnolent.', respire: 'Très mal, sous VNI.' },
      }),
      v('hemorragie', 'Hémorragie digestive', 'DIG03', 'P1', {
        bilan: 'Homme de 68 ans cirrhotique, hémorragie digestive haute, hémoglobine 6, deux culots transfusés, TA 95/55, FC 110. Transfert médicalisé vers le CHU (endoscopie, réanimation).',
        r: { quoi: 'Une hémorragie digestive, il a vomi du sang, on transfuse. Il faut une endoscopie au CHU.', vomit_sang: 'Oui, plusieurs fois.' },
      }),
      v('post-op', 'Complication post-opératoire en clinique', 'DIG01', 'P1', {
        bilan: 'Homme de 68 ans, J2 d\'une colectomie en clinique, péritonite post-opératoire, TA 90/50, fièvre 39 °C. Transfert médicalisé en réanimation chirurgicale.',
        r: { quoi: 'Il a été opéré il y a deux jours, il fait une péritonite, on n\'a pas de réanimation ici.', douleur: 'Oui, très mal au ventre.', douleur_ou: 'Au ventre.' },
      }),
      v('stable-usc', 'Patient stable vers une unité de surveillance', 'META06', 'P2', {
        bilan: 'Homme de 68 ans, insuffisance rénale aiguë avec hyperkaliémie corrigée, constantes stables. Transfert en ambulance vers le service de néphrologie, pas de médicalisation nécessaire.',
        r: { quoi: 'Une insuffisance rénale aiguë, le potassium est corrigé, il est stable. La néphrologie a une place pour la dialyse.' },
      }),
    ],
  }),

  scenario({
    id: 'transfert-pedia',
    titre: 'Transfert pédiatrique ou néonatal',
    pitch: 'Bonjour, ici la maternité, nous avons besoin d\'un transfert pour un nouveau-né.',
    appelant: { nom: 'Docteur Perrin, pédiatre.', qualite: 'Je suis le pédiatre de garde de {adresse}.' },
    patient: { sexe: 'H', age: 'Il est né il y a 3 heures.', nom: 'Bébé Martin.' },
    lieu: { type: 'sante', etage: 'En salle de naissance.', acces: 'Entrée de la maternité, deuxième étage.' },
    origines: MATERNITES,
    soignant: true,
    reponses: { ...SOIGNANT, aupres: 'Oui, je suis à côté de la couveuse.', antecedents: 'Grossesse mal suivie.', traitement: 'Aucun.', adresse: '{adresse}, maternité.' },
    variantes: [
      v('premature', 'Prématuré en détresse respiratoire', 'RESP01', 'P1', {
        bilan: 'Nouveau-né prématuré de 32 SA, 1,7 kg, détresse respiratoire sous CPAP, FiO2 40 %, stable. Transfert néonatal médicalisé (SMUR pédiatrique) vers la néonatologie de niveau 3.',
        r: { quoi: 'Un prématuré de 32 semaines qui respire mal, il est sous CPAP, il faut la réanimation néonatale du CHU.', respire: 'Il respire vite, il tire.' },
      }),
      v('cardiopathie', 'Cardiopathie suspectée', 'CARD07', 'P1', {
        bilan: 'Nouveau-né à terme, cyanose réfractaire à l\'oxygène, souffle cardiaque, suspicion de cardiopathie ducto-dépendante, prostaglandines débutées. Transfert néonatal médicalisé vers la cardiopédiatrie.',
        r: { quoi: 'Un nouveau-né tout bleu qui ne remonte pas sous oxygène, on pense à une cardiopathie.', couleur: 'Il est cyanosé.' },
      }),
      v('enfant-bronchiolite', 'Bronchiolite grave', 'RESP06', 'P1', {
        pitch: 'Bonjour, urgences pédiatriques, j\'ai un nourrisson à transférer en réanimation.',
        bilan: 'Nourrisson de 6 semaines, bronchiolite grave avec apnées, SpO2 90 % sous O2, épuisement. Transfert médicalisé (SMUR pédiatrique) en réanimation pédiatrique.',
        r: { age: 'Il a six semaines.', quoi: 'Une bronchiolite grave, il fait des apnées, il lui faut la réanimation pédiatrique du CHU.', respire: 'Mal, il fait des pauses.' },
      }),
      v('enfant-fracture', 'Enfant avec fracture à opérer', 'TRAU05', 'P3', {
        pitch: 'Bonjour, j\'ai un enfant à transférer en chirurgie pédiatrique, ce n\'est pas urgent.',
        bilan: 'Enfant de 9 ans, fracture supracondylienne du coude immobilisée, pouls radial présent, antalgie efficace. Transfert en ambulance vers la chirurgie pédiatrique du CHU.',
        r: { age: 'Il a 9 ans.', quoi: 'Une fracture du coude qui doit être opérée en chirurgie pédiatrique au CHU. Il est stable, il a eu ses antalgiques.', douleur: 'Un peu, c\'est calmé.', douleur_ou: 'Au coude.' },
      }),
      v('hypoglycemie-nne', 'Nouveau-né hypoglycémique', 'META01', 'P2', {
        bilan: 'Nouveau-né à terme, 2,4 kg, hypoglycémies répétées malgré l\'alimentation, glucosé IV en place, stable. Transfert néonatal vers la néonatologie.',
        r: { quoi: 'Un nouveau-né qui fait des hypoglycémies malgré les biberons, il a besoin d\'une perfusion en néonatologie.' },
      }),
    ],
  }),

  scenario({
    id: 'transfert-simple',
    titre: 'Demande de transfert non médicalisé',
    pitch: 'Bonjour, c\'est l\'infirmière, j\'ai besoin d\'une ambulance pour transférer un patient.',
    appelant: { nom: 'Madame Roussel, infirmière.', qualite: 'Je suis l\'infirmière du service, ici {adresse}.' },
    patient: { sexe: 'F', age: 'Elle a 79 ans.', nom: 'Madame Simone Bonnet.' },
    lieu: { type: 'sante', etage: 'Service de médecine, chambre 8.', acces: 'Accueil principal.' },
    origines: PERIPHERIE,
    soignant: true,
    reponses: { ...SOIGNANT, aupres: 'Oui, je suis avec elle.', adresse: '{adresse}, service de médecine.' },
    variantes: [
      v('ortho', 'Fracture à opérer ailleurs', 'TRAU05', 'P3', {
        bilan: 'Femme de 79 ans, fracture du col du fémur, antalgie efficace, constantes stables. Transfert en ambulance vers l\'orthopédie, pas de médicalisation.',
        r: { quoi: 'Une fracture du col du fémur, l\'orthopédie de la clinique l\'opère demain, elle est stable.', douleur: 'Un peu, calmée par les antalgiques.', douleur_ou: 'À la hanche.' },
      }),
      v('retour', 'Retour vers l\'hôpital d\'origine', 'DIV03', 'P3', {
        bilan: 'Femme de 79 ans, retour vers son établissement d\'origine après un examen, stable. Transport sanitaire programmé, pas de régulation SMUR.',
        r: { quoi: 'Elle a fini son scanner, il faut la ramener dans son service d\'origine.' },
      }),
      v('psychiatrie', 'Transfert en psychiatrie', 'PSY05', 'P2', {
        bilan: 'Femme de 79 ans, mélancolie délirante, bilan somatique normal, hospitalisation à la demande d\'un tiers. Transport en ambulance vers le service de psychiatrie.',
        r: { quoi: 'Une patiente qui doit être hospitalisée en psychiatrie, les papiers sont faits.', idees_noires: 'Oui, elle a des idées de mort.' },
      }),
      v('degradation', 'Transfert qui s\'avère médical', 'CARD02', 'P1', {
        bilan: 'Femme de 79 ans, tachycardie à 160 mal tolérée apparue pendant l\'attente, TA 90/55, douleur thoracique. Transfert médicalisé finalement nécessaire.',
        r: { quoi: 'Je voulais juste une ambulance… mais là elle a le cœur qui s\'emballe, elle est à 160 et elle a mal à la poitrine.', palpitations: 'Oui, à 160.', douleur: 'Oui, à la poitrine.' },
      }),
      v('dialyse', 'Patient dialysé à transférer', 'DIV03', 'P3', {
        bilan: 'Femme de 79 ans dialysée, transfert vers le centre de dialyse pour la séance, stable. Transport sanitaire.',
        r: { quoi: 'Elle doit aller à sa séance de dialyse, son ambulance habituelle n\'est pas venue.' },
      }),
    ],
  }),
];
