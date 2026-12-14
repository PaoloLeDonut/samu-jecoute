const test = require('node:test');
const assert = require('node:assert');
const { chercherLieux, catalogue } = require('../src/shared/lieux-publics');
const { chercherAdresses } = require('../src/main/geocodage');

test('lieux publics des scénarios : tous dans la recherche d\'adresse', () => {
  assert.ok(catalogue().length > 50);
  assert.ok(chercherLieux('stade mosson').some((l) => /Mosson/.test(l.adresse)));
  assert.ok(chercherLieux('gare', 'Sète').every((l) => l.commune === 'Sète'));
  assert.ok(chercherLieux('plage palavas').length >= 1);
});

test('recherche d\'adresse : les lieux publics passent avant, même hors ligne', async () => {
  const horsLigne = async () => { throw new Error('réseau coupé'); };
  const r = await chercherAdresses('stade de la mosson', horsLigne);
  assert.match(r[0].adresse, /Stade de la Mosson/);
  assert.strictEqual(r[0].type, 'lieu');
});
