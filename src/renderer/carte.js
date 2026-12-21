// Carte de l'Hérault (fond IGN Plan, Géoplateforme) avec les hôpitaux, les
// moyens et les lieux d'intervention. Utilise Leaflet (vendor/leaflet).
/* global libelleStatutVehicule, L, ITINERAIRE, REF, echapper, formatHeure, positionVehicule, familleMoyen, LIBELLES_STATUT_VEHICULE */

const URL_TUILES_IGN = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0'
  + '&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png'
  + '&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';

const CENTRE_HERAULT = [43.6, 3.45];
const LIMITES_HERAULT = [[42.95, 2.45], [44.25, 4.45]];

// Abréviation affichée dans l'icône de chaque type de moyen.
const SIGLES = { VSAV: 'VSAV', VLSM: 'VLSM', VLM: 'VLM', AR: 'AR', AR_PED: 'ARP', HELI: 'HÉLI', DRAGON: 'DRG', ASSU: 'ASSU' };

/**
 * @param {HTMLElement} el
 * @param {object} [o]
 * @param {(vehiculeId: string) => void} [o.onVehicule] clic sur un moyen
 * @param {(dossierId: string) => void} [o.onDossier] clic sur une intervention
 * @param {boolean} [o.disponibles] afficher les moyens disponibles (sinon seulement les engagés)
 */
