// Heure de jeu, jour et nuit, et horaires des effecteurs libéraux (médecin
// traitant, SOS Médecins, médecin de garde, maison médicale de garde).
// Utilisé par le moteur et par les fenêtres (chargé comme script simple).

(function (racine) {
  // Nuit pour les appels et l'aérien : de 21 h à 7 h.
  const estNuit = (date) => { const h = date.getHours(); return h >= 21 || h < 7; };

  // SOS Médecins : grandes agglomérations seulement.
  const COMMUNES_SOS = ['montpellier', 'castelnau-le-lez', 'lattes', 'perols', 'saint-jean-de-vedas', 'juvignac',
    'le cres', 'clapiers', 'grabels', 'montferrier-sur-lez', 'jacou', 'vendargues', 'mauguio', 'palavas-les-flots',
    'villeneuve-les-maguelone', 'saint-clement-de-riviere', 'beziers', 'villeneuve-les-beziers', 'sauvian',
    'boujan-sur-libron', 'sete', 'frontignan', 'balaruc-les-bains', 'agde'];

  const plat = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, ' ').trim();

  // Décisions du médecin régulateur sans moyen de secours.
  //   visite : un médecin se déplace (délai en secondes, avant accélération)
  const EFFECTEURS = {
    conseil: { label: 'Conseil médical', court: 'Conseil', visite: null },
    pharmacie: { label: 'Pharmacie de garde', court: 'Pharmacie', visite: null },
    medecin_traitant: { label: 'Médecin traitant', court: 'Méd. traitant', visite: null },
    mmg: { label: 'Maison médicale de garde', court: 'MMG', visite: null },
    urgences_moyens: { label: 'Urgences par ses moyens', court: 'Urg. moyens propres', visite: null },
    sos: { label: 'SOS Médecins (visite)', court: 'SOS Médecins', visite: [300, 900] },
    pdsa: { label: 'Médecin de garde (visite)', court: 'Méd. de garde', visite: [420, 1200] },
    dentiste: { label: 'Dentiste de garde', court: 'Dentiste', visite: null },
    infirmier: { label: 'Infirmier à domicile / HAD', court: 'Infirmier', visite: null },
    specialiste: { label: 'Consultation spécialisée (ORL, ophtalmo, gynéco, CMP…)', court: 'Spécialiste', visite: null },
    mort_apparente: { label: 'Procédure mort apparente (pas de RCP, médecin traitant, pompes funèbres)', court: 'Mort apparente', visite: null },
  };

  /**
   * L'effecteur est-il joignable à cette heure, dans cette commune ?
   * @returns {{ ouvert: boolean, raison: string }}
   */
  function disponibilite(type, date, commune) {
    const h = date.getHours();
    const j = date.getDay(); // 0 = dimanche
    const semaine = j >= 1 && j <= 5;
    switch (type) {
      case 'medecin_traitant': {
        const ouvert = (semaine && h >= 8 && h < 19) || (j === 6 && h >= 8 && h < 12);
        return { ouvert, raison: ouvert ? 'Cabinet ouvert' : 'Cabinet fermé (lun.–ven. 8 h–19 h, sam. matin)' };
      }
      case 'mmg': {
        const ouvert = (semaine && h >= 20) || (j === 6 && h >= 12) || (j === 0 && h >= 8);
        return { ouvert, raison: ouvert ? 'Ouverte' : 'Fermée (soirs 20 h–24 h, samedi après-midi, dimanche)' };
      }
      case 'pdsa': {
        // Permanence des soins : soirs, week-end ; pas de nuit profonde.
        const ouvert = (semaine && h >= 20) || (j === 6 && h >= 12) || (j === 0 && h >= 8);
        return { ouvert, raison: ouvert ? 'Médecin de garde joignable' : 'Pas de permanence à cette heure (soirs 20 h–24 h et week-end)' };
      }
      case 'sos': {
        const couvert = COMMUNES_SOS.includes(plat(commune));
        if (!couvert) return { ouvert: false, raison: 'Commune non couverte par SOS Médecins' };
        return { ouvert: true, raison: h < 7 ? 'Disponible (nuit : délais longs)' : 'Disponible' };
      }
      default:
        return { ouvert: true, raison: '' };
    }
  }

  // Trafic routier : heures de pointe autour des grandes villes (Montpellier
  // surtout), routes dégagées la nuit. Multiplie la durée d'un trajet routier.
  const VILLES_TRAFIC = [
    { lat: 43.6108, lon: 3.8767, rayonKm: 16, pointe: 1.6, jour: 1.15 }, // Montpellier et sa métropole
    { lat: 43.3442, lon: 3.2158, rayonKm: 8, pointe: 1.3, jour: 1.08 }, // Béziers
    { lat: 43.4028, lon: 3.6928, rayonKm: 7, pointe: 1.3, jour: 1.08 }, // Sète
  ];
  function facteurTrafic(date, a, b) {
    const h = date.getHours() + date.getMinutes() / 60;
    const j = date.getDay();
    if (h >= 21 || h < 6) return 0.8; // nuit : routes dégagées
    const milieu = b ? { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 } : a;
    let ville = null;
    for (const v of VILLES_TRAFIC) {
      const km = Math.hypot((milieu.lat - v.lat) * 111.2, (milieu.lon - v.lon) * 80.6);
      if (km <= v.rayonKm) { ville = v; break; }
    }
    const semaine = j >= 1 && j <= 5;
    const pointe = semaine && ((h >= 7.5 && h < 9.5) || (h >= 16.5 && h < 19.25));
    if (!ville) return pointe ? 1.1 : 1;
    if (pointe) return ville.pointe;
    return semaine && h >= 9.5 && h < 16.5 ? ville.jour : 1;
  }
  const libelleTrafic = (f) => (f >= 1.4 ? 'trafic très chargé' : f >= 1.2 ? 'trafic chargé' : f < 1 ? 'routes dégagées' : 'trafic normal');

  const exporte = { estNuit, EFFECTEURS, COMMUNES_SOS, disponibilite, facteurTrafic, libelleTrafic };
  if (typeof module !== 'undefined' && module.exports) module.exports = exporte;
  else racine.HORAIRES = exporte;
}(typeof window !== 'undefined' ? window : globalThis));
