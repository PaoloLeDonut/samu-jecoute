// Questions de « situation précise », suite : intoxication au monoxyde de
// carbone et situations fréquentes qui n'en avaient pas (électrisation,
// pendaison, piqûres, hypothermie, grossesse qui saigne, convulsion de
// l'enfant, ventre, fièvre, plaie par couteau, chute de la personne âgée).
// Même format que precisions.js.

const p = (id, label, texte, reponse) => ({ id, label, texte, reponse });

/** Questions de l'intoxication au monoxyde de carbone, avec les réponses de la situation. */
function co(r) {
  return [
    p('co_appareil', 'Appareil de chauffage ?', 'Qu\'est-ce qui chauffe ou qui brûle là où vous êtes : chaudière, chauffe-eau, poêle, chauffage d\'appoint, brasero, groupe électrogène ?', r.appareil),
    p('co_plusieurs', 'D\'autres malades ?', 'Y a-t-il d\'autres personnes qui ont mal à la tête, des nausées, dans le logement ou chez les voisins ?', r.plusieurs),
    p('co_dehors', 'Mieux dehors ?', 'Est-ce que ça va mieux quand on sort à l\'air libre ?', r.dehors),
    p('co_detecteur', 'Détecteur de CO ?', 'Avez-vous un détecteur de monoxyde de carbone ? A-t-il sonné ?', r.detecteur),
    p('co_temps', 'Depuis quand exposés ?', 'Depuis combien de temps l\'appareil est-il allumé, et depuis quand êtes-vous dans la pièce ?', r.temps),
    p('co_aere', 'Aéré, évacué ?', 'Avez-vous ouvert les fenêtres, coupé l\'appareil, et êtes-vous tous sortis ?', r.aere),
    p('co_fragiles', 'Enceinte, enfant ?', 'Y a-t-il une femme enceinte, un bébé ou un enfant parmi les personnes exposées ?', r.fragiles),
    p('co_animaux', 'Animaux malades ?', 'Avez-vous des animaux ? Sont-ils malades, eux aussi ?', r.animaux),
  ];
}

