// Moyens engageables de l'Hérault : VSAV et VLSM (SDIS 34), SMUR (VLM),
// ambulances de réanimation (AR), aérien, et ambulances privées (ASSU)
// par secteur de garde.

const geo = require('./geo');
const ITINERAIRE = require('./itineraire');
const { HOPITAUX } = require('./hopitaux');

// Caractéristiques par type de moyen.
//   declenchementS : délai avant le départ (alerte, habillage, départ)
//   vitesseKmh     : vitesse moyenne en intervention
//   detour         : rapport route / vol d'oiseau (1 = ligne droite)
//   transporte     : peut transporter un patient
//   medicalise     : équipe médicale à bord (AR, hélico SMUH et Dragon
//                    font à la fois SMUR et transport)
const TYPES_MOYENS = {
  VSAV: { label: 'VSAV', categorie: 'SUAP', declenchementS: 150, vitesseKmh: 70, detour: 1.3, transporte: true, medicalise: false },
  VLSM: { label: 'VLSM', categorie: 'SSSM', declenchementS: 180, vitesseKmh: 75, detour: 1.3, transporte: false, medicalise: false },
  VLM: { label: 'VLM', categorie: 'SMUR', declenchementS: 90, vitesseKmh: 85, detour: 1.3, transporte: false, medicalise: true },
  AR: { label: 'AR', categorie: 'UMH', declenchementS: 120, vitesseKmh: 75, detour: 1.3, transporte: true, medicalise: true },
  AR_PED: { label: 'AR PED', categorie: 'PEDIA', declenchementS: 150, vitesseKmh: 75, detour: 1.3, transporte: true, medicalise: true },
  HELI: { label: 'HÉLI', categorie: 'SMUH', declenchementS: 600, vitesseKmh: 230, detour: 1, transporte: true, medicalise: true },
  DRAGON: { label: 'DRAGON', categorie: 'GHSC', declenchementS: 900, vitesseKmh: 230, detour: 1, transporte: true, medicalise: true },
  ASSU: { label: 'ASSU', categorie: 'ADRU', declenchementS: 420, vitesseKmh: 60, detour: 1.3, transporte: true, medicalise: false },
};

// Familles pour les filtres de l'interface.
const FAMILLES = {
  SMUR: ['VLM', 'AR', 'AR_PED'],
  SP: ['VSAV', 'VLSM'],
  ASSU: ['ASSU'],
  AERO: ['HELI', 'DRAGON'],
};

