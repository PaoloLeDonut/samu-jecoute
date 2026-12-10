// Scénarios d'appels. Pour l'instant un seul, toujours le même.
// Chaque scénario donne la première phrase de l'appelant et ses réponses
// aux questions de l'ARM (clé = id de question dans catalog.js).

const SCENARIOS = [
  {
    id: 'chute-rue',
    pitch: 'Une personne vient de tomber dans la rue !',
    reponses: {
      // Essentielles
      conscient: 'Il ouvre un peu les yeux, mais il me répond pas vraiment…',
      respire: 'Oui, il respire.',
      saigne_abondamment: 'Non, pas abondamment. Juste un peu à la tête.',
      // Conscience
      yeux: 'Oui, quand je lui parle fort.',
      parole: 'Il marmonne, je comprends pas ce qu\'il dit.',
      bouge: 'Il bouge le bras gauche… le droit, il le bouge pas trop.',
      pc: 'Oui, quand il est tombé il bougeait plus du tout, quelques secondes.',
      convulsions: 'Non, je crois pas.',
      // Respiration
      respire_normal: 'Normalement je crois, un peu fort peut-être.',
      bruit: 'Il ronfle un peu.',
      couleur: 'Il est un peu pâle.',
      // Saignement
      ou_saigne: 'À la tête, sur le côté, là où il s\'est cogné.',
      quantite: 'Non, ça coule pas, c\'est une petite plaie.',
      compression: 'D\'accord… la boulangère m\'a donné un torchon, j\'appuie.',
      // Mécanisme
      quoi: 'Il marchait devant moi et il est tombé d\'un coup, sans trébucher.',
      hauteur: 'De sa hauteur, il était debout.',
      tete: 'Oui, sur le trottoir.',
      avant: 'Je sais pas, il était tout seul.',
      depuis: 'Ça fait deux, trois minutes.',
      // Douleur
      douleur: 'Je sais pas, il arrive pas à parler.',
      thorax: 'Il se tient pas la poitrine, non.',
      deformation: 'Non, rien de bizarre.',
      // Antécédents
      antecedents: 'Je ne sais pas, je ne le connais pas.',
      traitement: 'Aucune idée.',
      diabete: 'Je sais pas.',
      alcool: 'Ça sent pas l\'alcool, non.',
      // Localisation
      adresse: 'Au 12 rue Victor Hugo, devant la boulangerie.',
      commune: 'À Saint-Martin.',
      acces: 'C\'est en face de la pharmacie, la boulangerie « Le Fournil ».',
      // Identité
      nom_appelant: 'Martin. Sophie Martin.',
      rappel: 'Sur ce numéro, c\'est mon portable.',
      qualite: 'Non, je passais juste dans la rue.',
      nom_patient: 'Attendez… la boulangère dit que c\'est Monsieur Bernard, il vient tous les matins.',
      age: 'Je dirais 60, 65 ans.',
      // Contexte
      entourage: 'Oui, la boulangère est sortie avec moi.',
      danger: 'Non, il est sur le trottoir, ça va.',
      autres_secours: 'Non, juste vous.',
    },
    reponseParDefaut: 'Je ne sais pas…',
  },
];

function choisirScenario(random = Math.random) {
  return SCENARIOS[Math.floor(random() * SCENARIOS.length)];
}

function trouverScenario(id) {
  return SCENARIOS.find((s) => s.id === id);
}

module.exports = { SCENARIOS, choisirScenario, trouverScenario };
