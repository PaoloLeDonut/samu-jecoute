// Recherche d'adresses dans l'Hérault, via le service de géocodage de
// l'IGN (Géoplateforme, données ouvertes). Appelé depuis le processus
// principal : les fenêtres n'ont pas d'accès direct au réseau.

const URL_GEOCODAGE = 'https://data.geopf.fr/geocodage/search';
const geo = require('../shared/geo');
const { reparerAccents } = require('../shared/mojibake');
// Centre approximatif de l'Hérault, pour favoriser les résultats proches.
const CENTRE = { lat: 43.6, lon: 3.6 };

/**
 * @param {string} texte saisie de l'utilisateur
 * @param {(url: string, opts?: object) => Promise<Response>} fetchFn
 * @param {object} [options]
 * @param {string} [options.commune] ne chercher que dans cette commune
 * @returns {Promise<Array<{label, adresse, commune, cp, lat, lon, type}>>}
 */
async function chercherAdresses(texte, fetchFn, options = {}) {
  const q = reparerAccents(String(texte || '')).trim().slice(0, 200);
  if (q.length < 3) return [];
  // Tout le département (depcode) : la même rue sort dans chaque commune
  // où elle existe ; ou une seule commune si elle est connue.
  const c = options.commune ? geo.commune(options.commune) : null;
  const params = new URLSearchParams({
    q,
    limit: c ? '8' : '20',
    autocomplete: '1',
    lat: String(c ? c.lat : CENTRE.lat),
    lon: String(c ? c.lon : CENTRE.lon),
    ...(c ? { citycode: c.code } : { depcode: '34' }),
  });
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), 5000);
  try {
    const rep = await fetchFn(`${URL_GEOCODAGE}?${params}`, { signal: controleur.signal });
    if (!rep.ok) return [];
    const json = await rep.json();
    return (json.features || [])
      .filter((f) => String(f.properties.citycode || '').startsWith('34'))
      .slice(0, 12)
      .map((f) => {
        const p = f.properties;
        const [lon, lat] = f.geometry.coordinates;
        return {
          label: p.label,
          adresse: p.type === 'municipality' ? '' : p.name,
          commune: p.city,
          cp: p.postcode,
          lat,
          lon,
          type: p.type,
        };
      });
  } catch {
    return []; // hors ligne : la saisie de la commune reste possible
  } finally {
    clearTimeout(minuteur);
  }
}

module.exports = { chercherAdresses };