// Casernes (CIS) : code → [nom, position réelle de la caserne]. Coordonnées
// issues de l'IGN BD TOPO (zones d'activité « Caserne de pompiers », Hérault).
const CIS = {
  SALV: ['CIS La Salvetat', { lat: 43.60309, lon: 2.69739 }],
  BEDA: ['CIS Bédarieux', { lat: 43.60995, lon: 3.17287 }],
  PAIL: ['CIS Paillade', { lat: 43.63126, lon: 3.82338 }],
  FLOR: ['CIS Florensac', { lat: 43.38594, lon: 3.479 }],
  SETE: ['CIS Sète', { lat: 43.40685, lon: 3.66491 }],
  MTAU: ['CIS Montaubérou', { lat: 43.61148, lon: 3.91712 }],
  SMAR: ['CIS St Martin de Londres', { lat: 43.79277, lon: 3.73617 }],
  CESS: ['CIS Cessenon-sur-Orb', { lat: 43.45079, lon: 3.05405 }],
  SETI: ['CIS St Etienne d\'Albagnan', { lat: 43.53557, lon: 2.85906 }],
  RIOL: ['CIS Riols', { lat: 43.50834, lon: 2.79353 }],
  SCHI: ['CIS St Chinian', { lat: 43.42135, lon: 2.93293 }],
  SERI: ['CIS Sérignan', { lat: 43.26763, lon: 3.28 }],
  MTAG: ['CIS Montagnac', { lat: 43.47404, lon: 3.49078 }],
  PUIS: ['CIS Puisserguier', { lat: 43.36619, lon: 3.05058 }],
  MTAD: ['CIS Montady', { lat: 43.33222, lon: 3.13762 }],
  OLON: ['CIS Olonzac', { lat: 43.28475, lon: 2.74368 }],
  STHI: ['CIS St Thibéry', { lat: 43.39407, lon: 3.41629 }],
  MONS: ['CIS Mons la Trivalle', { lat: 43.56523, lon: 2.97342 }],
  PEZN: ['CIS Pézenas', { lat: 43.46062, lon: 3.40888 }],
  LUNA: ['CIS Lunas', { lat: 43.70493, lon: 3.18377 }],
  LAMA: ['CIS Lamalou-les-Bains', { lat: 43.5975, lon: 3.0815 }],
  ASSA: ['CIS Assas', { lat: 43.70841, lon: 3.91184 }],
  CAYL: ['CIS Le Caylar', { lat: 43.85898, lon: 3.31931 }],
  GANG: ['CIS Ganges', { lat: 43.93134, lon: 3.70973 }],
  AGDE: ['CIS Agde', { lat: 43.31045, lon: 3.4936 }],
  LUNE: ['CIS Lunel', { lat: 43.66409, lon: 4.12505 }],
  FABR: ['CIS Fabrègues', { lat: 43.56008, lon: 3.79476 }],
  CORN: ['CIS Corneilhan', { lat: 43.40087, lon: 3.19018 }],
  CLAR: ['CIS Claret', { lat: 43.85799, lon: 3.91145 }],
  CAPE: ['CIS Capestang', { lat: 43.32559, lon: 3.04747 }],
  FRON: ['CIS Frontignan', { lat: 43.44013, lon: 3.75882 }],
  PIGN: ['CIS Pignan', { lat: 43.58063, lon: 3.75777 }],
  CLER: ['CIS Clermont-l\'Hérault', { lat: 43.62007, lon: 3.45443 }],
  LODE: ['CIS Lodève', { lat: 43.73395, lon: 3.31264 }],
  MTBL: ['CIS Montblanc', { lat: 43.39274, lon: 3.37667 }],
  CRUZ: ['CIS Cruzy-Quarante', { lat: 43.35305, lon: 2.94499 }],
  NISS: ['CIS Nissan-lez-Ensérune', { lat: 43.28549, lon: 3.13195 }],
  SGER: ['CIS St Gervais sur Mare', { lat: 43.66219, lon: 3.03038 }],
  FELI: ['CIS Félines-Minervois', { lat: 43.32989, lon: 2.59984 }],
  GRAN: ['CIS Grande Motte', { lat: 43.56809, lon: 4.07259 }],
  MARS: ['CIS Marsillargues', { lat: 43.66725, lon: 4.17647 }],
  VALR: ['CIS Valras-Plage', { lat: 43.24779, lon: 3.2897 }],
  MURV: ['CIS Murviel-lès-Béziers', { lat: 43.43469, lon: 3.14199 }],
  SERV: ['CIS Servian', { lat: 43.42242, lon: 3.31473 }],
  CAZB: ['CIS Cazouls-lès-Béziers', { lat: 43.38316, lon: 3.103 }],
  SMAT: ['CIS St Mathieu de Tréviers', { lat: 43.76266, lon: 3.87283 }],
  LOUP: ['CIS Loupian', { lat: 43.4495, lon: 3.61943 }],
  COUR: ['CIS Cournonterral', { lat: 43.55862, lon: 3.72749 }],
  MTBA: ['CIS Montbazin', { lat: 43.51265, lon: 3.70204 }],
  SIRA: ['CIS Siran', { lat: 43.31498, lon: 2.66389 }],
  BEZI: ['CIS Béziers', { lat: 43.35168, lon: 3.22062 }],
  MIRE: ['CIS Mireval', { lat: 43.51174, lon: 3.8034 }],
  POUG: ['CIS Le Pouget', { lat: 43.59134, lon: 3.52877 }],
  SPAR: ['CIS St Pargoire', { lat: 43.52665, lon: 3.52869 }],
  BOUZ: ['CIS Bouzigues', { lat: 43.45186, lon: 3.65361 }],
  PALA: ['CIS Palavas', { lat: 43.53062, lon: 3.93216 }],
  GIGN: ['CIS Gignac', { lat: 43.65546, lon: 3.55115 }],
  BESS: ['CIS Bessan', { lat: 43.37204, lon: 3.42347 }],
  MEZE: ['CIS Mèze', { lat: 43.42368, lon: 3.60264 }],
  CEIL: ['CIS Ceilhes-et-Rocozels', { lat: 43.80511, lon: 3.10991 }],
  BALA: ['CIS Balaruc', { lat: 43.44337, lon: 3.69226 }],
  ANIA: ['CIS Aniane', { lat: 43.68641, lon: 3.58542 }],
  GIGE: ['CIS Gigean', { lat: 43.50224, lon: 3.71248 }],
  PAUL: ['CIS Paulhan', { lat: 43.53882, lon: 3.45794 }],
  CAST: ['CIS Castries', { lat: 43.68001, lon: 3.9746 }],
  MAGA: ['CIS Magalas', { lat: 43.46809, lon: 3.20011 }],
  SPON: ['CIS St Pons de Thomières', { lat: 43.49113, lon: 2.75961 }],
};

