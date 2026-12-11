// Cas pièges : la plainte paraît banale (gastro, migraine, lumbago, ivresse…)
// mais cache une urgence vitale. Le danger ne se révèle qu'aux bonnes
// questions. Ces cas se rejouent depuis le menu « Cas pièges » pour
// s'entraîner, et peuvent aussi tomber au hasard.
//
// `piege` (par variante) : ce qui est caché, les questions clés et la leçon,
// affichés au débriefing.
const { scenario, variante: v } = require('../fabrique');

const piege = (variantes, infos) => variantes.map((x) => Object.assign(x, { piege: infos[x.id] }));

const homme = scenario({
  id: 'piege-homme',
  titre: 'Cas piège : « ce n\'est sûrement rien »',
  pitch: "Bonjour… mon mari ne se sent pas très bien, je ne sais pas si c'est grave, je préfère appeler.",
  appelant: { nom: 'Rouvière, Martine Rouvière.', qualite: 'Je suis sa femme.', aupres: true },
  patient: { sexe: 'H', age: 'Il a 58 ans.', nom: 'Gérard Rouvière.' },
  lieu: { type: 'domicile' },
  reponses: {
    tabac: 'Oui, un paquet par jour depuis toujours.',
    allergies: 'Non, pas d\'allergie.',
  },
  contreAppel: 'Allô ? Oui… il n\'est toujours pas bien, je trouve.',
  variantes: piege([
    v('gastro-idm', 'Fausse gastro : infarctus', 'CARD01', 'P1', {
      pitch: "Mon mari a une gastro, il vomit depuis une heure et il est tout pâle. C'est pour savoir quoi lui donner.",
      bilan: "Homme de 58 ans, tabagique, diabétique. Douleur épigastrique constrictive depuis 1 h, irradiant à la mâchoire, sueurs, nausées et vomissements. Pas de diarrhée. Suspicion de SCA inférieur : SMUR, ECG, USIC.",
      flash: 'Épigastralgie avec sueurs et irradiation mâchoire chez un diabétique fumeur : suspicion SCA. Demande SMUR.',
      r: {
        quoi: "Il vomit, il est pâle, il dit qu'il a mal à l'estomac.",
        douleur: "Oui, il a mal en haut du ventre, juste sous la poitrine, il dit que ça serre.",
        douleur_ou: "En haut du ventre, au creux de l'estomac.", douleur_type: 'Il dit que ça serre, comme un étau.',
        irradiation: 'Il dit que ça lui remonte dans la mâchoire.', intensite: 'Il dit 7 sur 10, et il ne se plaint jamais.',
        sueurs: 'Oui, il est trempé de sueur, alors qu\'il ne fait pas chaud.', couleur: 'Tout gris, je ne l\'ai jamais vu comme ça.',
        selles: 'Non, pas de diarrhée du tout.', vomissements: 'Oui, deux fois.',
        depuis: 'Depuis une heure à peu près.', debut: "D'un coup, en regardant la télé.",
        diabete: 'Oui, il est diabétique, sous comprimés.', antecedents: 'Du diabète et du cholestérol.',
        cardiaque: 'Non, rien au cœur, enfin on ne lui a jamais rien trouvé.', traitement: 'Metformine et un médicament pour le cholestérol.',
        fievre: 'Non, il n\'a pas de fièvre.', respire_normal: 'Il souffle un peu, il dit qu\'il manque d\'air.',
      },
    }),
    v('lumbago-aorte', 'Faux lumbago : dissection / anévrisme', 'CARD07', 'P0', {
      pitch: "Mon mari s'est bloqué le dos, il a un lumbago je pense. Il a très mal, vous pouvez envoyer un médecin ?",
      bilan: "Homme de 58 ans, hypertendu mal équilibré. Douleur lombaire et abdominale brutale, déchirante, migrante, avec malaise, pâleur, sueurs. Suspicion de dissection aortique ou de fissuration d'anévrisme : SMUR, chirurgie vasculaire.",
      flash: 'Douleur dorsale brutale déchirante avec malaise et pâleur chez un hypertendu : suspicion de dissection aortique. Demande SMUR.',
      r: {
        quoi: "Il s'est plié en deux d'un coup, il a mal dans le dos.",
        debut: "D'un coup, d'une seconde à l'autre, il a crié.", activite: 'Rien, il était assis, il ne portait rien.',
        douleur: 'Oui, très fort, dans le dos et maintenant dans le ventre.', douleur_ou: 'Dans le dos, en bas, et ça descend dans le ventre.',
        douleur_type: "Il dit que ça déchire, que ça arrache.", intensite: 'Il dit 10 sur 10, il hurle.',
        irradiation: 'Ça a bougé, d\'abord entre les épaules, puis en bas du dos.',
        sueurs: 'Oui, il est trempé.', couleur: 'Très pâle, blanc.', pc: "Il a failli tomber dans les pommes en se levant.",
        antecedents: "De la tension, il ne prend pas toujours ses médicaments. Le médecin lui a dit qu'il avait une artère un peu grosse dans le ventre.",
        traitement: 'Un médicament pour la tension, mais il l\'oublie souvent.', jambes: 'Il dit que sa jambe gauche est froide et engourdie.',
      },
    }),
    v('ivresse-hypo', 'Fausse ivresse : hypoglycémie', 'META01', 'P1', {
      pitch: "Mon mari est rentré, il est saoul, il dit n'importe quoi et il tient à peine debout. Je ne sais pas quoi faire de lui.",
      bilan: "Homme de 58 ans, diabétique sous insuline, n'a pas mangé à midi. Confusion, sueurs, propos incohérents, sans alcoolisation. Hypoglycémie probable : resucrage si possible, glycémie capillaire, renfort selon l'évolution.",
      r: {
        quoi: 'Il bafouille, il est bizarre, il transpire.',
        alcool: "Non… c'est ça qui est bizarre, il ne boit jamais. Il ne sent pas l'alcool.",
        diabete: "Oui ! Il est diabétique, il fait de l'insuline. Et il n'a pas mangé à midi, il avait trop de travail.",
        glycemie_mesuree: "Je peux la faire, il a son appareil… attendez… ça marque 0,38.",
        sueurs: 'Oui, il est trempé, il a le front tout mouillé.', oriente: 'Non, il ne sait plus quel jour on est.',
        parole: 'Il parle mais ça ne veut rien dire.', conscient: 'Il est réveillé mais complètement à côté.',
        antecedents: 'Du diabète, depuis quinze ans.', traitement: "De l'insuline, matin et soir.",
        depuis: 'Depuis qu\'il est rentré, une demi-heure.',
      },
    }),
    v('fatigue-co', 'Fausse fatigue : intoxication au CO', 'TOX02', 'P1', {
      pitch: "Mon mari est très fatigué, il a mal à la tête et il a vomi. Moi aussi d'ailleurs j'ai mal à la tête, on doit couver quelque chose.",
      bilan: "Couple à domicile, céphalées, nausées, vomissements et asthénie chez les deux occupants, amélioration à l'extérieur, chaudière ancienne, chauffage d'appoint. Suspicion d'intoxication au monoxyde de carbone : évacuation, aérer, SP, oxygène, caisson hyperbare à discuter.",
      prevenir: ['SP'],
      r: {
        quoi: 'Il a mal à la tête, il vomit, il est tout mou. Et moi aussi j\'ai mal à la tête.',
        entourage: "Oui, moi. Et j'ai mal à la tête aussi, et notre chat est tout bizarre.",
        nb_victimes: 'Nous deux… et peut-être les voisins du dessus, ils se plaignaient aussi.',
        odeur: "Non, aucune odeur. Juste la chaudière qui fait un drôle de bruit depuis qu'il fait froid.",
        depuis: "Depuis ce matin, et ça empire. Quand on est sortis faire les courses, ça allait mieux.",
        evolution: 'Ça empire depuis qu\'on est rentrés.', oriente: 'Il est un peu ralenti, il cherche ses mots.',
        fievre: 'Non, pas de fièvre.', danger: 'Je ne sais pas… la chaudière est vieille et on a mis un chauffage d\'appoint.',
      },
    }),
    v('chute-avc', 'Fausse chute banale : AVC', 'NEUR01', 'P1', {
      pitch: "Mon mari est tombé en se levant de table, il a dû glisser. Il est un peu sonné, je n'arrive pas à le relever.",
      bilan: "Homme de 58 ans, chute de sa hauteur sur déficit brutal : hémiplégie droite, aphasie, déviation de la bouche depuis 25 min. Pas de traumatisme grave. Alerte thrombolyse : UNV, heure de début 25 min.",
      flash: 'Chute sur déficit brutal hémicorps droit avec aphasie depuis 25 min : alerte AVC. Demande SMUR.',
      r: {
        quoi: 'Il est tombé en se levant, il est par terre, il n\'arrive pas à se relever.',
        chute: "Il s'est levé de table et il s'est effondré sur le côté droit.", tete: 'Non, il ne s\'est pas cogné, je crois.',
        se_lever: "Non, sa jambe droite ne le tient pas du tout.", bouge: "Son bras droit et sa jambe droite ne bougent plus !",
        parole: "Il parle bizarrement, ça ne veut rien dire, il mélange les mots.", visage: 'Oui, sa bouche tombe d\'un côté.',
        sourire: 'Non, ça part de travers, le côté droit ne bouge pas.', bras_leves: 'Le bras droit retombe tout de suite.',
        phrase_test: "Il n'arrive pas à répéter, il dit des mots qui n'existent pas.", heure_debut: 'Il y a vingt-cinq minutes, à la fin du repas.',
        vu_normal: 'Il y a vingt-cinq minutes, il allait très bien, on mangeait.',
        antecedents: 'De la tension et de l\'arythmie, il a un médicament pour le cœur.', anticoagulants: "Non, il avait arrêté son traitement pour le sang il y a un mois.",
      },
    }),
  ], {
    'gastro-idm': { cache: 'Infarctus du myocarde (forme digestive)', cles: ['douleur', 'sueurs', 'irradiation', 'diabete'], lecon: 'Chez le diabétique, un infarctus peut se présenter comme une « gastro » : douleur épigastrique, sueurs et absence de diarrhée doivent alerter.' },
    'lumbago-aorte': { cache: 'Dissection aortique / anévrisme fissuré', cles: ['debut', 'douleur_type', 'antecedents', 'pc'], lecon: 'Un « lumbago » brutal, déchirant, sans effort, avec malaise et pâleur chez un hypertendu est une urgence vasculaire jusqu\'à preuve du contraire.' },
    'ivresse-hypo': { cache: 'Hypoglycémie sévère', cles: ['alcool', 'diabete', 'glycemie_mesuree'], lecon: 'Devant un « ivre », demander toujours s\'il a bu et s\'il est diabétique : l\'hypoglycémie imite l\'ivresse.' },
    'fatigue-co': { cache: 'Intoxication au monoxyde de carbone', cles: ['entourage', 'nb_victimes', 'depuis', 'danger'], lecon: 'Plusieurs personnes malades sous le même toit, mieux dehors, chauffage : penser CO, faire évacuer et engager les SP.' },
    'chute-avc': { cache: 'AVC (la chute est la conséquence)', cles: ['bouge', 'parole', 'visage', 'heure_debut'], lecon: 'Une chute « banale » peut être due à un déficit : faire le test sourire / bras / parole et noter l\'heure de début.' },
  }),
});

