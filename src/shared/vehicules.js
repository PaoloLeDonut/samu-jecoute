// Flotte de départ. Statuts possibles : disponible, engage, sur_place,
// transport, indisponible (seul "disponible" est utilisé pour l'instant).

const VEHICULES_INITIAUX = [
  { id: 'SMUR1', nom: 'SMUR 1', type: 'SMUR', base: 'CH Saint-Martin' },
  { id: 'SMUR2', nom: 'SMUR 2', type: 'SMUR', base: 'CH Saint-Martin' },
  { id: 'UMH1', nom: 'UMH 1', type: 'UMH', base: 'CH Saint-Martin' },
  { id: 'AP1', nom: 'Ambulance privée 1', type: 'Ambulance', base: 'Ambulances du Centre' },
  { id: 'AP2', nom: 'Ambulance privée 2', type: 'Ambulance', base: 'Ambulances du Centre' },
  { id: 'VSAV1', nom: 'VSAV 1', type: 'VSAV', base: 'CIS Saint-Martin' },
  { id: 'VSAV2', nom: 'VSAV 2', type: 'VSAV', base: 'CIS Nord' },
  { id: 'MG1', nom: 'Médecin de garde', type: 'Médecin', base: 'Maison médicale' },
];

function creerFlotte() {
  return VEHICULES_INITIAUX.map((v) => ({
    ...v,
    statut: 'disponible',
    dossierId: null,
    depuisA: null, // heure du dernier changement de statut
    arriveeA: null, // heure d'arrivée prévue sur place
  }));
}

module.exports = { VEHICULES_INITIAUX, creerFlotte };
