const test = require('node:test');
const assert = require('node:assert');
const { QUESTIONS, QUESTIONS_VOUS } = require('../src/shared/catalog');
const R = require('../src/shared/reconnaissance');
const dictee = require('../src/main/dictee');

const proche = (t) => {
  const r = R.questionProche(t, QUESTIONS, QUESTIONS_VOUS);
  return r && r.q.id;
};

test('dictée : les questions dites à l\'oral sont reconnues', () => {
  const attendu = {
    'il respire': 'respire',
    'alors madame est-ce qu\'il est conscient': 'conscient',
    'quel âge il a': 'age',
    'vous êtes où exactement': 'adresse',
    'il a mal où': 'douleur_ou',
    'c\'est quoi votre numéro de téléphone': 'rappel',
    'qu\'est-ce qui se passe': 'quoi',
    'il prend des médicaments': 'traitement',
    'il s\'est cogné la tête': 'tete',
    'est-ce qu\'elle est enceinte': 'enceinte',
    'il est allergique à quelque chose': 'allergies',
    'vous habitez où': 'adresse',
  };
  for (const [phrase, id] of Object.entries(attendu)) assert.strictEqual(proche(phrase), id, phrase);
  assert.strictEqual(proche('bonjour'), null);
});

test('dictée : les alternatives de la reconnaissance sont essayées', () => {
  assert.strictEqual(R.questionProche(['blabla tralala', 'il respire'], QUESTIONS, QUESTIONS_VOUS).q.id, 'respire');
});

test('dictée : grammaire des phrases attendues', () => {
  const phrases = dictee.phrasesQuestions(QUESTIONS, QUESTIONS_VOUS);
  assert.ok(phrases.length > QUESTIONS.length * 3);
  assert.ok(phrases.includes('Est-ce qu\'il respire'));
  assert.ok(phrases.includes('Est-ce qu\'elle respire'));
  assert.ok(phrases.every((p) => !/[?!.]/.test(p)));
});

test('dictée : lecture des résultats du script Windows', () => {
  assert.deepStrictEqual(dictee.lireLigne('PRET\r'), { etat: 'pret' });
  assert.deepStrictEqual(dictee.lireLigne('ERREUR:micro'), { erreur: 'micro' });
  const r = dictee.lireLigne('OK\t0.82\tquestions\talors il respire\til respire');
  assert.strictEqual(r.texte, 'alors il respire');
  assert.deepStrictEqual(r.alternatives, ['alors il respire', 'il respire']);
  assert.strictEqual(r.confiance, 0.82);
  assert.strictEqual(r.grammaire, 'questions');
});
