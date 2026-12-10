// Scénarios d'appels. Pour l'instant un seul, toujours le même.
// Chaque scénario donne la première phrase de l'appelant et ses réponses
// aux questions de l'ARM (clé = id de question dans catalog.js).

const SCENARIOS = [
  {
    id: 'chute-rue',
    pitch: 'Une personne vient de tomber dans la rue !',
    reponses: {
      quoi: 'Un monsieur est tombé d\'un coup sur le trottoir, il ne bouge presque plus !',
      adresse: 'Je suis au 12 rue Victor Hugo, à Saint-Martin, devant la boulangerie.',
      age: 'Je dirais 60, 65 ans.',
      conscience: 'Il ouvre un peu les yeux mais il ne parle pas bien.',
      respiration: 'Oui, il respire, je vois sa poitrine bouger.',
      saignement: 'Il saigne un peu de la tête, il s\'est cogné en tombant.',
      antecedents: 'Je ne sais pas, je ne le connais pas.',
      nom_appelant: 'Martin. Sophie Martin.',
      rappel: 'Sur ce numéro, c\'est mon portable.',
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
