// Saisie « vieux progiciel » : tout en majuscules, et les lettres accentuées
// mal encodées (UTF-8 lu en Windows-1252), comme sur les vieux logiciels
// hospitaliers : « Béziers » devient « BÃ‰ZIERS ».
// Fichier utilisé par le moteur (Node) et par les fenêtres (script classique).

const MOJIBAKE = {
  'É': 'Ã‰', 'È': 'Ãˆ', 'Ê': 'ÃŠ', 'Ë': 'Ã‹', 'À': 'Ã€', 'Â': 'Ã‚', 'Ä': 'Ã„',
  'Ç': 'Ã‡', 'Î': 'ÃŽ', 'Ï': 'Ã¯', 'Ô': 'Ã”', 'Ö': 'Ã–', 'Ù': 'Ã™', 'Û': 'Ã›',
  'Ü': 'Ãœ', 'Œ': 'Å’', 'Æ': 'Ã†', 'Ÿ': 'Å¸',
};
const RE_ACCENTS = new RegExp(`[${Object.keys(MOJIBAKE).join('')}]`, 'g');
const RE_MOJIBAKE = new RegExp(Object.values(MOJIBAKE).map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const INVERSE = Object.fromEntries(Object.entries(MOJIBAKE).map(([a, m]) => [m, a]));

/** Majuscules et accents « cassés ». */
function saisieProgiciel(texte) {
  return String(texte).toUpperCase().replace(RE_ACCENTS, (c) => MOJIBAKE[c]);
}

/** Retrouve les vraies lettres accentuées (pour les recherches). */
function reparerAccents(texte) {
  return String(texte).replace(RE_MOJIBAKE, (m) => INVERSE[m]);
}

if (typeof module !== 'undefined') module.exports = { saisieProgiciel, reparerAccents };
