// Lieux publics nommés des scénarios (stades, gares, plages, centres
// commerciaux…) : proposés dans la recherche d'adresse, pour localiser un
// appel « au stade de la Mosson » sans attendre la géolocalisation.

let CATALOGUE = null;

const plat = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Mots courants de l'appelant → mot du nom du lieu.
const SYNONYMES = {
  supermarche: 'centre commercial', hypermarche: 'centre commercial', galerie: 'centre commercial',
  arena: 'arena', foot: 'stade', rugby: 'stade', match: 'stade', fac: 'universite', faculte: 'universite',
  bu: 'bibliotheque', tram: 'tram', bus: 'bus', aeroport: 'aeroport', avion: 'aeroport', cine: 'cinema',
  autoroute: 'autoroute', mairie: 'hotel de ville', lycee: 'lycee', college: 'college', ecole: 'ecole',
};

function catalogue() {
  if (CATALOGUE) return CATALOGUE;
  const scenarios = require('./scenarios');
  const vus = new Map();
  for (const s of scenarios.SCENARIOS) {
    for (const v of [s, ...(s.variantes || [])]) {
      for (const l of v.lieux || []) {
        if (!l || !l.adresse || typeof l.lat !== 'number') continue;
        const cle = `${l.adresse}|${l.commune}`;
        if (!vus.has(cle)) vus.set(cle, { ...l, cherche: plat(`${l.adresse} ${l.commune}`) });
      }
    }
  }
  CATALOGUE = [...vus.values()];
  return CATALOGUE;
}

/**
 * Lieux publics dont le nom contient tous les mots saisis (« stade mosson »,
 * « gare sete », « plage palavas »).
 * @param {string} q saisie
 * @param {string} [commune] ne garder que cette commune
 */
function chercherLieux(q, commune = null) {
  const mots = plat(q).split(/[^a-z0-9]+/).filter((m) => m.length >= 2 && !['le', 'la', 'les', 'de', 'du', 'des', 'au', 'aux', 'a', 'en'].includes(m));
  if (!mots.length) return [];
  return catalogue()
    .filter((l) => !commune || plat(l.commune) === plat(commune))
    .filter((l) => mots.every((m) => l.cherche.includes(m) || (SYNONYMES[m] && l.cherche.includes(SYNONYMES[m]))))
    .slice(0, 6)
    .map((l) => ({ label: `${l.adresse} (${l.commune})`, adresse: l.adresse, commune: l.commune, cp: '', lat: l.lat, lon: l.lon, type: 'lieu' }));
}

module.exports = { chercherLieux, catalogue };
