'use strict';

// Motifs de recours codifiés : une seule liste regroupant motifs, circonstances
// et événements, classée par famille (inspirée des variables RDR).
// m(code, libellé, mots-clés de recherche en langage courant)
const m = (code, libelle, mots = '') => ({ code, libelle, mots });

const FAMILLES_MOTIFS = [
  ['ACR', 'Arrêt cardio-respiratoire', [
    m('ACR01', 'Arrêt cardio-respiratoire adulte', 'arret coeur ne respire plus massage mort subite inconscient'),
    m('ACR02', 'Arrêt cardio-respiratoire enfant', 'arret coeur massage enfant'),
    m('ACR03', 'Arrêt cardio-respiratoire nourrisson', 'arret coeur massage bebe mort inattendue'),
    m('ACR04', 'Arrêt respiratoire', 'ne respire plus etouffe bleu'),
    m('ACR05', 'Décès certain, demande de certificat', 'mort deces certificat'),
  ]],
  ['CARD', 'Cardio-vasculaire', [
    m('CARD01', 'Douleur thoracique', 'poitrine coeur infarctus thorax serre'),
    m('CARD02', 'Palpitations, tachycardie', 'coeur bat vite'),
    m('CARD03', 'Malaise avec perte de connaissance', 'evanoui syncope tombe dans les pommes'),
    m('CARD04', 'Malaise sans perte de connaissance', 'pas bien vertige'),
    m('CARD05', 'Hypertension artérielle', 'tension'),
    m('CARD06', 'Douleur, œdème de jambe (suspicion de phlébite)', 'mollet gonfle phlebite'),
    m('CARD07', 'Autre problème cardio-vasculaire', 'coeur'),
  ]],
  ['RESP', 'Respiratoire', [
    m('RESP01', 'Détresse respiratoire', 'respire mal etouffe souffle'),
    m('RESP02', 'Gêne respiratoire', 'essouffle souffle'),
    m('RESP03', 'Crise d\'asthme', 'siffle ventoline'),
    m('RESP04', 'Décompensation de BPCO', 'oxygene poumons'),
    m('RESP05', 'Fausse route, corps étranger', 'etouffe avale travers gorge'),
    m('RESP06', 'Bronchiolite du nourrisson', 'bebe respire tousse'),
    m('RESP07', 'Toux, fièvre et gêne respiratoire', 'pneumonie infection'),
  ]],
  ['NEUR', 'Neurologique', [
    m('NEUR01', 'Signes d\'AVC (déficit, trouble de la parole)', 'paralysie bouche tordue parole attaque cerebrale'),
    m('NEUR02', 'Crise convulsive, épilepsie', 'convulse tremble spasmes'),
    m('NEUR03', 'Altération de la conscience, coma', 'inconscient ne repond pas somnolent'),
    m('NEUR04', 'Confusion, désorientation', 'perdu bizarre'),
    m('NEUR05', 'Céphalée, migraine', 'mal de tete'),
    m('NEUR06', 'Vertiges', 'tourne la tete'),
    m('NEUR07', 'Autre problème neurologique', ''),
  ]],
  ['TRAU', 'Traumatologie', [
    m('TRAU01', 'Chute de sa hauteur', 'tombe'),
    m('TRAU02', 'Chute de grande hauteur (> 3 m)', 'tombe defenestration echelle toit'),
    m('TRAU03', 'Chute de personne âgée, relevage', 'tombe vieux mamie papi au sol releve'),
    m('TRAU04', 'Traumatisme crânien', 'tete cogne choc'),
    m('TRAU05', 'Traumatisme de membre, suspicion de fracture', 'cheville jambe bras poignet entorse casse'),
    m('TRAU06', 'Traumatisme du rachis', 'dos cou colonne'),
    m('TRAU07', 'Plaie simple, traumatisme bénin', 'coupure bobo blessure'),
    m('TRAU08', 'Hémorragie sévère', 'sang saigne beaucoup'),
    m('TRAU09', 'Section ou écrasement de membre', 'doigt coupe ampute'),
    m('TRAU10', 'Plaie par arme blanche', 'couteau poignarde'),
    m('TRAU11', 'Plaie par arme à feu', 'balle tir fusil'),
    m('TRAU12', 'Morsure, piqûre d\'animal', 'chien serpent guepe'),
  ]],
  ['AVP', 'Accidents de circulation', [
    m('AVP01', 'AVP piéton renversé', 'voiture renverse'),
    m('AVP02', 'AVP deux-roues', 'moto scooter velo'),
    m('AVP03', 'AVP véhicule léger', 'voiture accident'),
    m('AVP04', 'AVP poids lourd, bus', 'camion car'),
    m('AVP05', 'Accident ferroviaire', 'train'),
    m('AVP06', 'Accident de grande ampleur, nombreuses victimes', 'carambolage'),
  ]],
  ['CIRC', 'Accidents et circonstances particulières', [
    m('CIRC01', 'Brûlure grave', 'feu brule'),
    m('CIRC02', 'Brûlure sans gravité', 'brule'),
    m('CIRC03', 'Électrisation, foudroiement', 'courant electrique'),
    m('CIRC04', 'Noyade', 'eau piscine mer'),
    m('CIRC05', 'Hypothermie, gelure', 'froid'),
    m('CIRC06', 'Coup de chaleur, insolation', 'chaud canicule soleil'),
    m('CIRC07', 'Ensevelissement', 'enseveli'),
    m('CIRC08', 'Accident du travail', 'travail machine chantier'),
    m('CIRC09', 'Accident de sport ou de loisirs', 'sport'),
    m('CIRC10', 'Incendie, exposition aux fumées', 'feu fumee'),
    m('CIRC11', 'Explosion', ''),
    m('CIRC12', 'Personne ne répondant pas aux appels', 'porte fermee voisin'),
  ]],
  ['TOX', 'Intoxications', [
    m('TOX01', 'Intoxication médicamenteuse volontaire', 'cachets medicaments ts suicide'),
    m('TOX02', 'Intoxication au monoxyde de carbone', 'co chaudiere'),
    m('TOX03', 'Intoxication accidentelle (produit ménager, plante…)', 'enfant avale produit'),
    m('TOX04', 'Ivresse publique manifeste', 'alcool saoul ipm ebriete'),
    m('TOX05', 'Intoxication éthylique aiguë', 'alcool coma'),
    m('TOX06', 'Toxicomanie, surdosage, sevrage', 'drogue overdose'),
    m('TOX07', 'Exposition chimique, NRBC', 'chimique gaz toxique'),
  ]],
  ['META', 'Métabolique, infectieux, allergique', [
    m('META01', 'Hypoglycémie', 'diabete sucre insuline'),
    m('META02', 'Hyperglycémie, décompensation diabétique', 'diabete sucre'),
    m('META03', 'Fièvre, problème infectieux', 'temperature infection'),
    m('META04', 'Réaction allergique', 'urticaire boutons'),
    m('META05', 'Allergie grave, œdème de Quincke, anaphylaxie', 'gonfle visage levres gorge'),
    m('META06', 'Altération de l\'état général', 'fatigue'),
  ]],
  ['DIG', 'Digestif, urologique', [
    m('DIG01', 'Douleur abdominale', 'ventre estomac'),
    m('DIG02', 'Vomissements, diarrhée', 'vomit'),
    m('DIG03', 'Hémorragie digestive', 'vomit sang selles noires'),
    m('DIG04', 'Colique néphrétique', 'rein calcul'),
    m('DIG05', 'Rétention urinaire', 'urine'),
    m('DIG06', 'Douleur testiculaire', ''),
  ]],
  ['OBS', 'Obstétrique, gynécologie', [
    m('OBS01', 'Accouchement imminent ou en cours', 'bebe naissance pousse'),
    m('OBS02', 'Contractions, début de travail', 'enceinte'),
    m('OBS03', 'Rupture de la poche des eaux', 'perte des eaux'),
    m('OBS04', 'Saignement au cours d\'une grossesse', 'enceinte sang'),
    m('OBS05', 'Saignement gynécologique', 'regles sang'),
    m('OBS06', 'Autre problème gynécologique ou obstétrical', ''),
  ]],
  ['PED', 'Pédiatrie', [
    m('PED01', 'Fièvre du nourrisson', 'bebe temperature'),
    m('PED02', 'Convulsion fébrile de l\'enfant', 'enfant convulse fievre'),
    m('PED03', 'Pleurs incessants du nourrisson', 'bebe pleure'),
    m('PED04', 'Enfant malade, autre', 'enfant'),
  ]],
  ['PSY', 'Psychiatrie', [
    m('PSY01', 'Idées suicidaires', 'suicide mourir'),
    m('PSY02', 'Tentative de suicide (hors médicaments)', 'pendaison defenestration veines ts'),
    m('PSY03', 'Agitation, trouble du comportement', 'agite violent'),
    m('PSY04', 'Crise d\'angoisse, attaque de panique', 'stress panique spasmophilie'),
    m('PSY05', 'Autre problème psychiatrique', ''),
  ]],
  ['VIOL', 'Violences', [
    m('VIOL01', 'Agression, rixe', 'bagarre frappe coups'),
    m('VIOL02', 'Violences conjugales', 'mari femme frappe'),
    m('VIOL03', 'Agression sexuelle', 'viol'),
  ]],
  ['DOUL', 'Autres douleurs', [
    m('DOUL01', 'Lombalgie', 'mal au dos'),
    m('DOUL02', 'Douleur de membre', 'bras jambe'),
    m('DOUL03', 'Douleur dentaire', 'dent'),
    m('DOUL04', 'Problème ophtalmologique', 'oeil yeux'),
    m('DOUL05', 'Saignement de nez (épistaxis)', 'nez sang'),
    m('DOUL06', 'Autre douleur', ''),
  ]],
  ['DIV', 'Demandes diverses', [
    m('DIV01', 'Demande de conseil médical', 'conseil question'),
    m('DIV02', 'Demande de médecin de garde, pharmacie', 'pharmacie garde medecin'),
    m('DIV03', 'Demande de transport sanitaire', 'ambulance transport'),
    m('DIV04', 'Problème de matériel médical', 'sonde oxygene'),
    m('DIV05', 'Problème social', 'sdf social'),
    m('DIV06', 'Appel destiné aux pompiers ou aux forces de l\'ordre', 'police pompiers'),
    m('DIV07', 'Erreur, appel malveillant', 'canular blague erreur'),
    m('DIV08', 'Autre motif', ''),
    m('DIV09', 'Carence ambulancière (VSAV)', 'carence ambulance vsav garde'),
  ]],
  ['SSE', 'Situations sanitaires exceptionnelles', [
    m('SSE01', 'Afflux massif de victimes', 'nombreuses victimes amavi'),
    m('SSE02', 'Attentat', 'terroriste'),
    m('SSE03', 'Effondrement de bâtiment', 'batiment'),
    m('SSE04', 'Toxi-infection alimentaire collective', 'tiac intoxication repas'),
  ]],
];

