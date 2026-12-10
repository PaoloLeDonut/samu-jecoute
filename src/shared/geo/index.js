// Outils géographiques : communes de l'Hérault, distances, temps de trajet.

const COMMUNES = require('./communes34').map(([code, nom, cp, lat, lon, population]) => ({
  code, nom, cp, lat, lon, population,
}));

const { reparerAccents } = require('../mojibake');

const normaliser = (t) => reparerAccents(String(t || '')).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const PAR_NOM = new Map(COMMUNES.map((c) => [normaliser(c.nom), c]));

/** Commune par son nom (accents, tirets et majuscules ignorés). */
function commune(nom) {
  return PAR_NOM.get(normaliser(nom)) || null;
}

/** Distance à vol d'oiseau en km entre deux points {lat, lon}. */
function distanceKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return Infinity;
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Point situé à la fraction f (0→1) du trajet a→b. */
function interpoler(a, b, f) {
  const k = Math.max(0, Math.min(1, f));
  return { lat: a.lat + (b.lat - a.lat) * k, lon: a.lon + (b.lon - a.lon) * k };
}

/** Décalage déterministe de quelques centaines de mètres (pour ne pas superposer les icônes). */
function decaler(point, graine, rayonKm = 1.2) {
  let h = 0;
  for (const ch of String(graine)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const angle = (h % 360) * (Math.PI / 180);
  const r = (((h >> 9) % 100) / 100) * rayonKm;
  return {
    lat: point.lat + (r / 111) * Math.cos(angle),
    lon: point.lon + (r / (111 * Math.cos((point.lat * Math.PI) / 180))) * Math.sin(angle),
  };
}

// Adresses réelles par commune (code INSEE) : [[adresse, lat, lon], …]
const ADRESSES = require('./adresses34');

module.exports = { COMMUNES, ADRESSES, commune, normaliser, distanceKm, interpoler, decaler };