// VSAV : [indicatif, code CIS, indisponible au départ ?]
const VSAV = [
  ['VSAVHR_115', 'SALV'], ['VSAVTT_101', 'BEDA'], ['VSAV_153', 'PAIL', true], ['VSAV_157', 'FLOR', true],
  ['VSAV_159', 'SETE', true], ['VSAV_161', 'MTAU', true], ['VSAV_164', 'SMAR'], ['VSAV_171', 'CESS'],
  ['VSAV_172', 'SETI'], ['VSAV_173', 'RIOL'], ['VSAV_174', 'SCHI'], ['VSAV_175', 'SERI'],
  ['VSAV_177', 'MTAG'], ['VSAV_179', 'PUIS'], ['VSAV_180', 'MTAD'], ['VSAV_183', 'OLON'],
  ['VSAV_184', 'STHI'], ['VSAV_185', 'FLOR'], ['VSAV_188', 'MONS'], ['VSAV_189', 'PEZN'],
  ['VSAV_190', 'LUNA'], ['VSAV_191', 'LAMA'], ['VSAV_192', 'SERI'], ['VSAV_193', 'ASSA'],
  ['VSAV_194', 'CAYL'], ['VSAV_195', 'GANG'], ['VSAV_196', 'AGDE'], ['VSAV_198', 'MTAU', true],
  ['VSAV_200', 'LUNE'], ['VSAV_202', 'FABR'], ['VSAV_203', 'LUNE'], ['VSAV_204', 'CORN'],
  ['VSAV_205', 'CLAR'], ['VSAV_206', 'CAPE'], ['VSAV_207', 'FRON'], ['VSAV_208', 'PIGN'],
  ['VSAV_209', 'CLER'], ['VSAV_210', 'PAIL', true], ['VSAV_212', 'LODE'], ['VSAV_213', 'SETE'],
  ['VSAV_214', 'MTBL'], ['VSAV_215', 'CRUZ'], ['VSAV_216', 'SCHI'], ['VSAV_217', 'NISS'],
  ['VSAV_218', 'LODE'], ['VSAV_219', 'SGER'], ['VSAV_220', 'FELI'], ['VSAV_221', 'GRAN'],
  ['VSAV_222', 'MARS'], ['VSAV_223', 'VALR'], ['VSAV_224', 'MURV'], ['VSAV_225', 'SALV'],
  ['VSAV_226', 'SERV'], ['VSAV_227', 'SMAR'], ['VSAV_228', 'AGDE'], ['VSAV_229', 'CAZB'],
  ['VSAV_230', 'SMAT'], ['VSAV_231', 'LOUP'], ['VSAV_232', 'PIGN'], ['VSAV_233', 'ASSA'],
  ['VSAV_234', 'COUR'], ['VSAV_235', 'MTAU'], ['VSAV_236', 'PAIL'], ['VSAV_237', 'SETE'],
  ['VSAV_238', 'MTBA'], ['VSAV_239', 'FABR'], ['VSAV_240', 'SIRA'], ['VSAV_241', 'BEZI'],
  ['VSAV_242', 'MIRE'], ['VSAV_243', 'POUG'], ['VSAV_244', 'SPAR'], ['VSAV_245', 'BOUZ'],
  ['VSAV_246', 'SETE'], ['VSAV_248', 'PALA'], ['VSAV_249', 'GIGN'], ['VSAV_250', 'FLOR'],
  ['VSAV_251', 'MTAD'], ['VSAV_252', 'BESS'], ['VSAV_253', 'AGDE'], ['VSAV_254', 'BEZI'],
  ['VSAV_255', 'MEZE'], ['VSAV_256', 'GRAN'], ['VSAV_257', 'MTAU'], ['VSAV_258', 'PAIL'],
  ['VSAV_259', 'PEZN'], ['VSAV_260', 'CEIL'], ['VSAV_261', 'BALA'], ['VSAV_262', 'ANIA'],
  ['VSAV_263', 'GANG'], ['VSAV_264', 'GIGE'], ['VSAV_265', 'FRON'], ['VSAV_266', 'PAUL'],
  ['VSAV_267', 'AGDE'], ['VSAV_268', 'BEZI'], ['VSAV_269', 'CAST'], ['VSAV_270', 'CLER'],
  ['VSAV_271', 'LUNE'], ['VSAV_272', 'MTAU'], ['VSAV_273', 'PAIL'], ['VSAV_274', 'PALA'],
  ['VSAV_275', 'SERI'], ['VSAV_276', 'BEDA'], ['VSAV_277', 'MAGA'], ['VSAV_278', 'SPON'],
  ['VSAV_279', 'LODE'], ['VSAV_280', 'OLON'],
];

