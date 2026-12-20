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

test('pare-feu : les règles sont modifiées dans le magasin persistant (l\'ActiveStore est en lecture seule)', () => {
  const { scriptAdmin, filtreRegles } = pareFeu._script;
  const p = { chemin: "C:\\Jeu\\SAMU J'écoute.exe", nom: "SAMU J'écoute.exe" };
  assert.match(filtreRegles(p), /-PolicyStore ActiveStore/);
  const admin = scriptAdmin(p, 'C:\\Temp\\journal.txt');
  assert.match(admin, /-PolicyStore PersistentStore/);
  assert.doesNotMatch(admin, /ActiveStore/);
  assert.match(admin, /Remove-NetFirewallRule\n/);
  assert.match(admin, /Out-File -FilePath 'C:\\Temp\\journal\.txt'/);
  assert.match(admin, /\$ErrorActionPreference = 'Stop'/);
});
