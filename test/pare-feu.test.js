const test = require('node:test');
const assert = require('node:assert');
const pareFeu = require('../src/main/pare-feu');

test('pare-feu : apostrophes doublées et script encodé en UTF-16', () => {
  const { ps, encoder, filtreRegles } = pareFeu._script;
  assert.strictEqual(ps("SAMU, j'écoute.exe"), "'SAMU, j''écoute.exe'");
  const script = filtreRegles({ chemin: "C:\\Temp\\x\\SAMU, j'écoute.exe", nom: "SAMU, j'écoute.exe" });
  assert.match(script, /\$p = 'C:\\Temp\\x\\SAMU, j''écoute\.exe'/);
  assert.match(script, /-like \('\*\\' \+ \$n\)/);
  assert.strictEqual(Buffer.from(encoder(script), 'base64').toString('utf16le'), script);
});

test('pare-feu : sans objet hors Windows', async () => {
  if (process.platform === 'win32') return;
  assert.deepStrictEqual(await pareFeu.etat(), { disponible: false });
  assert.strictEqual((await pareFeu.autoriser()).ok, false);
});