// VLSM (infirmiers sapeurs-pompiers) : [indicatif, code CIS, catégorie]
const VLSM = [
  ['VLSM_019', 'SERV'], ['VLSM_020', 'ASSA'], ['VLSM_021', 'SERI'], ['VLSM_027', 'SETI'],
  ['VLSM_032', 'AGDE', 'SMUR'], ['VLSM_034', 'MTAD'], ['VLSM_041', 'COUR'], ['VLSM_045', 'SMAR'],
  ['VLSM_047', 'ANIA'], ['VLSM_050', 'GIGN'], ['VLSM_051', 'MIRE'], ['VLSM_055', 'SPAR'],
  ['VLSM_056', 'BALA'], ['VLSM_059', 'MURV'], ['VLSM_060', 'PAUL'], ['VLSM_061', 'CLER'],
  ['VLSM_062', 'SMAT'], ['VLSM_063', 'MEZE'], ['VLSM_064', 'OLON'], ['VLSM_067', 'BESS'],
  ['VLSM_069', 'FRON'], ['VLSM_071', 'BEDA'], ['VLSM_072', 'PUIS'], ['VLSM_073', 'LAMA'],
  ['VLSM_074', 'SPON'], ['VLSM_075', 'PAIL'], ['VLSM_076', 'PALA'], ['VLSM_077', 'SETE', 'SMUR'],
  ['VLSM_079', 'BOUZ'], ['VLSM_083', 'MTAU'], ['VLSM_084', 'BEZI'],
];

// Les SMUR partent de leur hôpital, comme les VSAV de leur caserne.
const hopital = (id) => { const h = HOPITAUX.find((x) => x.id === id); return { lat: h.lat, lon: h.lon }; };
const SMUR_MTP = hopital('CHU_LAP');
const SMUR_BEZ = hopital('CH_BEZ');

// SMUR : [indicatif, type, base, position]
const SMUR = [
  ['VLM_COEUR_DHERAULT', 'VLM', 'SMUR Cœur d\'Hérault (CH Clermont)', hopital('CH_CLE')],
  ['VLM_GANGES', 'VLM', 'SMUR Ganges (CH Ganges)', hopital('CH_GAN')],
  ['VLM_LUNEL', 'VLM', 'SMUR Lunel (CH Lunel)', hopital('CH_LUN')],
  ['VLM_SIN_14', 'VLM', 'SMUR Montpellier', SMUR_MTP],
  ['VLM_SIN_15', 'VLM', 'SMUR Montpellier', SMUR_MTP],
  ['VLM_SIN_22', 'VLM', 'SMUR Montpellier', SMUR_MTP],
  ['VLM_SIN_80', 'VLM', 'SMUR Béziers', SMUR_BEZ],
  ['VLM_SIN_87', 'VLM', 'SMUR Béziers', SMUR_BEZ],
  ['AR_BEZIERS', 'AR', 'SMUR Béziers', SMUR_BEZ],
  ['AR_PED_SIN_37', 'AR_PED', 'SMUR Montpellier', SMUR_MTP],
  ['AR_SIN_31', 'AR', 'SMUR Montpellier', SMUR_MTP],
  ['AR_SIN_32', 'AR', 'SMUR Montpellier', SMUR_MTP],
  ['AR_SIN_33', 'AR', 'SMUR Montpellier', SMUR_MTP],
  ['SIN_HELICO', 'HELI', 'Héliport CHU Lapeyronie', SMUR_MTP],
  ['DRAGON_34', 'DRAGON', 'Base Sécurité civile Montpellier-Méditerranée', { lat: 43.5762, lon: 3.9630 }],
];

