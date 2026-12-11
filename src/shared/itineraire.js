// Tracés routiers des moyens : itinéraire IGN (Géoplateforme, service
// d'itinéraire « bdtopo-osrm »), simplifié pour rester léger dans l'état du
// jeu envoyé aux joueurs. Sans Internet, les moyens vont en ligne droite.
//
// Ce module est chargé par le moteur (Node) et par les fenêtres (script
// classique : window.ITINERAIRE) pour interpoler la position sur le tracé.
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.ITINERAIRE = fabrique();
}(typeof self !== 'undefined' ? self : this, () => {
  const URL_IGN = 'https://data.geopf.fr/navigation/itineraire';
  const POINTS_MAX = 80;

  /** Distance approchée en km entre deux points [lat, lon]. */
  function km(a, b) {
    const dLat = (b[0] - a[0]) * 111.2;
    const dLon = (b[1] - a[1]) * 111.2 * Math.cos(((a[0] + b[0]) / 2) * Math.PI / 180);
    return Math.sqrt(dLat * dLat + dLon * dLon);
  }

  /** Distance (km) d'un point au segment [a, b]. */
  function distanceSegment(p, a, b) {
    const ab = km(a, b);
    if (ab === 0) return km(p, a);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]))
      / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
    return km(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
  }

  /** Douglas-Peucker : garde les points qui s'écartent de plus de `tol` km. */
  function douglasPeucker(points, tol) {
    if (points.length < 3) return points.slice();
    const garder = new Array(points.length).fill(false);
    garder[0] = true;
    garder[points.length - 1] = true;
    const pile = [[0, points.length - 1]];
    while (pile.length) {
      const [i, j] = pile.pop();
      let max = 0;
      let k = -1;
      for (let x = i + 1; x < j; x++) {
        const d = distanceSegment(points[x], points[i], points[j]);
        if (d > max) { max = d; k = x; }
      }
      if (k >= 0 && max > tol) {
        garder[k] = true;
        pile.push([i, k], [k, j]);
      }
    }
    return points.filter((_, i) => garder[i]);
  }

  /** Tracé simplifié à `POINTS_MAX` points au plus, coordonnées arrondies. */
  function simplifier(points, max = POINTS_MAX) {
    let tol = 0.02;
    let res = douglasPeucker(points, tol);
    while (res.length > max) {
      tol *= 1.6;
      res = douglasPeucker(points, tol);
    }
    return res.map(([lat, lon]) => [Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5]);
  }

  /** Position (lat, lon) à la fraction `f` (0 à 1) du trajet le long du tracé. */
  function pointSurTrace(trace, f) {
    if (!trace || trace.length < 2) return null;
    const x = Math.max(0, Math.min(1, f));
    const longueurs = [];
    let total = 0;
    for (let i = 1; i < trace.length; i++) {
      const l = km(trace[i - 1], trace[i]);
      longueurs.push(l);
      total += l;
    }
    if (total === 0) return { lat: trace[0][0], lon: trace[0][1] };
    let reste = x * total;
    for (let i = 0; i < longueurs.length; i++) {
      if (reste <= longueurs[i] || i === longueurs.length - 1) {
        const t = longueurs[i] ? Math.min(1, reste / longueurs[i]) : 0;
        const a = trace[i];
        const b = trace[i + 1];
        return { lat: a[0] + (b[0] - a[0]) * t, lon: a[1] + (b[1] - a[1]) * t };
      }
      reste -= longueurs[i];
    }
    return { lat: trace[trace.length - 1][0], lon: trace[trace.length - 1][1] };
  }

  /**
   * Fonction d'itinéraire pour le moteur (Node 18+ : `fetch` global) :
   * (départ, arrivée) → Promise<[[lat, lon], …] | null>. Met en cache les
   * trajets déjà demandés (bases → lieux fréquents).
   */
  function creerServiceIGN({ fetch: f = (typeof fetch === 'function' ? fetch : null), delaiMs = 8000 } = {}) {
    if (!f) return null;
    const cache = new Map();
    return async (depart, arrivee) => {
      const cle = [depart.lat, depart.lon, arrivee.lat, arrivee.lon].map((x) => x.toFixed(4)).join(',');
      if (cache.has(cle)) return cache.get(cle);
      const url = `${URL_IGN}?resource=bdtopo-osrm&profile=car&optimization=fastest&geometryFormat=geojson&getSteps=false`
        + `&start=${depart.lon},${depart.lat}&end=${arrivee.lon},${arrivee.lat}`;
      const controle = typeof AbortController === 'function' ? new AbortController() : null;
      const minuteur = controle && setTimeout(() => controle.abort(), delaiMs);
      try {
        const rep = await f(url, controle ? { signal: controle.signal } : {});
        if (!rep.ok) return null;
        const json = await rep.json();
        const coords = json && json.geometry && json.geometry.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) return null;
        const points = [[depart.lat, depart.lon], ...coords.map(([lon, lat]) => [lat, lon]), [arrivee.lat, arrivee.lon]];
        const trace = simplifier(points);
        if (cache.size > 500) cache.clear();
        cache.set(cle, trace);
        return trace;
      } catch (e) {
        return null;
      } finally {
        if (minuteur) clearTimeout(minuteur);
      }
    };
  }

  return { simplifier, pointSurTrace, creerServiceIGN, km };
}));
