// Dictée vocale hors ligne : la reconnaissance vocale de Windows
// (System.Speech, « Microsoft Speech Recognizer » français), lancée par
// PowerShell. La reconnaissance de Chromium (webkitSpeechRecognition)
// passe par un service Google en ligne qui ne marche pas dans Electron.
//
// Écoute continue : une fois lancée, la reconnaissance reste à l'écoute et
// envoie chaque phrase entendue, jusqu'à ce qu'on l'arrête (fin de l'appel
// ou nouveau clic sur le micro).
//
// Deux grammaires : les phrases des questions du catalogue avec leurs
// formulations orales, précédées ou non de « alors », « madame », « est-ce
// que »… (reconnues très bien), et la dictée libre en secours. Chaque
// résultat est envoyé avec sa confiance et ses alternatives ; la fenêtre le
// rapproche d'une question. Les phrases attendues sont relues dans leur
// fichier quand il change (questions de « situation précise » d'un appel).

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
function Dire($t) { [Console]::Out.WriteLine($t); [Console]::Out.Flush() }
try { Add-Type -AssemblyName System.Speech } catch { Dire 'ERREUR:systeme'; exit }
try {
$info = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() |
  Where-Object { $_.Culture.Name -like 'fr-*' } | Select-Object -First 1
if (-not $info) { Dire 'ERREUR:francais'; exit }
$r = New-Object System.Speech.Recognition.SpeechRecognitionEngine($info)
try {
  if ($env:REGUL15_FLUX -eq '1') {
    # Micro choisi dans les réglages : la fenêtre envoie le son (PCM 16 kHz mono 16 bits) sur l'entrée standard.
    $fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
    $r.SetInputToAudioStream([Console]::OpenStandardInput(), $fmt)
  } else { $r.SetInputToDefaultAudioDevice() }
} catch { Dire 'ERREUR:micro'; exit }
$fichier = $env:REGUL15_PHRASES
$parent = [int]$env:REGUL15_PARENT
$avant = @('est-ce que', 'est-ce qu''il', 'est-ce qu''elle', 'alors', 'et', 'bon', 'bien', 'très bien', 'd''accord', 'ok', 'euh',
  'madame', 'monsieur', 'dites-moi', 'vous pouvez me dire', 'pouvez-vous me dire', 'je voudrais savoir', 'et sinon', 'et là')
$apres = @('s''il vous plaît', 'madame', 'monsieur', 'exactement', 'environ', 'en ce moment', 'actuellement')
function Charger {
  $r.UnloadAllGrammars()
  $phrases = Get-Content -LiteralPath $fichier -Encoding UTF8 | Where-Object { $_.Trim() }
  if ($phrases) {
    $choix = New-Object System.Speech.Recognition.Choices
    foreach ($p in $phrases) { $choix.Add([string]$p) }
    $cAvant = New-Object System.Speech.Recognition.Choices
    foreach ($p in $avant) { $cAvant.Add([string]$p) }
    $cApres = New-Object System.Speech.Recognition.Choices
    foreach ($p in $apres) { $cApres.Add([string]$p) }
    $gb = New-Object System.Speech.Recognition.GrammarBuilder
    $gb.Culture = $info.Culture
    $gb.Append((New-Object System.Speech.Recognition.GrammarBuilder($cAvant)), 0, 2)
    $gb.Append($choix)
    $gb.Append((New-Object System.Speech.Recognition.GrammarBuilder($cApres)), 0, 1)
    $g = New-Object System.Speech.Recognition.Grammar($gb)
    $g.Name = 'questions'
    $g.Weight = 1.0
    $g.Priority = 1
    $r.LoadGrammar($g)
  }
  try { $d = New-Object System.Speech.Recognition.DictationGrammar; $d.Name = 'libre'; $d.Weight = 0.3; $r.LoadGrammar($d) } catch { }
}
$date = [DateTime]::MinValue
$r.InitialSilenceTimeout = [TimeSpan]::FromSeconds(5)
$r.BabbleTimeout = [TimeSpan]::FromSeconds(8)
$r.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(600)
$r.EndSilenceTimeoutAmbiguous = [TimeSpan]::FromMilliseconds(900)
$pret = $false
while ($true) {
  if ($parent -and -not (Get-Process -Id $parent -ErrorAction SilentlyContinue)) { break }
  $m = (Get-Item -LiteralPath $fichier).LastWriteTimeUtc
  if ($m -ne $date) { $date = $m; Charger }
  if (-not $pret) { Dire 'PRET'; $pret = $true }
  $res = $null
  try { $res = $r.Recognize([TimeSpan]::FromSeconds(6)) } catch { $res = $null }
  if ($res -and $res.Text) {
    $alts = @($res.Text) + @($res.Alternates | Select-Object -First 5 | ForEach-Object { $_.Text })
    $conf = $res.Confidence.ToString('0.00', [Globalization.CultureInfo]::InvariantCulture)
    $nom = if ($res.Grammar) { $res.Grammar.Name } else { '' }
    Dire ('OK' + [char]9 + $conf + [char]9 + $nom + [char]9 + (($alts | Select-Object -Unique) -join [char]9))
  }
}
$r.Dispose()
} catch { Dire 'ERREUR:systeme' }
`;

const { phrasesDictee } = require('../shared/reconnaissance');

/** Phrases attendues : questions du catalogue (et de la situation), sous toutes leurs formes. */
function phrasesQuestions(questions, questionsVous = {}) {
  return phrasesDictee(questions, questionsVous);
}

const fichierPhrases = () => path.join(os.tmpdir(), `regul15-phrases-${process.pid}.txt`);
let enCours = null;

/** Interprète une ligne envoyée par le script : { etat } | { texte, alternatives, confiance, grammaire } | { erreur }. */
function lireLigne(ligne) {
  const l = String(ligne).replace(/\r$/, '').replace(/^﻿/, '');
  if (l === 'PRET') return { etat: 'pret' };
  if (l.startsWith('ERREUR:')) return { erreur: l.slice(7).trim() };
  if (l.startsWith('OK\t')) {
    const [, confiance, grammaire, ...alternatives] = l.split('\t');
    const alt = alternatives.map((t) => t.trim()).filter(Boolean);
    if (!alt.length) return null;
    return { texte: alt[0], alternatives: alt, confiance: Number(confiance) || 0, grammaire: grammaire || '' };
  }
  return null;
}

/** Met à jour les phrases attendues : la reconnaissance en cours les relit. */
function majPhrases(phrases) {
  fs.writeFileSync(fichierPhrases(), `${phrases.join('\n')}\n`, 'utf8');
}

/**
 * Démarre l'écoute continue du micro.
 * @param {string[]} phrases phrases attendues
 * @param {(e: object) => void} surEvenement reçoit { etat: 'pret' }, chaque phrase
 *   entendue ({ texte, alternatives, confiance, grammaire }), puis une seule fois
 *   { etat: 'fin', erreur? } quand l'écoute s'arrête.
 */
function demarrer(phrases, surEvenement = () => {}, options = {}) {
  arreter(true);
  if (process.platform !== 'win32') {
    surEvenement({ etat: 'fin', erreur: 'systeme' });
    return;
  }
  majPhrases(phrases);
  const encode = Buffer.from(SCRIPT, 'utf16le').toString('base64');
  const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encode], {
    windowsHide: true, env: { ...process.env, REGUL15_PHRASES: fichierPhrases(), REGUL15_PARENT: String(process.pid), REGUL15_FLUX: options.flux ? '1' : '' },
  });
  ps.stdin.on('error', () => {});
  enCours = ps;
  let tampon = '';
  let erreur = null;
  let fini = false;
  const finir = () => {
    if (fini) return;
    fini = true;
    if (enCours === ps) enCours = null;
    if (!ps.remplace) surEvenement({ etat: 'fin', erreur: ps.arrete ? null : (erreur || 'systeme') });
  };
  ps.stdout.setEncoding('utf8');
  ps.stdout.on('data', (d) => {
    tampon += d;
    let i;
    while ((i = tampon.indexOf('\n')) >= 0) {
      const e = lireLigne(tampon.slice(0, i));
      tampon = tampon.slice(i + 1);
      if (!e) continue;
      if (e.erreur) erreur = e.erreur;
      else surEvenement(e);
    }
  });
  ps.on('error', () => finir());
  ps.on('close', () => finir());
}

/** Arrête l'écoute en cours (nouveau clic sur le micro, fin de l'appel). */
function arreter(remplace = false) {
  if (enCours) {
    enCours.arrete = true;
    enCours.remplace = remplace;
    enCours.kill();
    enCours = null;
  }
}

const actif = () => Boolean(enCours);

/** Son du micro choisi dans les réglages (PCM 16 kHz mono 16 bits), vers la reconnaissance. */
function audio(octets) {
  if (!enCours || !enCours.stdin || enCours.stdin.destroyed) return;
  try { enCours.stdin.write(Buffer.from(octets)); } catch { /* écoute terminée */ }
}

module.exports = { demarrer, arreter, audio, majPhrases, actif, phrasesQuestions, lireLigne, SCRIPT };
