// Reconnaissance des questions dictées au micro : phrases attendues par la
// reconnaissance vocale de Windows (grammaire), et rapprochement d'une phrase
// entendue avec une question du catalogue.
// Utilisé par le processus principal et par la fenêtre (chargé comme script simple).

(function (global) {
  // Façons de dire les questions à l'oral, en plus de leur texte écrit.
  const FORMULATIONS = {
    adresse: ['quelle est l\'adresse', 'c\'est quoi l\'adresse', 'vous êtes où', 'vous êtes où exactement', 'vous habitez où', 'c\'est où', 'où est-ce que vous êtes', 'donnez-moi l\'adresse', 'l\'adresse exacte', 'quelle adresse'],
    commune: ['quelle ville', 'dans quelle ville', 'c\'est quelle commune', 'quelle commune', 'quel village', 'vous êtes dans quelle ville'],
    conscient: ['il est conscient', 'elle est consciente', 'il vous répond', 'elle vous répond', 'il est réveillé', 'elle est réveillée', 'il réagit', 'elle réagit', 'il vous parle', 'elle vous parle', 'la personne est consciente', 'il est inconscient', 'elle est inconsciente'],
    respire: ['il respire', 'elle respire', 'est-ce qu\'il respire', 'il respire toujours', 'elle respire toujours', 'la personne respire', 'il respire encore', 'elle respire encore', 'vous respirez'],
    saigne_abondamment: ['il saigne beaucoup', 'elle saigne beaucoup', 'ça saigne beaucoup', 'il y a beaucoup de sang', 'il saigne', 'elle saigne'],
    sexe: ['c\'est un homme ou une femme', 'homme ou femme', 'c\'est une femme', 'c\'est un homme'],
    age: ['il a quel âge', 'elle a quel âge', 'quel âge', 'quel âge il a', 'quel âge elle a', 'son âge', 'vous avez quel âge', 'il a quel âge environ'],
    quoi: ['qu\'est-ce qui se passe', 'qu\'est-ce qui s\'est passé', 'que se passe-t-il', 'qu\'est-ce qu\'il y a', 'racontez-moi', 'expliquez-moi ce qui se passe', 'pourquoi vous appelez', 'que s\'est-il passé', 'quel est le problème', 'c\'est pour quoi'],
    depuis: ['depuis quand', 'ça dure depuis quand', 'depuis combien de temps', 'ça a commencé quand', 'c\'est arrivé quand', 'il y a combien de temps'],
    debut: ['c\'est arrivé d\'un coup', 'c\'est venu brutalement', 'c\'est venu d\'un coup', 'ça a commencé brutalement'],
    activite: ['qu\'est-ce qu\'il faisait', 'qu\'est-ce qu\'elle faisait', 'il faisait quoi', 'elle faisait quoi'],
    deja_arrive: ['il a déjà eu ça', 'elle a déjà eu ça', 'c\'est déjà arrivé', 'ça lui est déjà arrivé', 'c\'est la première fois'],
    evolution: ['ça s\'aggrave', 'ça s\'améliore', 'c\'est pire', 'ça va mieux', 'ça empire'],
    yeux: ['il ouvre les yeux', 'elle ouvre les yeux', 'il a les yeux ouverts', 'elle a les yeux ouverts'],
    parole: ['il parle normalement', 'elle parle normalement', 'il arrive à parler', 'elle arrive à parler', 'il parle bien'],
    oriente: ['il sait où il est', 'elle sait où elle est', 'il est désorienté', 'elle est désorientée', 'il est confus', 'elle est confuse'],
    bouge: ['il bouge les bras et les jambes', 'elle bouge les bras et les jambes', 'il bouge ses membres', 'il est paralysé', 'elle est paralysée', 'il peut bouger', 'elle peut bouger'],
    visage: ['la bouche est tordue', 'le visage est déformé', 'la bouche de travers', 'le visage paralysé'],
    pc: ['il a perdu connaissance', 'elle a perdu connaissance', 'il s\'est évanoui', 'elle s\'est évanouie', 'il a fait un malaise', 'perte de connaissance'],
    convulsions: ['il a convulsé', 'elle a convulsé', 'il a fait une crise', 'elle a fait une crise', 'il tremblait', 'des convulsions'],
    respire_normal: ['il respire normalement', 'elle respire normalement', 'il a du mal à respirer', 'elle a du mal à respirer', 'il est essoufflé', 'elle est essoufflée', 'il respire mal', 'elle respire mal'],
    phrases: ['il arrive à finir ses phrases', 'elle arrive à finir ses phrases', 'il peut parler sans s\'essouffler'],
    bruit: ['ça siffle', 'il siffle en respirant', 'il fait du bruit en respirant', 'elle fait du bruit en respirant'],
    frequence: ['il respire vite', 'elle respire vite', 'il respire très vite'],
    position: ['il est dans quelle position', 'elle est dans quelle position', 'il est allongé', 'elle est allongée', 'il est assis', 'elle est assise'],
    toux: ['il tousse', 'elle tousse'],
    levres_bleues: ['il a les lèvres bleues', 'elle a les lèvres bleues', 'il est bleu', 'elle est bleue', 'il est cyanosé'],
    couleur: ['il est de quelle couleur', 'elle est de quelle couleur', 'il est pâle', 'elle est pâle', 'il est tout blanc', 'il est gris'],
    sueurs: ['il transpire', 'elle transpire', 'il est en sueur', 'elle est en sueur', 'il a des sueurs'],
    palpitations: ['il a des palpitations', 'elle a des palpitations', 'son cœur bat vite', 'le cœur bat vite'],
    douleur: ['il a mal', 'elle a mal', 'il a mal quelque part', 'elle a mal quelque part', 'il a des douleurs', 'vous avez mal', 'vous avez mal quelque part'],
    douleur_ou: ['il a mal où', 'elle a mal où', 'où est-ce qu\'il a mal', 'où a-t-il mal', 'où a-t-elle mal', 'il a mal à quel endroit', 'vous avez mal où'],
    douleur_type: ['quel genre de douleur', 'ça serre', 'ça brûle', 'quel type de douleur', 'c\'est comment comme douleur'],
    irradiation: ['ça va dans le bras', 'la douleur va dans le bras', 'ça irradie', 'ça descend dans le bras', 'ça va dans la mâchoire'],
    intensite: ['sur dix', 'de zéro à dix', 'il a mal à combien', 'elle a mal à combien', 'la douleur est à combien'],
    ventre: ['il a mal au ventre', 'elle a mal au ventre', 'mal au ventre'],
    chute: ['il est tombé', 'elle est tombée', 'il a chuté', 'elle a chuté', 'il y a eu une chute'],
    hauteur: ['il est tombé de combien', 'elle est tombée de combien', 'de quelle hauteur', 'tombé de haut'],
    tete: ['il s\'est cogné la tête', 'elle s\'est cognée la tête', 'il s\'est tapé la tête', 'choc à la tête', 'il a pris un coup sur la tête'],
    deformation: ['il y a une déformation', 'le membre est déformé', 'la jambe est déformée', 'le bras est déformé', 'il a quelque chose de cassé'],
    se_lever: ['il peut se relever', 'elle peut se relever', 'il peut marcher', 'elle peut marcher', 'il arrive à se lever'],
    nuque: ['il a mal au cou', 'elle a mal au cou', 'il a mal au dos', 'elle a mal au dos', 'mal à la nuque'],
    plaie: ['il y a une plaie', 'il est blessé', 'elle est blessée', 'il y a une blessure', 'c\'est ouvert'],
    ou_saigne: ['ça saigne où', 'il saigne où', 'elle saigne où', 'où est-ce que ça saigne'],
    quantite: ['ça saigne beaucoup', 'ça coule', 'beaucoup de sang'],
    vomit_sang: ['il vomit du sang', 'elle vomit du sang', 'il a vomi du sang'],
    antecedents: ['il a des antécédents', 'elle a des antécédents', 'il a des problèmes de santé', 'elle a des problèmes de santé', 'des antécédents', 'il est malade', 'il a des maladies'],
    cardiaque: ['il est cardiaque', 'elle est cardiaque', 'il a des problèmes cardiaques', 'il a des problèmes de cœur'],
    traitement: ['il a un traitement', 'elle a un traitement', 'il prend des médicaments', 'elle prend des médicaments', 'quel traitement', 'il prend quoi comme médicaments', 'il a pris des médicaments', 'il a des médicaments', 'vous prenez des médicaments'],
    anticoagulants: ['il prend des anticoagulants', 'elle prend des anticoagulants', 'il a un anticoagulant', 'il prend un fluidifiant'],
    diabete: ['il est diabétique', 'elle est diabétique', 'il a du diabète', 'elle a du diabète', 'vous êtes diabétique'],
    allergies: ['il a des allergies', 'elle a des allergies', 'il est allergique', 'elle est allergique', 'vous êtes allergique'],
    operation: ['il a été opéré', 'elle a été opérée', 'il a été hospitalisé', 'elle a été hospitalisée'],
    tabac: ['il fume', 'elle fume', 'vous fumez'],
    alcool: ['il a bu', 'elle a bu', 'il a bu de l\'alcool', 'il a pris quelque chose', 'il a pris de la drogue', 'il a consommé', 'vous avez bu'],
    enceinte: ['elle est enceinte', 'elle pourrait être enceinte', 'vous êtes enceinte'],
    lieu: ['vous êtes dans une maison', 'vous êtes dans la rue', 'c\'est une maison ou un appartement', 'c\'est un appartement', 'quel type de lieu'],
    etage: ['quel étage', 'à quel étage', 'il y a un digicode', 'le code de la porte', 'il y a un ascenseur', 'le digicode'],
    acces: ['un point de repère', 'il y a un repère', 'comment on vous trouve', 'comment on accède'],
    reperes: ['qu\'est-ce que vous voyez', 'vous voyez quoi autour', 'qu\'est-ce qu\'il y a autour de vous'],
    panneau: ['vous voyez un panneau', 'il y a un panneau', 'un nom de rue', 'une plaque de rue'],
    gps: ['regardez votre position', 'regardez sur votre téléphone', 'votre position gps', 'votre localisation'],
    nom_appelant: ['votre nom', 'c\'est quoi votre nom', 'vous vous appelez comment', 'comment vous vous appelez', 'quel est votre nom', 'vous êtes monsieur', 'vous êtes madame'],
    rappel: ['votre numéro', 'votre numéro de téléphone', 'un numéro pour vous rappeler', 'on peut vous rappeler à quel numéro', 'votre numéro de portable'],
    qualite: ['vous êtes qui pour lui', 'vous êtes qui pour elle', 'vous êtes de la famille', 'vous êtes un témoin', 'vous la connaissez', 'vous le connaissez', 'quel est votre lien'],
    nom_patient: ['il s\'appelle comment', 'elle s\'appelle comment', 'son nom', 'comment il s\'appelle', 'comment elle s\'appelle', 'le nom de la personne', 'le nom du patient'],
    naissance: ['sa date de naissance', 'il est né quand', 'elle est née quand', 'votre date de naissance'],
    medecin: ['son médecin traitant', 'qui est son médecin', 'le médecin traitant', 'votre médecin traitant'],
    entourage: ['vous êtes seul', 'vous êtes seule', 'il y a quelqu\'un avec vous', 'quelqu\'un d\'autre avec vous'],
    aupres: ['vous êtes à côté de lui', 'vous êtes à côté d\'elle', 'vous êtes avec lui', 'vous êtes avec elle', 'vous êtes près de lui', 'vous êtes près d\'elle'],
    danger: ['il y a un danger', 'vous êtes en sécurité', 'c\'est dangereux'],
  };

  // Mots de même sens ramenés à une forme commune (après normalisation).
  const SYNONYMES = {
    conscience: 'conscient', consciente: 'conscient', inconscient: 'conscient', inconsciente: 'conscient', reveille: 'conscient', reveillee: 'conscient', reagit: 'conscient', reponds: 'repond', repondre: 'repond',
    respiration: 'respire', respirer: 'respire', respirez: 'respire', respirent: 'respire', souffle: 'respire', essouffle: 'respire', essoufflee: 'respire',
    ans: 'age', vieux: 'age', vieille: 'age',
    sang: 'saigne', saignement: 'saigne', saignez: 'saigne', hemorragie: 'saigne',
    medicament: 'traitement', medicaments: 'traitement', cachets: 'traitement', pilules: 'traitement',
    tombe: 'chute', tombee: 'chute', tomber: 'chute', chute: 'chute', chuter: 'chute',
    cogne: 'tete', cognee: 'tete', tape: 'tete', crane: 'tete',
    evanoui: 'connaissance', evanouie: 'connaissance', evanouissement: 'connaissance',
    ville: 'commune', village: 'commune',
    habitez: 'adresse', rue: 'adresse',
    appelez: 'nom', appelle: 'nom', appellez: 'nom',
    portable: 'numero', telephone: 'numero',
    allergique: 'allergie', allergies: 'allergie',
    diabetique: 'diabete',
    coeur: 'cardiaque',
    ventre: 'ventre', abdomen: 'ventre',
    cou: 'nuque',
    convulse: 'convulsion', convulsions: 'convulsion',
    transpire: 'sueur', sueurs: 'sueur', transpirez: 'sueur',
    fumez: 'fume', fumeur: 'fume', cigarette: 'fume',
    bu: 'alcool', boire: 'alcool', drogue: 'alcool',
    digicode: 'etage', ascenseur: 'etage', code: 'etage',
  };

  const MOTS_VIDES = new Set(('le la les un une des de du d l est ce c qu que qui il elle on vous votre vos t ce cette '
    + 'et ou a au aux en y se s ne n pas plus est-ce est-il quoi comment quel quelle quels quelles '
    + 'je j me m mon ma mes son sa ses lui leur ca cela euh alors bon bien ok d accord tres dites moi madame monsieur '
    + 'avez as ai sont etes suis peut pouvez fait faire est-ce estce quelque chose quelqu aussi encore toujours eu').split(/\s+/));

  const normaliser = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const racine = (m) => (SYNONYMES[m] || m).replace(/(ement|ements|ation|ations|aient|ait|ez|er|ee|es|e|s|x)$/, '').slice(0, 7);
  const mots = (t) => normaliser(t).split(' ').filter((m) => m.length > 1 && !MOTS_VIDES.has(m)).map(racine).filter(Boolean);

  /** Toutes les façons de dire une question (texte, libellé, « vous », oral). */
  function formulations(q, questionsVous = {}) {
    const liste = [q.label, q.texte, questionsVous[q.id], ...(FORMULATIONS[q.id] || [])];
    // Le texte écrit en plusieurs phrases : chaque morceau compte.
    for (const t of [q.texte, questionsVous[q.id]]) {
      for (const morceau of String(t || '').split(/[?.!]/)) liste.push(morceau);
    }
    return liste.filter((x) => x && normaliser(x).length > 2);
  }

  // Réponses de l'ARM à une question de l'appelant (« Vous envoyez quelqu'un ? »).
  const OUI_NON = {
    oui: ['oui', 'oui oui', 'oui bien sûr', 'bien sûr', 'oui tout à fait', 'tout à fait', 'oui c\'est ça', 'oui d\'accord',
      'oui on vous envoie quelqu\'un', 'oui les secours arrivent', 'oui ils arrivent', 'oui on arrive', 'oui je reste avec vous',
      'oui continuez', 'oui c\'est sérieux', 'oui c\'est grave', 'affirmatif'],
    non: ['non', 'non non', 'non pas pour l\'instant', 'pas pour l\'instant', 'non pas encore', 'non vous pouvez arrêter',
      'non ce n\'est pas grave', 'non ça n\'a pas l\'air grave', 'non je dois raccrocher', 'négatif'],
  };

  /** « oui », « non » ou null : la phrase est-elle une simple réponse oui / non ? */
  function ouiNon(phrase) {
    const t = normaliser(phrase).replace(/^(alors|euh|bon|madame|monsieur|ecoutez) /, '');
    for (const [rep, liste] of Object.entries(OUI_NON)) if (liste.some((x) => normaliser(x) === t)) return rep;
    const m = t.split(' ');
    if (m.length <= 6 && (m[0] === 'oui' || m[0] === 'non')) return m[0];
    return null;
  }

  /** Phrases attendues par la grammaire de la reconnaissance vocale (sans ponctuation). */
  function phrasesDictee(questions, questionsVous = {}) {
    const propre = (t) => String(t || '').replace(/[?!.,;:«»"()]/g, ' ').replace(/’/g, '\'').replace(/\s+/g, ' ').trim();
    const ensemble = new Set();
    const ajouter = (t) => {
      const p = propre(t);
      if (p.length > 1 && p.split(' ').length <= 16) ensemble.add(p);
    };
    for (const q of questions) {
      for (const f of formulations(q, questionsVous)) {
        ajouter(f);
        // « Est-ce qu'elle … » se dit aussi « Est-ce qu'il … », et inversement.
        if (/\belle\b|qu'elle/i.test(f)) ajouter(f.replace(/\belle\b/g, 'il').replace(/qu'elle/g, 'qu\'il').replace(/-elle\b/g, '-il'));
        else if (/\bil\b|qu'il/i.test(f)) ajouter(f.replace(/\bil\b/g, 'elle').replace(/qu'il/g, 'qu\'elle').replace(/-il\b/g, '-elle'));
        // Et sans « Est-ce que » devant.
        const sans = f.replace(/^est-ce qu(?:e |')/i, '');
        if (sans !== f) ajouter(sans);
      }
    }
    for (const liste of Object.values(OUI_NON)) liste.forEach(ajouter);
    return [...ensemble];
  }

  /**
   * Question la plus proche de ce qui a été entendu.
   * @param {string|string[]} entendus phrase entendue, ou ses alternatives (la plus probable d'abord)
   * @param {object[]} questions questions possibles ({ id, label, texte })
   * @returns {{ q: object, score: number } | null}
   */
  function questionProche(entendus, questions, questionsVous = {}) {
    const liste = (Array.isArray(entendus) ? entendus : [entendus]).filter(Boolean);
    let meilleure = null;
    liste.forEach((phrase, rang) => {
      const exact = normaliser(phrase);
      const cible = new Set(mots(phrase));
      for (const q of questions) {
        const formes = formulations(q, questionsVous);
        // Phrase reconnue mot pour mot (grammaire) : on la prend.
        if (formes.some((f) => normaliser(f) === exact)) {
          const score = 2 - rang * 0.1;
          if (!meilleure || score > meilleure.score) meilleure = { q, score };
          continue;
        }
        if (!cible.size) continue;
        // Sinon, mots communs avec la formulation la plus proche.
        for (const f of formes) {
          const m = new Set(mots(f));
          if (!m.size) continue;
          let commun = 0;
          for (const x of cible) if (m.has(x)) commun += 1;
          if (!commun) continue;
          const score = (commun / Math.sqrt(cible.size * m.size) + commun * 0.05) * (1 - rang * 0.08);
          if (!meilleure || score > meilleure.score) meilleure = { q, score };
        }
      }
    });
    return meilleure && meilleure.score >= 0.34 ? meilleure : null;
  }

  const exporte = { OUI_NON, ouiNon, FORMULATIONS, SYNONYMES, normaliser, mots, formulations, phrasesDictee, questionProche };
  if (typeof module !== 'undefined' && module.exports) module.exports = exporte;
  else global.RECONNAISSANCE = exporte;
}(typeof window !== 'undefined' ? window : globalThis));
