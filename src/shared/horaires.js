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

  const exporte = { estNuit, EFFECTEURS, COMMUNES_SOS, disponibilite };
  if (typeof module !== 'undefined' && module.exports) module.exports = exporte;
  else racine.HORAIRES = exporte;
}(typeof window !== 'undefined' ? window : globalThis));