function creerCarte(el, { onVehicule = null, onDossier = null, disponibles = true } = {}) {
  const carte = L.map(el, {
    center: CENTRE_HERAULT,
    zoom: 9,
    minZoom: 8,
    maxZoom: 18,
    maxBounds: LIMITES_HERAULT,
    zoomControl: true,
    attributionControl: true,
  });
  L.tileLayer(URL_TUILES_IGN, {
    maxZoom: 18,
    attribution: '© IGN – Géoplateforme',
  }).addTo(carte);

  // Hôpitaux (fixes).
  const coucheHopitaux = L.layerGroup().addTo(carte);
  for (const h of REF.hopitaux) {
    L.marker([h.lat, h.lon], {
      icon: L.divIcon({ className: `icone-hopital ${h.type === 'Clinique' ? 'clinique' : ''}`, html: 'H', iconSize: [16, 16] }),
      title: h.nom,
      zIndexOffset: -100,
    }).bindTooltip(`<b>${echapper(h.nom)}</b><br>${h.services.map((s) => REF.services[s]).join(', ') || 'Pas d\'accueil des urgences vitales'}`)
      .addTo(coucheHopitaux);
  }

  const coucheTrajets = L.layerGroup().addTo(carte);
  const coucheDossiers = L.layerGroup().addTo(carte);
  const marqueurs = new Map(); // vehiculeId → marker
  let options = { disponibles };

  function iconeVehicule(v, actif) {
    const famille = familleMoyen(v.type).toLowerCase();
    return L.divIcon({
      className: `icone-moyen famille-${famille} statut-${v.statut} ${actif ? 'actif' : ''}`,
      html: SIGLES[v.type] || v.type,
      iconSize: null,
    });
  }

  /** Points du trajet restant : la fin du tracé routier, ou une ligne droite. */
  function resteDuTrajet(v, pos, now) {
    const m = v.mission;
    const fin = [m.arrivee.lat, m.arrivee.lon];
    if (!m.trace || m.trace.length < 2 || !(m.arriveeA > m.departA)) return [[pos.lat, pos.lon], fin];
    const f = Math.max(0, Math.min(1, (now - m.departA) / (m.arriveeA - m.departA)));
    // Les points du tracé situés après la position actuelle.
    let total = 0;
    const cumul = [0];
    for (let i = 1; i < m.trace.length; i++) {
      total += ITINERAIRE.km(m.trace[i - 1], m.trace[i]);
      cumul.push(total);
    }
    const suite = m.trace.filter((_, i) => cumul[i] > f * total);
    return [[pos.lat, pos.lon], ...suite, fin];
  }

  /**
   * @param {object} etat
   * @param {object} [o]
   * @param {object} [o.dossier] dossier mis en avant
   */
  function maj(etat, { dossier = null } = {}) {
    const now = Date.now();
    const vus = new Set();
    coucheTrajets.clearLayers();
    for (const v of etat.vehicules) {
      if (v.statut === 'hors_garde' || v.statut === 'indisponible') continue;
      if (!options.disponibles && v.statut === 'disponible') continue;
      vus.add(v.id);
      const pos = positionVehicule(v, now);
      const actif = !!(dossier && v.dossierId === dossier.id);
      const cle = `${v.statut}|${actif}`;
      let m = marqueurs.get(v.id);
      if (!m) {
        m = L.marker([pos.lat, pos.lon], { icon: iconeVehicule(v, actif) }).addTo(carte);
        m.on('click', () => onVehicule && onVehicule(v.id));
        marqueurs.set(v.id, m);
      } else {
        m.setLatLng([pos.lat, pos.lon]);
      }
      if (m._cle !== cle) {
        m.setIcon(iconeVehicule(v, actif));
        m.setZIndexOffset(v.statut === 'disponible' ? 0 : 500);
        m._cle = cle;
      }
      const arrivee = v.mission && v.mission.arriveeA ? ` — arrivée ${formatHeure(v.mission.arriveeA)}` : '';
      const infos = `<b>${echapper(v.nom)}</b> (${echapper(v.type)})<br>${echapper(v.base)}<br>${libelleStatutVehicule(v)}${arrivee}`;
      if (m._infos !== infos) {
        m.unbindTooltip().bindTooltip(infos);
        m._infos = infos;
      }
      if (v.mission && ['alerte', 'en_route', 'transport', 'retour'].includes(v.statut)) {
        L.polyline(resteDuTrajet(v, pos, now), {
          className: `trajet trajet-${v.statut} ${actif ? 'actif' : ''}`,
          interactive: false,
        }).addTo(coucheTrajets);
      }
    }
    for (const [id, m] of marqueurs) {
      if (!vus.has(id)) {
        m.remove();
        marqueurs.delete(id);
      }
    }

    // Lieux d'intervention des dossiers ouverts.
    coucheDossiers.clearLayers();
    // Géolocalisation de l'appelant : cercle de précision (le dossier en
    // cours, ou tous les dossiers ouverts sur la carte de suivi).
    for (const d of etat.dossiers) {
      const g = d.geoloc;
      if (!g || !Number.isFinite(g.lat) || !['precise', 'bornage', 'approx'].includes(g.etat) || d.statut === 'termine' || (dossier && d.id !== dossier.id)) continue;
      const precise = g.etat === 'precise';
      L.circle([g.lat, g.lon], {
        radius: g.rayon, interactive: false,
        color: precise ? '#0a7a2a' : '#d07000', weight: 2, dashArray: precise ? null : '6 4',
        fillColor: precise ? '#30c060' : '#ffb040', fillOpacity: precise ? 0.35 : 0.12,
      }).addTo(coucheDossiers);
      L.circleMarker([g.lat, g.lon], { radius: 3, color: precise ? '#0a7a2a' : '#d07000', fillOpacity: 1, interactive: false })
        .addTo(coucheDossiers);
    }
    for (const d of etat.dossiers) {
      if (d.statut === 'termine' || !d.localisation) continue;
      const enAvant = dossier && d.id === dossier.id;
      L.marker([d.localisation.lat, d.localisation.lon], {
        icon: L.divIcon({ className: `icone-intervention ${enAvant ? 'actif' : ''}`, html: '✚', iconSize: [20, 20] }),
        zIndexOffset: 1000,
      }).bindTooltip(`<b>Dossier ${echapper(d.numero)}</b><br>${echapper(d.regulation.motif || 'Motif non renseigné')}<br>${echapper(d.localisation.libelle)}`)
        .on('click', () => onDossier && onDossier(d.id))
        .addTo(coucheDossiers);
    }
  }

  return {
    maj,
    carte,
    /** Centre la carte sur un point. */
    centrer(point, zoom = 13) {
      if (point) carte.setView([point.lat, point.lon], Math.max(carte.getZoom(), zoom));
    },
    /** Cadre la carte sur plusieurs points. */
    cadrer(points) {
      const ok = points.filter(Boolean).map((p) => [p.lat, p.lon]);
      if (ok.length === 1) carte.setView(ok[0], 13);
      else if (ok.length) carte.fitBounds(ok, { padding: [30, 30], maxZoom: 14 });
    },
    centrerVehicule(vehiculeId, etat) {
      const v = etat.vehicules.find((x) => x.id === vehiculeId);
      if (v) carte.setView(Object.values(positionVehicule(v)), Math.max(carte.getZoom(), 12));
    },
    options(o) { options = { ...options, ...o }; },
    invalider() { carte.invalidateSize(); },
  };
}