// Ambulances privées (ASSU) par secteur de garde : lettre → [nom, commune, sociétés]
const SECTEURS_ASSU = {
  A: ['Bédarieux', 'Bédarieux', ['AMBULANCE_BLANCHE', 'AMBULANCE_DOUARCHE', 'AMBULANCE_JAUR', 'AMBULANCE_FABRE', 'HAUTS_CANTONS', 'AMB_MERIDIENNE']],
  B: ['Saint-Chinian', 'Saint-Chinian', ['AMBULANCE_ESTOUP', 'AMBU_MINERVOISE']],
  C: ['Clermont', 'Clermont-l\'Hérault', ['ABC_AMBULANCE', 'AMBULANCE_CAUME', 'AMB_LUCIANAISE', 'AMB_PAULHANAISE', 'AMB_CLERMONTAISE', 'JUSSIEU_CLERMONT']],
  D: ['Pézenas', 'Pézenas', ['AMBULANCE_CLEA', 'AMBULANCE_JP']],
  E: ['Béziers', 'Béziers', ['AMBULANCE_AZUR', 'AMBULANCE_DEYRES', 'LESPIGNANAISE', 'INTER_AMBULANCE', 'RAPID_AMBULANCE']],
  F: ['Sète', 'Sète', ['ABT_AMBULANCE', 'AMBULANCE_ALIONA', 'AMBU_ASSISTANCE', 'AMBULANCE_BERTRAND', 'AMBULANCE_CORNICHE', 'AMBU_EXCELLENCE', 'AMBULANCE_ST_CLAIR', 'AMBULANCE_HP']],
  G: ['Agde', 'Agde', ['AMBULANCE_SOLEIL', 'AMBULANCE_FONTAINE', 'AMBULANCE_GARRIGUES', 'AMBU_AGATHOISE']],
  H: ['Montpellier', 'Montpellier', ['A2M_AMBULANCE', 'AMBULANCE_ABRI', 'MEDITERRANEE', 'ARC_EN_CIEL', 'BLANC_FARGEON', 'AMBULANCE_CONCORDE', 'CROIX_DARGENT', 'AMBULANCE_DE_LA_MER', 'AMBULANCE_EDEN', 'AMB_MILLENAIRE', 'AMB_GUARDIOLE', 'AMBULANCE_INDIGO', 'LANGUEDOCIENNE', 'AMBULANCE_LITTORAL', 'MONTPELLIER_AMB', 'AMBULANCE_O2', 'AMBULANCE_OCCITANE', 'PIC_ST_LOUP', 'AMBULANCE_SANTE', 'AMB_ST_GUILHEM', 'AMBULANCE_CONCEPT', 'CYBER_AMBULANCE', 'PRESENCE_AMBULANCE', 'AMBULANCE_TOMAS', 'AMBULANCE_SIEL']],
  I: ['Ganges', 'Ganges', ['AMBULANCE_FLAVIER', 'VAL_DE_LONDRES']],
  J: ['Lunel', 'Lunel', ['AMBULANCE_2L', 'AMBULANCE_ACCORD', 'AMBULANCE_ATLAS', 'AMBULANCE_DOUBLET', 'AMBULANCE_NOBEL', 'JUSSIEU_MAUGUIO', 'DIRECT_AMBULANCE', 'AMBULANCE_ST_JEAN', 'PALAVAS_AMBULANCE', 'AMBULANCE_VITAL']],
};

function position(lieu) {
  if (typeof lieu === 'object') return { ...lieu };
  const c = geo.commune(lieu);
  if (!c) throw new Error(`Commune inconnue : ${lieu}`);
  return { lat: c.lat, lon: c.lon };
}

function vehicule(id, type, base, lieu, extra = {}) {
  const baseGeo = geo.decaler(position(lieu), id, 0.03);
  return {
    id,
    nom: id,
    type,
    categorie: TYPES_MOYENS[type].categorie,
    base,
    position: { ...baseGeo },
    basePosition: baseGeo,
    statut: 'disponible',
    dossierId: null,
    depuisA: null,
    mission: null,
    ...extra,
  };
}

