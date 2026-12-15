// Établissements de santé de l'Hérault proposés à l'orientation.
// Coordonnées approximatives (à quelques centaines de mètres près).
// services : SAU (urgences adultes), SAU_PED (urgences pédiatriques),
// DECHOC (déchocage / SAUV), USIC, UNV (neurovasculaire), MATER (maternité),
// REA (réanimation), PSY (psychiatrie : accueil et hospitalisation),
// OPHTALMO (urgences ophtalmologiques), MAIN (SOS Mains : chirurgie de la
// main), NEUROCHIR (neurochirurgie).

const HOPITAUX = [
  { id: 'CHU_LAP', nom: 'CHU Montpellier — Lapeyronie', court: 'CHU Lapeyronie', commune: 'Montpellier', lat: 43.6317, lon: 3.8519, type: 'CHU', services: ['SAU', 'DECHOC', 'BLOC', 'REA', 'USIC', 'BRULES', 'PSY'] },
  { id: 'CHU_GDC', nom: 'CHU Montpellier — Gui de Chauliac', court: 'CHU Gui de Chauliac', commune: 'Montpellier', lat: 43.6302, lon: 3.8568, type: 'CHU', services: ['UNV', 'REA', 'NEUROCHIR', 'OPHTALMO'] },
  { id: 'CHU_ADV', nom: 'CHU Montpellier — Arnaud de Villeneuve', court: 'CHU A. de Villeneuve', commune: 'Montpellier', lat: 43.6374, lon: 3.8478, type: 'CHU', services: ['SAU_PED', 'MATER', 'USIC', 'REA'] },
  { id: 'CH_BEZ', nom: 'CH Béziers', court: 'CH Béziers', commune: 'Béziers', lat: 43.3530, lon: 3.2343, type: 'CH', services: ['SAU', 'SAU_PED', 'DECHOC', 'BLOC', 'REA', 'USIC', 'UNV', 'MATER', 'PSY', 'OPHTALMO'] },
  { id: 'CH_SET', nom: 'CH du Bassin de Thau — Sète', court: 'CH Sète', commune: 'Sète', lat: 43.4036, lon: 3.6924, type: 'CH', services: ['SAU', 'SAU_PED', 'MATER', 'USIC', 'PSY'] },
  { id: 'CH_LUN', nom: 'CH Lunel', court: 'CH Lunel', commune: 'Lunel', lat: 43.6744, lon: 4.1348, type: 'CH', services: [] },
  { id: 'CH_CLE', nom: 'CH Clermont-l\'Hérault', court: 'CH Clermont', commune: 'Clermont-l\'Hérault', lat: 43.6271, lon: 3.4318, type: 'CH', services: ['SAU'] },
  { id: 'CH_LOD', nom: 'CH Lodève', court: 'CH Lodève', commune: 'Lodève', lat: 43.7302, lon: 3.3195, type: 'CH', services: [] },
  { id: 'CH_PEZ', nom: 'Hôpital de Pézenas', court: 'Hôp. Pézenas', commune: 'Pézenas', lat: 43.4592, lon: 3.4229, type: 'CH', services: [] },
  { id: 'CH_BED', nom: 'Hôpital de Bédarieux', court: 'Hôp. Bédarieux', commune: 'Bédarieux', lat: 43.6158, lon: 3.1572, type: 'CH', services: [] },
  { id: 'CH_AGD', nom: 'Hôpital Saint-Loup — Agde', court: 'Hôp. Agde', commune: 'Agde', lat: 43.3130, lon: 3.4741, type: 'CH', services: [] },
  { id: 'CH_GAN', nom: 'CH Ganges', court: 'CH Ganges', commune: 'Ganges', lat: 43.9345, lon: 3.7082, type: 'CH', services: [] },
  { id: 'CL_MIL', nom: 'Clinique du Millénaire', court: 'Cl. Millénaire', commune: 'Montpellier', lat: 43.6033, lon: 3.9087, type: 'Clinique', services: ['SAU', 'USIC'] },
  { id: 'CL_SJE', nom: 'Clinique Saint-Jean', court: 'Cl. Saint-Jean', commune: 'Saint-Jean-de-Védas', lat: 43.5741, lon: 3.8321, type: 'Clinique', services: ['SAU', 'MAIN'] },
  { id: 'CL_SRO', nom: 'Polyclinique Saint-Roch', court: 'Pcl. Saint-Roch', commune: 'Montpellier', lat: 43.5962, lon: 3.8860, type: 'Clinique', services: ['SAU', 'MATER'] },
  { id: 'CL_BSO', nom: 'Clinique Beau Soleil', court: 'Cl. Beau Soleil', commune: 'Montpellier', lat: 43.6049, lon: 3.8606, type: 'Clinique', services: [] },
  { id: 'CL_CHA', nom: 'Polyclinique Champeau', court: 'Pcl. Champeau', commune: 'Béziers', lat: 43.3423, lon: 3.2231, type: 'Clinique', services: ['SAU', 'MATER', 'MAIN'] },
  { id: 'CL_CAU', nom: 'Clinique Causse', court: 'Cl. Causse', commune: 'Colombiers', lat: 43.3150, lon: 3.1370, type: 'Clinique', services: [] },
  { id: 'CHU_COL', nom: 'CHU Montpellier — La Colombière (psychiatrie)', court: 'CHU La Colombière', commune: 'Montpellier', lat: 43.6390, lon: 3.8440, type: 'CHU', services: ['PSY'] },
  // Hors département : pas de caisson hyperbare dans l'Hérault, le Gard ou
  // l'Aveyron ; les plus proches sont à Avignon et à Perpignan (positions
  // approximatives).
  { id: 'CL_UV5', nom: 'Polyclinique Urbain V — Avignon (caisson hyperbare)', court: 'Pcl. Urbain V Avignon', commune: 'Avignon', lat: 43.9339, lon: 4.8401, type: 'Clinique', services: ['CAISSON'] },
  { id: 'CH_PER', nom: 'CH de Perpignan (caisson hyperbare)', court: 'CH Perpignan', commune: 'Perpignan', lat: 42.7086, lon: 2.8822, type: 'CH', services: ['SAU', 'CAISSON'] },
  { id: 'CL_STH', nom: 'Clinique Sainte-Thérèse', court: 'Cl. Sainte-Thérèse', commune: 'Sète', lat: 43.3986, lon: 3.6752, type: 'Clinique', services: ['SAU'] },
];

const LIBELLES_SERVICES = {
  SAU: 'Urgences', SAU_PED: 'Urg. pédiatriques', DECHOC: 'Déchocage', USIC: 'USIC',
  UNV: 'UNV', MATER: 'Maternité', REA: 'Réanimation', BRULES: 'Centre des brûlés', CAISSON: 'Caisson hyperbare',
  PSY: 'Psychiatrie', OPHTALMO: 'Urg. ophtalmo', MAIN: 'SOS Mains', NEUROCHIR: 'Neurochirurgie', BLOC: 'Bloc opératoire',
};

module.exports = { HOPITAUX, LIBELLES_SERVICES };