/** Libellé complet d'un motif : « CARD01 - Douleur thoracique ». */
const libelleMotif = (x) => `${x.code} - ${x.libelle}`;

const MOTIFS = FAMILLES_MOTIFS.flatMap(([, , liste]) => liste.map(libelleMotif));
const SYNONYMES_MOTIFS = Object.fromEntries(
  FAMILLES_MOTIFS.flatMap(([code, famille, liste]) =>
    liste.map((x) => [libelleMotif(x), `${x.mots} ${famille} ${code}`])),
);
const PAR_CODE = Object.fromEntries(
  FAMILLES_MOTIFS.flatMap(([, , liste]) => liste.map((x) => [x.code, libelleMotif(x)])),
);
/** « CARD01 » → « CARD01 - Douleur thoracique » (lève une erreur si inconnu). */
function motif(code) {
  if (!PAR_CODE[code]) throw new Error(`Motif inconnu : ${code}`);
  return PAR_CODE[code];
}

// ---- Consignes données à l'appelant ----------------------------------------
// c(id, libellé du bouton, phrase dite par l'ARM, réponse par défaut)
const c = (id, label, texte, reponse) => ({ id, label, texte, reponse });
// o(…) : renseignement ou réorientation (appelant sans urgence), bloc à part.
const o = (id, label, texte) => ({ id, label, texte, reponse: 'D\'accord, merci.', groupe: 'orienter' });

