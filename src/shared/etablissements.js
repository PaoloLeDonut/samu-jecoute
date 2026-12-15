// « Établissements remarquables » : EHPAD et écoles répertoriés dans le
// logiciel de régulation (Guide de régulation médicale, fiches « Appel
// provenant d'un EHPAD » et « Appel d'un milieu scolaire »). Quand le lieu
// d'intervention est localisé sur l'un d'eux, sa fiche s'affiche : accès de
// nuit, personnel présent, infirmière d'astreinte, médecin coordonnateur,
// chariot d'urgence, défibrillateur, protocoles.
// Établissements fictifs, placés dans de vraies communes de l'Hérault.
(function () {
  const ETABLISSEMENTS = [
    {
      id: 'EHPAD_OLIVIERS', type: 'EHPAD', nom: 'EHPAD Les Oliviers',
      adresse: 'EHPAD Les Oliviers, 14 avenue de Toulouse', commune: 'Montpellier', lat: 43.5952, lon: 3.8641,
      capacite: '82 lits, dont une unité protégée Alzheimer de 14 lits (2e étage)',
      acces: 'Entrée principale avenue de Toulouse. La nuit : interphone, code du portail 2580, l\'infirmière descend ouvrir.',
      jour: '2 infirmières, 9 aides-soignants ; médecin coordonnateur du lundi au vendredi',
      nuit: '1 infirmière de nuit et 2 aides-soignants',
      astreinte: 'Infirmière de nuit présente sur place',
      medecin: 'Dr Rey, médecin coordonnateur (jours ouvrés, 9 h – 17 h)',
      chariot: 'Salle de soins du 1er étage : oxygène, aspiration, glucagon, kit de perfusion',
      dae: 'Hall d\'accueil, rez-de-chaussée',
      protocoles: 'Directives anticipées et fiche de liaison urgences dans le classeur de chaque résident. Prescriptions anticipées de soins palliatifs.',
    },
    {
      id: 'EHPAD_GARRIGUE', type: 'EHPAD', nom: 'EHPAD La Garrigue',
      adresse: 'EHPAD La Garrigue, 3 chemin des Crozes', commune: 'Clermont-l\'Hérault', lat: 43.6243, lon: 3.4362,
      capacite: '54 lits, hébergement permanent et 4 places d\'hébergement temporaire',
      acces: 'Portail côté parking, sonnette « nuit ». Ascenseur au fond du hall.',
      jour: '1 infirmière, 6 aides-soignants ; médecin coordonnateur le mardi et le jeudi',
      nuit: '2 aides-soignants, pas d\'infirmière sur place',
      astreinte: 'Infirmière d\'astreinte à domicile, joignable par téléphone, sur place en 20 à 30 min',
      medecin: 'Dr Castel, médecin coordonnateur (mardi et jeudi)',
      chariot: 'Infirmerie du rez-de-chaussée, fermée à clé la nuit (clé chez l\'aide-soignant de garde)',
      dae: 'Couloir du rez-de-chaussée, près de la salle à manger',
      protocoles: 'Protocole chute et protocole hypoglycémie affichés à l\'infirmerie. Directives anticipées dans le dossier papier du résident.',
    },
    {
      id: 'EHPAD_TILLEULS', type: 'EHPAD', nom: 'Résidence Les Tilleuls',
      adresse: 'Résidence Les Tilleuls (EHPAD), 27 avenue Georges-Clemenceau', commune: 'Béziers', lat: 43.3418, lon: 3.2227,
      capacite: '96 lits, dont une unité de vie protégée de 12 lits',
      acces: 'Entrée par l\'avenue, interphone. Brancard : monte-charge à droite de l\'accueil.',
      jour: '3 infirmières, 12 aides-soignants ; médecin coordonnateur tous les jours ouvrés',
      nuit: '1 infirmière et 3 aides-soignants',
      astreinte: 'Infirmière de nuit sur place ; cadre de santé d\'astreinte joignable',
      medecin: 'Dr Pujol, médecin coordonnateur',
      chariot: 'Salle de soins de chaque étage ; scope et ECG au 1er étage',
      dae: 'Accueil et salle d\'animation',
      protocoles: 'ECG réalisable par l\'infirmière de nuit. Directives anticipées informatisées, imprimables.',
    },
    {
      id: 'EHPAD_EMBRUNS', type: 'EHPAD', nom: 'EHPAD Les Embruns',
      adresse: 'EHPAD Les Embruns, 8 rue du Mont-Saint-Clair', commune: 'Sète', lat: 43.4013, lon: 3.6905,
      capacite: '68 lits',
      acces: 'Rue en pente, stationnement difficile : se garer devant le portail, l\'aide-soignant ouvre.',
      jour: '2 infirmières, 8 aides-soignants ; médecin coordonnateur à mi-temps',
      nuit: '2 aides-soignants, pas d\'infirmière sur place',
      astreinte: 'Infirmière d\'astreinte mutualisée avec deux autres EHPAD, joignable par téléphone',
      medecin: 'Dr Benoît, médecin coordonnateur (matins)',
      chariot: 'Salle de soins du rez-de-chaussée',
      dae: 'Hall d\'entrée',
      protocoles: 'Classeur « urgences de nuit » à la salle de soins. Directives anticipées pour la moitié des résidents.',
    },
    {
      id: 'ECOLE_PLATANES', type: 'ECOLE', nom: 'Groupe scolaire des Platanes',
      adresse: 'Groupe scolaire des Platanes, 5 rue des Écoles', commune: 'Castelnau-le-Lez', lat: 43.6340, lon: 3.9010,
      capacite: 'École maternelle et élémentaire, 310 élèves',
      acces: 'Portail principal rue des Écoles ; la directrice attend les secours au portail.',
      jour: 'Directrice, enseignants, ATSEM ; infirmière scolaire le mardi',
      nuit: 'Établissement fermé',
      astreinte: 'Médecin scolaire de secteur (joignable par l\'inspection en journée)',
      medecin: 'Infirmière scolaire de secteur, présente le mardi',
      chariot: 'Trousse de secours et armoire à pharmacie au bureau de la direction',
      dae: 'Préau, à côté du gymnase',
      protocoles: '6 élèves avec un projet d\'accueil individualisé (PAI) : allergies graves (stylo d\'adrénaline rangé avec le PAI), asthme, épilepsie, diabète. Classeur PAI au bureau de la direction.',
    },
    {
      id: 'COLLEGE_GARRIGUES', type: 'ECOLE', nom: 'Collège des Garrigues',
      adresse: 'Collège des Garrigues, 2 avenue du Lycée', commune: 'Saint-Gély-du-Fesc', lat: 43.6923, lon: 3.8051,
      capacite: 'Collège, 640 élèves, demi-pension',
      acces: 'Entrée par la loge, le surveillant ouvre le portail des véhicules.',
      jour: 'Principal, CPE, infirmière scolaire tous les jours de 8 h à 16 h 30',
      nuit: 'Établissement fermé',
      astreinte: 'Principal adjoint (référent sécurité)',
      medecin: 'Infirmière scolaire du collège ; médecin scolaire de secteur',
      chariot: 'Infirmerie au rez-de-chaussée du bâtiment A',
      dae: 'Gymnase et loge',
      protocoles: '14 élèves avec un PAI (asthme, allergies, diabète de type 1, épilepsie) : traitements d\'urgence à l\'infirmerie.',
    },
  ];

  const R = 6371;
  const rad = (x) => (x * Math.PI) / 180;
  const distanceKm = (a, b) => {
    const dLat = rad(b.lat - a.lat);
    const dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  /** Établissement remarquable situé au lieu donné (à 80 m près), ou null. */
  function trouverEtablissement(lieu) {
    if (!lieu || typeof lieu.lat !== 'number' || typeof lieu.lon !== 'number') return null;
    return ETABLISSEMENTS.find((e) => distanceKm(e, lieu) <= 0.08) || null;
  }

  /** Lieu d'appel (format des variantes : adresse, commune, lat, lon) d'un établissement. */
  function lieu(id) {
    const e = ETABLISSEMENTS.find((x) => x.id === id);
    if (!e) throw new Error(`Établissement inconnu : ${id}`);
    return { adresse: e.adresse, commune: e.commune, lat: e.lat, lon: e.lon };
  }

  const api = { ETABLISSEMENTS, trouverEtablissement, lieu };
  if (typeof module !== 'undefined') module.exports = api;
  else window.ETABLISSEMENTS = api;
}());
