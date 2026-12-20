// Pare-feu Windows : la voix de l'interphone passe en WebRTC (UDP, d'un PC
// à l'autre) et la partie en réseau écoute sur le port 8015. Si le joueur a
// cliqué « Annuler » à la première alerte du pare-feu, Windows crée des règles
// de BLOCAGE pour le jeu et ne redemande plus jamais : on voit les collègues
// mais on ne s'entend pas. Ce module sait lire l'état de ces règles et, après
// accord de l'administrateur (UAC), retirer les blocages et autoriser le jeu.
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const NOM_REGLE = 'SAMU jecoute';

/** Texte PowerShell entre apostrophes (une apostrophe se double). */
const ps = (t) => `'${String(t).replace(/'/g, "''")}'`;
/** Commande encodée (UTF-16LE base64) : aucun souci de guillemets ni d'accents. */
const encoder = (script) => Buffer.from(script, 'utf16le').toString('base64');

function lancer(args, delaiMs) {
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', ...args],
      { windowsHide: true, timeout: delaiMs }, (err, stdout) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, sortie: String(stdout || '').trim() }));
  });
}

function programme() {
  return { chemin: process.execPath, nom: path.basename(process.execPath) };
}

/**
 * Règles entrantes qui visent le jeu (celui-ci ou une ancienne copie du même
 * nom). `store` : 'ActiveStore' pour lire l'état réel (toutes sources
 * confondues), 'PersistentStore' pour modifier : les règles de l'ActiveStore
 * sont en lecture seule, on ne peut pas les supprimer depuis là.
 */
function filtreRegles(p, store = 'ActiveStore') {
  return `$p = ${ps(p.chemin)}; $n = ${ps(p.nom)}
$f = Get-NetFirewallApplicationFilter -PolicyStore ${store} -ErrorAction SilentlyContinue | Where-Object { $_.Program -eq $p -or $_.Program -like ('*\\' + $n) }
$r = @($f | Get-NetFirewallRule -ErrorAction SilentlyContinue | Where-Object { $_.Direction -eq 'Inbound' })`;
}

/**
 * { disponible, bloque, autorise, blocages } : nombre de règles actives de
 * blocage / d'autorisation, et d'où viennent les blocages (règle locale,
 * stratégie de groupe…).
 */
async function etat() {
  if (process.platform !== 'win32') return { disponible: false };
  const p = programme();
  const script = `${filtreRegles(p)}
$a = @($r | Where-Object { $_.Enabled -eq 'True' })
$b = @($a | Where-Object { $_.Action -eq 'Block' })
Write-Output ("{0};{1}" -f $b.Count, @($a | Where-Object { $_.Action -eq 'Allow' }).Count)
$b | ForEach-Object { Write-Output ("B|{0}|{1}" -f $_.DisplayName, $_.PolicyStoreSourceType) }`;
  const { code, sortie } = await lancer(['-EncodedCommand', encoder(script)], 30000);
  const m = /(\d+);(\d+)/.exec(sortie);
  if (code !== 0 || !m) return { disponible: true, erreur: 'Lecture du pare-feu impossible.' };
  const blocages = sortie.split(/\r?\n/).filter((l) => l.startsWith('B|')).map((l) => {
    const [, nom, source] = l.split('|');
    return { nom, source };
  });
  return { disponible: true, bloque: Number(m[1]), autorise: Number(m[2]), blocages, programme: p.chemin };
}

/** Script lancé en administrateur : écrit « ok » ou le message d'erreur dans `journal`. */
function scriptAdmin(p, journal) {
  return `$ErrorActionPreference = 'Stop'
try {
${filtreRegles(p, 'PersistentStore')}
$r | Where-Object { $_.Action -eq 'Block' -or $_.DisplayName -eq ${ps(NOM_REGLE)} } | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName ${ps(NOM_REGLE)} -Description 'Partie en reseau et interphone' -Direction Inbound -Action Allow -Program $p -Profile Any | Out-Null
'ok' | Out-File -FilePath ${ps(journal)} -Encoding utf8
} catch {
$_.Exception.Message | Out-File -FilePath ${ps(journal)} -Encoding utf8
exit 2
}`;
}

/**
 * Retire les règles de blocage du jeu et ajoute une règle d'autorisation
 * entrante (tous protocoles, tous profils). Demande l'accord administrateur.
 */
async function autoriser() {
  if (process.platform !== 'win32') return { ok: false, erreur: 'Réservé à Windows.' };
  const p = programme();
  const journal = path.join(os.tmpdir(), `samu-jecoute-parefeu-${process.pid}.txt`);
  fs.rmSync(journal, { force: true });
  const admin = scriptAdmin(p, journal);
  const relais = `try { $pr = Start-Process powershell.exe -Verb RunAs -Wait -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand','${encoder(admin)}'; exit $pr.ExitCode } catch { exit 5 }`;
  const { code } = await lancer(['-Command', relais], 120000);
  if (code === 5) return { ok: false, erreur: 'Autorisation administrateur refusée.' };
  let retour = '';
  try { retour = fs.readFileSync(journal, 'utf8').replace(/^\uFEFF/, '').trim(); } catch { /* pas de journal */ }
  fs.rmSync(journal, { force: true });
  const apres = await etat();
  if (apres.erreur) return { ok: false, erreur: apres.erreur };
  const ok = apres.bloque === 0 && apres.autorise > 0;
  if (ok) return { ok, ...apres };
  // Échec : on dit pourquoi (message de Windows, ou blocage imposé par une stratégie).
  const imposes = apres.blocages.filter((b) => b.source && !/Local|None/i.test(b.source));
  const raison = imposes.length ? `blocage imposé par l'administrateur du PC (${imposes.map((b) => b.source).join(', ')}).`
    : retour && retour !== 'ok' ? `Windows a répondu : ${retour}`
      : 'les règles n\'ont pas pu être modifiées.';
  return { ok, ...apres, echec: raison };
}

module.exports = { etat, autoriser, _script: { ps, encoder, filtreRegles, scriptAdmin } };
