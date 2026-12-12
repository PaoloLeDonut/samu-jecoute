// Sauvegardes de partie : trois emplacements (fichiers JSON dans le dossier
// de l'utilisateur). Écriture atomique : un fichier temporaire, puis renommé.
const fs = require('fs');
const path = require('path');

const EMPLACEMENTS = [1, 2, 3];

const fichier = (dossier, n) => path.join(dossier, `partie-${n}.json`);
const valide = (n) => EMPLACEMENTS.includes(Number(n));

/** Résumé des trois emplacements : { n, infos, enregistreeA } ou { n, vide: true }. */
function lister(dossier) {
  return EMPLACEMENTS.map((n) => {
    try {
      const s = JSON.parse(fs.readFileSync(fichier(dossier, n), 'utf8'));
      return { n, infos: s.infos || {}, enregistreeA: s.enregistreeA };
    } catch {
      return { n, vide: true };
    }
  });
}

function lire(dossier, n) {
  if (!valide(n)) throw new Error('Emplacement inconnu.');
  try {
    return JSON.parse(fs.readFileSync(fichier(dossier, n), 'utf8'));
  } catch {
    throw new Error(`L'emplacement ${n} est vide ou illisible.`);
  }
}

function ecrire(dossier, n, sauvegarde) {
  if (!valide(n)) throw new Error('Emplacement inconnu.');
  fs.mkdirSync(dossier, { recursive: true });
  const cible = fichier(dossier, n);
  const temp = `${cible}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(sauvegarde));
  fs.renameSync(temp, cible);
}

function supprimer(dossier, n) {
  if (!valide(n)) return;
  fs.rmSync(fichier(dossier, n), { force: true });
}

module.exports = { EMPLACEMENTS, lister, lire, ecrire, supprimer };
