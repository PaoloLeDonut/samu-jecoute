// Engagements réflexes du SMUR (Guide de régulation médicale, SFMU/SUdF) :
// l'ARM envoie une équipe SMUR sans attendre l'avis du médecin régulateur,
// l'en informe aussitôt, puis lui passe l'appel.
(function () {
  const INDICATIONS = [
    'Arrêt cardiaque de type « mort subite » (pas une découverte de corps)',
    'Accident à cinétique élevée (défenestration, projection…)',
    'Piéton ou deux-roues inerte après un accident',
    'Écrasement d\'un membre ou du tronc, ensevelissement complet',
    'Pendaison très récente, personne dépendue',
    'Plaie par arme à feu (tête, tronc) ou par arme blanche (cou, thorax, ventre) avec détresse',
    'Section complète d\'un membre au-dessus de la main ou du pied',
    'Accident grave de machine agricole',
    'Électrisation à haute tension ou foudroiement',
    'Noyade récente, victime sortie de l\'eau en détresse',
    'Accouchement : bébé né ou partie de l\'enfant visible',
  ];

  // Motifs concernés quand la situation est une urgence vitale absolue (P0).
  const MOTIFS = /^(ACR0\d|AVP0[12]|TRAU0[2389]|TRAU1[01]|CIRC0[34678]|PSY02|OBS0[1-4])/;

  /** La variante relève-t-elle d'un départ réflexe SMUR décidé par l'ARM ? */
  function estReflexeSmur(scenario, variante) {
    if (!scenario || !variante) return false;
    if (variante.reflexe !== undefined) return !!variante.reflexe;
    if (scenario.origines || scenario.ligne || variante.novi || scenario.rare) return false;
    return variante.attendu.priorite === 'P0' && MOTIFS.test(String(variante.attendu.motif));
  }

  const api = { INDICATIONS, estReflexeSmur };
  if (typeof module !== 'undefined') module.exports = api;
  else window.DEPARTS_REFLEXES = api;
}());