const femme = scenario({
  id: 'piege-femme',
  titre: 'Cas piège : « elle exagère un peu »',
  pitch: "Allô… c'est pour ma compagne, elle n'est pas bien, mais bon, elle s'écoute un peu, vous savez.",
  appelant: { nom: 'Fabre, Julien Fabre.', qualite: 'Je suis son compagnon.', aupres: true },
  patient: { sexe: 'F', age: 'Elle a 34 ans.', nom: 'Sophie Marty.' },
  lieu: { type: 'appartement', etage: 'Au troisième étage, porte gauche, le code c\'est 1975.' },
  reponses: {
    tabac: 'Oui, elle fume, une dizaine par jour.',
    allergies: 'Non.',
  },
  contreAppel: 'Allô ? Oui, c\'est toujours pareil, voire pire.',
  variantes: piege([
    v('migraine-meningite', 'Fausse migraine : méningite', 'META03', 'P0', {
      pitch: "Ma compagne a une grosse migraine, elle est couchée dans le noir, elle ne supporte pas la lumière. Elle voudrait un médicament plus fort.",
      bilan: "Femme de 34 ans, céphalées intenses fébriles (39,6 °C), raideur de nuque, photophobie, vomissements, quelques taches violacées qui ne s'effacent pas. Suspicion de méningite / purpura fulminans : SMUR, antibiothérapie précoce.",
      flash: 'Céphalées fébriles avec raideur de nuque et taches purpuriques : suspicion de purpura fulminans. Demande SMUR.',
      r: {
        quoi: 'Elle a très mal à la tête, elle ne supporte pas la lumière, elle a vomi.',
        fievre: 'Oui, elle est brûlante… je viens de prendre : 39,6.', temperature: '39,6.',
        nuque: "Elle dit qu'elle a mal à la nuque, elle ne peut pas baisser la tête.",
        taches: "Attendez… oui, il y a des petites taches violettes sur les jambes. Elles ne partent pas quand j'appuie.",
        deja_arrive: "Elle a des migraines d'habitude, mais jamais avec de la fièvre, et pas aussi fort.",
        vomissements: 'Oui, plusieurs fois.', oriente: 'Elle est un peu dans le coltard, elle répond lentement.',
        depuis: "Depuis hier soir, et ça empire d'heure en heure.",
      },
    }),
    v('angoisse-embolie', 'Fausse crise d\'angoisse : embolie pulmonaire', 'RESP01', 'P1', {
      pitch: "Elle fait une crise d'angoisse, elle respire très vite. Ça lui arrive quand elle stresse, mais là ça ne passe pas.",
      bilan: "Femme de 34 ans, fumeuse sous contraception orale, retour de voyage en avion de 11 h il y a 3 jours, mollet gauche douloureux et gonflé. Dyspnée brutale, douleur thoracique à l'inspiration, tachycardie. Suspicion d'embolie pulmonaire : SMUR.",
      flash: 'Dyspnée brutale + douleur thoracique inspiratoire chez une fumeuse sous pilule, voyage long-courrier et mollet gonflé : suspicion EP. Demande SMUR.',
      r: {
        quoi: 'Elle respire vite, elle dit qu\'elle étouffe.',
        respiration_douleur: 'Oui, elle a mal sur le côté quand elle inspire.', douleur: 'Oui, sur le côté droit de la poitrine.',
        douleur_ou: 'Sur le côté droit de la poitrine.', jambes: "Oui, son mollet gauche est gonflé et dur depuis deux jours, elle pensait à une crampe.",
        voyage: "On est rentrés de La Réunion il y a trois jours, onze heures d'avion.", traitement: 'La pilule.',
        palpitations: 'Elle dit que son cœur bat très vite.', phrases: 'Elle parle par petits bouts de phrase.',
        deja_arrive: 'Elle a déjà fait des crises d\'angoisse, mais elle dit que là ce n\'est pas pareil.', toux: 'Elle a craché un peu de sang tout à l\'heure.',
        debut: "D'un coup, en se levant du canapé.",
      },
    }),
    v('regles-geu', 'Fausses douleurs de règles : grossesse extra-utérine', 'OBS04', 'P1', {
      pitch: "Elle a mal au ventre, sûrement ses règles, mais elle a fait un malaise dans la salle de bain. Je préfère demander.",
      bilan: "Femme de 34 ans, retard de règles de 3 semaines, douleur pelvienne latéralisée brutale, saignement minime, malaise avec PC brève, pâleur, tachycardie. Suspicion de GEU rompue avec hémorragie interne : SMUR, gynécologie.",
      flash: 'Douleur pelvienne brutale avec malaise et retard de règles : suspicion de GEU rompue. Demande SMUR.',
      r: {
        quoi: 'Elle a mal au ventre et elle est tombée dans les pommes dans la salle de bain.',
        enceinte: "Je ne sais pas… elle a du retard dans ses règles, trois semaines je crois. Elle n'a pas fait de test.",
        douleur_ou: 'En bas du ventre, à droite, et ça lui fait mal à l\'épaule aussi.', douleur: 'Oui, très fort, en bas à droite.',
        intensite: 'Elle dit 9 sur 10.', pc: "Oui, elle s'est évanouie quelques secondes dans la salle de bain.",
        couleur: 'Toute blanche, les lèvres aussi.', saigne_abondamment: 'Non, elle saigne un tout petit peu, presque rien.',
        debut: "D'un coup, ce matin.", se_lever: 'Dès qu\'elle se lève, elle voit tout noir.',
      },
    }),
    v('indigestion-idm', 'Fausse indigestion : infarctus chez la femme', 'CARD01', 'P1', {
      pitch: "Elle a une indigestion, elle a la nausée et mal entre les omoplates. Elle a sûrement trop mangé ce midi.",
      bilan: "Femme de 34 ans, fumeuse sous pilule, ATCD familial (père IDM à 45 ans). Douleur interscapulaire et épigastrique avec nausées, sueurs, essoufflement, fatigue intense depuis 1 h. Présentation atypique de SCA chez la femme : SMUR, ECG.",
      flash: 'Douleur interscapulaire avec sueurs et dyspnée chez une fumeuse sous pilule : suspicion de SCA. Demande SMUR.',
      r: {
        quoi: 'Elle a mal dans le dos entre les omoplates et elle a la nausée.',
        douleur_ou: 'Entre les omoplates, et un peu au creux de l\'estomac.', douleur_type: 'Elle dit que ça pèse, comme un poids.',
        irradiation: 'Dans le bras gauche, elle dit qu\'il est lourd.', sueurs: 'Oui, elle a des sueurs froides.',
        respire_normal: 'Elle est essoufflée, alors qu\'elle est assise.', antecedents: "Rien. Mais son père a fait un infarctus à 45 ans.",
        traitement: 'La pilule.', douleur: 'Oui, dans le dos et à l\'estomac.', depuis: 'Depuis une heure.',
        intensite: 'Elle dit 6 sur 10, mais elle est très fatiguée d\'un coup.',
      },
    }),
    v('vertiges-avc', 'Faux vertiges : AVC du tronc cérébral', 'NEUR01', 'P1', {
      pitch: "Elle a des vertiges, tout tourne, elle vomit. Sa mère a ça aussi, des cristaux dans l'oreille.",
      bilan: "Femme de 34 ans, vertige brutal avec vision double, troubles de la marche, troubles de la parole, céphalée cervicale après un mouvement de cou (séance d'ostéopathie). Suspicion de dissection vertébrale / AVC vertébro-basilaire : alerte thrombolyse, UNV.",
      flash: 'Vertige brutal avec diplopie et ataxie : suspicion d\'AVC de la circulation postérieure. Demande SMUR.',
      r: {
        quoi: 'Tout tourne, elle vomit, elle ne tient pas debout.',
        yeux: 'Elle voit double, elle dit qu\'il y a deux de moi.', parole: 'Elle parle un peu bizarre, comme si elle avait bu.',
        se_lever: "Non, elle part sur le côté, elle ne peut pas marcher du tout.", debut: "D'un coup, il y a quarante minutes.",
        heure_debut: 'Il y a quarante minutes.', vu_normal: 'Il y a quarante minutes, elle rentrait de chez l\'ostéopathe.',
        nuque: "Elle a mal derrière la nuque, d'un côté, depuis la séance d'ostéo.", deja_arrive: 'Non, jamais.',
        bouge: 'Elle bouge tout, mais elle est maladroite de la main droite.',
      },
    }),
  ], {
    'migraine-meningite': { cache: 'Méningite / purpura fulminans', cles: ['fievre', 'nuque', 'taches', 'deja_arrive'], lecon: 'Une « migraine » avec fièvre, raideur de nuque ou taches qui ne s\'effacent pas est un purpura fulminans jusqu\'à preuve du contraire : P0.' },
    'angoisse-embolie': { cache: 'Embolie pulmonaire', cles: ['jambes', 'voyage', 'traitement', 'respiration_douleur'], lecon: 'Ne jamais conclure à l\'angoisse sans chercher les facteurs de risque d\'embolie : pilule, tabac, voyage, mollet.' },
    'regles-geu': { cache: 'Grossesse extra-utérine rompue', cles: ['enceinte', 'pc', 'douleur_ou', 'couleur'], lecon: 'Toute femme en âge de procréer avec douleur abdominale et malaise : demander la date des dernières règles.' },
    'indigestion-idm': { cache: 'Infarctus du myocarde (présentation féminine)', cles: ['sueurs', 'irradiation', 'antecedents', 'respire_normal'], lecon: 'Chez la femme, l\'infarctus est souvent atypique : dos, estomac, nausées, essoufflement, fatigue.' },
    'vertiges-avc': { cache: 'AVC vertébro-basilaire', cles: ['yeux', 'se_lever', 'parole', 'debut'], lecon: 'Un vertige brutal avec vision double, troubles de la marche ou de la parole n\'est pas « l\'oreille » : c\'est un AVC.' },
  }),
});

// Marque les deux scénarios comme « pièges » (menu d'entraînement).
for (const s of [homme, femme]) s.piege = true;

module.exports = [homme, femme];
