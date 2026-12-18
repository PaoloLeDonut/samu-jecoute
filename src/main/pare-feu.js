// Pare-feu Windows : la voix de l'interphone passe en WebRTC (UDP, d'un PC
// à l'autre) et la partie en réseau écoute sur le port 8015. Si le joueur a
// cliqué « Annuler » à la première alerte du pare-feu, Windows crée des règles
// de BLOCAGE pour le jeu et ne redemande plus jamais : on voit les collègues
// mais on ne s'entend pas. Ce module sait lire l'état de ces règles et, après
// accord de l'administrateur (UAC), retirer les blocages et autoriser le jeu.
const { execFile } = require('child_process');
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

/** Règles entrantes actives qui visent le jeu (celui-ci ou une ancienne copie du même nom). */
function filtreRegles(p) {
  return `$p = ${ps(p.chemin)}; $n = ${ps(p.nom)}
$f = Get-NetFirewallApplicationFilter -PolicyStore ActiveStore -ErrorAction SilentlyContinue | Where-Object { $_.Program -eq $p -or $_.Program -like ('*\\' + $n) }
$r = @($f | Get-NetFirewallRule -ErrorAction SilentlyContinue | Where-Object { $_.Direction -eq 'Inbound' -and $_.Enabled -eq 'True' })`;
}

/** { disponible, bloque, autorise } : nombre de règles de blocage / d'autorisation. */
async function etat() {
  if (process.platform !== 'win32') return { disponible: false };
  const p = programme();
  const script = `${filtreRegles(p)}
Write-Output ("{0};{1}" -f @($r | Where-Object { $_.Action -eq 'Block' }).Count, @($r | Where-Object { $_.Action -eq 'Allow' }).Count)`;
  const { code, sortie } = await lancer(['-EncodedCommand', encoder(script)], 30000);
  const m = /(\d+);(\d+)/.exec(sortie);
  if (code !== 0 || !m) return { disponible: true, erreur: 'Lecture du pare-feu impossible.' };
  return { disponible: true, bloque: Number(m[1]), autorise: Number(m[2]), programme: p.chemin };
}

/**
 * Retire les règles de blocage du jeu et ajoute une règle d'autorisation
 * entrante (tous protocoles, tous profils). Demande l'accord administrateur.
 */
async function autoriser() {
  if (process.platform !== 'win32') return { ok: false, erreur: 'Réservé à Windows.' };
  const p = programme();
  const admin = `${filtreRegles(p)}
$r | Where-Object { $_.Action -eq 'Block' -or $_.DisplayName -eq ${ps(NOM_REGLE)} } | Remove-NetFirewallRule -ErrorAction SilentlyContinue
New-NetFirewallRule -DisplayName ${ps(NOM_REGLE)} -Description 'Partie en reseau et interphone' -Direction Inbound -Action Allow -Program $p -Profile Any | Out-Null`;
  const relais = `try { $pr = Start-Process powershell.exe -Verb RunAs -Wait -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand','${encoder(admin)}'; exit $pr.ExitCode } catch { exit 5 }`;
  const { code } = await lancer(['-Command', relais], 120000);
  if (code === 5) return { ok: false, erreur: 'Autorisation administrateur refusée.' };
  const apres = await etat();
  if (apres.erreur) return { ok: false, erreur: apres.erreur };
  return { ok: apres.bloque === 0 && apres.autorise > 0, ...apres };
}

module.exports = { etat, autoriser, _script: { ps, encoder, filtreRegles } };