/**
 * Crée la flotte de départ. Pour les ASSU, seule une partie des sociétés
 * est de garde (environ 1 sur 5 par secteur, au moins une) ; les autres
 * sont « hors garde ».
 */
function creerFlotte(random = Math.random) {
  const flotte = [];
  // VSAV : dans chaque caserne, environ un sur trois est indisponible au
  // départ (équipage incomplet, entretien…), mais au moins un reste disponible.
  const parCis = {};
  for (const [id, cis, indispo] of VSAV) (parCis[cis] = parCis[cis] || []).push([id, indispo]);
  for (const [cis, liste] of Object.entries(parCis)) {
    const [nomCis, lieu] = CIS[cis];
    const indisponibles = new Set();
    liste.forEach(([id, indispo]) => {
      if ((indispo || random() < 0.3) && indisponibles.size < liste.length - 1) indisponibles.add(id);
    });
    for (const [id] of liste) {
      flotte.push(vehicule(id, 'VSAV', nomCis, lieu, indisponibles.has(id) ? { statut: 'indisponible' } : {}));
    }
  }
  for (const [id, cis, cat] of VLSM) {
    const [nomCis, lieu] = CIS[cis];
    const v = vehicule(id, 'VLSM', nomCis, lieu);
    if (cat) v.categorie = cat;
    flotte.push(v);
  }
  for (const [id, type, base, lieu] of SMUR) flotte.push(vehicule(id, type, base, lieu));
  for (const [lettre, [nomSecteur, lieu, societes]] of Object.entries(SECTEURS_ASSU)) {
    const nbGarde = Math.max(1, Math.round(societes.length / 5));
    const melange = societes.slice().sort(() => random() - 0.5);
    const deGarde = new Set(melange.slice(0, nbGarde));
    for (const societe of societes) {
      const v = vehicule(societe, 'ASSU', `Secteur ${lettre} - ${nomSecteur}`, geo.decaler(position(lieu), societe, 3), {
        secteur: lettre,
        statut: deGarde.has(societe) ? 'disponible' : 'hors_garde',
        garde: deGarde.has(societe),
      });
      flotte.push(v);
    }
  }
  return flotte;
}

// Cycle de vie d'un moyen :
// disponible → alerte (déclenchement) → en_route → sur_place → bilan
// (attente d'orientation) → transport → hopital → retour → disponible.
const STATUT_VEHICULE = {
  DISPONIBLE: 'disponible',
  HORS_GARDE: 'hors_garde', // ASSU qui n'est pas de garde
  INDISPONIBLE: 'indisponible',
  ALERTE: 'alerte', // déclenché, l'équipage s'équipe
  EN_ROUTE: 'en_route',
  SUR_PLACE: 'sur_place',
  BILAN: 'bilan', // bilan passé, attend l'orientation
  TRANSPORT: 'transport', // vers l'hôpital
  HOPITAL: 'hopital', // transmission aux urgences
  RETOUR: 'retour', // rentre à sa base (engageable)
};
const STATUTS_EN_MOUVEMENT = ['en_route', 'transport', 'retour'];
const STATUTS_ENGAGEABLES = ['disponible', 'retour'];

/** Position du moyen à l'instant `now` (interpolée s'il roule). */
function positionVehicule(v, now) {
  const m = v.mission;
  if (m && STATUTS_EN_MOUVEMENT.includes(v.statut) && m.arriveeA > m.departA) {
    const f = (now - m.departA) / (m.arriveeA - m.departA);
    // Tracé routier (itinéraire IGN) s'il est connu, sinon ligne droite.
    return (m.trace && ITINERAIRE.pointSurTrace(m.trace, f)) || geo.interpoler(m.depart, m.arrivee, f);
  }
  return v.position;
}

/** Temps de trajet estimé (s) d'un moyen vers un point. */
function tempsTrajetS(vehiculeOuType, depart, arrivee) {
  const t = TYPES_MOYENS[vehiculeOuType.type || vehiculeOuType];
  const km = geo.distanceKm(depart, arrivee) * t.detour;
  return Math.round((km / t.vitesseKmh) * 3600);
}

module.exports = {
  TYPES_MOYENS,
  FAMILLES,
  SECTEURS_ASSU,
  STATUT_VEHICULE,
  STATUTS_EN_MOUVEMENT,
  STATUTS_ENGAGEABLES,
  creerFlotte,
  tempsTrajetS,
  positionVehicule,
};