const CONSIGNES = [
  c('rcp', 'Débuter la RCP', 'Il faut masser : à genoux à côté de la victime, mains au milieu de la poitrine, bras tendus, appuyez fort et vite, deux fois par seconde. Comptez avec moi : un, deux, trois…', 'D\'accord… j\'appuie… un, deux, trois…'),
  c('rcp_relance', 'Relancer le massage', 'Continuez, vous faites ça très bien ! Ne vous arrêtez pas : appuyez fort, au milieu de la poitrine, suivez mon rythme : un, deux, trois, quatre…', 'D\'accord… je continue…'),
  c('rcp_relais', 'Passer le relais', 'Y a-t-il quelqu\'un à côté de vous ? Changez de masseur maintenant, sans vous arrêter : il se met à genoux, mains au milieu de la poitrine, et il appuie fort au même rythme.', 'D\'accord, on change…'),
  c('dae', 'Faire chercher le DAE', 'Envoyez quelqu\'un chercher un défibrillateur. Allumez-le, collez les électrodes sur la poitrine et suivez ce qu\'il dit.', 'D\'accord, on va le chercher.'),
  c('desobstruction', 'Désobstruction', 'Penchez la personne en avant et donnez 5 grandes claques entre les omoplates. Si ça ne sort pas : placez-vous derrière, le poing au creux de l\'estomac, tirez fort vers vous et vers le haut, 5 fois.', 'D\'accord… je tape dans le dos…'),
  c('pls', 'Mettre en PLS', 'Mettez la personne sur le côté, en position latérale de sécurité : un bras vers vous, le genou plié, faites-la rouler sur le côté, la tête basculée en arrière.', 'D\'accord, je la mets sur le côté.'),
  c('compression', 'Comprimer la plaie', 'Appuyez fort sur la plaie avec un linge propre, et ne relâchez surtout pas.', 'D\'accord, j\'appuie.'),
  c('ne_pas_bouger', 'Ne pas mobiliser', 'Ne la bougez pas, ne la relevez pas, couvrez-la et restez à côté.', 'D\'accord, je ne la bouge pas.'),
  c('demi_assis', 'Position demi-assise', 'Installez la personne en position demi-assise, le dos calé, et desserrez ses vêtements.', 'D\'accord, je l\'installe.'),
  c('resucrer', 'Resucrer', 'Si la personne peut avaler sans s\'étouffer, donnez-lui du sucre : un verre de jus de fruit ou trois morceaux de sucre.', 'D\'accord, je lui donne du sucre.'),
  c('traitement', 'Traitement d\'urgence', 'A-t-elle un traitement d\'urgence ? Ventoline : 4 bouffées. Stylo d\'adrénaline : dans la cuisse, maintenant.', 'Je regarde…'),
  c('refroidir', 'Refroidir la brûlure', 'Passez la brûlure sous l\'eau tiède du robinet, pendant 15 minutes. Enlevez ce qui n\'est pas collé à la peau : vêtements, bijoux.', 'D\'accord, je la mets sous l\'eau.'),
  c('aerer', 'Aérer, évacuer', 'Ouvrez grand les fenêtres et sortez tout le monde dehors, tout de suite. Ne touchez à aucun interrupteur.', 'D\'accord, on sort tous !'),
  c('jeun', 'Ne rien donner', 'Ne lui donnez rien à boire ni à manger, aucun médicament.', 'D\'accord.'),
  c('calme', 'Calmer, respirer lentement', 'Asseyez la personne au calme et respirez lentement avec elle : on inspire… on souffle doucement…', 'D\'accord, on respire doucement…'),
  c('urgences_moyens', 'Urgences par ses propres moyens', 'Vous pouvez l\'emmener aux urgences par vos propres moyens. Ne conduisez pas vous-même si vous êtes le patient : faites-vous accompagner.', 'D\'accord, on y va avec la voiture.'),
  c('medecin_traitant', 'Contacter le médecin traitant', 'Contactez votre médecin traitant pour un rendez-vous, aujourd\'hui ou demain. Rappelez le 15 si ça s\'aggrave.', 'D\'accord, j\'appelle le docteur.'),
  c('mmg', 'Maison médicale de garde', 'Rendez-vous à la maison médicale de garde la plus proche, sans rendez-vous, ce soir. Rappelez le 15 si ça s\'aggrave.', 'D\'accord, on y va.'),
  c('accueil', 'Préparer l\'accueil des secours', 'Ouvrez la porte, allumez la lumière, attachez les animaux et envoyez quelqu\'un accueillir les secours.', 'D\'accord, je m\'en occupe.'),
  c('delai_secours', 'Donner le délai d\'arrivée des secours', 'Les secours sont en route, ils arrivent dans quelques minutes.', 'D\'accord… merci.'),
  c('raccrocher', 'Je vous laisse raccrocher', 'Bien, c\'est noté, on s\'occupe de vous. Je vous laisse raccrocher ; si quoi que ce soit change, vous rappelez le 15 tout de suite.', 'D\'accord, merci beaucoup. Au revoir.'),
  c('surveiller', 'Surveiller, rappeler si aggravation', 'Restez à côté, surveillez-la, et rappelez le 15 immédiatement si ça s\'aggrave.', 'D\'accord, je vous rappelle si besoin.'),
  c('code_tapes', 'Code oui / non (taper)', 'Si vous ne pouvez pas parler, tapez sur le téléphone : un coup pour dire oui, deux coups pour dire non. Je vais vous poser des questions simples.', 'Euh… je peux parler, vous savez.'),
  c('rester_cache', 'Rester caché, ne pas raccrocher', 'Restez où vous êtes, cachée, sans bruit. Ne raccrochez pas, laissez le téléphone allumé : on vous envoie de l\'aide.', 'D\'accord… je reste là.'),
  // Renseignements et réorientations (appels qui ne relèvent pas des secours).
  o('info_pharmacie', 'Pharmacie de garde (3237)', 'Pour trouver la pharmacie de garde, appelez le 32 37, ou regardez sur le site des pharmacies de garde. Ils vous donneront la plus proche.'),
  o('info_medecin_garde', 'Médecin de garde (116 117)', 'Pour joindre un médecin de garde, appelez le 116 117, le numéro de la permanence des soins. Si ça s\'aggrave, rappelez le 15.'),
  o('info_dentiste', 'Dentiste de garde', 'Pour un dentiste de garde, appelez le numéro de la garde dentaire du département : il est sur le site de l\'Ordre des chirurgiens-dentistes. Je vous le donne : notez.'),
  o('reorienter_17', 'Réorienter vers le 17', 'Ce n\'est pas une urgence médicale : pour ça, il faut appeler la police ou la gendarmerie, au 17.'),
  o('reorienter_18', 'Réorienter vers le 18', 'Ça, ce sont les sapeurs-pompiers qui s\'en occupent : je vous transfère au 18, ne raccrochez pas. Si quelqu\'un est blessé ou fait un malaise, dites-le-leur tout de suite.'),
  o('reorienter_115', 'Réorienter vers le 115', 'Pour un hébergement ou de l\'aide ce soir, appelez le 115, le Samu social : c\'est gratuit, jour et nuit. Le CCAS de votre mairie peut aussi vous aider.'),
  o('ecoute', 'Ligne d\'écoute (3114)', 'Si vous avez besoin de parler, vous pouvez appeler le 31 14, jour et nuit, ou SOS Amitié. Et si vous avez des idées noires, rappelez-nous.'),
  o('reorienter_prive', 'Pas du ressort des secours', 'Ça ne relève pas des secours : il faut contacter un professionnel (désinsectiseur, vétérinaire, association…). Si quelqu\'un est blessé, rappelez le 15.'),
  o('info_admin', 'Démarche administrative', 'Le 15 est réservé aux urgences. Pour cette démarche, adressez-vous à votre médecin traitant, ou faites une demande écrite au service concerné.'),
  o('transport_prive', 'Transport non urgent', 'Pour un transport programmé, appelez une société d\'ambulances ou un taxi conventionné, avec la prescription de votre médecin.'),
  o('transfert_cross', 'Transférer au CROSS (196)', 'Vous êtes en mer, au-delà de la bande des 300 mètres : c\'est le CROSS, le centre de sauvetage en mer, qui organise les secours. Je vous transfère au 196, ne raccrochez pas : un médecin du centre de consultations médicales maritimes sera en ligne avec vous.'),
  o('rappel_cadre', 'Rappel du cadre du 15', 'Le 15 est un numéro d\'urgence, réservé aux personnes en danger. Votre appel est enregistré et votre numéro s\'affiche. Je vais raccrocher.'),
];

module.exports = { FAMILLES_MOTIFS, MOTIFS, SYNONYMES_MOTIFS, motif, CONSIGNES };
