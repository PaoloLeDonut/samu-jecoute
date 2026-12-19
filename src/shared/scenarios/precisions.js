// Questions de « situation précise » : propres à un scénario, elles
// apparaissent dans un onglet à part de l'interrogatoire quand l'appel en
// a (quantité de produit avalée, temps passé sous l'eau, vitesse du choc…).
//
// Clé 'scenario' : liste de questions p(id, libellé, phrase de l'ARM, réponse).
// Clé 'scenario/variante' : { id: réponse } pour changer une réponse, ou une
// liste p(...) pour ajouter des questions.

const p = (id, label, texte, reponse) => ({ id, label, texte, reponse });

module.exports = {
  // ---- Enfants ----
  'enfant-avale': [
    p('produit_exact', 'Produit exact ?', 'Lisez-moi exactement ce qui est écrit sur l\'emballage, s\'il vous plaît.', 'Attendez… je ne trouve pas l\'emballage.'),
    p('quantite_avalee', 'Quelle quantité ?', 'Quelle quantité a-t-il avalée, à peu près ? Une gorgée, plus ?', 'Je ne sais pas exactement…'),
    p('poids', 'Poids de l\'enfant ?', 'Combien pèse l\'enfant, à peu près ?', 'Douze kilos, à sa dernière visite.'),
    p('heure_ingestion', 'Il y a combien de temps ?', 'Ça s\'est passé il y a combien de temps ?', 'Il y a un quart d\'heure, à peu près.'),
    p('bouche', 'Bouche, lèvres ?', 'Regardez sa bouche : est-ce qu\'il y a des brûlures, de la mousse, il bave ?', 'Non, rien de spécial.'),
  ],
  'enfant-avale/produit-menager': {
    produit_exact: 'C\'est du liquide vaisselle, « Paic citron », la bouteille verte. Il a bu au goulot.',
    quantite_avalee: 'Une gorgée, peut-être deux. La bouteille était presque pleine, il en manque très peu.',
    bouche: 'Il a un peu de mousse sur les lèvres, il a toussé deux fois, maintenant ça va.',
  },
  'enfant-avale/pile-bouton': {
    produit_exact: 'Une pile ronde et plate, « CR2032 », celle de la balance de cuisine.',
    quantite_avalee: 'Une seule, il en manque une dans le paquet.',
    heure_ingestion: 'Il y a une demi-heure.',
  },
  'enfant-avale/medicaments': {
    produit_exact: 'C\'est le traitement de son grand-père, pour le cœur… « Bisoprolol 10 ».',
    quantite_avalee: 'Il manque quatre comprimés dans la plaquette.',
    heure_ingestion: 'Je ne sais pas, il était seul dans la chambre… une heure peut-être.',
  },
  'enfant-avale/piece': {
    produit_exact: 'Une pièce de dix centimes.',
    quantite_avalee: 'Une seule pièce.',
    bouche: 'Non, il joue, il mange normalement.',
  },
  'enfant-avale/etouffement': {
    produit_exact: 'Un bonbon, un gros bonbon rond.',
    quantite_avalee: 'Un seul bonbon.',
    heure_ingestion: 'Là, maintenant, ça vient d\'arriver !',
  },
  'enfant-tombe': [
    p('hauteur_exacte', 'Hauteur exacte ?', 'De quelle hauteur exactement ? Sur quoi est-il tombé, un sol dur ?', 'Pas très haut… sur le carrelage.'),
    p('pleure_tout_de_suite', 'A pleuré tout de suite ?', 'A-t-il pleuré tout de suite après la chute ?', 'Oui, tout de suite.'),
    p('comportement', 'Comportement depuis ?', 'Depuis la chute, il se comporte normalement ? Il joue ?', 'Oui, il joue, il est comme d\'habitude.'),
  ],
  'enfant-tombe/fenetre': { hauteur_exacte: 'Du deuxième étage, sur le trottoir… six mètres peut-être.', pleure_tout_de_suite: 'Non, il n\'a pas pleuré, il gémit.', comportement: 'Il ne bouge pas, il gémit !' },
  'enfant-tombe/tc': { hauteur_exacte: 'Il est tombé de son vélo, la tête sur le trottoir. Il n\'avait pas de casque.', pleure_tout_de_suite: 'Non, il est resté dans les vapes quelques secondes.', comportement: 'Il a vomi trois fois et il veut dormir.' },
  'enfant-tombe/table-a-langer': { hauteur_exacte: 'De la table à langer, un mètre à peu près, sur le parquet.', comportement: 'Il a pris son biberon, il est tonique.' },
  'enfant-tombe/trampoline': { hauteur_exacte: 'Du trampoline, il a sauté par-dessus le filet, sur la pelouse.' },
  'bebe-fievre': [
    p('temperature_exacte', 'Température, comment ?', 'Comment avez-vous pris la température ? Combien exactement ?', '39,5, avec le thermomètre dans les fesses.'),
    p('biberons', 'Biberons ?', 'Combien de biberons a-t-il bus depuis ce matin, et quelle quantité ?', 'Trois biberons, il les a presque finis.'),
    p('couches', 'Couches mouillées ?', 'Combien de couches mouillées depuis ce matin ?', 'Quatre ou cinq, comme d\'habitude.'),
    p('traitement_donne', 'Doliprane donné ?', 'Lui avez-vous donné du paracétamol ? À quelle heure, quelle dose ?', 'Oui, une dose-poids de Doliprane il y a deux heures.'),
  ],
  'bebe-fievre/deshydratation': { biberons: 'Il vomit tout ce qu\'il boit, il a bu à peine un demi-biberon.', couches: 'Une seule couche mouillée depuis ce matin, et dix selles liquides.' },
  'bebe-fievre/purpura': { temperature_exacte: '40, et ça ne baisse pas avec le Doliprane.', biberons: 'Il refuse tout depuis ce matin.' },
  'bebe-fievre/bronchiolite': { biberons: 'Il ne prend que la moitié, il s\'arrête pour respirer.' },
  'nourrisson-pleure': [
    p('pleurs_depuis', 'Pleure depuis quand ?', 'Depuis combien de temps pleure-t-il ? Ça s\'arrête par moments ?', 'Depuis deux heures, ça s\'arrête un peu quand je le berce.'),
    p('selles_bebe', 'Selles ?', 'Comment sont ses selles ? Y a-t-il du sang, des glaires ?', 'Normales.'),
  ],
  'nourrisson-pleure/invagination': { pleurs_depuis: 'Par crises : il hurle, il devient tout pâle, puis il se calme d\'un coup, et ça recommence.', selles_bebe: 'Il y avait du sang et des glaires dans la couche !' },
  'nourrisson-pleure/secoue': { pleurs_depuis: 'Il pleurait tout le temps… puis il s\'est arrêté d\'un coup, il est tout mou.' },

  // ---- Intoxications ----
  'intox-medicaments': [
    p('medicaments_exacts', 'Quels médicaments ?', 'Lisez-moi le nom des médicaments sur les boîtes, et le dosage.', 'Je ne sais pas, je cherche…'),
    p('nb_comprimes', 'Combien de comprimés ?', 'Combien de comprimés manque-t-il, à peu près ?', 'Je ne sais pas, les plaquettes sont vides.'),
    p('alcool_associe', 'Avec de l\'alcool ?', 'A-t-elle bu de l\'alcool en même temps ?', 'Je ne crois pas.'),
    p('lettre', 'Mot, lettre ?', 'Avez-vous trouvé un mot, une lettre ? A-t-elle déjà fait ça ?', 'Non, rien. C\'est la première fois.'),
  ],
  'intox-medicaments/benzodiazepines': { medicaments_exacts: 'Du Lexomil, bromazépam 6 mg.', nb_comprimes: 'La boîte de trente est vide.' },
  'intox-medicaments/paracetamol': { medicaments_exacts: 'Du Doliprane 1000.', nb_comprimes: 'Seize comprimés, elle me l\'a dit. Il y a deux heures.' },
  'intox-medicaments/tricycliques': { medicaments_exacts: 'Du Laroxyl… amitriptyline.', nb_comprimes: 'Deux boîtes vides !' },
  'intox-medicaments/insuline': { medicaments_exacts: 'Son stylo d\'insuline rapide, Novorapid.', nb_comprimes: 'Elle dit qu\'elle s\'est fait cent unités.' },
  'intox-medicaments/elle-meme': { medicaments_exacts: 'Mes cachets pour dormir, et des Xanax… et j\'ai bu.', alcool_associe: 'Oui… une bouteille de vin.', lettre: 'J\'ai écrit à ma mère…' },
  'alcool': [
    p('quantite_alcool', 'Quantité bue ?', 'Qu\'a-t-il bu, et combien, à peu près ?', 'Je ne sais pas trop… beaucoup de bières.'),
    p('autres_produits', 'Autres produits ?', 'A-t-il pris autre chose : drogue, médicaments ?', 'Je ne crois pas.'),
  ],
  'alcool/coma-ethylique': { quantite_alcool: 'Une bouteille de vodka à deux, en une heure.' },
  'alcool/ghb': { quantite_alcool: 'Deux verres seulement, je vous jure !', autres_produits: 'Je pense que quelqu\'un a mis quelque chose dans son verre.' },
  'drogue': [
    p('produit_drogue', 'Quel produit ?', 'Quel produit a-t-il pris, et comment : fumé, sniffé, injecté ?', 'Je ne sais pas exactement…'),
    p('heure_drogue', 'À quelle heure ?', 'À quelle heure a-t-il pris ça ?', 'Il y a une heure à peu près.'),
  ],
  'drogue/opiaces': { produit_drogue: 'De l\'héroïne, il s\'est injecté, la seringue est par terre.' },
  'drogue/cocaine': { produit_drogue: 'De la cocaïne, sniffée.' },
  'drogue/cannabis': { produit_drogue: 'Un space cake… il en a mangé deux parts.' },
  'drogue/ecstasy': { produit_drogue: 'Des cachets, de l\'ecstasy, deux je crois.', heure_drogue: 'Il y a deux heures, au début du concert.' },
  'famille-malade': [
    p('chauffage', 'Type de chauffage ?', 'Comment est chauffé le logement ? Chaudière, poêle, chauffage d\'appoint ?', 'Une chaudière au gaz.'),
    p('detecteur', 'Détecteur de CO ?', 'Avez-vous un détecteur de monoxyde de carbone ? Sonne-t-il ?', 'Non, on n\'en a pas.'),
    p('repas', 'Repas commun ?', 'Avez-vous tous mangé la même chose ? Quoi, et quand ?', 'Oui, le repas de midi.'),
  ],
  'famille-malade/co-grave': { chauffage: 'Le groupe électrogène tourne dans le garage, on a une coupure de courant.' },
  'famille-malade/tiac': { repas: 'Un repas de famille, quinze personnes : des huîtres et une mayonnaise maison, il y a six heures.' },

  // ---- Accidents ----
  'avp-voiture': [
    p('vehicules', 'Véhicules impliqués ?', 'Combien de véhicules, et lesquels ? Voiture, camion, moto ?', 'Une voiture.'),
    p('vitesse', 'Vitesse ?', 'À quelle vitesse roulait-elle, à peu près ?', 'Assez vite… 80, 90.'),
    p('airbags', 'Airbags, ceinture ?', 'Les airbags se sont-ils déclenchés ? La personne était-elle attachée ?', 'Les airbags sont sortis, je crois qu\'il était attaché.'),
    p('feu_fuite', 'Feu, fuite ?', 'Y a-t-il de la fumée, une fuite d\'essence ?', 'Un peu de fumée qui sort du capot.'),
  ],
  'avp-voiture/accrochage': { vitesse: 'Doucement, au carrefour, 20 ou 30.', airbags: 'Non, pas d\'airbag, ils étaient attachés.', feu_fuite: 'Non, rien.', vehicules: 'Deux voitures.' },
  'avp-voiture/tonneau': { vitesse: 'Très vite, sur l\'autoroute.', airbags: 'Celui qui a été éjecté n\'était pas attaché !' },
  'avp-voiture/nombreuses-victimes': { vehicules: 'Je ne sais pas, cinq, six voitures, et un camion !' },
  'avp-deux-roues': [
    p('vitesse_2r', 'Vitesse ?', 'À quelle vitesse roulait-il ?', 'Assez vite, je dirais 60.'),
    p('casque', 'Casque ?', 'Avait-il un casque ? Est-il abîmé ? Ne le retirez pas.', 'Oui, il a son casque, on n\'y touche pas.'),
    p('choc_contre', 'Contre quoi ?', 'Il a percuté quoi : une voiture, un obstacle, il a glissé seul ?', 'Il a glissé tout seul dans le virage.'),
  ],
  'avp-deux-roues/tc-grave': { choc_contre: 'Contre une voiture qui tournait, en pleine vitesse.', casque: 'Son casque est fendu en deux !' },
  'avp-deux-roues/glissiere': { choc_contre: 'Contre la glissière de sécurité.' },
  'avp-deux-roues/cycliste': { vitesse_2r: 'Il descendait la côte, vite.', casque: 'Oui, un casque de vélo.' },
  'pieton-renverse': [
    p('vitesse_vl', 'Vitesse de la voiture ?', 'À quelle vitesse roulait la voiture ?', 'Je ne sais pas, 30, 40.'),
    p('projete', 'Projetée ?', 'La personne a-t-elle été projetée ? À quelle distance ?', 'Un peu, un ou deux mètres.'),
  ],
  'pieton-renverse/benin': { vitesse_vl: 'Très doucement, sur le parking, au pas.', projete: 'Non, elle est juste tombée.' },
  'pieton-renverse/acr': { vitesse_vl: '70, au moins.', projete: 'Elle a volé à dix mètres !' },
  'chute-hauteur': [
    p('hauteur_m', 'Hauteur en mètres ?', 'De combien de mètres est-il tombé, exactement ?', 'Six mètres, au moins.'),
    p('reception', 'Réception sur quoi ?', 'Sur quoi est-il tombé ? Sur quelle partie du corps ?', 'Sur le dos, sur le béton.'),
    p('harnais', 'Harnais ?', 'Portait-il un harnais, un casque ?', 'Non, pas de harnais.'),
  ],
  'chute-hauteur/echelle': { hauteur_m: 'Deux mètres, de l\'échelle.', reception: 'Sur la main, il s\'est rattrapé.' },
  'chute-hauteur/rachis': { hauteur_m: 'Du toit, quatre mètres.', reception: 'Sur le dos, à plat.' },
  'chute-hauteur/elagueur': { hauteur_m: 'Huit mètres, du haut du platane !', harnais: 'Son harnais a lâché…' },
  'accident-travail': [
    p('machine', 'Quelle machine ?', 'Que s\'est-il passé exactement ? Quelle machine, quel outil ?', 'Une machine de l\'atelier.'),
    p('machine_arretee', 'Machine arrêtée ?', 'La machine est-elle arrêtée, consignée ? Le courant est-il coupé ?', 'Oui, on a tout arrêté.'),
    p('sst', 'Secouriste du travail ?', 'Y a-t-il un sauveteur secouriste du travail sur place ?', 'Oui, Sophie est SST, elle est à côté de lui.'),
  ],
  'accident-travail/doigt': { machine: 'Une scie circulaire, il s\'est coupé le bout du doigt.', machine_arretee: 'Oui, et on a gardé le bout du doigt dans un sac, dans la glace.' },
  'accident-travail/ecrasement': { machine: 'Une presse hydraulique, son bras est coincé dessous.', machine_arretee: 'Elle est arrêtée, mais on n\'arrive pas à la remonter !' },
  'accident-travail/chimique': { machine: 'Un bidon d\'acide sulfurique qui a éclaboussé.', machine_arretee: 'Oui. On lui rince le visage à la douche de sécurité.' },
  'accident-travail/electrisation': { machine: 'Une armoire électrique, du 400 volts.', machine_arretee: 'Oui, le disjoncteur général est coupé.' },
  'plaie-saigne': [
    p('objet', 'Avec quoi ?', 'Avec quoi s\'est-il blessé ?', 'Un couteau de cuisine.'),
    p('taille_plaie', 'Taille de la plaie ?', 'Quelle est la taille de la plaie, en centimètres ?', 'Deux centimètres, à peu près.'),
    p('vaccin_tetanos', 'Vaccin tétanos ?', 'Son vaccin contre le tétanos est-il à jour ?', 'Je ne sais pas…'),
  ],
  'plaie-saigne/poignet': { objet: 'Une vitre, il a passé le bras à travers.', taille_plaie: 'Cinq centimètres, ça gicle !' },
  'plaie-saigne/tronconneuse': { objet: 'Une tronçonneuse, à la cuisse.', taille_plaie: 'Énorme, quinze centimètres, c\'est profond.' },
  'plaie-saigne/pied': { objet: 'Un tesson de bouteille, pieds nus sur la plage.' },
  'noyade': [
    p('duree_immersion', 'Combien de temps sous l\'eau ?', 'Combien de temps est-il resté sous l\'eau, à peu près ?', 'Quelques secondes, il a bu la tasse.'),
    p('eau', 'Mer, piscine ?', 'Où était-il : mer, piscine, rivière ? L\'eau était-elle froide ?', 'Dans la piscine.'),
    p('sorti_par', 'Sorti par qui ?', 'Qui l\'a sorti de l\'eau ? Est-il au sec maintenant ?', 'Moi, il est sur le bord, au sec.'),
  ],
  'noyade/enfant-piscine': { duree_immersion: 'Je ne sais pas ! Trois, cinq minutes… on ne l\'a pas vu tomber !' },
  'noyade/mer-conscient': { eau: 'En mer, il y avait des grosses vagues.', duree_immersion: 'Il a lutté un moment, une ou deux minutes sous l\'eau.', sorti_par: 'Un surfeur l\'a ramené.' },
  'noyade/plongeon': { eau: 'Dans la rivière, il a plongé là où il n\'y a pas de fond.', sorti_par: 'Ses copains, en lui tenant la tête.' },
  'noyade/hydrocution': { eau: 'Dans le lac, l\'eau est glacée.', sorti_par: 'La maître-nageuse.' },
  'brulure': [
    p('cause_brulure', 'Brûlé par quoi ?', 'Qu\'est-ce qui l\'a brûlé exactement ?', 'De l\'eau chaude.'),
    p('surface', 'Surface brûlée ?', 'Quelle surface est brûlée ? Comparez avec la paume de sa main.', 'Une petite surface, comme la paume de la main.'),
    p('cloques', 'Cloques, peau blanche ?', 'Y a-t-il des cloques ? La peau est-elle blanche, cartonnée ?', 'C\'est tout rouge, quelques petites cloques.'),
    p('refroidi', 'Refroidi ?', 'Avez-vous passé la brûlure sous l\'eau ? Depuis combien de temps ?', 'Oui, sous l\'eau du robinet, depuis cinq minutes.'),
  ],
  'brulure/enfant-eau': { cause_brulure: 'La casserole d\'eau bouillante des pâtes, il l\'a renversée sur lui.', surface: 'Le ventre et tout le bras… comme six ou sept fois sa main.', cloques: 'Oui, des grosses cloques.' },
  'brulure/barbecue': { cause_brulure: 'Il a remis de l\'alcool à brûler sur le barbecue, ça lui est revenu dans la figure.', surface: 'Tout le visage.', cloques: 'Le visage est tout rouge, ses sourcils ont brûlé.' },
  'brulure/friteuse': { cause_brulure: 'La friteuse, l\'huile bouillante sur les jambes.', surface: 'Les deux jambes, devant.', cloques: 'Des cloques partout, et la peau est blanche par endroits.' },
  'incendie': [
    p('personnes_dedans', 'Personnes à l\'intérieur ?', 'Reste-t-il des personnes à l\'intérieur ?', 'Je ne crois pas, tout le monde est sorti.'),
    p('pompiers_la', 'Pompiers sur place ?', 'Les pompiers sont-ils déjà là ?', 'On les entend arriver.'),
    p('fumee_respiree', 'A respiré la fumée ?', 'A-t-il respiré de la fumée ? Crache-t-il noir ?', 'Oui, il tousse beaucoup.'),
  ],
  'incendie/explosion': { personnes_dedans: 'Oui ! Il y a des gens sous les gravats, on les entend crier !' },
  'incendie/sans-victime': { personnes_dedans: 'Non, personne, c\'est le local poubelles.', fumee_respiree: 'Non, personne n\'a été touché.' },

  // ---- Morsures, plein air ----
  'morsure': [
    p('animal', 'Quel animal ?', 'Quel animal exactement ? Le connaissez-vous ?', 'Un chien, celui du voisin.'),
    p('animal_vaccine', 'Animal vacciné ?', 'L\'animal est-il vacciné ? Peut-on le retrouver ?', 'Je pense, oui, le voisin est là.'),
  ],
  'morsure/vipere': { animal: 'Un serpent gris avec des zigzags, une vipère je crois.', animal_vaccine: 'Il est parti dans les herbes.' },
  'morsure/frelons': { animal: 'Des frelons, il a tapé dans un nid en taillant la haie. Une vingtaine de piqûres.', animal_vaccine: 'Le nid est toujours là.' },
  'morsure/meduse': { animal: 'Une méduse, dans la mer.', animal_vaccine: 'Elle est partie.' },
  'randonnee': [
    p('position_gps', 'Position exacte ?', 'Avez-vous une application qui donne vos coordonnées GPS ? Quel sentier ?', 'On n\'a pas d\'application… on est partis de {commune}, on a suivi le balisage jaune, on est sur les hauteurs.'),
    p('reseau', 'Réseau, batterie ?', 'Combien vous reste-t-il de batterie ? Si on coupe, restez où vous êtes.', 'Trente pour cent.'),
    p('accessible', 'Accessible en voiture ?', 'Peut-on arriver près de vous en voiture ?', 'Non, il y a une heure de marche depuis le parking.'),
  ],
  'randonnee/ravin': { accessible: 'Non, il est au fond du ravin, on ne peut pas descendre.' },
  'randonnee/vipere': { position_gps: 'On est sur le GR, au-dessus de {commune}, à peu près une heure de marche du village.' },
  'randonnee/canyoning': { accessible: 'Il est dans l\'eau, au milieu du canyon, il faut une corde.' },
  'accident-sport': [
    p('sport', 'Quel sport ?', 'Quel sport pratiquait-il ? Que s\'est-il passé exactement ?', 'Un match de foot, entre copains.'),
    p('encadrement', 'Encadrement, DAE ?', 'Y a-t-il un encadrant, un défibrillateur au club ?', 'Oui, il y a un défibrillateur au vestiaire.'),
  ],
  'accident-sport/tc-rugby': { sport: 'Un match de rugby, il a pris un plaquage à la tête.' },
  'accident-sport/chaleur': { sport: 'Le semi-marathon, au kilomètre 18.' },
  'agression': [
    p('agresseur', 'Agresseur parti ?', 'L\'agresseur est-il encore sur place ? Êtes-vous en sécurité ?', 'Il est parti en courant.'),
    p('arme_utilisee', 'Arme utilisée ?', 'Quelle arme a été utilisée ?', 'Des coups de poing, des coups de pied.'),
    p('police_la', 'Police prévenue ?', 'La police a-t-elle été prévenue ?', 'Non, je vous appelle vous en premier.'),
  ],
  'agression/couteau': { arme_utilisee: 'Un couteau, il l\'a planté dans le ventre !' },
  'agression/arme-feu': { arme_utilisee: 'Un pistolet, j\'ai entendu trois coups de feu !', agresseur: 'Je ne sais pas s\'il est parti, je suis caché !' },
  'agression/rixe-tc': { arme_utilisee: 'Une bouteille de bière, sur la tête.' },
  'agression/conjugale': { agresseur: 'Le mari est encore dans l\'appartement, il crie.', arme_utilisee: 'Il la frappe… je l\'entends à travers le mur.' },

  // ---- Médical ----
  'douleur-thoracique': [
    p('ecg_ancien', 'ECG ancien ?', 'A-t-il un ancien électrocardiogramme à la maison ?', 'Je crois, dans ses papiers.'),
    p('facteurs_risque', 'Facteurs de risque ?', 'Fume-t-il ? Cholestérol, tension, diabète, antécédents dans la famille ?', 'Il fume un paquet par jour, et il a du cholestérol.'),
  ],
  'cephalee': [
    p('pire_de_sa_vie', 'Pire de sa vie ?', 'Est-ce la pire douleur de tête de sa vie ? Est-ce inhabituel pour elle ?', 'Elle a souvent des migraines, celle-ci ressemble aux autres.'),
    p('lumiere', 'Gênée par la lumière ?', 'La lumière la gêne-t-elle ? A-t-elle la nuque raide ?', 'La lumière, un peu.'),
  ],
  'cephalee/hemorragie-meningee': { pire_de_sa_vie: 'Oui ! Elle dit que c\'est comme un coup de poignard dans la tête, jamais ça !', lumiere: 'Elle ne supporte pas la lumière, et elle a la nuque raide.' },
  'cephalee/meningite': { lumiere: 'Oui, elle a fermé les volets, et elle ne peut pas baisser la tête.' },
  'crise-epilepsie': [
    p('duree_crise', 'Durée de la crise ?', 'Combien de temps a duré la crise, exactement ?', 'Deux minutes, à peu près.'),
    p('langue', 'Morsure de langue, urines ?', 'S\'est-il mordu la langue ? A-t-il uriné sur lui ?', 'Oui, il saigne un peu de la bouche.'),
    p('traitement_epi', 'Traitement pris ?', 'A-t-il bien pris son traitement contre l\'épilepsie ?', 'Il l\'a oublié ces derniers jours.'),
  ],
  'crise-epilepsie/etat-de-mal': { duree_crise: 'Ça ne s\'arrête pas ! Ça fait un quart d\'heure, ça reprend sans arrêt !' },
  'diabetique': [
    p('glycemie_exacte', 'Glycémie exacte ?', 'Pouvez-vous refaire une glycémie au doigt ? Combien ?', 'Attendez… 0,35.'),
    p('dernier_repas', 'Dernier repas ?', 'Quand a-t-il mangé pour la dernière fois ? A-t-il fait son insuline ?', 'Ce midi, et il a fait son insuline normalement.'),
  ],
  'diabetique/acidocetose': { glycemie_exacte: 'L\'appareil affiche « HI », c\'est trop haut.', dernier_repas: 'Il vomit depuis hier, il n\'a pas fait son insuline.' },
  'diabetique/hyperglycemie': { glycemie_exacte: '3,20.', dernier_repas: 'Un gros repas de mariage, avec le dessert.' },
  'allergie': [
    p('declencheur', 'Après quoi ?', 'Après quoi est-ce que ça a commencé ? Repas, médicament, piqûre ?', 'Après le repas, au restaurant.'),
    p('allergie_connue', 'Allergie connue ?', 'A-t-il une allergie connue ? Déjà fait une réaction comme ça ?', 'Non, jamais.'),
  ],
  'allergie/anaphylaxie': { declencheur: 'Il a mangé des crevettes il y a vingt minutes.', allergie_connue: 'Oui, il est allergique aux crustacés, il ne savait pas qu\'il y en avait.' },
  'allergie/guepe': { declencheur: 'Une guêpe l\'a piqué à la main.' },
  'allergie/medicament': { declencheur: 'Il a pris de l\'amoxicilline, pour la première fois ce matin.' },
  'accouchement': [
    p('numero_grossesse', 'Combien d\'enfants ?', 'Combien d\'enfants a-t-elle déjà eus ? Accouchements rapides ?', 'C\'est son deuxième, le premier est venu très vite.'),
    p('terme_exact', 'Terme exact ?', 'À combien de semaines est-elle, exactement ?', 'Trente-neuf semaines.'),
    p('maternite', 'Maternité prévue ?', 'Dans quelle maternité devait-elle accoucher ?', 'À Arnaud de Villeneuve, au CHU.'),
  ],
  'accouchement/debut': { numero_grossesse: 'C\'est le premier.' },
  'accouchement/premature': { terme_exact: 'Trente semaines seulement !' },
  'canicule': [
    p('temperature_piece', 'Température de la pièce ?', 'Quelle température fait-il dans la pièce ? Y a-t-il un ventilateur ?', 'Il fait très chaud, au moins 32 degrés, pas de clim.'),
    p('a_bu', 'A bu ?', 'Combien a-t-elle bu aujourd\'hui ?', 'Pas grand-chose, elle n\'a jamais soif.'),
  ],
  'canicule/btp': { temperature_piece: 'On est en plein soleil sur le toit, il fait 38 à l\'ombre.' },
  'personne-a-terre': [
    p('depuis_combien', 'Au sol depuis quand ?', 'Depuis combien de temps est-il par terre, à votre avis ?', 'Je ne sais pas, je viens de le trouver.'),
    p('papiers', 'Papiers, carte ?', 'A-t-il des papiers sur lui, une carte de diabétique, une ordonnance ?', 'Je n\'ose pas fouiller…'),
  ],
  'personne-a-terre/hypoglycemie': { papiers: 'Il a une carte dans son portefeuille : « je suis diabétique ».' },
  'personne-a-terre/overdose': { papiers: 'Il y a une seringue par terre, à côté de lui.' },
  'suicide': [
    p('moyen', 'Moyen utilisé ?', 'Qu\'a-t-il fait, ou que veut-il faire, exactement ?', 'Il dit qu\'il veut en finir.'),
    p('acces_moyen', 'Accès à une arme ?', 'A-t-il accès à une arme, des médicaments ?', 'Il y a un fusil de chasse chez lui.'),
  ],
  'suicide/pendaison': { moyen: 'Il s\'est pendu dans le garage, je l\'ai décroché !' },
  'suicide/pont': { moyen: 'Il est assis sur le parapet du pont, il menace de sauter.' },
  'ehpad': [
    p('directives', 'Directives anticipées ?', 'A-t-elle des directives anticipées, une limitation des soins dans son dossier ?', 'Je vérifie… oui, pas de réanimation.'),
    p('medecin_coord', 'Médecin coordonnateur ?', 'Le médecin coordonnateur est-il joignable ?', 'Non, il n\'est pas là la nuit.'),
  ],
  'materiel-medical': [
    p('prestataire', 'Prestataire appelé ?', 'Avez-vous appelé le prestataire de matériel ? Quel est son numéro d\'astreinte ?', 'Je n\'ai pas réussi à les joindre.'),
    p('bouteille_secours', 'Bouteille de secours ?', 'Avez-vous une bouteille d\'oxygène de secours ? Combien reste-t-il ?', 'Oui, une petite bouteille, à moitié pleine.'),
  ],
  'oeil': [
    p('produit_oeil', 'Quel produit, quel objet ?', 'Qu\'est-ce qui est entré dans l\'œil exactement ?', 'Je ne sais pas, une poussière.'),
    p('lavage', 'Lavage ?', 'L\'avez-vous rincé à l\'eau ? Depuis combien de temps ?', 'Pas encore.'),
  ],
  'oeil/chimique': { produit_oeil: 'Du déboucheur pour évier, de la soude.', lavage: 'Oui, sous la douche, depuis cinq minutes.' },
  'oeil/corps-etranger': { produit_oeil: 'Un éclat de métal, il meulait sans lunettes.' },

  // ---- Nouveaux scénarios ----
  'teleassistance': [
    p('dossier_abonne', 'Fiche de l\'abonné ?', 'Que dit la fiche de l\'abonné : antécédents, traitement, personnes à prévenir ?', 'Abonnée de 84 ans, vit seule, insuffisante cardiaque, sous anticoagulant. Sa fille habite à 20 km.'),
    p('cle', 'Clé, accès ?', 'Comment peut-on entrer ? Y a-t-il une clé chez un voisin, une boîte à clé ?', 'Une boîte à clé à droite de la porte, code 1945.'),
    p('voisin_reference', 'Voisin référent ?', 'Avez-vous pu joindre le voisin référent ?', 'Je n\'ai pas encore essayé.'),
  ],
  'appel-pompiers': [
    p('bilan_constantes', 'Constantes ?', 'Donnez-moi les constantes : pouls, tension, saturation, fréquence respiratoire, glycémie.', 'Pouls 90, tension 13/8, saturation 97, fréquence respiratoire 18, glycémie 1,10.'),
    p('gestes_faits', 'Gestes réalisés ?', 'Quels gestes avez-vous réalisés ?', 'Bilan, oxygène, mise en position.'),
  ],
  'appel-police': [
    p('cadre', 'Cadre de l\'intervention ?', 'Dans quel cadre êtes-vous : garde à vue, interpellation, IPM ?', 'Une interpellation sur la voie publique.'),
    p('menottes', 'Menotté, agité ?', 'Est-il menotté ? Agité, dangereux pour les secours ?', 'Il est menotté, calme pour l\'instant.'),
  ],
  'agricole': [
    p('engin', 'Quel engin, quel produit ?', 'Quel engin, quel outil ou quel produit est en cause ?', 'Un tracteur.'),
    p('acces_parcelle', 'Accès à la parcelle ?', 'Comment accède-t-on à la parcelle ? Un chemin carrossable ?', 'Par le chemin de terre, après la cave coopérative, je mets mon fourgon au bout.'),
  ],
  'agricole/phyto': { engin: 'Il traitait la vigne, le produit c\'est du « Folpet », il n\'avait pas son masque.' },
  'agricole/tracteur': { engin: 'Le tracteur enjambeur s\'est renversé dans le talus, il est coincé dessous !' },
  'agricole/vendanges': { engin: 'Il est tombé de la remorque à vendanges, deux mètres.' },
  'transfert-cardio': [
    p('motif_transfert', 'Motif du transfert ?', 'Quel est le motif exact du transfert ?', 'Un syndrome coronarien à transférer pour coronarographie.'),
    p('service_receveur', 'Service receveur d\'accord ?', 'Le service receveur a-t-il donné son accord ? Quel médecin ?', 'Oui, la cardiologie interventionnelle du CHU, le Dr Roux attend le patient.'),
    p('traitement_cours', 'Traitements en cours ?', 'Quels traitements sont en cours : seringues, perfusions, oxygène ?', 'Une voie veineuse, aspirine et héparine faites, pas de seringue.'),
    p('dossier_pret', 'Dossier prêt ?', 'Le dossier, l\'ECG et le courrier sont-ils prêts ?', 'Oui, tout est prêt, avec le CD de l\'ECG.'),
    p('etat_actuel', 'État actuel, constantes ?', 'Comment va le patient en ce moment ? Vous avez ses dernières constantes ?', 'Il est stable, il a encore un peu mal, la tension tient.'),
    p('motif_hospit', 'Pourquoi hospitalisé ?', 'Pourquoi le patient est-il hospitalisé ? Comment est-il arrivé chez vous ?', 'Il est venu ce matin pour une douleur dans la poitrine.'),
    p('examens', 'Examens faits ?', 'Quels examens ont été faits, et qu\'est-ce qu\'ils montrent ?', 'ECG et troponine, la bio est partie.'),
  ],
  'transfert-neuro': [
    p('motif_transfert', 'Motif du transfert ?', 'Quel est le motif exact du transfert ?', 'Un patient à transférer en neurochirurgie.'),
    p('service_receveur', 'Service receveur d\'accord ?', 'Le service receveur a-t-il donné son accord ?', 'Oui, la neurochirurgie de Gui de Chauliac l\'accepte.'),
    p('scanner', 'Scanner fait ?', 'Le scanner a-t-il été fait ? Les images sont-elles transmises ?', 'Oui, les images sont parties par le réseau.'),
    p('intube', 'Intubé, sédaté ?', 'Le patient est-il intubé, sédaté ?', 'Non, elle respire seule.'),
    p('etat_actuel', 'État actuel, constantes ?', 'Comment va le patient en ce moment ? Vous avez ses dernières constantes ?', "Elle est stable pour l'instant, la tension est un peu haute."),
    p('motif_hospit', 'Pourquoi hospitalisé ?', 'Pourquoi le patient est-il hospitalisé ? Comment est-il arrivé chez vous ?', 'Elle a été amenée par les pompiers pour un malaise.'),
    p('examens', 'Examens faits ?', 'Quels examens ont été faits, et qu\'est-ce qu\'ils montrent ?', 'Un scanner cérébral et une bio.'),
  ],
  'transfert-rea': [
    p('motif_transfert', 'Motif du transfert ?', 'Quel est le motif exact du transfert ?', 'Une aggravation qui relève de la réanimation, on n\'a pas de réa ici.'),
    p('service_receveur', 'Place en réanimation ?', 'Avez-vous une place en réanimation ? Qui vous l\'a donnée ?', 'Oui, la réanimation du CHU, le réanimateur de garde a accepté.'),
    p('traitement_cours', 'Traitements en cours ?', 'Quels traitements sont en cours : amines, seringues, oxygène ?', 'Oxygène au masque, et une seringue de noradrénaline.'),
    p('intube', 'Intubé ?', 'Le patient est-il intubé ?', 'Non, pas encore.'),
    p('etat_actuel', 'État actuel, constantes ?', 'Comment va le patient en ce moment ? Vous avez ses dernières constantes ?', "Il s'aggrave depuis ce matin, on n'arrive plus à le stabiliser."),
    p('motif_hospit', 'Pourquoi hospitalisé ?', 'Pourquoi le patient est-il hospitalisé ? Comment est-il arrivé chez vous ?', 'Il est hospitalisé chez nous depuis trois jours.'),
    p('examens', 'Examens faits ?', 'Quels examens ont été faits, et qu\'est-ce qu\'ils montrent ?', 'Bio, gaz du sang, radio de thorax.'),
  ],
  'transfert-pedia': [
    p('motif_transfert', 'Motif du transfert ?', 'Quel est le motif exact du transfert ?', 'Un nouveau-né à transférer en néonatologie.'),
    p('service_receveur', 'Service receveur d\'accord ?', 'Le service receveur a-t-il donné son accord ?', 'Oui, la néonatologie d\'Arnaud de Villeneuve attend l\'enfant.'),
    p('poids_naissance', 'Poids, terme ?', 'Quel est son poids, et le terme ?', '2,1 kilos, né à 34 semaines.'),
    p('couveuse', 'Couveuse, oxygène ?', 'Est-il en couveuse, sous oxygène ?', 'En couveuse, sous un peu d\'oxygène.'),
    p('etat_actuel', 'État actuel, constantes ?', 'Comment va le patient en ce moment ? Vous avez ses dernières constantes ?', 'Il est stable pour le moment, on le surveille.'),
    p('motif_hospit', 'Pourquoi hospitalisé ?', 'Pourquoi le patient est-il hospitalisé ? Comment est-il arrivé chez vous ?', 'Il est né ici cette nuit.'),
    p('examens', 'Examens faits ?', 'Quels examens ont été faits, et qu\'est-ce qu\'ils montrent ?', 'Glycémie, et une radio de thorax.'),
  ],
  'transfert-simple': [
    p('motif_transfert', 'Motif du transfert ?', 'Quel est le motif exact du transfert ?', 'Un transfert vers un service spécialisé.'),
    p('service_receveur', 'Service receveur d\'accord ?', 'Le service receveur a-t-il donné son accord ?', 'Oui, ils l\'attendent.'),
    p('surveillance', 'Surveillance nécessaire ?', 'Le patient a-t-il besoin d\'une surveillance médicale pendant le transport ?', 'Non, il est stable, pas besoin de médecin à mon avis.'),
    p('etat_actuel', 'État actuel, constantes ?', 'Comment va le patient en ce moment ? Vous avez ses dernières constantes ?', 'Elle va bien, constantes normales.'),
    p('motif_hospit', 'Pourquoi hospitalisé ?', 'Pourquoi le patient est-il hospitalisé ? Comment est-il arrivé chez vous ?', 'Elle est hospitalisée chez nous depuis quelques jours.'),
    p('examens', 'Examens faits ?', 'Quels examens ont été faits, et qu\'est-ce qu\'ils montrent ?', "Une bio et une radio, rien d'inquiétant."),
  ],
  'appel-errone': [
    p('qui', 'Qui appelle ?', 'Qui est à l\'appareil ? Avez-vous besoin d\'aide ?', 'Euh…'),
  ],
};
