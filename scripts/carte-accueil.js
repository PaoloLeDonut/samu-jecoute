#!/usr/bin/env node
// Carte de l'écran d'accueil : les communes de l'Hérault (un point par
// commune, taille selon la population) et les hôpitaux avec un service
// d'urgences, à partir des données du jeu (geo/communes34.js, hopitaux.js).
// Écrit src/renderer/carte-herault.js. Usage : node scripts/carte-accueil.js
const fs = require('fs');
const path = require('path');
const { COMMUNES } = require('../src/shared/geo');
const { HOPITAUX } = require('../src/shared/hopitaux');

const LARGEUR = 460;
const MARGE = 10;
const lats = COMMUNES.map((c) => c.lat);
const lons = COMMUNES.map((c) => c.lon);
const [latMin, latMax, lonMin, lonMax] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
const kx = Math.cos(((latMin + latMax) / 2) * Math.PI / 180);
const echelle = (LARGEUR - 2 * MARGE) / ((lonMax - lonMin) * kx);
const HAUTEUR = Math.round((latMax - latMin) * echelle + 2 * MARGE);
const xy = (p) => [MARGE + (p.lon - lonMin) * kx * echelle, MARGE + (latMax - p.lat) * echelle].map((v) => Math.round(v * 10) / 10);
const dedans = (p) => p.lat >= latMin && p.lat <= latMax && p.lon >= lonMin && p.lon <= lonMax;

const rayon = (pop) => Math.round(Math.min(6, 1.1 + Math.sqrt(pop || 0) / 70) * 10) / 10;
const points = COMMUNES.map((c) => { const [x, y] = xy(c); return `<circle cx="${x}" cy="${y}" r="${rayon(c.population)}"/>`; }).join('');
const urgences = HOPITAUX.filter((h) => h.services.includes('SAU') && dedans(h));
const hopitaux = urgences.map((h) => { const [x, y] = xy(h); return `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7"><title>${h.court}</title></rect>`; }).join('');
// Quelques repères : les villes où sont les SMUR et le Centre 15.
const villes = ['Montpellier', 'Béziers', 'Sète', 'Lodève', 'Ganges', 'Lunel', 'Agde', 'Bédarieux', 'Saint-Pons-de-Thomières'];
const etiquettes = villes.map((nom) => {
  const c = COMMUNES.find((x) => x.nom === nom);
  if (!c) throw new Error(`Commune introuvable : ${nom}`);
  const [x, y] = xy(c);
  const gauche = x > LARGEUR - 110;
  const court = nom === 'Saint-Pons-de-Thomières' ? 'Saint-Pons' : nom;
  return `<text x="${gauche ? x - 9 : x + 9}" y="${y + 4}"${gauche ? ' text-anchor="end"' : ''}${nom === 'Montpellier' ? ' class="principale"' : ''}>${court}</text>`;
}).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LARGEUR} ${HAUTEUR}" class="carte-herault" role="img" aria-labelledby="titre-carte-herault">`
  + `<title id="titre-carte-herault">Carte de l'Hérault : ${COMMUNES.length} communes, de taille proportionnelle à leur population, et les ${urgences.length} hôpitaux avec un service d'urgences (carrés rouges)</title>`
  + `<g class="communes">${points}</g><g class="hopitaux">${hopitaux}</g><g class="villes">${etiquettes}</g></svg>`;

const sortie = path.join(__dirname, '../src/renderer/carte-herault.js');
fs.writeFileSync(sortie, `// Généré par scripts/carte-accueil.js à partir des données du jeu. Ne pas modifier à la main.
/* exported CARTE_HERAULT */
const CARTE_HERAULT = {
  communes: ${COMMUNES.length},
  urgences: ${urgences.length},
  svg: ${JSON.stringify(svg)},
};
`);
console.log(`${sortie} : ${COMMUNES.length} communes, ${urgences.length} hôpitaux avec urgences, ${LARGEUR}×${HAUTEUR}`);