module.exports = {
  // ---- Monoxyde de carbone ----
  'voisin-ne-repond-pas/co': co({
    appareil: 'Il chauffe avec un vieux poêle à pétrole, ça sent le pétrole jusque dans le couloir.',
    plusieurs: 'Il vit seul. Moi, sur le palier, j\'ai un peu mal à la tête depuis tout à l\'heure.',
    dehors: 'Je ne sais pas pour lui. Moi, quand je descends dans la rue, ça va mieux.',
    detecteur: 'Je ne sais pas, je ne suis pas entré chez lui.',
    temps: 'Ses volets sont fermés depuis deux jours, le poêle a dû tourner sans arrêt.',
    aere: 'Je ne peux pas entrer, c\'est fermé à clé. J\'ai ouvert la fenêtre du palier.',
    fragiles: 'Non, il est seul, il a 80 ans.',
    animaux: 'Il a un canari, je ne l\'entends plus chanter.',
  }),
  'codis-renfort/co-domicile': co({
    appareil: 'Une chaudière gaz défectueuse, dans la cuisine, et le chauffe-eau dans la salle de bain.',
    plusieurs: 'Le père a des céphalées et des nausées, la mère a mal à la tête aussi, et il y a un enfant de 8 ans.',
    dehors: 'Oui, depuis qu\'ils sont dehors ça va un peu mieux.',
    detecteur: 'Oui, c\'est le détecteur qui a sonné, c\'est pour ça qu\'ils ont appelé. On mesure 180 ppm dans la pièce.',
    temps: 'La chaudière tourne depuis hier soir, ils ont dormi dedans.',
    aere: 'Tout est ouvert, le gaz est coupé, tout le monde est dehors.',
    fragiles: 'Il y a un garçon de 8 ans, il a mal à la tête lui aussi.',
    animaux: 'Pas d\'animal.',
  }),
  'piege-homme/fatigue-co': co({
    appareil: 'Une vieille chaudière au gaz dans la cuisine, et on a mis un chauffage d\'appoint au pétrole dans la chambre.',
    plusieurs: 'Nous deux… et les voisins du dessus se plaignaient de maux de tête hier.',
    dehors: 'Oui ! Quand on est sortis faire les courses, ça allait mieux. C\'est en rentrant que ça a recommencé.',
    detecteur: 'Un détecteur de quoi ? Non, on a juste un détecteur de fumée.',
    temps: 'Depuis qu\'il fait froid, ça fait trois jours qu\'on chauffe à fond.',
    aere: 'Non, tout est fermé, il fait froid… Je dois ouvrir ?',
    fragiles: 'Non, on est tous les deux.',
    animaux: 'Le chat est tout bizarre, il dort sans arrêt et il a vomi.',
  }),
  'novi/co': co({
    appareil: 'Il y a un brasero au gaz au fond de la salle pour chauffer, et la porte est fermée à cause du froid.',
    plusieurs: 'Tout le monde ! On est une quarantaine, presque tous ont mal à la tête, il y en a qui vomissent.',
    dehors: 'Ceux qui sont sortis fumer disent que ça va mieux dehors.',
    detecteur: 'Non, il n\'y a pas de détecteur dans la salle.',
    temps: 'Depuis midi, le repas a commencé il y a deux heures.',
    aere: 'On a ouvert les portes et on fait sortir les gens, mais il y en a qui ne tiennent pas debout.',
    fragiles: 'Il y a une femme enceinte, et des enfants, au moins un garçon de 8 ans.',
    animaux: 'Non, pas d\'animal.',
  }),
  'conference-secours/cave-fumee-co': co({
    appareil: 'Le groupe électrogène, dans le garage, à cause de la coupure de courant.',
    plusieurs: 'Mon père est tombé, et moi j\'ai mal au crâne. Ma mère est dans la maison, elle dit que ça va.',
    dehors: 'Moi quand je sors, ça va un peu mieux.',
    detecteur: 'Non, on n\'en a pas.',
    temps: 'Il tourne depuis deux heures, mon père était dans le garage presque tout le temps.',
    aere: 'J\'ai ouvert la porte du garage… le groupe tourne encore, je n\'ai pas réussi à l\'arrêter.',
    fragiles: 'Non, il n\'y a pas d\'enfant.',
    animaux: 'Le chien est dans le jardin, il va bien.',
  }),
  'camping-hotel/co-camping-car': co({
    appareil: 'Un petit chauffage au gaz, une bouteille avec un radiant, dans le camping-car, toute la nuit.',
    plusieurs: 'Les quatre : les parents et les deux enfants. Les parents ont mal à la tête, le papa a vomi.',
    dehors: 'Les parents disent que ça va un peu mieux dehors, la petite reste endormie.',
    detecteur: 'Non, il n\'y a pas de détecteur dans le camping-car.',
    temps: 'Toute la nuit, depuis dix heures du soir, avec tout fermé.',
    aere: 'Tout est ouvert, le chauffage est éteint, ils sont tous dehors.',
    fragiles: 'Deux enfants : la petite de 6 ans, celle qui ne se réveille pas bien, et un garçon de 10 ans.',
    animaux: 'Un petit chien, il est tout mou lui aussi.',
  }),

  // ---- Électrisation ----
  electrisation: [
    p('courant_coupe', 'Courant coupé ?', 'Le courant est-il coupé ? Personne ne touche la victime tant que ce n\'est pas fait.', 'Oui, j\'ai coupé au disjoncteur.'),
    p('type_courant', 'Quel courant ?', 'C\'était quoi : une prise, un fil, un appareil, une ligne électrique ?', 'Le fil du plafonnier, en changeant le luminaire.'),
    p('entree_sortie', 'Brûlures, où ?', 'Voyez-vous des brûlures ? Où : aux mains, aux pieds ?', 'Une petite marque noire dans la paume de la main.'),
    p('projete', 'Projeté, tombé ?', 'A-t-il été projeté ? Est-il tombé d\'une échelle ?', 'Il est tombé de l\'escabeau, deux marches.'),
    p('coeur_elec', 'Palpitations, malaise ?', 'Se plaint-il du cœur, de palpitations, d\'un malaise depuis ?', 'Non, il dit que ça va, juste la main qui fourmille.'),
  ],
  'electrisation/acr': {
    courant_coupe: 'Oui, j\'ai coupé le disjoncteur tout de suite !',
    entree_sortie: 'Je ne vois pas… il a la main toute noire.',
    projete: 'Il est tombé de l\'escabeau, d\'un coup.',
    coeur_elec: 'Il ne respire plus ! Il ne bouge plus !',
  },
  'electrisation/haute-tension': {
    courant_coupe: 'Je ne sais pas ! On a appelé ENEDIS, personne ne s\'approche, la grue touche encore la ligne !',
    type_courant: 'La ligne à haute tension, au-dessus du chantier, la flèche de la grue l\'a touchée.',
    entree_sortie: 'Il a les mains et les pieds brûlés, ses chaussures ont fondu.',
    projete: 'Il a été projeté par terre, à plusieurs mètres.',
    coeur_elec: 'Il ne bouge plus, je ne sais pas s\'il respire, on ne peut pas approcher !',
  },
  'electrisation/enfant-prise': {
    courant_coupe: 'Il a lâché tout de suite, la fourchette est par terre.',
    type_courant: 'Une prise du salon, il a mis une fourchette dedans.',
    entree_sortie: 'Le bout de deux doigts est un peu noir, avec une petite cloque.',
    projete: 'Non, il est tombé sur les fesses, c\'est tout.',
    coeur_elec: 'Non, il pleure beaucoup mais il joue déjà avec sa main.',
  },
  'electrisation/foudre': {
    courant_coupe: 'C\'était la foudre ! Il est sur le terrain, l\'orage continue.',
    type_courant: 'La foudre, en plein match, elle est tombée juste à côté de lui.',
    entree_sortie: 'Il a des marques rouges sur le torse, et ses crampons sont noircis.',
    projete: 'Il est tombé d\'un coup, sur le dos.',
    coeur_elec: 'Il ne respire pas ! On masse, l\'entraîneur est allé chercher le défibrillateur !',
  },

  // ---- Pendaison ----
  pendaison: [
    p('decroche', 'Décroché ?', 'Est-il décroché ? S\'il ne l\'est pas, coupez le lien tout de suite et allongez-le.', 'Oui, on l\'a décroché, il est par terre.'),
    p('lien', 'Le lien ?', 'Avec quoi s\'est-il pendu ? Le lien est-il enlevé du cou ?', 'Une corde. Oui, je l\'ai enlevée.'),
    p('suspendu_depuis', 'Combien de temps pendu ?', 'Combien de temps est-il resté pendu, à peu près ? Depuis quand ne l\'aviez-vous pas vu ?', 'Je ne sais pas… je l\'ai vu il y a une heure.'),
    p('pieds_sol', 'Pieds au sol ?', 'Ses pieds touchaient-ils le sol ? De quelle hauteur ?', 'Non, il y avait une chaise renversée.'),
    p('mot', 'Un mot, des menaces ?', 'A-t-il laissé un mot ? En avait-il parlé avant ?', 'Je n\'ai pas regardé… il allait mal depuis sa rupture.'),
  ],
  'pendaison/decroche-conscient': {
    suspendu_depuis: 'Quelques secondes, mon mari l\'a entendu tomber de la chaise et il est arrivé tout de suite.',
    lien: 'Une ceinture. Elle est enlevée.',
    pieds_sol: 'La chaise venait de tomber, mon mari l\'a soulevé tout de suite.',
  },
  'pendaison/inconscient-respire': {
    suspendu_depuis: 'Je ne sais pas, dix minutes ? On l\'a trouvé en rentrant.',
    lien: 'Un câble électrique. On l\'a coupé.',
  },
  'pendaison/deces': {
    decroche: 'Non… il est encore pendu… je ne peux pas…',
    lien: 'Une corde… il est froid, il est tout raide…',
    suspendu_depuis: 'Je ne sais pas, je rentre de deux jours chez ma sœur…',
  },
  'pendaison/telephone': {
    decroche: 'Je ne sais pas ! Je ne suis pas chez lui, il m\'a appelée et il a raccroché !',
    lien: 'Je ne sais pas, il a juste dit qu\'il allait se pendre !',
    suspendu_depuis: 'Il m\'a appelée il y a cinq minutes, il ne répond plus depuis.',
    pieds_sol: 'Je ne sais pas, je ne suis pas là-bas !',
    mot: 'Il m\'a dit « je vous aime, c\'est fini ». Il en parlait depuis des semaines.',
  },

  // ---- Piqûres ----
  piqures: [
    p('nb_piqures', 'Combien de piqûres ?', 'Combien de piqûres, à peu près ? Où ?', 'Une trentaine, sur les bras et le visage.'),
    p('insecte', 'Quel insecte ?', 'C\'était quoi : guêpe, abeille, frelon ? Le dard est-il resté ?', 'Des guêpes, un nid dans la haie.'),
    p('allergie_connue', 'Allergie connue ?', 'La personne est-elle allergique aux piqûres ? A-t-elle un stylo d\'adrénaline ?', 'Non, pas que je sache.'),
    p('gonfle_loin', 'Gonfle ailleurs ?', 'Est-ce que ça gonfle ailleurs qu\'à la piqûre : le visage, les lèvres, la gorge ? Des plaques sur le corps ?', 'Non, juste autour des piqûres.'),
    p('voix_avaler', 'Voix, avaler ?', 'Sa voix a-t-elle changé ? La personne arrive-t-elle à avaler sa salive ?', 'Non, il parle normalement.'),
  ],
  'piqures/anaphylaxie': {
    nb_piqures: 'Une seule, sur la main.',
    insecte: 'Une guêpe.',
    allergie_connue: 'Oui, il est allergique ! Il a un stylo Anapen dans la boîte à gants.',
    gonfle_loin: 'Oui, tout le visage gonfle, les lèvres, et il a des plaques rouges partout !',
    voix_avaler: 'Il a la voix bizarre, rauque, il dit que sa gorge serre.',
  },
  'piqures/bouche': {
    nb_piqures: 'Une, dans la gorge, elle était dans sa canette.',
    insecte: 'Une guêpe, il l\'a recrachée.',
    gonfle_loin: 'Pas encore, il dit que le fond de la gorge gonfle.',
    voix_avaler: 'Il a du mal à avaler, ça le gêne, mais il respire bien.',
  },
  'piqures/enfant': {
    nb_piqures: 'Une seule, sous le pied.',
    insecte: 'Une abeille, le dard est encore dedans, je le vois.',
    gonfle_loin: 'Non, juste le pied, c\'est rouge et un peu gonflé.',
    voix_avaler: 'Non, il pleure fort, mais il parle normalement.',
  },
  'piqures/frelon': {
    nb_piqures: 'Trois, sur le bras.',
    insecte: 'Des frelons asiatiques, il y a un nid dans le cerisier.',
    allergie_connue: 'Non, pas allergique. Elle prend un médicament pour le cœur, un bêtabloquant.',
    gonfle_loin: 'Non, le bras est rouge et chaud, c\'est tout.',
    voix_avaler: 'Non, elle parle bien, elle a juste très mal.',
  },

  // ---- Hypothermie ----
  hypothermie: [
    p('temps_froid', 'Combien de temps au froid ?', 'Depuis combien de temps la personne est-elle dans le froid ?', 'Je ne sais pas, sûrement toute la nuit.'),
    p('mouille', 'Mouillé ?', 'Ses vêtements sont-ils mouillés ?', 'Oui, il a plu, il est trempé.'),
    p('frissons', 'Il frissonne ?', 'Est-ce que la personne tremble, frissonne ?', 'Oui, il tremble beaucoup.'),
    p('abri', 'Mis à l\'abri ?', 'Pouvez-vous mettre la personne à l\'abri, enlever ce qui est mouillé et la couvrir ?', 'Je l\'ai couvert avec mon manteau.'),
  ],
  'hypothermie/agee-sol': {
    temps_froid: 'Toute la nuit au sol, plus de dix heures, le chauffage était coupé.',
    mouille: 'Elle a uriné sur elle, elle est mouillée.',
    frissons: 'Elle ne tremble même pas, elle est glacée et elle dit n\'importe quoi.',
    abri: 'On est chez elle, je l\'ai couverte avec la couette.',
  },
  'hypothermie/randonneur': [
    p('temps_froid', 'Combien de temps au froid ?', 'Depuis combien de temps êtes-vous dehors, dans le froid ?', 'Depuis cet après-midi, je me suis perdu vers 16 h, il fait nuit noire maintenant.'),
    p('mouille', 'Mouillé ?', 'Vos vêtements sont-ils mouillés ?', 'Oui, mes chaussures sont trempées, il neige.'),
    p('frissons', 'Vous frissonnez ?', 'Est-ce que vous tremblez, vous frissonnez ?', 'Je tremble sans arrêt, j\'ai du mal à tenir le téléphone.'),
    p('abri', 'À l\'abri ?', 'Pouvez-vous vous mettre à l\'abri du vent, enlever ce qui est mouillé et vous couvrir ?', 'Je suis contre un rocher, à l\'abri du vent, j\'ai mis ma couverture de survie.'),
  ],
  'hypothermie/noyade-froide': {
    temps_froid: 'Il est resté dans l\'eau cinq minutes, peut-être plus.',
    mouille: 'Il est trempé, on vient de le sortir du canal !',
    frissons: 'Non, il ne tremble pas, il ne bouge pas du tout.',
    abri: 'On a enlevé sa veste et on l\'a couvert avec nos blousons.',
  },
  'hypothermie/ivresse-froid': {
    temps_froid: 'Il est parti fumer vers 3 h, on l\'a retrouvé une heure après.',
    mouille: 'Non, c\'est sec, mais il gèle.',
    frissons: 'Oui, il claque des dents.',
    abri: 'On l\'a porté dans la voiture, le chauffage à fond.',
  },

  // ---- Grossesse qui saigne ----
  'enceinte-saigne': [
    p('terme', 'Terme de la grossesse ?', 'Vous êtes enceinte de combien de semaines ou de mois ?', 'De deux mois, à peu près.'),
    p('quantite_sang', 'Combien de sang ?', 'Ça saigne combien : quelques gouttes, comme des règles, plus ? Combien de serviettes ?', 'Comme des règles, une serviette en une heure.'),
    p('couleur_sang', 'Sang rouge ou noir ?', 'Le sang est rouge vif, ou plutôt foncé, noirâtre ?', 'Rouge, avec des petits caillots.'),
    p('suivi_grossesse', 'Grossesse suivie ?', 'Votre grossesse est-elle suivie ? Avez-vous eu une échographie ?', 'Oui, j\'ai ma première échographie la semaine prochaine.'),
    p('bebe_bouge', 'Le bébé bouge ?', 'Sentez-vous le bébé bouger ?', 'C\'est trop tôt pour le sentir.'),
  ],
  'enceinte-saigne/geu': {
    terme: 'Je ne sais pas… j\'ai six semaines de retard de règles, le test était positif.',
    quantite_sang: 'Un peu, quelques gouttes, c\'est surtout la douleur, à droite, horrible.',
    couleur_sang: 'Plutôt marron.',
    suivi_grossesse: 'Non, je n\'ai pas encore vu de médecin.',
  },
  'enceinte-saigne/praevia': {
    terme: 'De 33 semaines.',
    quantite_sang: 'Beaucoup ! J\'ai rempli deux serviettes en dix minutes, ça coule sur mes jambes.',
    couleur_sang: 'Rouge vif.',
    suivi_grossesse: 'Oui, on m\'a dit que j\'ai un placenta bas, praevia.',
    bebe_bouge: 'Oui, il bouge.',
  },
  'enceinte-saigne/hrp': {
    terme: 'De 35 semaines.',
    quantite_sang: 'Pas énormément, mais j\'ai mal, le ventre est dur comme du bois !',
    couleur_sang: 'Foncé, presque noir.',
    suivi_grossesse: 'Oui, on me surveille pour la tension, une prééclampsie.',
    bebe_bouge: 'Je ne le sens plus bouger depuis tout à l\'heure…',
  },
  'enceinte-saigne/minime': {
    terme: 'De trois mois et demi, 14 semaines.',
    quantite_sang: 'Quelques gouttes sur le papier toilette, c\'est tout.',
    couleur_sang: 'Rose, un peu rouge.',
    suivi_grossesse: 'Oui, tout allait bien à l\'échographie.',
    bebe_bouge: 'C\'est encore trop tôt, je crois.',
  },

  // ---- Convulsion de l'enfant ----
  'enfant-convulse': [
    p('duree_crise', 'Durée de la crise ?', 'Depuis combien de temps convulse-t-elle ? Regardez l\'heure.', 'Deux minutes à peu près, ça vient de s\'arrêter.'),
    p('temperature_enfant', 'Température ?', 'A-t-elle de la fièvre ? Combien ?', 'Oui, 39,6 tout à l\'heure.'),
    p('premiere_crise', 'Première crise ?', 'Est-ce la première fois qu\'elle fait une crise comme ça ?', 'Oui, c\'est la première fois.'),
    p('buccolam', 'Traitement de crise ?', 'A-t-elle un traitement prévu pour les crises, du Buccolam ?', 'Non, elle n\'a rien.'),
    p('taches_peau', 'Taches sur la peau ?', 'Déshabillez-la : voyez-vous des petites taches rouges ou violettes qui ne s\'effacent pas quand on appuie ?', 'Non, je ne vois rien.'),
  ],
  'enfant-convulse/prolongee': { duree_crise: 'Ça dure depuis plus de dix minutes ! Elle ne s\'arrête pas, elle devient bleue !' },
  'enfant-convulse/epilepsie': {
    duree_crise: 'Quatre minutes, c\'est fini, elle se réveille doucement.',
    temperature_enfant: 'Non, pas de fièvre.',
    premiere_crise: 'Non, elle est épileptique, c\'est sa crise habituelle.',
    buccolam: 'Oui, je lui ai donné le Buccolam dans la joue, comme le neurologue a dit.',
  },
  'enfant-convulse/meningite': {
    duree_crise: 'Trois minutes, c\'est arrêté, mais elle reste toute molle, elle dort.',
    temperature_enfant: '40, et elle hurle quand on lui bouge la tête.',
    taches_peau: 'Attendez… oui, elle a deux ou trois petites taches violettes sur les jambes.',
  },
  'enfant-convulse/intoxication': {
    temperature_enfant: 'Non, elle n\'a pas de fièvre.',
    duree_crise: 'Une minute, c\'est arrêté, mais elle dort et elle a les pupilles toutes petites.',
    buccolam: 'Non… mais la boîte de Tramadol de ma mère est ouverte par terre !',
  },

  // ---- Ventre ----
  'mal-au-ventre': [
    p('ou_ventre', 'Où exactement ?', 'Montrez-moi où vous avez mal : en haut, en bas, à droite, à gauche, partout ?', 'En bas à droite.'),
    p('selles_gaz', 'Selles, gaz ?', 'Allez-vous à la selle ? Avez-vous des gaz ? De quelle couleur sont les selles ?', 'Normal, hier matin.'),
    p('vomi_quoi', 'Vomissements ?', 'Avez-vous vomi ? Combien de fois, et de quelle couleur ?', 'Une fois, de la nourriture.'),
    p('dernier_repas_ventre', 'Dernier repas ?', 'Quand avez-vous mangé et bu pour la dernière fois ?', 'Hier soir, je n\'ai rien pu avaler ce matin.'),
  ],
  'mal-au-ventre/colique-nephretique': {
    ou_ventre: 'Dans le dos à gauche, et ça descend vers le bas du ventre, jusqu\'aux parties.',
    vomi_quoi: 'J\'ai vomi deux fois de douleur.',
  },
  'mal-au-ventre/hemorragie-digestive': {
    ou_ventre: 'En haut, au creux de l\'estomac.',
    selles_gaz: 'Les selles sont toutes noires, comme du goudron.',
    vomi_quoi: 'J\'ai vomi du sang, rouge, plein la cuvette !',
  },
  'mal-au-ventre/occlusion': {
    ou_ventre: 'Partout, le ventre est gonflé comme un ballon.',
    selles_gaz: 'Rien depuis hier, ni selles ni gaz.',
    vomi_quoi: 'Je vomis tout, ça devient vert, ça sent mauvais.',
  },
  'mal-au-ventre/gastro': {
    ou_ventre: 'Partout, des crampes.',
    selles_gaz: 'La diarrhée, liquide, sept ou huit fois depuis hier.',
    vomi_quoi: 'Trois fois depuis hier soir.',
    dernier_repas_ventre: 'J\'arrive à boire un peu d\'eau, par petites gorgées.',
  },

  // ---- Fièvre de l'adulte ----
  'fievre-adulte': [
    p('temperature_adulte', 'Température ?', 'Combien de fièvre exactement, et depuis quand ?', '39, depuis hier.'),
    p('taches_adulte', 'Taches sur la peau ?', 'Regardez sa peau, surtout les jambes : des taches rouges ou violettes qui ne s\'effacent pas quand on appuie ?', 'Non, rien.'),
    p('marbrures', 'Genoux marbrés ?', 'Ses genoux sont-ils marbrés, violacés ? Ses mains sont-elles froides ?', 'Non.'),
    p('voyage_recent', 'Voyage récent ?', 'Est-il revenu d\'un voyage à l\'étranger ces derniers mois ?', 'Non, on n\'a pas bougé.'),
    p('urine', 'Urines ?', 'Urine-t-il normalement ? Ça brûle quand il urine ?', 'Oui, normalement.'),
  ],
  'fievre-adulte/purpura': {
    temperature_adulte: '40, depuis cet après-midi, d\'un coup.',
    taches_adulte: 'Oui ! Des taches violettes sur les jambes, il y en a de plus en plus, elles ne partent pas quand j\'appuie !',
    marbrures: 'Oui, les genoux sont tout violets et ses mains sont glacées.',
  },
  'fievre-adulte/pyelonephrite': {
    temperature_adulte: '39,5 depuis ce matin, avec des frissons.',
    urine: 'Ça brûle quand il urine, et il a mal dans le dos à droite.',
  },
  'fievre-adulte/covid': { temperature_adulte: '38,5, depuis une semaine. C\'est surtout qu\'il respire de plus en plus mal.' },
  'fievre-adulte/paludisme': {
    temperature_adulte: '39,8, avec de gros frissons, depuis deux jours.',
    voyage_recent: 'Oui, il est rentré de Côte d\'Ivoire il y a dix jours. Il n\'a pas pris de traitement contre le palu.',
  },

  // ---- Couteau ----
  'arme-blanche': [
    p('agresseur_parti', 'Agresseur parti ?', 'La personne qui a frappé est-elle encore là ? Êtes-vous en sécurité ?', 'Il est parti en courant.'),
    p('nb_coups', 'Combien de coups ?', 'Combien de coups de couteau ? Regardez aussi dans le dos.', 'Un seul, je crois.'),
    p('couteau', 'Le couteau ?', 'Le couteau est-il encore planté ? Ne le retirez pas.', 'Non, il est reparti avec.'),
    p('compression', 'Vous comprimez ?', 'Appuyez fort sur la plaie avec un linge propre. Vous y arrivez ?', 'Oui, j\'appuie avec mon tee-shirt.'),
  ],
  'arme-blanche/cuisine': {
    agresseur_parti: 'Il n\'y a pas d\'agresseur, je me suis coupé tout seul en coupant le pain.',
    nb_coups: 'Une seule coupure, dans la paume.',
    couteau: 'Non, le couteau est sur la planche.',
    compression: 'Oui, j\'appuie avec un torchon, ça saigne moins.',
  },
  'arme-blanche/auto': {
    agresseur_parti: 'Il n\'y a personne d\'autre, c\'est elle qui s\'est fait ça.',
    nb_coups: 'Les deux poignets, plusieurs coupures.',
    couteau: 'C\'était un cutter, je l\'ai pris et je l\'ai caché.',
    compression: 'Oui, j\'appuie avec des serviettes sur les deux poignets.',
  },
  'arme-blanche/cuisse': { compression: 'J\'appuie de toutes mes forces mais ça gicle encore entre mes doigts !' },

  // ---- Chute de la personne âgée ----
  'chute-personne-agee': [
    p('temps_sol', 'Temps au sol ?', 'Depuis combien de temps est-elle par terre ?', 'Une vingtaine de minutes.'),
    p('comment_chute', 'Comment est-elle tombée ?', 'Comment est-elle tombée : elle a glissé, trébuché, ou elle a fait un malaise avant ?', 'Elle a glissé sur le tapis.'),
    p('jambe_tournee', 'Jambe raccourcie, tournée ?', 'Une jambe est-elle plus courte, ou le pied tourné vers l\'extérieur ?', 'Non, les deux jambes sont pareilles.'),
    p('teleassistance', 'Téléassistance ?', 'Vit-elle seule ? A-t-elle une téléassistance ?', 'Elle vit seule, avec le bracelet de téléassistance.'),
  ],
  'chute-personne-agee/col-femur': {
    jambe_tournee: 'Oui, la jambe droite est plus courte et le pied part vers l\'extérieur.',
    comment_chute: 'Elle a trébuché sur le seuil de la cuisine.',
  },
  'chute-personne-agee/tc-anticoag': {
    comment_chute: 'Elle a glissé dans la salle de bain et elle s\'est cogné le front contre le lavabo.',
    temps_sol: 'Je ne sais pas, une heure peut-être, elle ne se souvient pas.',
  },
  'chute-personne-agee/nuit-au-sol': {
    temps_sol: 'Toute la nuit ! Elle était déjà par terre hier soir, je pense. Elle est glacée.',
    comment_chute: 'Elle ne sait plus, elle s\'est levée pour aller aux toilettes.',
  },
  'chute-personne-agee/malaise-chute': {
    comment_chute: 'Elle a dit que tout s\'est mis à tourner, et elle est tombée d\'un coup, sans se rattraper.',
    temps_sol: 'Quelques minutes, je l\'ai entendue tomber.',
  },
};
