// Dictée vocale hors ligne : la reconnaissance vocale de Windows
// (System.Speech, « Microsoft Speech Recognizer » français), lancée par
// PowerShell. La reconnaissance de Chromium (webkitSpeechRecognition)
// passe par un service Google en ligne qui ne marche pas dans Electron.
//
// Deux grammaires : les phrases des questions du catalogue (reconnues très
// bien), et la dictée libre en secours. Le texte reconnu est ensuite
// rapproché d'une question par la fenêtre (question libre).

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
try { $r.SetInputToDefaultAudioDevice() } catch { Dire 'ERREUR:micro'; exit }
$phrases = Get-Content -LiteralPath $env:REGUL15_PHRASES -Encoding UTF8 | Where-Object { $_.Trim() }
if ($phrases) {
  $choix = New-Object System.Speech.Recognition.Choices
  foreach ($p in $phrases) { $choix.Add([string]$p) }
  $gb = New-Object System.Speech.Recognition.GrammarBuilder
  $gb.Culture = $info.Culture
  $gb.Append($choix)
  $g = New-Object System.Speech.Recognition.Grammar($gb)
  $g.Weight = 1.0
  $r.LoadGrammar($g)
}
try { $d = New-Object System.Speech.Recognition.DictationGrammar; $d.Weight = 0.6; $r.LoadGrammar($d) } catch { }
$r.InitialSilenceTimeout = [TimeSpan]::FromSeconds(7)
$r.BabbleTimeout = [TimeSpan]::FromSeconds(6)
$r.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(800)
Dire 'PRET'
$res = $r.Recognize([TimeSpan]::FromSeconds(12))
if ($res -and $res.Text) { Dire ('OK:' + $res.Text) } else { Dire 'ERREUR:rien' }
$r.Dispose()
} catch { Dire 'ERREUR:systeme' }
`;

/** Phrases attendues : libellés et textes des questions (sans ponctuation). */
function phrasesQuestions(questions) {
  const propre = (t) => String(t || '').replace(/[?!.,;:«»"()]/g, ' ').replace(/\s+/g, ' ').trim();
  const liste = new Set();
  for (const q of questions) {
    if (q.label) liste.add(propre(q.label));
    for (const morceau of String(q.texte || '').split(/[?.!]/)) if (propre(morceau).length > 3) liste.add(propre(morceau));
  }
  return [...liste].filter(Boolean);
}

let enCours = null;

/**
 * Écoute une phrase au micro.
 * @param {string[]} phrases phrases attendues
 * @param {(etat: string) => void} surEtat appelé avec 'pret' quand il faut parler
 * @returns {Promise<{ texte?: string, erreur?: string }>}
 */
function ecouter(phrases, surEtat = () => {}) {
  if (process.platform !== 'win32') return Promise.resolve({ erreur: 'systeme' });
  annuler();
  const fichier = path.join(os.tmpdir(), `regul15-phrases-${process.pid}.txt`);
  fs.writeFileSync(fichier, `${phrases.join('\n')}\n`, 'utf8');
  return new Promise((resolve) => {
    const encode = Buffer.from(SCRIPT, 'utf16le').toString('base64');
    const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encode], {
      windowsHide: true, env: { ...process.env, REGUL15_PHRASES: fichier },
    });
    enCours = ps;
    let tampon = '';
    let fini = false;
    const finir = (r) => {
      if (fini) return;
      fini = true;
      if (enCours === ps) enCours = null;
      clearTimeout(minuterie);
      resolve(r);
    };
    const minuterie = setTimeout(() => { ps.kill(); finir({ erreur: 'rien' }); }, 25000);
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', (d) => {
      tampon += d;
      let i;
      while ((i = tampon.indexOf('\n')) >= 0) {
        const ligne = tampon.slice(0, i).replace(/\r$/, '').replace(/^﻿/, '');
        tampon = tampon.slice(i + 1);
        if (ligne === 'PRET') surEtat('pret');
        else if (ligne.startsWith('OK:')) finir({ texte: ligne.slice(3).trim() });
        else if (ligne.startsWith('ERREUR:')) finir({ erreur: ligne.slice(7).trim() });
      }
    });
    ps.on('error', () => finir({ erreur: 'systeme' }));
    ps.on('close', () => finir({ erreur: ps.annule ? 'annule' : 'systeme' }));
  });
}

/** Arrête l'écoute en cours (deuxième clic sur le micro). */
function annuler() {
  if (enCours) {
    enCours.annule = true;
    enCours.kill();
    enCours = null;
  }
}

module.exports = { ecouter, annuler, phrasesQuestions, SCRIPT };
