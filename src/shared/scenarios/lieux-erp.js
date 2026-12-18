// Lieux recevant du public et voie publique de l'Hérault (coordonnées
// approchées), pour les scénarios « lieux publics ».

const L = (adresse, commune, lat, lon) => ({ adresse, commune, lat, lon });

// ---- Lieux réels de l'Hérault -------------------------------------------------
const GARES = [
  L('Gare Saint-Roch, place Auguste-Gibert', 'Montpellier', 43.6047, 3.8807),
  L('Gare de Sète, place André-Cambon', 'Sète', 43.4128, 3.6966),
  L('Gare de Béziers, boulevard de Verdun', 'Béziers', 43.3361, 3.2193),
  L('Gare d\'Agde, rue Jean-Jacques-Rousseau', 'Agde', 43.3172, 3.4706),
  L('Gare de Lunel, place de la Gare', 'Lunel', 43.6755, 4.1338),
];
const CENTRES_COMMERCIAUX = [
  L('Centre commercial Polygone, 1 rue des Pertuisanes', 'Montpellier', 43.6081, 3.8851),
  L('Odysseum, 2 place de Lisbonne', 'Montpellier', 43.6038, 3.9196),
  L('Centre commercial Trifontaine, avenue de Montpellier', 'Saint-Jean-de-Védas', 43.5794, 3.8370),
  L('Centre commercial Polygone Béziers, rue du Président-Wilson', 'Béziers', 43.3486, 3.2369),
];
const PISCINES = [
  L('Piscine olympique d\'Antigone, 195 avenue Jacques-Cartier', 'Montpellier', 43.6077, 3.8924),
  L('Centre aquatique Néréides, avenue de la Mer', 'Lattes', 43.5703, 3.9070),
  L('Piscine Fonquerne, avenue Jean-Mermoz', 'Béziers', 43.3500, 3.2325),
  L('Piscine Fonserannes, rue du Moulin', 'Sète', 43.4071, 3.6844),
];
const ECOLES = [
  L('Collège Clémence-Royer, 3 rue Saint-Priest', 'Montpellier', 43.6219, 3.8606),
  L('Lycée Joffre, 150 allée de la Citadelle', 'Montpellier', 43.6143, 3.8826),
  L('École Jules-Ferry, rue Jules-Ferry', 'Béziers', 43.3462, 3.2218),
  L('Collège Paul-Valéry, avenue Victor-Hugo', 'Sète', 43.4045, 3.6913),
  L('Groupe scolaire Pasteur, rue Pasteur', 'Lunel', 43.6748, 4.1352),
];
const A9 = [
  L('Autoroute A9, sens Nîmes vers Montpellier, PR 92', 'Vendargues', 43.6562, 3.9741),
  L('Autoroute A9, aire de Fabrègues, sens Espagne', 'Fabrègues', 43.5476, 3.7907),
  L('Autoroute A9, sortie 35 Béziers-Est', 'Villeneuve-lès-Béziers', 43.3393, 3.2873),
  L('Autoroute A9, aire de Mèze-Loupian', 'Mèze', 43.4448, 3.6215),
  L('Autoroute A75, échangeur de Clermont-l\'Hérault', 'Clermont-l\'Hérault', 43.6271, 3.4224),
];
const SALLES = [
  L('Zénith Sud, avenue Albert-Einstein', 'Montpellier', 43.6064, 3.9269),
  L('Sud de France Arena, route de la Foire', 'Pérols', 43.5714, 3.9461),
  L('Stade de la Mosson, avenue de Heidelberg', 'Montpellier', 43.6222, 3.8122),
  L('Le Corum, esplanade Charles-de-Gaulle', 'Montpellier', 43.6139, 3.8818),
];
const RESTAURANTS = [
  L('Restaurant Le Grand Café, place de la Comédie', 'Montpellier', 43.6085, 3.8797),
  L('Brasserie du port, quai Général-Durand', 'Sète', 43.40040, 3.69675),
  L('Restaurant Les Halles, place Pierre-Sémard', 'Béziers', 43.3433, 3.2140),
  L('Pizzeria du Port, quai Georges-Pompidou', 'La Grande-Motte', 43.5596, 4.0839),
];
const PLAGES = [
  L('Plage de Palavas, rive gauche, poste de secours n° 2', 'Palavas-les-Flots', 43.5278, 3.9339),
  L('Plage du Lido, poste de secours des Trois-Digues', 'Sète', 43.36693, 3.61583),
  L('Grande plage, avenue Robert-Fages', 'La Grande-Motte', 43.5573, 4.0748),
  L('Plage Richelieu, Cap d\'Agde', 'Agde', 43.27524, 3.49965),
  L('Plage de Carnon, avenue Grassion-Cibrand', 'Mauguio', 43.54562, 3.98825),
];
const SPECTACLES = [
  L('Cinéma Gaumont Comédie, place de la Comédie', 'Montpellier', 43.6088, 3.8790),
  L('Opéra Comédie, 11 boulevard Victor-Hugo', 'Montpellier', 43.6081, 3.8794),
  L('Théâtre Molière, avenue Victor-Hugo', 'Sète', 43.4043, 3.6939),
  L('Cinéma Le Royal, rue Solférino', 'Béziers', 43.3427, 3.2147),
];
const BUREAUX = [
  L('Immeuble Le Triangle, 26 allée Jules-Milhau', 'Montpellier', 43.6082, 3.8823),
  L('Parc Eureka, 97 rue de Freyr', 'Montpellier', 43.5935, 3.8505),
  L('Zone d\'activités du Millénaire, 1 place Pierre-Renaudel', 'Montpellier', 43.6153, 3.9116),
  L('Hôtel de ville, 1 place Georges-Frêche', 'Montpellier', 43.5986, 3.8963),
];
const CHANTIERS = [
  L('Chantier de la ZAC Port Marianne, rue de la Restanque', 'Montpellier', 43.5956, 3.9030),
  L('Chantier route de Ganges', 'Saint-Gély-du-Fesc', 43.6905, 3.8063),
  L('Chantier avenue de la Méditerranée', 'Béziers', 43.3302, 3.2353),
  L('Chantier rue des Vignes', 'Castelnau-le-Lez', 43.6355, 3.9007),
];
const TRANSPORTS = [
  L('Arrêt de tram Corum, ligne 1', 'Montpellier', 43.6136, 3.8823),
  L('Arrêt de tram Place de l\'Europe, ligne 1', 'Montpellier', 43.6075, 3.8929),
  L('Gare routière, place du Onze-Novembre', 'Béziers', 43.3402, 3.2183),
  L('Arrêt de bus Mosson, ligne 15', 'Montpellier', 43.6206, 3.8187),
];
const AEROPORT = [
  L('Aéroport Montpellier-Méditerranée, hall A', 'Mauguio', 43.5783, 3.9611),
  L('Aéroport de Béziers-Cap d\'Agde, hall', 'Portiragnes', 43.3236, 3.3541),
];
const FETES = [
  L('Fête foraine, esplanade Charles-de-Gaulle', 'Montpellier', 43.6122, 3.8812),
  L('Marché des Arceaux, boulevard des Arceaux', 'Montpellier', 43.6113, 3.8664),
  L('Marché du samedi, allées Paul-Riquet', 'Béziers', 43.3418, 3.2160),
  L('Halles de Sète, rue Gambetta', 'Sète', 43.4031, 3.6948),
];
const CLUBS = [
  L('Stade Yves-du-Manoir, avenue du Pirée', 'Montpellier', 43.5970, 3.8955),
  L('Complexe sportif de Grammont, route de Mauguio', 'Montpellier', 43.6137, 3.9389),
  L('Stade de la Méditerranée, avenue des Olympiades', 'Béziers', 43.3317, 3.2463),
  L('Tennis club, chemin de la Pompignane', 'Castelnau-le-Lez', 43.6301, 3.9017),
];
const CAMPINGS = [
  L('Camping Le Clos de la Grande-Motte, avenue de la Petite-Motte', 'La Grande-Motte', 43.5651, 4.0644),
  L('Camping La Tamarissière, rue du Commandant-Malet', 'Agde', 43.2926, 3.4523),
  L('Hôtel Ibis, 9 rue du Grand-Saint-Jean', 'Montpellier', 43.6057, 3.8810),
  L('Camping Les Mouettes, route de Palavas', 'Lattes', 43.55732, 3.91650),
];
const RUES = [
  L('Place de la Comédie, devant l\'Opéra', 'Montpellier', 43.6084, 3.8798),
  L('Rue de la Loge', 'Montpellier', 43.6098, 3.8774),
  L('Allées Paul-Riquet, devant le théâtre', 'Béziers', 43.3420, 3.2155),
  L('Quai de la Résistance', 'Sète', 43.4021, 3.6992),
  L('Cours Gambetta', 'Montpellier', 43.6061, 3.8714),
];
const SALLES_FETES = [
  L('Salle des fêtes, avenue de la Gare', 'Mauguio', 43.6162, 4.0093),
  L('Domaine de réception Les Oliviers, route de Pignan', 'Saint-Georges-d\'Orques', 43.6085, 3.7807),
  L('Salle polyvalente, rue des Écoles', 'Pézenas', 43.4590, 3.4231),
  L('Mas de réception, chemin de la Mer', 'Lunel', 43.6640, 4.1203),
];
const UNIVERSITES = [
  L('Université Paul-Valéry, route de Mende', 'Montpellier', 43.6317, 3.8698),
  L('Faculté des sciences, place Eugène-Bataillon', 'Montpellier', 43.6318, 3.8618),
  L('Bibliothèque universitaire Richter, rue Vendémiaire', 'Montpellier', 43.6031, 3.8980),
  L('IUT de Béziers, 3 place du 14-Juillet', 'Béziers', 43.3429, 3.2179),
];
const STATIONS = [
  L('Parking du centre commercial, avenue de Palavas', 'Lattes', 43.5795, 3.9083),
  L('Station-service, route de Montpellier', 'Lunel', 43.6713, 4.1124),
  L('Parking du supermarché, avenue de Toulouse', 'Montpellier', 43.5913, 3.8481),
  L('Station-service, boulevard de l\'Hôpital', 'Sète', 43.4088, 3.6795),
];

module.exports = { GARES, CENTRES_COMMERCIAUX, PISCINES, ECOLES, A9, SALLES, RESTAURANTS, PLAGES, SPECTACLES, BUREAUX, CHANTIERS, TRANSPORTS, AEROPORT, FETES, CLUBS, CAMPINGS, RUES, SALLES_FETES, UNIVERSITES, STATIONS };
