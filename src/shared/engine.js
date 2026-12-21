// Moteur de jeu : il détient TOUT l'état (appels, dossiers, moyens) et
// c'est la seule chose qui le modifie, à travers des "actions".
//
// Il ne dépend pas d'Electron : aujourd'hui il tourne dans le processus
// principal de l'application, demain il pourra tourner tel quel sur un
// serveur multijoueur. Les interfaces ne font qu'envoyer des actions et
// afficher l'état qu'on leur renvoie.

const EventEmitter = require('events');
const catalog = require('./catalog');
const scenarios = require('./scenarios');
const crise = require('./scenarios/crise');
const parole = require('./scenarios/parole');
const { composerBilan, composerFlash, niveauBilan, ecgDeduit, gravite } = require('./scenarios/bilans');
const { ONGLETS_DOSSIER, CHAMPS_DOSSIER, dossierVide } = require('./formulaire');
const { ficheDepuisBilan } = require('./fiche-bilan');
const geo = require('./geo');
const { HOPITAUX, LIBELLES_SERVICES } = require('./hopitaux');
const moyens = require('./moyens');
const horaires = require('./horaires');
const ITINERAIRE = require('./itineraire');
const appelants = require('./scenarios/appelants');
const degradation = require('./scenarios/degradation');
const lits = require('./lits');
const realisme = require('./realisme');
const conseils = require('./conseils');
const { resumeARM } = require('./resume-arm');
const { estReflexeSmur } = require('./departs-reflexes');
const { trouverEtablissement } = require('./etablissements');

const { STATUT_VEHICULE, TYPES_MOYENS } = moyens;
const familleSP = (type) => moyens.FAMILLES.SP.includes(type);

const STATUT_APPEL = {
  ENTRANT: 'entrant', // sonne, personne n'a décroché
  PRISE_EN_CHARGE: 'prise_en_charge', // un ARM est en ligne
  EN_ATTENTE: 'en_attente', // mis en attente par l'ARM
  REGULATION: 'regulation', // transféré, attend un médecin régulateur (RM)
  TERMINE: 'termine',
};

const TYPE_APPEL = { INITIAL: 'initial', RAPPEL: 'rappel', CONTRE_APPEL: 'contre_appel' };

const STATUT_DOSSIER = {
  ACTIF: 'actif',
  ATTENTE_RM: 'attente_rm', // en attente de régulation médicale
  TERMINE: 'termine',
};

const DELAI_REPONSE_MS = 1200; // temps avant que l'appelant réponde
const BILAN_FLASH_MS = [40000, 70000]; // après l'arrivée sur place
const BILAN_COMPLET_MS = [100000, 180000];
const TRANSMISSION_HOPITAL_MS = 180000; // passage de relais aux urgences
const ROTATION_MOYENS_MS = [90000, 240000]; // changements de disponibilité
// Moyens qui passent le bilan complet quand ils sont engagés (équipe médicale
// ou infirmière) : les autres moyens sur place les attendent.
// Communes du littoral (plages, étangs) et cadre « nature » des appels.
const COMMUNES_LITTORAL = new Set(['Sète', 'Agde', 'Palavas-les-Flots', 'Mauguio', 'La Grande-Motte', 'Frontignan', 'Marseillan', 'Vias',
  'Portiragnes', 'Sérignan', 'Valras-Plage', 'Vendres', 'Villeneuve-lès-Maguelone', 'Pérols', 'Carnon', 'Balaruc-les-Bains']);
const PROFILS_LIEU = {
  littoral: (c) => COMMUNES_LITTORAL.has(c.nom),
  // Arrière-pays (Cévennes, Larzac, Haut-Languedoc, Pic Saint-Loup) : petites communes du nord et de l'ouest.
  montagne: (c) => c.population < 4000 && !COMMUNES_LITTORAL.has(c.nom)
    && ((c.lat > 43.72 && c.lon < 3.95) || c.lon < 3.05 || (c.lat > 43.6 && c.lon < 3.45)),
  campagne: (c) => c.population < 5000 && !COMMUNES_LITTORAL.has(c.nom),
};
// Fiche BILAN : champs saisis au CRRA (ARM ou MR) sous la dictée du chef d'agrès.
const CHAMPS_FICHE = ['vehicule', 'circonstances', 'conscience', 'glasgow', 'fr', 'spo2', 'fc', 'ta', 'trc', 'glycemie', 'temperature',
  'eva', 'plaintes', 'lesions', 'atcd', 'traitements', 'allergies', 'gestes', 'demande', 'notes',
  // Fiche détaillée : niveau (secouriste, ASSU, infirmier, médical), Glasgow Y/V/M, cases OUI/NON, ECG, HemoCue.
  'niveau', 'glasgow_y', 'glasgow_v', 'glasgow_m', 'pci', 'oriente', 'pupilles_sym', 'pupille_d', 'pupille_g', 'deficit',
  'o2', 'lutte', 'cyanose', 'auscultation', 'pouls_regulier', 'paleur', 'marbrures', 'hemocue', 'ecg', 'examen', 'hypothese', 'therapeutique'];
// Délai entre deux rubriques du bilan dicté par le chef d'agrès.
const DELAI_DICTEE_MS = 2500;
const BILANTEURS = ['VLM', 'VLSM', 'AR', 'AR_PED', 'HELI', 'DRAGON'];
// Équipes médicales envoyées en départ réflexe par l'ARM.
const SMUR_REFLEXE = ['VLM', 'AR', 'AR_PED', 'HELI'];
// Délai au-delà duquel le départ réflexe SMUR est jugé en retard.
const DELAI_REFLEXE_MS = 180000;
/** Moyens proposés pour « Évacuer par autre moyen ». */
const TRANSPORTS_IMPOSABLES = ['AR', 'AR_PED', 'DRAGON', 'HELI'];

/** Bilan flash dont la demande de SMUR devient une demande de VLSM (infirmier). */
function demandeInfirmier(texte) {
  const sans = String(texte)
    .replace(/[,.]?\s*(Demande (de )?(renfort )?SMUR[^.]*|SMUR (sur place|en route|en renfort)[^.]*)\.?/gi, '.')
    .replace(/\.\s*\./g, '.').trim();
  return `${sans.replace(/\.?$/, '.')} Demande d'un renfort infirmier (VLSM).`;
}
const FONCTIONS = { ARM: 'ARM', MR: 'MR' };
// ASSU disponibles qui circulent dans leur secteur (voir baladerAssu).
const RAYON_BALADE_KM = 4;
const VITESSE_BALADE_KMH = 30;
const ADRESSES_HERAULT = Object.values(geo.ADRESSES).flat().map(([, lat, lon]) => ({ lat, lon }));
const REPORT_BILAN_MS = 15000; // bilan secouriste reporté tant que la demande de SMUR n'est pas tranchée
const RECHERCHE_CITOYEN_MS = [15000, 35000]; // l'application cherche un citoyen sauveteur
const ARRIVEE_CITOYEN_MS = [80000, 220000]; // il court jusqu'à la victime
const POSE_DAE_CITOYEN_MS = 40000;
const REPONSE_PARTENAIRE_MS = [15000, 45000]; // CODIS, CIC, CORG accusent réception
// Personnels de chaque moyen, pour un relevage ou un brancardage difficile.
// Les sapeurs-pompiers prévenus envoient un VTU (2 personnels).
const PERSONNELS = { ASSU: 2, VSAV: 3, VLSM: 1, VLM: 3, AR: 3, AR_PED: 3 };
const PERSONNELS_VTU = 2;
const VTU_TRAJET_MS = 8 * 60000; // le VTU arrive quelques minutes après la réponse du CODIS
const RYTHME_APPELS = [0.25, 5]; // bornes du multiplicateur réglé par l'hôte
// Communes en zone police (les autres relèvent de la gendarmerie).
const ZONE_POLICE = ['montpellier', 'beziers', 'sete', 'agde', 'lunel', 'frontignan', 'lattes', 'castelnau-le-lez',
  'palavas-les-flots', 'juvignac', 'saint-jean-de-vedas', 'le cres', 'mauguio', 'perols', 'clapiers', 'grabels',
  'villeneuve-les-maguelone', 'balaruc-les-bains', 'la grande-motte', 'carnon'];
// Motifs pour lesquels les forces de l'ordre (FDO) ou les sapeurs-pompiers (SP)
// sont attendus sur les lieux.
const MOTIFS_FDO = /^(VIOL\d\d|TRAU1[01]|PSY0[23]|TOX04|AVP0[1-6]|SSE02|DIV06)$/;
const MOTIFS_SP = /^(AVP0[3-6]|CIRC0[47]|CIRC1[0-2]|TOX0[27]|SSE0[23]|CIRC08)$/;
const PRENOMS_CITOYENS = ['Julien', 'Sarah', 'Thomas', 'Camille', 'Nicolas', 'Léa', 'Mehdi', 'Inès', 'Antoine', 'Manon', 'Karim', 'Chloé'];
// États de géolocalisation où une position est connue ('bornage', 'approx' : anciennes sauvegardes).
const GEOLOC_RECUE = ['precise', 'reseau', 'bornage', 'approx'];
// Humeur de l'appelant, tirée à chaque appel : ses réponses changent de ton.
const HUMEURS = [['normale', 60], ['panique', 13], ['agace', 8], ['sourd', 3], ['calme', 16]];
// Patience de l'appelant avant de raccrocher (ms) : appel qui sonne, mis en
// attente, en attente du médecin régulateur. Il rappelle ensuite, énervé.
// Patience d'un appelant qui attend (sonnerie ou mise en attente) avant de
// raccrocher : 5 min pour une urgence, 15 à 25 min sinon. En attente du
// médecin régulateur, il ne raccroche pas.
// Un appelant urgent finit par raccrocher vers 10 minutes… pas toujours :
// certains attendent aussi longtemps qu'il faut (PROBA_PATIENT_URGENT).
const PATIENCE_MS = { urgent: [540000, 690000], autre: [900000, 1500000] };
const PROBA_PATIENT_URGENT = 0.35;
const RAPPEL_APRES_PERTE_MS = [20000, 50000];
// Météo : les hélicoptères restent au sol par mauvais temps.
const METEOS = {
  clair: { label: 'Temps clair', vol: true, duree: [900000, 2400000] },
  orage: { label: 'Orages', vol: false, duree: [360000, 900000] },
  brouillard: { label: 'Brouillard', vol: false, duree: [360000, 900000] },
  vent: { label: 'Vent violent (tramontane)', vol: false, duree: [360000, 900000] },
};
const RAISONS_SMUR_INDISPO = ['Transfert inter-hospitalier en cours', 'Désinfection du véhicule', 'Équipe en renfort au déchocage',
  'Ravitaillement, pause de l\'équipe'];
const INDISPO_SMUR_MS = [240000, 600000];
// Décision médicale sans moyen : probabilité que l'appelant rappelle (état
// qui s'aggrave ou qui ne passe pas), selon la priorité réelle.
const RAPPEL_CONSEIL = {
  P0: () => 1, P1: () => 1,
  P2: (decision) => ({ urgences_moyens: 0.1, mmg: 0.35, medecin_traitant: 0.35 }[decision] ?? 0.6),
  P3: () => 0.08,
};
// Plan NOVI : délais avant aggravation des victimes non évacuées.
const NOVI_UA_MS = 1080000; // une urgence absolue sans médicalisation
const NOVI_UA_SMUR_MS = 2100000; // avec une équipe médicale sur place
const NOVI_UR_MS = 1800000; // une urgence relative qui s'aggrave
const NOVI_PMA_MS = 240000; // mise en place du poste médical avancé
const NOVI_BILAN_MS = [25000, 45000]; // délai entre deux bilans de victimes blessées
const NOVI_BILAN_IMP_MS = [6000, 12000]; // … et entre deux impliqués indemnes
const CATEGORIES_NOVI = ['UA', 'UR', 'IMP', 'DCD'];

const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
const sans = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Ce que l'appelant demande à l'ARM, pour lui répondre oui ou non.
const QUESTIONS_APPELANT = [
  ['envoi', /envoy(ez|er)|quelqu.un (va|vient|doit) venir|vous (allez|venez) venir|ils (arrivent|viennent|vont venir)|(une|l.)ambulance|les pompiers (vont|viennent|arrivent)|quelqu.un va venir|vous venez/i],
  ['continuer', /je continue|je dois continuer|je (dois )?arr[êe]te|j.arr[êe]te|j.appuie encore|je (dois )?(appuyer|masser)/i],
  ['rester', /rester (un peu )?avec moi|ne (me )?raccroch|ne me laissez pas|restez avec moi|raccrocher \?/i],
  ['grave', /c.est grave|est-ce que c.est grave|(il|elle) va mourir|c.est dangereux|c.est s[ée]rieux/i],
  ['rassurer', /[çc]a va aller|(il|elle) va s.en sortir|(il|elle) va (bien|guérir)|on va (le|la) sauver/i],
  ['questions', /pourquoi toutes ces questions|pourquoi vous me demandez/i],
];
// Ce que dit l'ARM selon la question : [oui, non].
const REPONSES_ARM = {
  envoi: ['Oui, on s\'occupe de vous, des secours vont venir.', 'Non, pas pour l\'instant.'],
  continuer: ['Oui, continuez, ne vous arrêtez pas.', 'Non, vous pouvez arrêter.'],
  rester: ['Oui, je reste avec vous.', 'Non, je dois libérer la ligne. Rappelez le 15 si quoi que ce soit change.'],
  grave: ['Oui, c\'est sérieux, c\'est pour ça qu\'on fait vite.', 'Non, ça n\'a pas l\'air grave.'],
  rassurer: ['Oui, on fait tout ce qu\'il faut.', 'Je ne peux pas vous le dire, on fait au mieux.'],
  questions: ['Oui, c\'est important : ça nous aide à envoyer ce qu\'il faut.', 'C\'est important : ça nous aide à envoyer ce qu\'il faut.'],
};

class GameEngine extends EventEmitter {
  /**
   * @param {object} [opts]
   * @param {() => number} [opts.now] horloge (ms), injectable pour les tests
   * @param {() => number} [opts.random] générateur aléatoire [0,1)
   * @param {(fn: Function, ms: number) => any} [opts.schedule] minuterie
   * @param {number} [opts.premierAppelMs] délai avant le premier appel
   * @param {[number, number]} [opts.intervalleAppelsMs] min/max entre deux appels
   * @param {number} [opts.echelleTrajets] facteur appliqué aux délais de
   *   déclenchement et de trajet (0.5 = deux fois plus rapide que la réalité)
   */
  constructor(opts = {}) {
    super();
    this.now = opts.now || (() => Date.now());
    this.random = opts.random || Math.random;
    this.schedule = opts.schedule || ((fn, ms) => setTimeout(fn, ms));
    this.intervalleAppelsMs = opts.intervalleAppelsMs || [100000, 220000];
    this.echelleTrajets = opts.echelleTrajets ?? 1;
    // Trafic routier selon l'heure (heures de pointe, nuit).
    this.trafic = opts.trafic ?? true;
    // Imprévus et aléas (bruits de fond, ligne qui grésille, adresse
    // introuvable, porte fermée, lits saturés…), coupés dans les tests.
    this.aleas = opts.aleas ?? true;
    // Accord préalable d'un service (USIC, UNV, déchocage…) avant d'y orienter.
    this.accords = opts.accords ?? true;
    // Urgences saturées : un VSAV ou une ASSU attend parfois un brancard.
    this.saturation = opts.saturation ?? this.aleas;
    // L'appelant rappelle quand les secours tardent (« Ils arrivent quand ? »).
    this.relances = opts.relances ?? this.aleas;
    // Départs réflexes : le CTA-CODIS engage un VSAV sans appeler le 15.
    this.probaDepartReflexe = opts.probaDepartReflexe ?? (this.aleas ? 0.012 : 0);
    // Hors intervention, les ASSU de garde circulent un peu dans leur secteur.
    this.balades = opts.balades ?? this.aleas;
    // Opérateur hôte de la partie : lui seul règle la session (rythme des appels).
    this.hoteId = opts.hoteId || null;
    this.recents = []; // derniers scénarios tirés (pour varier)
    // Variété : appelants particuliers, aggravations brutales, afflux de victimes.
    this.traits = opts.traits ?? true;
    this.probaDegradation = opts.probaDegradation ?? 0.2;
    this.probaNovi = opts.probaNovi ?? 0.015;
    this.patienceMs = opts.patienceMs || PATIENCE_MS;
    // Itinéraires routiers : (départ, arrivée) → Promise<tracé | null>.
    this.itineraire = opts.itineraire || null;
    this.prevus = []; // appels à venir : rappels après raccroché, témoins d'un afflux
    this.state = {
      appels: [],
      dossiers: [],
      vehicules: moyens.creerFlotte(this.random),
      operateurs: {},
      seq: { appel: 0, dossier: 0, bilan: 0, notif: 0, radio: 0 },
      mainCourante: [], // événements généraux (disponibilité des moyens…)
      notifications: [], // alertes affichées aux joueurs (arrivée SMUR, bilan…)
      reglages: { rythmeAppels: 1, pause: false, acrJour: 5, acrNuit: 4.5, bots: { arm: 0, mr: 0, mrBilans: false } },
      gardeNuit: false, // garde ambulancière réduite (nuit)
      // Heure de jeu = heure réelle + décalage (l'hôte choisit l'heure de début).
      horloge: { decalageMs: opts.decalageMs || 0 },
      meteo: { type: 'clair', depuisA: this.now(), jusquA: this.now() + METEOS.clair.duree[0] },
      // Lits disponibles par établissement et service spécialisé (USIC, UNV…).
      lits: lits.litsInitiaux(HOPITAUX, this.random, this.aleas),
      // Canal radio : messages des équipes au CRRA et appels du CRRA.
      radio: [],
    };
    this.prochainAppelA = this.now() + (opts.premierAppelMs ?? 3000);
    this.prochaineRotationA = this.now() + (opts.premiereRotationMs ?? ROTATION_MOYENS_MS[0]);
    this.timer = null;
  }

  start() {
    if (!this.timer) this.timer = setInterval(() => this.tick(), 1000);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  tick() {
    let change = false;
    if (this.majMeteo()) change = true;
    if (this.majIndisponibilites()) change = true;
    if (this.balades && this.baladerAssu()) change = true;
    if (this.gererAttentes()) change = true;
    if (this.parolesSpontanees()) change = true;
    if (this.massagesEnCours()) change = true;
    if (this.realismeAppels()) change = true;
    if (this.geolocs()) change = true;
    for (const v of this.state.vehicules) if (v.mission && this.avancerVehicule(v)) change = true;
    for (const v of this.state.vehicules) if (v.file && v.file.length && this.suivreFile(v)) change = true;
    if (this.animerBots()) change = true;
    for (const d of this.state.dossiers) if (d.clinique && this.evolutionClinique(d)) change = true;
    for (const d of this.state.dossiers) {
      if (d.citoyens && this.avancerCitoyens(d)) change = true;
      if (d.prevenus && this.reponsesPartenaires(d)) change = true;
      if (d.degradation && this.declencherDegradation(d)) change = true;
      if (d.contactEffecteur && this.reponseEffecteur(d)) change = true;
      if (d.effecteur && this.avancerEffecteur(d)) change = true;
      if (d.suivi && this.suiviConseil(d)) change = true;
      if (d.relance && this.relancer(d)) change = true;
      if (d.annulation && this.suivreAnnulation(d)) change = true;
      if (d.relevage && !d.relevage.ok && this.suivreRelevage(d)) change = true;
      if (d.novi && this.avancerNovi(d)) change = true;
      if (d.orientationsEnAttente && this.orientationsDifferees(d)) change = true;
      if (d.reflexeSmur && d.reflexeSmur.statut === 'attendu' && this.surveillerReflexe(d)) change = true;
      if (d.localisation && d.localisation.libelle !== d.lieuExamine && d.statut !== STATUT_DOSSIER.TERMINE && this.reperesEtablissement(d)) change = true;
    }
    // Clôture automatique : tous les moyens ont fini leur mission (retour
    // base ou disponibles) et plus personne n'est en ligne.
    for (const d of this.state.dossiers) {
      if (d.statut === STATUT_DOSSIER.ACTIF && d.moyens.length && this.terminerSiFini(d)) change = true;
    }
    if (change) this.changed();
    if (this.state.reglages.pause) {
      // Appels en pause (réglage de l'hôte) : le compte à rebours est gelé.
      this.prochainAppelA = Math.max(this.prochainAppelA, this.now() + 1000);
    } else if (this.now() >= this.prochainAppelA && this.fileSaturee()) {
      this.prochainAppelA = this.now() + 15000;
    } else if (this.now() >= this.prochainAppelA) {
      // Que des médecins régulateurs connectés : un ARM « automatique »
      // décroche et leur transfère les appels.
      if (this.probaDepartReflexe > 0 && this.random() < this.probaDepartReflexe
        && !this.state.dossiers.some((d) => d.departReflexe && d.statut !== STATUT_DOSSIER.TERMINE)) this.genererDepartReflexe();
      else if (this.seulementMR()) this.genererAppelRegulation();
      else this.genererAppel();
      this.prochainAppelA = this.now() + this.intervalleAppelMs();
    }
    if (this.now() >= this.prochaineRotationA) {
      this.rotationMoyens();
      const [min, max] = ROTATION_MOYENS_MS;
      this.prochaineRotationA = this.now() + min + this.random() * (max - min);
    }
  }

  /**
   * Délai avant le prochain appel : plus il y a d'opérateurs connectés,
   * plus les appels sont fréquents ; l'hôte peut accélérer ou ralentir.
   */
  intervalleAppelMs() {
    // Ce sont les ARM qui décrochent : le flux suit leur nombre (un médecin
    // régulateur compte pour un demi-poste : il prend les rappels et les
    // appels à réguler). Les collègues simulés comptent comme des joueurs :
    // une salle de 4 ARM reçoit autant d'appels qu'en réseau.
    const connectes = Object.values(this.state.operateurs).filter((o) => o.connecte);
    const arm = connectes.filter((o) => o.fonction !== FONCTIONS.MR).length;
    const mr = connectes.length - arm;
    const n = Math.max(1, arm + 0.5 * mr);
    const [min, max] = this.intervalleAppelsMs;
    return (min + this.random() * (max - min)) / n / this.state.reglages.rythmeAppels;
  }

  /** Trop d'appels attendent déjà par rapport au nombre d'ARM : on patiente. */
  fileSaturee() {
    const arm = Math.max(1, Object.values(this.state.operateurs).filter((o) => o.connecte && o.fonction !== FONCTIONS.MR).length);
    const enFile = this.state.appels.filter((a) => a.statut === STATUT_APPEL.ENTRANT).length;
    // Afflux réglé par l'hôte : la file peut s'allonger davantage.
    return enFile >= Math.round((2 + 2 * arm) * Math.max(1, this.state.reglages.rythmeAppels || 1));
  }

  // ---- Lecture de l'état ------------------------------------------------

  /**
   * Sauvegarde de la partie (objet JSON) : état complet, appels à venir et
   * échéances. Les horodatages restent en temps réel ; restaurerSauvegarde
   * les décale du temps passé hors du jeu.
   */
  exporterSauvegarde(infos = {}) {
    return JSON.parse(JSON.stringify({
      format: 1,
      enregistreeA: this.now(),
      infos,
      state: this.state,
      prevus: this.prevus,
      recents: this.recents,
      prochainAppelA: this.prochainAppelA,
      prochaineRotationA: this.prochaineRotationA,
    }));
  }

  /**
   * Reprend une partie sauvegardée. Le jeu repart là où il s'était arrêté :
   * tous les instants enregistrés sont avancés du temps écoulé depuis la
   * sauvegarde (l'heure de jeu affichée ne saute pas). Les conversations en
   * cours ne peuvent pas reprendre au mot près : les appels en ligne sont remis
   * en attente, les joueurs se reconnectent.
   */
  restaurerSauvegarde(sauvegarde) {
    if (!sauvegarde || sauvegarde.format !== 1 || !sauvegarde.state) throw new Error('Sauvegarde illisible.');
    const delta = this.now() - sauvegarde.enregistreeA;
    // Horodatages en millisecondes (2001 → 2286) : décalés ; durées et coordonnées intactes.
    const estInstant = (n) => typeof n === 'number' && n > 1e12 && n < 1e13;
    const decaler = (x) => {
      if (Array.isArray(x)) { x.forEach((v, i) => { if (estInstant(v)) x[i] = v + delta; else if (v && typeof v === 'object') decaler(v); }); return x; }
      for (const [k, v] of Object.entries(x)) {
        if (estInstant(v)) x[k] = v + delta;
        else if (v && typeof v === 'object') decaler(v);
      }
      return x;
    };
    const s = JSON.parse(JSON.stringify(sauvegarde));
    decaler(s);
    this.state = s.state;
    this.state.horloge = this.state.horloge || { decalageMs: 0 };
    this.state.horloge.decalageMs = (this.state.horloge.decalageMs || 0) - delta;
    // Les événements à venir décrits par des données se rechargent ; ceux qui
    // portaient une fonction (perdue à l'enregistrement) sont abandonnés.
    this.prevus = (s.prevus || []).filter((p) => p && p.type);
    this.recents = s.recents || [];
    this.prochainAppelA = s.prochainAppelA || this.now() + 5000;
    this.prochaineRotationA = s.prochaineRotationA || this.now() + ROTATION_MOYENS_MS[0];
    // Joueurs : tous déconnectés ; leurs appels en ligne repassent en file.
    for (const op of Object.values(this.state.operateurs)) {
      if (op.bot) { op.connecte = false; op.appelActifId = null; } else if (op.connecte) this.deconnecter(op.id);
      op.reseau = null;
    }
    for (const a of this.state.appels) {
      a.sonneSortant = false;
      if (a.statut === STATUT_APPEL.PRISE_EN_CHARGE) {
        a.statut = STATUT_APPEL.EN_ATTENTE;
        a.operateurId = null;
        a.attenteDepuisA = this.now();
        a.patienceA = this.patience(a, 'attente');
      }
    }
    // Appel d'un service interrompu avant qu'il décroche : à refaire.
    for (const d of this.state.dossiers) {
      if (d.avis && d.avis.statut === 'en_cours' && d.avis.etape === 'decroche') delete d.avis;
    }
    // Collègues simulés : ils reprennent leur poste.
    if (this.state.reglages.bots) this.synchroniserBots();
    this.mainCourante(`Reprise de la partie sauvegardée${sauvegarde.infos && sauvegarde.infos.nom ? ` « ${sauvegarde.infos.nom} »` : ''}`);
    this.changed();
  }

  getState() {
    return {
      serverTime: this.now(),
      appels: this.state.appels,
      dossiers: this.state.dossiers,
      vehicules: this.state.vehicules,
      operateurs: this.state.operateurs,
      mainCourante: this.state.mainCourante,
      notifications: this.state.notifications,
      reglages: this.state.reglages,
      hoteId: this.hoteId,
      horloge: this.state.horloge,
      meteo: { ...this.state.meteo, label: METEOS[this.state.meteo.type].label, vol: METEOS[this.state.meteo.type].vol },
      nuit: this.estNuit(),
      radio: this.state.radio || [],
      lits: this.state.lits,
    };
  }

  // ---- Heure de jeu, nuit, météo ----------------------------------------

  /** Date de jeu (heure réelle décalée selon le réglage de l'hôte). */
  dateJeu(ms = this.now()) {
    return new Date(ms + this.state.horloge.decalageMs);
  }

  estNuit() {
    return horaires.estNuit(this.dateJeu());
  }

  /** La météo change de temps en temps ; renvoie true si elle a changé. */
  majMeteo() {
    const m = this.state.meteo;
    if (this.now() < m.jusquA) return false;
    const nuit = this.estNuit();
    const r = this.random();
    // Brouillard plus fréquent la nuit et au petit matin.
    const type = r < 0.7 ? 'clair' : r < 0.8 ? 'orage' : r < (nuit ? 0.95 : 0.9) ? 'brouillard' : 'vent';
    const [min, max] = METEOS[type].duree;
    const avant = m.type;
    Object.assign(m, { type, depuisA: this.now(), jusquA: this.now() + min + this.random() * (max - min) });
    if (type === avant) return false;
    const texte = METEOS[type].vol ? `Météo : ${METEOS[type].label.toLowerCase()}, les hélicoptères peuvent voler`
      : `Météo : ${METEOS[type].label.toLowerCase()} sur le département, hélicoptères au sol`;
    this.mainCourante(texte);
    this.notifier('meteo', texte);
    return true;
  }

  /**
   * ASSU de garde sans mission : elles ne restent pas garées au même endroit
   * (retour d'un transport programmé, plein d'essence, pause, base de la
   * société). Elles vont d'une adresse réelle à une autre, à moins de
   * RAYON_BALADE_KM du centre de leur secteur, puis s'arrêtent un moment.
   * La position compte pour le délai d'arrivée si on les engage.
   */
  baladerAssu() {
    const now = this.now();
    let change = false;
    for (const v of this.state.vehicules) {
      if (v.type !== 'ASSU') continue;
      if (v.statut !== STATUT_VEHICULE.DISPONIBLE || v.mission) {
        if (v.balade) delete v.balade;
        continue;
      }
      const b = v.balade;
      if (!b) {
        // Premier passage (ou retour de mission) : on attend un peu avant de bouger.
        v.balade = { pauseJusqua: now + this.dureeArretBalade() };
        continue;
      }
      if (b.vers) {
        // Mise à jour de la position toutes les 5 s au plus (pas de diffusion à chaque seconde).
        if (now - (b.majA || 0) < 5000 && now < b.arriveeA) continue;
        b.majA = now;
        const f = (now - b.departA) / Math.max(1, b.arriveeA - b.departA);
        v.position = geo.interpoler(b.depuis, b.vers, f);
        if (f >= 1) v.balade = { pauseJusqua: now + this.dureeArretBalade() };
        change = true;
        continue;
      }
      if (now < b.pauseJusqua) continue;
      const vers = this.destinationBalade(v);
      if (!vers) { b.pauseJusqua = now + this.dureeArretBalade(); continue; }
      const depuis = { ...v.position };
      const km = geo.distanceKm(depuis, vers) * 1.3;
      const dureeMs = Math.max(60000, (km / VITESSE_BALADE_KMH) * 3600000) * this.echelleTrajets;
      v.balade = { depuis, vers, departA: now, arriveeA: now + dureeMs, majA: now };
    }
    return change;
  }

  /** Arrêt entre deux déplacements : 10 à 45 minutes. */
  dureeArretBalade() {
    return (10 + this.random() * 35) * 60000 * this.echelleTrajets;
  }

  /** Prochaine étape d'une ASSU : une adresse de son secteur, ou sa base une fois sur trois. */
  destinationBalade(v) {
    if (geo.distanceKm(v.position, v.basePosition) > 0.3 && this.random() < 1 / 3) return { ...v.basePosition };
    this.adressesBalade = this.adressesBalade || {};
    if (!this.adressesBalade[v.id]) {
      this.adressesBalade[v.id] = ADRESSES_HERAULT.filter((p) => geo.distanceKm(p, v.basePosition) <= RAYON_BALADE_KM);
    }
    const liste = this.adressesBalade[v.id];
    return liste.length ? { ...liste[Math.floor(this.random() * liste.length)] } : null;
  }

  /**
   * Indisponibilités temporaires : hélicoptères (nuit, météo) et équipes
   * SMUR immobilisées (transfert, désinfection…) qui reviennent.
   */
  majIndisponibilites() {
    let change = false;
    const meteo = METEOS[this.state.meteo.type];
    const raisonAero = this.estNuit() ? 'Nuit : vol impossible' : !meteo.vol ? `Météo : ${meteo.label.toLowerCase()}` : null;
    for (const v of this.state.vehicules) {
      if (moyens.FAMILLES.AERO.includes(v.type)) {
        if (raisonAero && v.statut === STATUT_VEHICULE.DISPONIBLE && !v.dossierId) {
          Object.assign(v, { statut: STATUT_VEHICULE.INDISPONIBLE, raison: raisonAero, depuisA: this.now() });
          this.mainCourante(`${v.nom} indisponible — ${raisonAero}`);
          change = true;
        } else if (v.raison && v.statut === STATUT_VEHICULE.INDISPONIBLE) {
          if (!raisonAero) {
            Object.assign(v, { statut: STATUT_VEHICULE.DISPONIBLE, raison: null, depuisA: this.now() });
            this.mainCourante(`${v.nom} de nouveau disponible`);
            change = true;
          } else if (v.raison !== raisonAero) {
            v.raison = raisonAero;
            change = true;
          }
        }
      } else if (v.retourDispoA && this.now() >= v.retourDispoA) {
        Object.assign(v, { statut: STATUT_VEHICULE.DISPONIBLE, raison: null, retourDispoA: null, depuisA: this.now() });
        this.mainCourante(`${v.nom} de nouveau disponible`);
        change = true;
      }
    }
    if (this.majGardeAssu()) change = true;
    return change;
  }

  /**
   * Garde ambulancière : la nuit, beaucoup moins d'ASSU de garde (une par
   * secteur au plus, et certains secteurs n'en ont aucune). Faute
   * d'ambulance, le régulateur demande un VSAV « en carence ».
   */
  majGardeAssu() {
    const nuit = this.estNuit();
    let change = false;
    if (!!this.state.gardeNuit !== nuit) {
      this.state.gardeNuit = nuit;
      const parSecteur = {};
      this.state.vehicules.filter((v) => v.type === 'ASSU')
        .forEach((v) => { (parSecteur[v.secteur] = parSecteur[v.secteur] || []).push(v); });
      const sans = [];
      for (const [secteur, liste] of Object.entries(parSecteur)) {
        const deGarde = liste.filter((v) => v.garde);
        let retenus;
        if (nuit) {
          const une = deGarde[0] || liste[0];
          retenus = this.random() < 0.4 ? [] : [une];
          if (!retenus.length) sans.push(secteur);
        } else {
          const nb = Math.max(1, Math.round(liste.length / 5));
          const autres = liste.filter((v) => !v.garde).sort(() => this.random() - 0.5);
          retenus = [...deGarde, ...autres].slice(0, nb);
        }
        liste.forEach((v) => { v.garde = retenus.includes(v); });
      }
      this.mainCourante(nuit
        ? `Garde ambulancière de nuit : une ASSU par secteur au plus${sans.length ? `, aucune dans les secteurs ${sans.sort().join(', ')}` : ''}`
        : 'Garde ambulancière de jour : reprise des effectifs');
      change = true;
    }
    for (const v of this.state.vehicules) {
      if (v.type !== 'ASSU') continue;
      if (!v.garde && v.statut === STATUT_VEHICULE.DISPONIBLE && !v.mission) {
        Object.assign(v, { statut: STATUT_VEHICULE.HORS_GARDE, depuisA: this.now() });
        change = true;
      } else if (v.garde && v.statut === STATUT_VEHICULE.HORS_GARDE) {
        Object.assign(v, { statut: STATUT_VEHICULE.DISPONIBLE, depuisA: this.now() });
        change = true;
      }
    }
    return change;
  }

  /** La situation demandait une conférence à trois qui n'a pas été faite. */
  verifierConference(dossier) {
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    if (!v || !v.conference || dossier.departReflexe) return;
    const p = v.conference.partenaire;
    if ((dossier.conferences || []).includes(p)) return;
    const nom = { CAP: 'le centre antipoison', SP: 'les sapeurs-pompiers', FDO: 'les forces de l\'ordre' }[p];
    this.journal(dossier, `⚠ L'appelant aurait dû être mis en conférence à trois avec ${nom}`);
  }

  /**
   * VSAV engagé par le SAMU hors des missions propres des pompiers (patient
   * non grave, à domicile) : c'est une carence ambulancière, à noter comme
   * telle dans le dossier.
   */
  verifierCarence(dossier) {
    if (dossier.carenceVerifiee) return;
    const vsav = dossier.moyens.filter((m) => m.type === 'VSAV' && !m.parPartenaire);
    if (!vsav.length) return;
    const sc = scenarios.trouverScenario(dossier.scenarioId);
    const v = sc && sc.variantes.find((x) => x.id === dossier.varianteId);
    if (!sc || !v || sc.ligne || dossier.novi || (sc.deja || []).includes('SP')) return;
    const notee = /^Oui/.test(dossier.regulation.carence || '');
    const missionPropre = ['P0', 'P1'].includes(v.attendu.priorite)
      || ['route', 'rue', 'public', 'nature', 'travail'].includes(sc.lieuType)
      || this.servicesAttendus(dossier).includes('SP');
    dossier.carenceVerifiee = true;
    if (notee) this.journal(dossier, `Carence ambulancière notée : ${vsav.map((m) => m.nom).join(', ')} engagé(s) à la place d'une ambulance privée`);
    else if (!missionPropre) this.journal(dossier, `⚠ ${vsav.map((m) => m.nom).join(', ')} engagé(s) pour un patient non grave à domicile : carence ambulancière non notée dans le dossier`);
  }

  // ---- Attente des appelants : ils raccrochent, puis rappellent --------------

  /** Appelants qui attendent trop longtemps (sonnerie, attente, file RM). */
  gererAttentes() {
    let change = false;
    const now = this.now();
    for (const a of this.state.appels) {
      if (a.patienceA && now >= a.patienceA && [STATUT_APPEL.ENTRANT, STATUT_APPEL.EN_ATTENTE, STATUT_APPEL.REGULATION].includes(a.statut)) {
        this.perdreAppel(a);
        change = true;
      }
    }
    for (const p of this.prevus.filter((x) => now >= x.a)) {
      this.prevus.splice(this.prevus.indexOf(p), 1);
      if (typeof p.fn === 'function') p.fn();
      else if (p.type === 'temoin') this.genererTemoin(p.source);
      change = true;
    }
    return change;
  }

  /**
   * Délai de patience de l'appelant pour cette attente (null : il ne
   * raccroche pas, par exemple en attente du médecin régulateur).
   */
  patience(appel, attente) {
    if (attente === 'regulation') return null;
    const v = scenarios.trouverVariante(scenarios.trouverScenario(appel.scenarioId), appel.varianteId);
    const urgent = !!(v && ['P0', 'P1'].includes(v.attendu.priorite));
    if (urgent && attente === 'sonnerie' && this.aleas && this.random() < PROBA_PATIENT_URGENT) return null;
    const [min, max] = this.patienceMs[urgent ? 'urgent' : 'autre'];
    return this.now() + min + this.random() * (max - min);
  }

  /** L'appelant raccroche : appel perdu, il rappellera. */
  perdreAppel(appel) {
    const attente = Math.round((this.now() - (appel.attenteDepuisA || appel.recuA)) / 1000);
    const duree = `${Math.floor(attente / 60)} min ${String(attente % 60).padStart(2, '0')}`;
    const ou = appel.statut === STATUT_APPEL.ENTRANT ? 'sans réponse' : appel.statut === STATUT_APPEL.EN_ATTENTE ? 'en attente' : 'en attente du médecin régulateur';
    this.ligne(appel, 'SYSTEME', `L'appelant a raccroché (${duree} ${ou})`);
    this.terminerAppel(appel);
    appel.perdu = true;
    appel.patienceA = null;
    const dossier = this.trouverDossier(appel.dossierId);
    if (dossier) {
      this.journal(dossier, `Appel perdu : l'appelant a raccroché après ${duree} ${ou}`);
      if (dossier.statut === STATUT_DOSSIER.ATTENTE_RM) dossier.statut = STATUT_DOSSIER.ACTIF;
    }
    const texte = `Appel perdu ${appel.telephone} : raccroché après ${duree} ${ou}`;
    // Pas de notification : l'appel disparaît simplement de la file.
    this.mainCourante(texte);
    if ((appel.tentative || 1) >= 3) return;
    const [min, max] = RAPPEL_APRES_PERTE_MS;
    this.prevus.push({ a: this.now() + min + this.random() * (max - min), fn: () => this.rappelerApresPerte(appel) });
  }

  /** L'appelant qui a raccroché rappelle, énervé (même situation, même dossier). */
  rappelerApresPerte(ancien) {
    const dossier = this.trouverDossier(ancien.dossierId);
    if (dossier && (dossier.statut === STATUT_DOSSIER.TERMINE
      || this.state.appels.some((a) => a.dossierId === dossier.id && a !== ancien && a.statut !== STATUT_APPEL.TERMINE))) return;
    const mr = this.seulementMR();
    const appel = this.nouvelAppel({
      telephone: ancien.telephone,
      type: dossier ? TYPE_APPEL.RAPPEL : TYPE_APPEL.INITIAL,
      statut: mr && dossier ? STATUT_APPEL.REGULATION : STATUT_APPEL.ENTRANT,
      scenarioId: ancien.scenarioId,
      varianteId: ancien.varianteId,
    });
    Object.assign(appel, {
      lieu: ancien.lieu, trait: ancien.trait, ligne: ancien.ligne, tentative: (ancien.tentative || 1) + 1,
      humeur: ancien.ligne ? 'calme' : 'agace',
    });
    if (appel.statut === STATUT_APPEL.REGULATION) appel.transfereRmA = this.now();
    appel.patienceA = this.patience(appel, mr && dossier ? 'regulation' : 'sonnerie');
    const debut = ancien.ligne ? 'Bonjour, c\'est encore nous, la communication a coupé tout à l\'heure.'
      : this.choisir(['Allô ?! Ça fait des minutes que j\'attends, ça a coupé !', 'Enfin ! Ça sonnait dans le vide, j\'ai dû rappeler !',
        'Allô ?! C\'est la deuxième fois que j\'appelle, personne ne répond !']);
    appel.pitch = `${debut} ${dossier ? 'C\'est pour le même problème, vous envoyez quelqu\'un ou pas ?!' : this.pitchAppel(appel)}`;
    if (dossier) {
      appel.dossierId = dossier.id;
      dossier.appelIds.push(appel.id);
      this.journal(dossier, 'L\'appelant rappelle après avoir raccroché');
      if (mr) dossier.statut = STATUT_DOSSIER.ATTENTE_RM;
    }
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
  }

  choisir(liste) {
    return liste[Math.floor(this.random() * liste.length)];
  }

  /** Phrase d'accroche de l'appelant (selon son trait). */
  pitchAppel(appel) {
    return this.texte(appel, appel.pitchTrait || scenarios.pitch(appel.scenarioId, appel.varianteId));
  }

  /** Données fixes (listes, communes, hôpitaux…), envoyées une seule fois. */
  getReferentiel() {
    return {
      // Les données seulement : les fonctions ne passent pas l'IPC.
      catalog: { ...Object.fromEntries(Object.entries(catalog).filter(([, x]) => typeof x !== 'function')), ONGLETS_DOSSIER },
      communes: geo.COMMUNES.map(({ nom, cp, lat, lon }) => ({ nom, cp, lat, lon })),
      hopitaux: HOPITAUX,
      services: LIBELLES_SERVICES,
      typesMoyens: TYPES_MOYENS,
      familles: moyens.FAMILLES,
      echelleTrajets: this.echelleTrajets,
      trafic: this.trafic,
      // Cas pièges rejouables (sans dévoiler le piège : la phrase d'accroche seulement).
      pieges: scenarios.SCENARIOS.filter((s) => s.piege).flatMap((s) => s.variantes.map((v) => ({
        scenarioId: s.id, varianteId: v.id, pitch: v.pitch || s.pitch,
      }))),
      // Scénarios lançables par l'hôte (Session hôte → Entraînement).
      scenarios: scenarios.SCENARIOS.filter((s) => !s.piege && (s.variantes || []).length).map((s) => ({
        id: s.id, titre: s.titre,
        variantes: s.variantes.map((v) => ({ id: v.id, titre: v.titre, priorite: v.attendu && v.attendu.priorite })),
      })),
    };
  }

  appelActif(operateurId) {
    const op = this.state.operateurs[operateurId];
    return op ? this.trouverAppel(op.appelActifId) : null;
  }

  trouverAppel(id) {
    return this.state.appels.find((a) => a.id === id) || null;
  }

  trouverDossier(id) {
    return this.state.dossiers.find((d) => d.id === id) || null;
  }

  trouverVehicule(id) {
    return this.state.vehicules.find((v) => v.id === id) || null;
  }

  /** Moyens actuellement engagés sur un dossier (jusqu'à leur libération). */
  moyensDuDossier(dossierId) {
    return this.state.vehicules.filter((v) => v.dossierId === dossierId);
  }

  /** Victime prise en charge par un moyen (dossier à plusieurs victimes), sinon null. */
  victimeDe(v) {
    return (v && v.mission && v.mission.victimeId) || null;
  }

  /**
   * Équipe d'un moyen : les moyens du dossier qui s'occupent de la même
   * victime (tous les moyens du dossier s'il n'y a qu'une victime).
   */
  equipe(dossier, victimeId) {
    const tous = this.moyensDuDossier(dossier.id);
    if (!dossier.victimes) return tous;
    return tous.filter((x) => this.victimeDe(x) === victimeId);
  }

  /** Bilans concernant une victime (tous s'il n'y a qu'une victime). */
  bilansVictime(dossier, victimeId) {
    if (!dossier.victimes) return dossier.bilans;
    return dossier.bilans.filter((b) => (b.victimeId || null) === victimeId);
  }

  /**
   * Plusieurs victimes (AVP…) : les moyens se les répartissent dès
   * l'engagement. Moyens de transport d'un côté, équipes médicales et
   * infirmières de l'autre, chacun vers la victime qui en a le moins (la plus
   * grave d'abord).
   */
  affecterVictime(dossier, v) {
    const sc = scenarios.trouverScenario(dossier.scenarioId);
    const va = sc && scenarios.trouverVariante(sc, dossier.varianteId);
    if (!va || !va.victimes || dossier.novi) return null;
    if (!dossier.victimes) {
      dossier.victimes = va.victimes.map((x, i) => ({
        id: `V${i + 1}`, label: x.label, grave: !!x.grave, principale: i === 0, statut: 'attente', orientation: null,
      }));
    }
    const ouvertes = dossier.victimes.filter((x) => x.statut === 'attente');
    const candidates = ouvertes.length ? ouvertes : dossier.victimes;
    const medicale = (t) => TYPES_MOYENS[t].medicalise || t === 'VLSM';
    const transporte = (t) => TYPES_MOYENS[t].transporte;
    const compte = (vid, pred) => this.moyensDuDossier(dossier.id).filter((x) => x !== v && this.victimeDe(x) === vid && pred(x.type)).length;
    const pred = medicale(v.type) && !transporte(v.type) ? medicale : transporte(v.type) ? transporte : () => true;
    let choix = candidates.slice().sort((a, b) => compte(a.id, pred) - compte(b.id, pred) || (b.grave - a.grave))[0];
    // Un médecin (VLM, AR…) va d'abord à la victime grave qui n'en a pas ; si
    // une VLSM y était envoyée et n'est pas encore arrivée, elle est redirigée
    // vers une victime sans équipe.
    if (TYPES_MOYENS[v.type].medicalise && !transporte(v.type)) {
      const docteur = (t) => TYPES_MOYENS[t].medicalise;
      const grave = candidates.filter((x) => x.grave && !compte(x.id, docteur)).sort((a, b) => compte(a.id, medicale) - compte(b.id, medicale))[0];
      if (grave && grave !== choix) {
        const infirmier = this.moyensDuDossier(dossier.id).find((x) => x !== v && this.victimeDe(x) === grave.id && x.type === 'VLSM'
          && [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(x.statut));
        if (infirmier && choix && !compte(choix.id, medicale)) {
          infirmier.mission.victimeId = choix.id;
          const eng = this.engagement(dossier, infirmier.id);
          if (eng) eng.victimeId = choix.id;
          this.journal(dossier, `${infirmier.nom} redirigé vers la victime ${choix.id.slice(1)} (${choix.label})`);
        }
        choix = grave;
      }
    }
    v.mission.victimeId = choix.id;
    this.journal(dossier, `${v.nom} → victime ${choix.id.slice(1)} (${choix.label})`);
    return choix.id;
  }

  /** Libellé d'une victime (« victime 2 — passagère, 35 ans »). */
  libelleVictime(dossier, victimeId) {
    const x = dossier.victimes && dossier.victimes.find((y) => y.id === victimeId);
    return x ? `victime ${x.id.slice(1)} (${x.label})` : '';
  }

  /**
   * Arrivé sur place sur un dossier à plusieurs victimes : l'équipe demande
   * des renforts s'il manque des moyens de transport ou une équipe médicale
   * pour une victime grave.
   */
  demanderRenforts(v, dossier) {
    if (!dossier.victimes) return;
    const actifs = dossier.victimes.filter((x) => x.statut === 'attente');
    const moyensTransport = this.moyensDuDossier(dossier.id).filter((x) => TYPES_MOYENS[x.type].transporte).length;
    const manque = actifs.length - moyensTransport;
    dossier.renforts = dossier.renforts || {};
    if (manque > 0 && !dossier.renforts.transport) {
      dossier.renforts.transport = this.now();
      const texte = `${v.nom} : ${dossier.victimes.length} victimes sur place pour ${moyensTransport} moyen${moyensTransport > 1 ? 's' : ''} de transport, demande ${manque} VSAV supplémentaire${manque > 1 ? 's' : ''}`;
      this.journal(dossier, texte);
      this.radio(v, texte, dossier, { urgent: true });
    }
    const gravesSansMedical = actifs.filter((x) => x.grave
      && !this.equipe(dossier, x.id).some((y) => TYPES_MOYENS[y.type].medicalise || y.type === 'VLSM'));
    if (gravesSansMedical.length && !dossier.renforts.medical && this.moyensDuDossier(dossier.id).some((y) => BILANTEURS.includes(y.type))) {
      // Une équipe médicale est déjà engagée, mais sur une autre victime.
      dossier.renforts.medical = this.now();
      const texte = `${v.nom} : une deuxième victime grave sans équipe médicale, demande un renfort SMUR`;
      this.journal(dossier, texte);
      this.radio(v, texte, dossier, { urgent: true });
    }
  }

  // ---- Actions ----------------------------------------------------------

  /** Point d'entrée unique pour toutes les actions des joueurs. */
  dispatch(operateurId, action) {
    if (!action || typeof action.type !== 'string') return;
    this.operateur(operateurId);
    const handler = {
      CONNEXION: () => this.connecter(operateurId, action),
      DECONNEXION: () => this.deconnecter(operateurId),
      CHANGER_FONCTION: () => this.changerFonction(operateurId, action.fonction),
      APPEL_SUIVANT: () => this.appelSuivant(operateurId, action.appelId || null),
      PRENDRE_REGULATION: () => this.prendreRegulation(operateurId, action.appelId),
      METTRE_EN_ATTENTE: () => this.mettreEnAttente(operateurId),
      REPRENDRE_APPEL: () => this.reprendreAppel(operateurId, action.appelId),
      RACCROCHER: () => this.raccrocher(operateurId),
      FERMER_DOSSIER: () => this.fermerDossier(operateurId),
      RATTACHER_APPEL: () => this.rattacherAppel(operateurId, action.dossierId),
      ENGAGER_PLUS_PROCHE: () => this.engagerPlusProche(operateurId, action.dossierId, action.famille),
      TRANSFERER_RM: () => this.transfererRM(operateurId, action.transmission),
      CONTRE_APPEL: () => this.contreAppel(operateurId, action.dossierId),
      POSER_QUESTION: () => this.poserQuestion(operateurId, action.questionId),
      MAJ_DOSSIER: () => this.majDossier(action.dossierId, { [action.champ]: action.valeur }),
      MAJ_DOSSIER_MULTI: () => this.majDossier(action.dossierId, action.champs, true),
      DONNER_CONSIGNE: () => this.donnerConsigne(operateurId, action.consigneId),
      REPONDRE_APPELANT: () => this.repondreAppelant(operateurId, action.reponse === 'oui'),
      LOCALISER: () => this.localiser(action.dossierId, action),
      ENGAGER_MOYEN: () => this.engagerMoyen(operateurId, action.vehiculeId, action.dossierId),
      ORIENTER: () => this.orienter(operateurId, action, action.hopitalId || null),
      APPELER_SERVICE: () => this.appelerService(operateurId, action.dossierId, action.hopitalId, action.service || null),
      REPONDRE_AVIS: () => this.repondreAvis(operateurId, action.dossierId, action.choixId),
      RADIO_APPELER: () => this.radioAppeler(operateurId, action.vehiculeId),
      LOCALISER_GEOLOC: () => this.localiserGeoloc(operateurId, action.dossierId),
      LOCALISER_ABONNE: () => this.localiserAbonne(operateurId, action.dossierId),
      ACQUITTER_BILAN: () => this.acquitterBilan(operateurId, action.dossierId, action.bilanId),
      REFUSER_SMUR: () => this.acquitterBilan(operateurId, action.dossierId, action.bilanId),
      IGNORER_DEMANDE: () => this.ignorerDemande(operateurId, action.dossierId, action.demandeId),
      SAISIR_FICHE: () => this.saisirFiche(operateurId, action.dossierId, action.victimeId || null, action.champs),
      TERMINER_FICHE: () => this.terminerFiche(operateurId, action.dossierId, action.victimeId || null, true),
      CORRIGER_FICHE: () => this.terminerFiche(operateurId, action.dossierId, action.victimeId || null, false),
      SAISIR_PATIENT: () => this.saisirPatient(action.dossierId, action.victimeId, action.champs),
      AFFECTER_PATIENT: () => this.affecterPatient(operateurId, action.dossierId, action.vehiculeId, action.victimeId),
      PREVENIR: () => this.prevenir(operateurId, action.dossierId, action.service),
      CONFERENCE: () => this.conference(operateurId, action.partenaire),
      LIRE_ECG: () => this.lireEcg(operateurId, action.dossierId, action.bilanId, action.lecture),
      ALERTER_CITOYENS: () => this.alerterCitoyens(operateurId, action.dossierId),
      REGLER_SESSION: () => this.reglerSession(operateurId, action),
      DECISION_MEDICALE: () => this.decisionMedicale(operateurId, action.dossierId, action.decision),
      REPONDRE_EFFECTEUR: () => this.repondreEffecteur(operateurId, action.dossierId, !!action.accepter),
      DECLENCHER_NOVI: () => this.declencherNovi(operateurId, action.dossierId),
      TRIER_VICTIME: () => this.trierVictime(operateurId, action.dossierId, action.victimeId, action.categorie),
      EVACUER_VICTIME: () => this.evacuerVictime(operateurId, action),
      LAISSER_IMPLIQUES: () => this.laisserImpliques(operateurId, action.dossierId),
      SIMULER_NOVI: () => this.simulerNovi(operateurId),
      SIMULER_PIEGE: () => this.simulerPiege(operateurId, action.scenarioId, action.varianteId),
      SIMULER_SCENARIO: () => this.simulerScenario(operateurId, action.scenarioId, action.varianteId),
      AIDE_APPEL: () => this.aideAppel(operateurId),
      PERTE_CONNEXION: () => this.perteConnexion(operateurId),
      LIBERER_MOYEN: () => this.libererMoyen(action.vehiculeId),
      METTRE_EN_FILE: () => this.mettreEnFile(operateurId, action.vehiculeId, action.dossierId),
      RETIRER_DE_FILE: () => this.retirerDeFile(action.vehiculeId, action.dossierId),
      CLOTURER_DOSSIER: () => this.cloturerDossier(action.dossierId, `Clôturé par ${this.nomOperateur(operateurId)}`),
      REOUVRIR_DOSSIER: () => this.reouvrirDossier(action.dossierId),
      SIMULER_APPEL: () => this.genererAppel(),
      DEMANDE_RAPPEL: () => this.demanderRappel(operateurId, action.a, action.motif),
      ANNONCE_SALLE: () => this.annoncerSalle(operateurId, action.texte),
      ANNONCE_LUE: () => this.annonceLue(operateurId, action.notifId),
    }[action.type];
    if (handler) handler();
  }

  operateur(id) {
    if (!this.state.operateurs[id]) {
      this.state.operateurs[id] = {
        id, nom: '', prenom: '', fonction: FONCTIONS.ARM, connecte: false, appelActifId: null, dossierOuvertId: null, message: null,
      };
    }
    return this.state.operateurs[id];
  }

  /** Un joueur arrive : nom, prénom et fonction (ARM ou MR). */
  connecter(operateurId, { nom, prenom, fonction }) {
    const op = this.operateur(operateurId);
    op.nom = String(nom || '').trim().slice(0, 40);
    op.prenom = String(prenom || '').trim().slice(0, 40);
    op.fonction = fonction === FONCTIONS.MR ? FONCTIONS.MR : FONCTIONS.ARM;
    const retour = op.reseau === 'perdu';
    op.connecte = true;
    op.reseau = null;
    this.attribuerPoste(op);
    this.mainCourante(retour ? `${this.nomOperateur(operateurId)} reconnecté(e)` : `${this.nomOperateur(operateurId)} connecté(e) (${op.fonction})`);
    this.changed();
  }

  /** Poste : ARM-01, ARM-02, MR-01… dans l'ordre de connexion. */
  attribuerPoste(op) {
    if (op.poste && op.poste.startsWith(op.fonction)) return;
    this.state.seq.postes = this.state.seq.postes || {};
    const n = (this.state.seq.postes[op.fonction] || 0) + 1;
    this.state.seq.postes[op.fonction] = n;
    op.poste = `${op.fonction}-${String(n).padStart(2, '0')}`;
  }

  /**
   * Le joueur passe d'ARM à médecin régulateur (ou l'inverse) pendant la
   * partie. Pas pendant un appel : il faut d'abord le terminer ou le mettre
   * en attente.
   */
  changerFonction(operateurId, fonction) {
    const op = this.state.operateurs[operateurId];
    if (!op || !op.connecte) return;
    const nouvelle = fonction === FONCTIONS.MR ? FONCTIONS.MR : FONCTIONS.ARM;
    if (op.fonction === nouvelle) return;
    if (this.appelActif(operateurId)) {
      this.message(operateurId, 'Terminez l\'appel en cours, ou mettez-le en attente, avant de changer de fonction.');
      return;
    }
    const avant = op.fonction;
    op.fonction = nouvelle;
    op.poste = null;
    this.attribuerPoste(op);
    const libelle = nouvelle === FONCTIONS.MR ? 'médecin régulateur' : 'ARM';
    this.mainCourante(`${this.nomOperateur(operateurId)} passe de ${avant} à ${nouvelle} (poste ${op.poste})`);
    this.message(operateurId, `Vous êtes maintenant ${libelle} (poste ${op.poste}).`);
    this.changed();
  }

  /** Un joueur part : son appel en cours est remis en file. */
  deconnecter(operateurId) {
    const op = this.state.operateurs[operateurId];
    if (!op || !op.connecte) return;
    const appel = this.appelActif(operateurId);
    if (appel) {
      this.ligne(appel, 'SYSTEME', 'Opérateur déconnecté : appel remis en attente');
      appel.statut = op.fonction === FONCTIONS.MR ? STATUT_APPEL.REGULATION : STATUT_APPEL.EN_ATTENTE;
      appel.operateurId = null;
      appel.attenteDepuisA = this.now();
      appel.patienceA = this.patience(appel, op.fonction === FONCTIONS.MR ? 'regulation' : 'attente');
      const dossier = this.trouverDossier(appel.dossierId);
      if (dossier && op.fonction === FONCTIONS.MR && dossier.statut === STATUT_DOSSIER.ACTIF) {
        dossier.statut = STATUT_DOSSIER.ATTENTE_RM;
      }
    }
    op.appelActifId = null;
    // Le dossier suit l'appel remis en file ; sinon il est fermé.
    if (appel) op.dossierOuvertId = null;
    else if (op.dossierOuvertId) this.fermerDossier(operateurId);
    op.connecte = false;
    op.reseau = null;
    this.mainCourante(`${this.nomOperateur(operateurId)} déconnecté(e)`);
    this.changed();
  }

  estMR(operateurId) {
    const op = this.state.operateurs[operateurId];
    return !!op && op.fonction === FONCTIONS.MR;
  }

  /** Nom affiché d'un opérateur (« Dr Martin » pour un MR). */
  nomOperateur(operateurId) {
    const op = this.state.operateurs[operateurId];
    if (!op) return 'l\'opérateur';
    const nom = [op.prenom, op.nom].filter(Boolean).join(' ') || op.id;
    return op.fonction === FONCTIONS.MR ? `Dr ${op.nom || nom}` : nom;
  }

  /** Qui parle au téléphone : 'ARM' ou 'MR'. */
  parleur(operateurId) {
    return this.estMR(operateurId) ? 'MR' : 'ARM';
  }

  /** Des joueurs sont connectés et ce sont tous des médecins régulateurs. */
  /** Un médecin régulateur est-il connecté ? (c'est alors lui qui oriente) */
  mrPresent() {
    // Un médecin simulé ne décide à la place de l'ARM que si l'hôte lui confie les bilans.
    const bilansAuBot = !!(this.state.reglages.bots && this.state.reglages.bots.mrBilans);
    return Object.values(this.state.operateurs).some((o) => o.connecte && o.fonction === FONCTIONS.MR && (!o.bot || bilansAuBot));
  }

  /**
   * Décision médicale (orientation, refus de renfort) : réservée au médecin
   * régulateur quand il y en a un ; sans MR connecté, l'ARM décide.
   */
  peutDecider(operateurId) {
    if (this.estMR(operateurId) || !this.mrPresent()) return true;
    this.message(operateurId, 'Seul le médecin régulateur décide de l\'orientation : transférez l\'appel (ou le bilan) au MR.');
    return false;
  }

  /** Le médecin régulateur qui traite le dossier (le premier qui le prend en main). */
  noterMR(operateurId, dossier) {
    if (dossier && !dossier.regulePar && this.estMR(operateurId)) dossier.regulePar = this.nomOperateur(operateurId);
  }

  seulementMR() {
    const connectes = Object.values(this.state.operateurs).filter((o) => o.connecte && !o.bot);
    return connectes.length > 0 && connectes.every((o) => o.fonction === FONCTIONS.MR) && !this.bots(FONCTIONS.ARM).length;
  }

  /** Tire le scénario d'un nouvel appel, en évitant les plus récents (la nuit : appels de nuit). */
  tirerScenario() {
    const nuit = this.estNuit();
    const r = this.state.reglages;
    const tirage = scenarios.tirerScenario(this.random, this.recents, { nuit, partAcr: (nuit ? r.acrNuit : r.acrJour) / 100 });
    this.recents = [tirage.scenario.id, ...this.recents].slice(0, 12);
    return tirage;
  }

  /** Afflux de victimes en cours (un seul à la fois). */
  noviActif() {
    return this.state.dossiers.some((d) => d.novi && !d.novi.termineA && d.statut !== STATUT_DOSSIER.TERMINE)
      || this.state.appels.some((a) => a.novi && a.statut !== STATUT_APPEL.TERMINE);
  }

  genererAppel(tirage = null) {
    // Rarement, un afflux de victimes (plan NOVI).
    if (!tirage && this.probaNovi > 0 && !this.noviActif() && this.random() < this.probaNovi) return this.genererNovi();
    const { scenario, variante } = tirage || this.tirerScenario();
    const appel = this.nouvelAppel({
      telephone: this.numeroAleatoire(),
      type: TYPE_APPEL.INITIAL,
      statut: STATUT_APPEL.ENTRANT,
      scenarioId: scenario.id,
      varianteId: variante.id,
    });
    this.preparerAppel(appel, scenario, variante);
    if (!tirage) this.prevoirTemoins(appel, scenario, variante);
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  /**
   * Même événement, plusieurs appelants : sur la voie publique, d'autres
   * témoins appellent dans les minutes qui suivent (chacun son numéro).
   */
  prevoirTemoins(appel, scenario, variante) {
    if (!this.aleas || !['route', 'rue', 'public', 'nature', 'travail'].includes(scenario.lieuType)) return;
    if (scenario.ligne || scenario.soignant || scenario.ecall || scenario.piege || variante.novi || variante.tapote) return;
    if (scenarios.appelantEstVictime(scenario, variante)) return;
    const grave = ['P0', 'P1'].includes(variante.attendu.priorite);
    if (this.random() >= (grave ? 0.45 : 0.2)) return;
    const nb = 1 + (this.random() < 0.35 ? 1 : 0);
    for (let i = 0; i < nb; i++) {
      this.prevus.push({ a: this.now() + 40000 + this.random() * 200000, type: 'temoin', source: appel.id });
    }
  }

  /** Un autre témoin appelle pour l'événement de l'appel source. */
  genererTemoin(sourceId) {
    const source = this.trouverAppel(sourceId);
    if (!source || this.seulementMR()) return null;
    const scenario = scenarios.trouverScenario(source.scenarioId);
    const variante = scenario && scenarios.trouverVariante(scenario, source.varianteId);
    if (!variante) return null;
    const appel = this.nouvelAppel({
      telephone: this.numeroAleatoire(),
      type: TYPE_APPEL.INITIAL,
      statut: STATUT_APPEL.ENTRANT,
      scenarioId: scenario.id,
      varianteId: variante.id,
    });
    Object.assign(appel, {
      lieu: { ...source.lieu }, humeur: this.tirerHumeur(scenario), doublon: true, temoin: true, evenementDe: source.id,
      trait: null, pitchTrait: null,
    });
    const route = scenario.lieuType === 'route';
    appel.pitch = this.choisir(route ? [
      'Allô ? Il y a un accident, {adresse}, à {commune}. Je ne sais pas si on vous a déjà appelés.',
      'Bonjour, je passe en voiture, il y a eu un accident {adresse}, il y a des gens arrêtés autour.',
      'Oui, allô, il y a un accident à {commune}, {adresse}. Quelqu\'un a appelé ? Je ne sais pas.',
    ] : [
      'Allô ? Il y a quelqu\'un qui ne va pas bien, {adresse} à {commune}, il y a du monde autour. On vous a prévenus ?',
      'Bonjour, je suis passant, il y a une personne au sol {adresse}, à {commune}. Je ne sais pas si quelqu\'un a appelé.',
      'Allô, le SAMU ? Il s\'est passé quelque chose {adresse}, il y a un attroupement, je préfère appeler.',
    ]);
    appel.patienceA = this.patience(appel, 'sonnerie');
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  /**
   * Rattacher l'appel en cours (et ce qu'il a déjà noté) à un dossier
   * existant : même événement, déjà pris en charge. Le dossier créé pour cet
   * appel disparaît s'il ne contient rien d'autre.
   */
  rattacherAppel(operateurId, dossierId) {
    const appel = this.appelActif(operateurId);
    const op = this.operateur(operateurId);
    const cible = this.trouverDossier(dossierId);
    const courantId = (appel && appel.dossierId) || op.dossierOuvertId;
    const courant = this.trouverDossier(courantId);
    if (!courant || !cible || cible.id === courant.id) return;
    if (this.state.appels.some((a) => a.dossierId === courant.id && a !== appel && a.statut !== STATUT_APPEL.TERMINE)) {
      this.message(operateurId, 'Ce dossier a d\'autres appels en cours : rattachement impossible.');
      return;
    }
    if (this.moyensDuDossier(courant.id).length || courant.moyens.length) {
      this.message(operateurId, 'Des moyens sont engagés sur ce dossier : rattachement impossible.');
      return;
    }
    if (cible.statut === STATUT_DOSSIER.TERMINE) this.reouvrirDossier(cible.id);
    // Les appels du dossier courant passent sur le dossier cible.
    for (const a of this.state.appels.filter((x) => x.dossierId === courant.id)) {
      a.dossierId = cible.id;
      cible.appelIds = [...new Set([...(cible.appelIds || []), a.id])];
      this.ligne(a, 'SYSTEME', `Appel rattaché au dossier ${cible.numero}`);
    }
    const tel = (appel && appel.telephone) || courant.appelant.telephone;
    this.journal(cible, `Appel du ${tel} rattaché au dossier (même événement)${courant.journal.length > 1 ? ` — notes du dossier ${courant.numero} reprises` : ''}`);
    for (const j of courant.journal.filter((x) => !/^Création du dossier/.test(x.texte))) cible.journal.push({ ...j, texte: `[${courant.numero}] ${j.texte}` });
    cible.journal.sort((x, y) => x.a - y.a);
    this.state.dossiers.splice(this.state.dossiers.indexOf(courant), 1);
    if (op.dossierOuvertId === courant.id) op.dossierOuvertId = cible.id;
    this.changed();
  }

  /** Scénarios qu'un CTA-CODIS traite en départ réflexe (voie publique, malaise…). */
  static estDepartReflexe(s, v) {
    return !s.ligne && !s.soignant && !s.rare && !s.piege && !s.origines && !s.deja && !v.novi && !v.tapote
      && ['route', 'rue', 'public', 'travail', 'nature', 'domicile'].includes(s.lieuType)
      && ['P1', 'P2'].includes(v.attendu.priorite) && !/^(DIV|PSY)/.test(String(v.attendu.motif));
  }

  /**
   * Départ réflexe : le CTA-CODIS a reçu l'appel (18, 112) et engagé un VSAV
   * sans passer par le 15. Le dossier est créé sans appel ; le régulateur
   * reçoit le bilan d'une intervention qu'il n'a pas régulée.
   */
  genererDepartReflexe(tirage = null) {
    let t = tirage;
    for (let i = 0; !t && i < 30; i++) {
      const x = this.tirerScenario();
      if (GameEngine.estDepartReflexe(x.scenario, x.variante)) t = x;
    }
    if (!t) return null;
    const { scenario, variante } = t;
    const lieu = this.lieuScenario(scenario, variante);
    const vsav = this.state.vehicules
      .filter((x) => x.type === 'VSAV' && x.statut === STATUT_VEHICULE.DISPONIBLE && !x.dossierId)
      .sort((a, b) => geo.distanceKm(a.position, lieu) - geo.distanceKm(b.position, lieu))[0];
    if (!vsav) return null;
    const dossier = this.creerDossier({
      id: null, scenarioId: scenario.id, varianteId: variante.id, lieu, telephone: '', humeur: 'normale',
    }, 'CODIS');
    dossier.appelIds = [];
    dossier.degradation = null; // personne en ligne pour l'annoncer
    dossier.departReflexe = true;
    dossier.relancePrevue = true; // personne au bout du fil pour rappeler
    Object.assign(dossier.appelant, { provenance: 'CTA-CODIS local pour information', telephone: '', rappel: '' });
    Object.assign(dossier.circonstances, { adresse: lieu.adresse, commune: lieu.commune });
    dossier.localisation = {
      lat: lieu.lat, lon: lieu.lon, commune: lieu.commune, precision: 'adresse', libelle: `${lieu.adresse}, ${lieu.commune}`,
    };
    dossier.prevenus = { SP: { a: this.now(), unite: 'Sapeurs-pompiers', repondu: true, surPlace: true } };
    this.journal(dossier, `Départ réflexe du CTA-CODIS (appel 18/112) : ${dossier.localisation.libelle}`);
    this.engagerMoyen(null, vsav.id, dossier.id);
    const m = dossier.moyens.find((x) => x.vehiculeId === vsav.id);
    if (m) m.parPartenaire = true;
    this.mainCourante(`CTA-CODIS : départ réflexe de ${vsav.nom} à ${lieu.commune} (sans régulation préalable)`);
    this.notifier('demande', `Départ réflexe CODIS : ${vsav.nom} engagé à ${lieu.commune} — dossier ${dossier.numero}`, { dossierId: dossier.id });
    this.changed();
    return dossier;
  }

  /** Lieu, humeur, ligne et profil particulier de l'appelant d'un nouvel appel. */
  preparerAppel(appel, scenario, variante) {
    appel.lieu = this.lieuScenario(scenario, variante);
    appel.humeur = this.tirerHumeur(scenario);
    if (scenario.ligne) appel.ligne = scenario.ligne;
    if (scenario.ecall) {
      appel.ecall = variante.ecall || {};
      appel.telephone = 'eCall 112';
      appel.humeur = 'normale';
    }
    if (variante.novi) appel.novi = true;
    if (variante.tapote) appel.humeur = 'normale';
    if (this.traits && !variante.tapote && !scenario.ecall) {
      const profil = scenarios.profilVictime(scenario, variante, null);
      appel.trait = appelants.tirerTrait({
        scenario, profil, random: this.random,
        reponse: (q) => scenarios.reponse(scenario.id, variante.id, q, null),
      });
      if (appel.trait) {
        const p = appelants.pitchTrait(appel.trait, scenarios.pitch(scenario.id, variante.id), profil);
        if (p) appel.pitchTrait = p;
        // Un enfant ou un étranger n'est pas « panique » ou « sourd » : son trait suffit.
        if (appel.trait.type !== 'perdu') appel.humeur = 'normale';
      }
    }
    if (this.aleas && !scenario.soignant && !scenario.ligne && !scenario.ecall && !variante.novi && !variante.tapote) this.preparerRealisme(appel, scenario, variante);
    if (appel.statut === STATUT_APPEL.ENTRANT) appel.patienceA = this.patience(appel, 'sonnerie');
  }

  /**
   * Ce qui rend chaque appel différent : qualité de la ligne, bruits de fond,
   * appelant qui minimise, interlocuteur qui change en cours d'appel.
   */
  preparerRealisme(appel, scenario, variante) {
    const rep = (q) => scenarios.reponse(scenario.id, variante.id, q, null) || '';
    appel.ligneQualite = realisme.tirerQualite({ lieuType: scenario.lieuType, texteLieu: rep('lieu') }, this.random);
    if (appel.ligneQualite === 'zone_blanche') appel.coupeApresMs = 30000 + this.random() * 40000;
    const textes = [rep('quoi'), rep('lieu'), rep('alcool'), variante.pitch || scenario.pitch || ''].join(' ');
    appel.fonds = realisme.bruitsFond({ lieuType: scenario.lieuType, motif: variante.attendu.motif, textes })
      .sort(() => this.random() - 0.5);
    appel.fondsRestants = this.random() < 0.7 ? 1 + Math.floor(this.random() * 3) : 0;
    if (appel.trait) return;
    const victime = scenarios.appelantEstVictime(scenario, variante);
    const profil = scenarios.profilVictime(scenario, variante, null);
    const minimise = victime ? [] : realisme.questionsMinimisees(rep, this.random);
    if (minimise.length && this.random() < 0.35) {
      appel.minimise = minimise;
      appel.minimiseFeminin = !!(profil.g && profil.g.il === 'elle');
    }
    appel.relais = realisme.prevoirRelais({
      appelantVictime: victime && ['domicile', 'appartement'].includes(scenario.lieuType),
      humeur: appel.humeur,
      sexeVictime: profil.g && profil.g.il === 'elle' ? 'F' : 'H',
      qualite: rep('qualite'),
      grave: scenarios.estGrave(scenario.id, variante.id, null),
    }, this.random);
    if (victime && appel.relais && !appel.relais.enfant) appel.relais = null;
    // Rarement, un soignant qui passait par là prend le téléphone.
    if (!victime && !appel.relais && this.random() < 0.03) appel.relais = this.relaisSoignant(scenario, variante);
  }

  /**
   * Une infirmière voisine ou un médecin de passage prend le téléphone et
   * donne un bilan technique. Parfois trop rassurant quand c'est grave.
   */
  relaisSoignant(scenario, variante) {
    const grave = scenarios.estGrave(scenario.id, variante.id, null);
    const source = grave ? scenarios.bilan(scenario.id, variante.id, null, 'flash') : scenarios.bilan(scenario.id, variante.id, null, 'complet');
    const phrases = String(source).split(/(?<=\.)\s+/)
      .filter((p) => !/transport|orientation|urgences|SMUR|hôpital|laissée? sur place|demande|VSAV|ASSU|équipe|on vous/i.test(p));
    const bilan = phrases.slice(0, 2).join(' ').trim();
    if (!bilan || /situation de gravité/i.test(bilan)) return null;
    const infirmiere = this.random() < 0.6;
    const faux = grave && this.random() < 0.5;
    const nom = infirmiere ? 'Une infirmière (voisine)' : 'Un médecin (de passage)';
    return {
      apresQuestions: 2 + Math.floor(this.random() * 2),
      nom,
      soignant: true,
      annonce: infirmiere
        ? 'Attendez, il y a une voisine qui est infirmière, elle arrive… je vous la passe.'
        : 'Attendez, un monsieur s\'arrête, il dit qu\'il est médecin… je vous le passe.',
      reprise: `${infirmiere ? 'Bonjour, je suis infirmière, j\'habite à côté.' : 'Bonjour, docteur Lambert, je passais par là.'} Je l'ai ${scenarios.sexeVictime(scenario, variante) === 'F' ? 'examinée' : 'examiné'} rapidement : ${bilan}${faux
        ? this.choisir([' Franchement, je pense que c\'est un malaise vagal, ça va passer.', ' À mon avis, rien de bien méchant, c\'est le stress.', ' Je pense qu\'il n\'y a pas d\'urgence, il peut aller voir son médecin demain.'])
        : ''}`,
      humeur: 'calme',
    };
  }

  /**
   * Voix de synthèse de l'appelant (sexe, âge, chuchotement), pour la
   * fenêtre de prise d'appel.
   */
  voixAppel(appel, nom = null) {
    const s = scenarios.trouverScenario(appel.scenarioId);
    const v = s && scenarios.trouverVariante(s, appel.varianteId);
    if (!s || !v) return { sexe: 'H', age: 'adulte' };
    const chuchote = /chuchot|tout bas|voix basse/i.test(`${v.pitch || ''} ${s.pitch || ''} ${v.autresReponses || ''}`);
    if ((appel.trait && appel.trait.type === 'enfant') || /enfant/.test(nom || '')) {
      return { sexe: appel.trait && appel.trait.genre === 'F' ? 'F' : 'H', age: 'enfant', chuchote };
    }
    if (nom) return { sexe: /femme|fille|mère|voisine/i.test(nom) ? 'F' : /mari|fils|père|voisin|témoin/i.test(nom) ? 'H' : 'H', age: 'adulte', chuchote };
    const age = (t) => lits.ageAns(String(t || ''));
    if (scenarios.appelantEstVictime(s, v)) {
      const p = scenarios.profilVictime(s, v, null);
      const a = age(scenarios.reponse(s.id, v.id, 'age', null));
      return { sexe: p.g && p.g.il === 'elle' ? 'F' : 'H', age: a !== null && a >= 70 ? 'age' : 'adulte', chuchote };
    }
    const q = sans(`${scenarios.reponse(s.id, v.id, 'qualite', null) || ''} ${s.appelant ? s.appelant.nom : ''}`);
    const feminin = /\b(sa|ma|la) (mere|femme|fille|soeur|sœur|compagne|copine|voisine|amie|collegue|petite-fille|niece|tante|grand-mere|epouse|maman)|infirmiere|aide-soignante|\b(madame|mme)\b|je suis (sa|la) /;
    const masculin = /\b(son|mon|le) (pere|mari|fils|frere|compagnon|copain|voisin|ami|collegue|petit-fils|neveu|oncle|grand-pere|epoux)|infirmier\b|\b(monsieur|m\.)\b|je suis (son|le) /;
    const sexe = feminin.test(q) ? 'F' : masculin.test(q) ? 'H' : (this.random() < 0.5 ? 'F' : 'H');
    return { sexe, age: /grand-(mere|pere)|retraite|mon epoux|ma femme depuis/.test(q) ? 'age' : 'adulte', chuchote };
  }

  /** Changement d'interlocuteur : « Je vous passe sa femme », un enfant reprend le téléphone… */
  passerTelephone(appel) {
    const r = appel.relais;
    if (!r || appel.interlocuteur) return;
    appel.relais = null;
    this.ligne(appel, 'APPELANT', r.annonce);
    this.changed();
    this.schedule(() => {
      if (appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE) return;
      appel.interlocuteur = r.nom;
      appel.humeur = r.humeur;
      appel.voix = this.voixAppel(appel, r.nom);
      if (r.enfant) {
        const s = scenarios.trouverScenario(appel.scenarioId);
        const profil = scenarios.profilVictime(s, scenarios.trouverVariante(s, appel.varianteId), null);
        appel.trait = {
          type: 'enfant', prenom: r.enfant.prenom, genre: r.enfant.genre, age: 7 + Math.floor(this.random() * 3),
          parent: profil.g && profil.g.il === 'elle' ? 'ma maman' : 'mon papa', connaitAdresse: true,
        };
        appel.minimise = null;
      }
      this.ligne(appel, 'SYSTEME', `Nouvel interlocuteur : ${r.nom}`);
      this.ligne(appel, 'APPELANT', this.texte(appel, r.reprise));
      const dossier = this.trouverDossier(appel.dossierId);
      if (dossier) this.journal(dossier, r.soignant ? `Changement d'interlocuteur : ${r.nom}, bilan donné au téléphone` : `Changement d'interlocuteur : ${r.nom}`);
      this.changed();
    }, 4000);
  }

  /** Bruits de fond et coupures réseau des appels en cours. */
  realismeAppels() {
    let change = false;
    const now = this.now();
    for (const appel of this.state.appels) {
      if (appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE || !appel.decrocheA) continue;
      if (appel.fondsRestants > 0 && appel.fonds && appel.fonds.length) {
        if (!appel.fondA) appel.fondA = appel.decrocheA + 6000 + this.random() * 14000;
        else if (now >= appel.fondA) {
          const dernier = appel.dialogue[appel.dialogue.length - 1];
          if (!dernier || now - dernier.a > 2500) {
            this.ligne(appel, 'FOND', appel.fonds.shift());
            appel.fondsRestants -= 1;
            appel.fondA = now + 25000 + this.random() * 35000;
            change = true;
          }
        }
      }
      if (appel.crise && !appel.crise.fini && this.silenceCrise(appel, now)) change = true;
      if (appel.ligneQualite === 'zone_blanche' && appel.coupeApresMs && now >= appel.decrocheA + appel.coupeApresMs) {
        appel.coupeApresMs = null;
        this.couperReseau(appel);
        change = true;
      }
    }
    return change;
  }

  /** Crise suicidaire de l'appel (créée au premier échange), ou null. */
  criseDe(appel) {
    if (!appel) return null;
    if (appel.crise) return appel.crise.fini ? null : appel.crise;
    const v = scenarios.trouverVariante(scenarios.trouverScenario(appel.scenarioId), appel.varianteId);
    if (!v || !v.crise) return null;
    // La crise suit le dossier : au contre-appel, on reprend où on en était
    // (il décroche, un peu plus fermé qu'avant de raccrocher).
    const dossier = this.trouverDossier(appel.dossierId);
    let c = dossier && dossier.crise;
    if (c && c.secours) return null;
    if (!c) c = crise.demarrer(v.crise);
    else if (c.fini) Object.assign(c, { fini: false, lien: Math.max(15, c.lien) });
    if (dossier) dossier.crise = c;
    appel.crise = c;
    c.dernierA = appel.decrocheA || this.now();
    return c;
  }

  /**
   * Crise suicidaire : un silence de l'ARM trop long, et la personne
   * s'éloigne ; quand le lien est rompu, elle raccroche.
   */
  silenceCrise(appel, now) {
    const c = appel.crise;
    const dernier = appel.dialogue[appel.dialogue.length - 1];
    if (now - (c.dernierA || appel.decrocheA) < 40000 || (dernier && now - dernier.a < 8000)) return false;
    c.dernierA = now;
    this.ligne(appel, 'APPELANT', crise.silence(c, this.random));
    if (c.lien > 0) return true;
    const dossier = this.trouverDossier(appel.dossierId);
    const operateurId = appel.operateurId;
    this.ligne(appel, 'SYSTEME', 'L\'appelant a raccroché.');
    c.fini = true;
    this.terminerAppel(appel);
    if (operateurId) this.message(operateurId, 'La personne a raccroché. Contre-appelez son numéro.');
    if (dossier) this.journal(dossier, 'La personne en crise a raccroché');
    return true;
  }

  /** Les secours arrivent auprès de la personne en crise, encore en ligne. */
  arriveeCrise(dossier) {
    const appel = this.state.appels.find((a) => a.dossierId === dossier.id && a.statut === STATUT_APPEL.PRISE_EN_CHARGE && a.crise && !a.crise.fini);
    if (!appel) return;
    const v = scenarios.trouverVariante(scenarios.trouverScenario(appel.scenarioId), appel.varianteId);
    const r = crise.arrivee(v.crise, appel.crise);
    appel.crise.fini = true;
    appel.crise.secours = true;
    this.ligne(appel, 'APPELANT', this.texte(appel, r.texte));
    if (r.reste) {
      this.ligne(appel, 'SYSTEME', 'Les secours sont auprès de la personne : vous pouvez terminer l\'appel.');
      this.journal(dossier, 'Secours auprès de la personne, toujours en ligne avec le 15');
    } else {
      this.ligne(appel, 'SYSTEME', 'L\'appelant a raccroché.');
      this.journal(dossier, 'La personne a raccroché à l\'arrivée des secours');
      this.terminerAppel(appel);
    }
  }

  /** Portable en zone blanche : la communication coupe, l'appelant rappelle. */
  couperReseau(appel) {
    const dossier = this.trouverDossier(appel.dossierId);
    this.ligne(appel, 'SYSTEME', 'Communication interrompue (réseau mobile)');
    const operateurId = appel.operateurId;
    this.terminerAppel(appel);
    if (operateurId) this.message(operateurId, 'La communication a coupé : l\'appelant est en zone blanche, il va sûrement rappeler (ou contre-appelez).');
    if (!dossier) return;
    this.journal(dossier, 'Communication coupée (zone blanche)');
    this.prevus.push({
      a: this.now() + 15000 + this.random() * 20000,
      fn: () => {
        if (dossier.statut === STATUT_DOSSIER.TERMINE) return;
        const actifs = this.state.appels.some((a) => a.dossierId === dossier.id && a.statut !== STATUT_APPEL.TERMINE);
        if (actifs) return;
        const rappel = this.nouvelAppel({
          telephone: appel.telephone, type: TYPE_APPEL.RAPPEL, statut: STATUT_APPEL.ENTRANT,
          scenarioId: appel.scenarioId, varianteId: appel.varianteId,
        });
        Object.assign(rappel, {
          dossierId: dossier.id, lieu: appel.lieu, humeur: appel.humeur, trait: appel.trait || null,
          interlocuteur: appel.interlocuteur || null, minimise: appel.minimise || null, minimiseDit: appel.minimiseDit || null,
          ligneQualite: 'gresille', pitch: realisme.COUPURE_ZONE_BLANCHE,
        });
        rappel.patienceA = this.patience(rappel, 'sonnerie');
        dossier.appelIds.push(rappel.id);
        this.journal(dossier, 'L\'appelant rappelle après la coupure');
        this.changed({ type: 'APPEL_ENTRANT', appelId: rappel.id });
      },
    });
  }

  /**
   * Réponse de l'appelant à une question (catalogue ou « situation
   * précise »), selon l'état actuel de la victime et le profil de l'appelant.
   */
  reponseAppelant(appel, dossier, questionId) {
    const etat = this.etatPatient(dossier);
    const precise = String(questionId).startsWith('p:')
      ? scenarios.precisions(appel.scenarioId, appel.varianteId).find((p) => p.id === questionId) : null;
    const tapote = this.tapotements(appel);
    if (tapote) return this.reponseTapotee(appel, tapote, questionId, !!precise);
    if (appel.temoin) {
      const t = this.reponseTemoin(appel, questionId);
      if (t) return t;
    }
    const brute = precise ? precise.reponse : scenarios.reponse(appel.scenarioId, appel.varianteId, questionId, etat, this.random);
    if (!appel.trait) return brute;
    const s = scenarios.trouverScenario(appel.scenarioId);
    const profil = scenarios.profilVictime(s, scenarios.trouverVariante(s, appel.varianteId), etat);
    return appelants.transformer(appel.trait, questionId, brute, profil, this.random);
  }

  /** Un témoin de passage : il ne connaît pas la victime. */
  reponseTemoin(appel, questionId) {
    if (!appel.temoinNom) {
      appel.temoinNom = this.choisir(['Thomas Vidal', 'Sandrine Coste', 'Karim Benali', 'Julie Marty', 'Patrick Gros', 'Nadia Haddad', 'Sébastien Roux']);
    }
    const inconnu = 'Je ne sais pas, je ne connais pas la personne, je passais.';
    return {
      nom_appelant: `${appel.temoinNom}.`,
      qualite: 'Je suis juste un passant, je ne connais pas la personne.',
      rappel: 'Oui, sur ce numéro.',
      nom_patient: inconnu, naissance: inconnu, medecin: inconnu, antecedents: inconnu, traitement: inconnu,
      anticoagulants: inconnu, allergies: inconnu, operation: inconnu, diabete: inconnu, cardiaque: inconnu, vit_seul: inconnu,
      autres_secours: this.random() < 0.5 ? 'Je crois que quelqu\'un d\'autre vous a appelés, mais je préfère être sûr.' : 'Je ne sais pas si quelqu\'un a appelé.',
      aupres: 'Je suis un peu à l\'écart, il y a déjà des gens à côté de la personne.',
    }[questionId] || null;
  }

  /** Code de tapotements de l'appelant qui ne peut pas parler (ou null). */
  tapotements(appel) {
    const v = scenarios.trouverVariante(scenarios.trouverScenario(appel.scenarioId), appel.varianteId);
    return (v && v.tapote) || null;
  }

  /**
   * L'appelante ne peut pas parler : silence tant que l'ARM n'a pas donné le
   * code (1 coup = oui, 2 coups = non) ; ensuite elle ne répond qu'aux
   * questions fermées.
   */
  reponseTapotee(appel, tapote, questionId, precise) {
    if (!appel.consignesDonnees.includes('code_tapes')) {
      return this.choisir(['… (silence… une respiration retenue) …', '… (un frottement, comme un doigt sur le micro) …',
        '… (silence. Au loin, une voix d\'homme qui crie) …']);
    }
    if (!precise && !catalog.QUESTIONS_FERMEES.has(questionId)) {
      return '… (silence : elle ne peut pas répondre à ça par oui ou par non) …';
    }
    const val = tapote[questionId];
    if (val === 'oui') return '(toc) — un coup : oui.';
    if (val === 'non') return '(toc… toc) — deux coups : non.';
    return '… (rien… pas de tapotement) …';
  }

  /**
   * Afflux de victimes : l'appel initial, puis d'autres témoins qui
   * appellent pour le même événement.
   */
  genererNovi(varianteId = null) {
    const scenario = scenarios.trouverScenario('novi');
    const variante = (varianteId && scenarios.trouverVariante(scenario, varianteId)) || this.choisir(scenario.variantes);
    const tirage = { scenario, variante };
    const appel = this.seulementMR() ? this.genererAppelRegulation(tirage) : this.genererAppel(tirage);
    const nb = 2 + Math.floor(this.random() * 2);
    for (let i = 0; i < nb; i++) {
      this.prevus.push({
        a: this.now() + 20000 + this.random() * 60000,
        fn: () => {
          if (this.seulementMR()) return;
          const t = this.genererAppel(tirage);
          Object.assign(t, { lieu: appel.lieu, doublon: true, novi: false, trait: null, pitchTrait: null });
          t.pitch = this.choisir(['Allô ? Il y a eu un énorme accident ici, il y a des blessés partout !',
            'Oui, bonjour, je vous appelle parce qu\'il y a plein de victimes, je sais pas si quelqu\'un vous a prévenus !',
            'Venez vite, il y a des gens blessés, c\'est horrible !', 'Allô ? Je suis à côté, il y a énormément de blessés, envoyez du monde !']);
        },
      });
    }
    this.mainCourante('Événement à victimes multiples en cours (premier appel)');
    return appel;
  }

  /** Lieu de l'appel : un établissement pour les transferts, sinon une adresse au hasard. */
  lieuScenario(scenario, variante = null) {
    if (variante && variante.lieux && variante.lieux.length) return { ...this.choisir(variante.lieux) };
    const origines = (scenario.origines || []).map((id) => HOPITAUX.find((h) => h.id === id)).filter(Boolean);
    if (!origines.length) return this.horsAdresse(scenario, variante, this.tirerLieu(this.profilLieu(scenario, variante)));
    const h = origines[Math.floor(this.random() * origines.length)];
    return { adresse: h.nom, commune: h.commune, lat: h.lat, lon: h.lon };
  }

  /** Humeur de l'appelant (un professionnel reste calme). */
  tirerHumeur(scenario) {
    if (scenario.soignant) return 'calme';
    const total = HUMEURS.reduce((t, [, poids]) => t + poids, 0);
    let r = this.random() * total;
    return (HUMEURS.find(([, poids]) => (r -= poids) < 0) || HUMEURS[0])[0];
  }

  /** Ton de l'appelant selon son humeur (panique, agacé, dur d'oreille). */
  avecHumeur(humeur, texte, appel = null) {
    const choisir = (liste) => liste[Math.floor(this.random() * liste.length)];
    const t = String(texte);
    // « Dépêchez-vous », « vous envoyez quelqu'un ? » : une ou deux fois par appel, pas à chaque réponse.
    const presse = () => {
      if (!appel) return this.random() < 0.1;
      if ((appel.presse || 0) >= 2 || this.random() >= 0.12) return false;
      appel.presse = (appel.presse || 0) + 1;
      return true;
    };
    if (humeur === 'panique') {
      const debut = this.random() < 0.2 ? choisir(['Euh… ', 'Mon Dieu… ', 'Attendez, attendez… ', 'Oh là là… ']) : '';
      const fin = presse() ? choisir([' Faites vite, s\'il vous plaît !', ' Dépêchez-vous !', ' J\'ai peur…']) : '';
      return `${debut}${t}${fin}`;
    }
    if (humeur === 'agace' && presse()) {
      return `${t}${choisir([' Vous envoyez quelqu\'un, oui ?!', ' Mais pourquoi toutes ces questions ?!', ' Ça fait trois fois que je vous le dis !'])}`;
    }
    if (humeur === 'sourd' && this.random() < 0.3) {
      return `${choisir(['Comment ?… Ah ! ', 'Hein ? Parlez plus fort… Ah, ', 'Pardon ? J\'entends mal… '])}${t}`;
    }
    return t;
  }

  /**
   * Appel déjà traité par un ARM « automatique » et transféré au médecin
   * régulateur : dossier pré-rempli (lieu localisé, motif, priorité estimée).
   */
  genererAppelRegulation(tirage = null) {
    if (!tirage && this.probaNovi > 0 && !this.noviActif() && this.random() < this.probaNovi) return this.genererNovi();
    const { scenario, variante } = tirage || this.tirerScenario();
    const appel = this.nouvelAppel({
      telephone: this.numeroAleatoire(),
      type: TYPE_APPEL.INITIAL,
      statut: STATUT_APPEL.REGULATION,
      scenarioId: scenario.id,
      varianteId: variante.id,
    });
    this.preparerAppel(appel, scenario, variante);
    appel.patienceA = this.patience(appel, 'regulation');
    appel.decrocheA = this.now();
    appel.transfereRmA = this.now();
    this.traiterParArmAuto(appel, scenario, variante);
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  // ---- Collègues simulés (partie solo) ----------------------------------
  //
  // L'hôte d'une partie solo peut ajouter des ARM et des médecins
  // régulateurs simulés. Ce sont des opérateurs « bot » : ils prennent une
  // part des appels, laissent d'abord sonner pour le joueur, et appliquent
  // la régulation attendue. Le médecin simulé prend aussi les bilans et les
  // appels des secours si l'option est cochée (sinon le joueur s'en charge).

  /** Crée ou retire les opérateurs simulés selon les réglages. */
  synchroniserBots() {
    const b = this.state.reglages.bots || { arm: 0, mr: 0, mrBilans: false };
    const NOMS = {
      ARM: [['Léa', 'Fabre'], ['Hugo', 'Martin'], ['Inès', 'Roux']],
      MR: [['Claire', 'Morel'], ['Antoine', 'Chabert']],
    };
    for (const [fonction, n] of [[FONCTIONS.ARM, b.arm], [FONCTIONS.MR, b.mr]]) {
      NOMS[fonction].forEach(([prenom, nom], i) => {
        const id = `BOT-${fonction}-${i + 1}`;
        const voulu = i < n;
        const op = this.state.operateurs[id];
        if (voulu && (!op || !op.connecte)) {
          const o = this.operateur(id);
          Object.assign(o, { nom, prenom, fonction, connecte: true, bot: true, occupeJusquA: 0 });
          this.attribuerPoste(o);
          this.mainCourante(`${this.nomOperateur(id)} (simulé) rejoint la salle (${fonction})`);
        } else if (!voulu && op && op.connecte) {
          if (this.appelActif(id)) this.raccrocher(id);
          op.connecte = false;
          this.mainCourante(`${this.nomOperateur(id)} (simulé) quitte la salle`);
        }
      });
    }
  }

  bots(fonction) {
    return Object.values(this.state.operateurs).filter((o) => o.bot && o.connecte && (!fonction || o.fonction === fonction));
  }

  humains() {
    return Object.values(this.state.operateurs).filter((o) => o.connecte && !o.bot);
  }

  /** Un médecin régulateur (joueur ou simulé) peut-il prendre les appels transférés ? */
  regulationAssuree() {
    return this.humains().some((o) => o.fonction === FONCTIONS.MR) || this.bots(FONCTIONS.MR).length > 0;
  }

  /** Les collègues simulés travaillent (dans tick). */
  animerBots() {
    if (!this.bots().length || this.now() < (this.prochainBotA || 0)) return false;
    this.prochainBotA = this.now() + 1000;
    let change = false;
    for (const op of this.bots()) if (op.tache && this.avancerTache(op)) change = true;
    for (const op of this.bots(FONCTIONS.ARM)) if (this.botArm(op)) change = true;
    for (const op of this.bots(FONCTIONS.MR)) if (this.botMr(op)) change = true;
    return change;
  }

  /** Temps de travail d'un collègue simulé sur un appel (il n'en prend pas d'autre pendant ce temps). */
  occuperBot(op, min, max) {
    op.occupeJusquA = this.now() + this.dureeBot(min, max);
  }

  /** Durée tirée entre min et max secondes (milieu de l'intervalle sans aléas). */
  dureeBot(min, max) {
    return (this.aleas ? min + this.random() * (max - min) : (min + max) / 2) * 1000;
  }

  /** Durée d'un appel selon sa gravité (secondes) : un P0 va vite, un conseil prend du temps. */
  static DUREES_BOT = {
    arm: { P0: [50, 80], P1: [70, 120], P2: [90, 170], P3: [100, 200] },
    mr: { P0: [35, 70], P1: [60, 120], P2: [90, 180], P3: [120, 240] },
  };

  /**
   * Un collègue simulé est en ligne : ses répliques s'égrènent au fil de
   * l'appel (premières tout de suite, dernières juste avant la fin), puis il
   * agit à la fin de l'appel. Sauvegardable : que des données.
   */
  lancerTache(op, appel, type, lignes, duree, extra = {}) {
    const debut = this.now();
    const n = Math.max(1, lignes.length);
    op.tache = {
      type, appelId: appel.id, finA: debut + duree,
      lignes: lignes.map(([qui, texte], i) => ({ a: debut + Math.round((duree * 0.9 * i) / n), qui, texte })),
      ...extra,
    };
    this.avancerTache(op);
  }

  avancerTache(op) {
    const t = op.tache;
    const appel = this.trouverAppel(t.appelId);
    // Appel perdu en route (coupure réseau, appelant qui raccroche) : la tâche s'arrête.
    if (!appel || appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE || appel.operateurId !== op.id) {
      op.tache = null;
      return true;
    }
    let change = false;
    while (t.lignes.length && t.lignes[0].a <= this.now()) {
      const l = t.lignes.shift();
      this.ligne(appel, l.qui, l.texte);
      change = true;
    }
    const dossier = this.trouverDossier(appel.dossierId);
    const sc = dossier && scenarios.trouverScenario(dossier.scenarioId);
    const variante = sc && scenarios.trouverVariante(sc, dossier.varianteId);
    // ARM simulé : l'adresse est saisie, puis le départ réflexe part avant la fin de l'appel.
    if (t.remplirA && this.now() >= t.remplirA && dossier && variante) {
      t.remplirA = null;
      this.remplirArmAuto(appel, dossier, sc, variante, op.id);
      change = true;
    }
    if (this.now() < t.finA) return change;
    op.tache = null;
    if (!dossier || !variante) { this.raccrocher(op.id); return true; }
    if (t.type === 'temoin') {
      // Pas de « raccrocher » : le dossier de l'événement n'est pas à classer.
      this.ligne(appel, 'SYSTEME', 'Appel terminé');
      this.terminerAppel(appel);
      this.occuperBot(op, 5, 15);
      return true;
    }
    if (t.type === 'arm') {
      if (this.regulationAssuree()) this.transfererRM(op.id, dossier.regulation.resume || '');
      else this.regulerAuto(op.id, dossier, appel, variante);
      this.occuperBot(op, 15, 40); // il finit de saisir avant de reprendre un appel
    } else if (t.type === 'rappel') {
      this.finirRappelBot(op, appel, dossier, variante);
      this.occuperBot(op, 10, 25);
    } else if (t.type === 'secours') {
      this.ligne(appel, 'MR', 'Bien reçu, je m\'en occupe.');
      if (!this.moyensDuDossier(dossier.id).length) this.regulerAuto(op.id, dossier, appel, variante);
      else this.raccrocher(op.id);
      this.occuperBot(op, 15, 40);
    } else {
      this.regulerAuto(op.id, dossier, appel, variante);
      this.occuperBot(op, 20, 50);
    }
    return true;
  }

  /** Un collègue simulé est-il disponible (ni en ligne, ni en train de saisir) ? */
  botLibre(op) {
    return !op.tache && this.now() >= (op.occupeJusquA || 0) && !this.appelActif(op.id);
  }

  /**
   * ARM simulé : décroche un appel qui sonne. Il laisse toujours au moins un
   * appel à chaque ARM joueur qui n'est pas en ligne (« Appel suivant » ne
   * reste jamais vide à cause de lui).
   */
  botArm(op) {
    if (!this.botLibre(op)) return false;
    const armJoueurs = this.humains().filter((o) => o.fonction === FONCTIONS.ARM);
    const libres = armJoueurs.filter((o) => !this.appelActif(o.id)).length;
    const entrants = this.state.appels.filter((a) => a.statut === STATUT_APPEL.ENTRANT && !a.ligne)
      .sort((a, b) => a.recuA - b.recuA);
    // Les plus anciens sont gardés pour les joueurs libres ; il prend le suivant
    // après quelques sonneries.
    const attente = armJoueurs.length ? 8000 : 4000;
    const appel = entrants.slice(libres).find((a) => this.now() - a.recuA >= attente
      && ((a.type === TYPE_APPEL.INITIAL && !a.dossierId) || (a.type === TYPE_APPEL.RAPPEL && a.dossierId)));
    if (!appel) return false;
    if (appel.dossierId) return this.botRappel(op, appel);
    const source = appel.temoin && this.trouverAppel(appel.evenementDe);
    const dossierSource = source && this.trouverDossier(source.dossierId);
    if (dossierSource && dossierSource.statut !== STATUT_DOSSIER.TERMINE) return this.botTemoin(op, appel, dossierSource);
    const scenario = scenarios.trouverScenario(appel.scenarioId);
    const variante = scenario && scenarios.trouverVariante(scenario, appel.varianteId);
    if (!scenario || !variante || variante.novi || !appel.lieu) return false;
    this.prendreEnCharge(op.id, appel);
    appel.decrocheA = this.now();
    const dossier = this.creerDossier(appel, op.id);
    appel.dossierId = dossier.id;
    dossier.priseParARM = `${this.nomOperateur(op.id)} (simulé)`;
    const [min, max] = GameEngine.DUREES_BOT.arm[variante.attendu.priorite] || [90, 170];
    const duree = this.dureeBot(min, max);
    this.lancerTache(op, appel, 'arm', this.lignesArmAuto(appel, dossier), duree,
      { remplirA: this.now() + duree * 0.3 });
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return true;
  }

  /** ARM simulé : rappel d'un dossier en cours (« ils arrivent quand ? », aggravation). */
  botRappel(op, appel) {
    const dossier = this.trouverDossier(appel.dossierId);
    const variante = dossier && scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    if (!dossier || !variante) return false;
    this.prendreEnCharge(op.id, appel);
    appel.decrocheA = this.now();
    this.journal(dossier, `Rappel pris par ${this.nomOperateur(op.id)} (simulé)`);
    this.lancerTache(op, appel, 'rappel', [
      ['ARM', 'Le SAMU, j\'écoute.'],
      ['APPELANT', appel.pitch ? this.texte(appel, appel.pitch) : this.pitchAppel(appel)],
      ['ARM', 'Je regarde votre dossier… Ne quittez pas.'],
    ], this.dureeBot(25, 60));
    this.changed();
    return true;
  }

  /** ARM simulé : un témoin de plus pour un événement déjà pris en charge. */
  botTemoin(op, appel, dossier) {
    this.prendreEnCharge(op.id, appel);
    appel.decrocheA = this.now();
    appel.dossierId = dossier.id;
    dossier.appelIds = [...new Set([...(dossier.appelIds || []), appel.id])];
    this.journal(dossier, `Appel du ${appel.telephone} (témoin) rattaché par ${this.nomOperateur(op.id)} (simulé)`);
    this.lancerTache(op, appel, 'temoin', [
      ['ARM', 'Le SAMU, j\'écoute.'],
      ['APPELANT', this.texte(appel, appel.pitch)],
      ['ARM', 'Quelle est l\'adresse exacte ?'],
      ['APPELANT', this.texte(appel, '{adresse}, à {commune}.')],
      ['ARM', 'D\'accord, nous avons déjà été prévenus, on s\'en occupe. Merci de votre appel.'],
    ], this.dureeBot(25, 50));
    return true;
  }

  finirRappelBot(op, appel, dossier, variante) {
    if (dossier.statut !== STATUT_DOSSIER.TERMINE && this.moyensDuDossier(dossier.id).length) {
      this.ligne(appel, 'ARM', 'Les secours sont en route, ils arrivent. Restez auprès de la personne et rappelez si ça change.');
      this.raccrocher(op.id);
    } else if (dossier.statut !== STATUT_DOSSIER.TERMINE && this.regulationAssuree()) {
      this.transfererRM(op.id, `${dossier.regulation.resume || ''} RAPPEL //`.trim());
    } else {
      if (dossier.statut === STATUT_DOSSIER.TERMINE) this.reouvrirDossier(dossier.id);
      dossier.statut = STATUT_DOSSIER.ACTIF;
      this.regulerAuto(op.id, dossier, appel, variante);
    }
  }

  /** Médecin simulé : appels à réguler, puis (option) bilans et appels des secours. */
  botMr(op) {
    let change = false;
    const mrJoueur = this.humains().some((o) => o.fonction === FONCTIONS.MR);
    if (!this.botLibre(op)) return change;
    if (this.state.reglages.bots && this.state.reglages.bots.mrBilans && this.botBilans(op, mrJoueur)) return true;
    const rang = (a) => this.rangPriorite(this.trouverDossier(a.dossierId));
    const appel = this.state.appels
      .filter((a) => a.statut === STATUT_APPEL.REGULATION && a.dossierId && this.now() - (a.transfereRmA || 0) >= (mrJoueur ? 25000 : 10000))
      .sort((a, b) => rang(a) - rang(b) || (a.transfereRmA || 0) - (b.transfereRmA || 0))[0];
    if (!appel) return change;
    const dossier = this.trouverDossier(appel.dossierId);
    const variante = dossier && scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    if (!dossier || !variante) return change;
    this.prendreRegulation(op.id, appel.id);
    if (this.appelActif(op.id) !== appel) return change;
    const rep = (q) => this.texte(appel, this.reponseAppelant(appel, dossier, q));
    const [min, max] = GameEngine.DUREES_BOT.mr[variante.attendu.priorite] || [90, 180];
    this.lancerTache(op, appel, 'mr', [
      ['MR', `Docteur ${op.nom}, médecin régulateur. Racontez-moi ce qui se passe.`],
      ['APPELANT', this.pitchAppel(appel)],
      ['MR', 'Depuis quand ?'],
      ['APPELANT', rep('depuis')],
      ['MR', 'Est-ce qu\'il y a des antécédents, des traitements ?'],
      ['APPELANT', `${rep('antecedents')} ${rep('traitement')}`],
    ], this.dureeBot(min, max));
    return true;
  }

  /** Raccourci (clic droit sur un dossier) : engage le moyen disponible le plus proche d'une famille. */
  engagerPlusProche(operateurId, dossierId, famille) {
    const types = GameEngine.FAMILLES_RACCOURCI[famille];
    const dossier = this.trouverDossier(dossierId);
    if (!types || !dossier) return;
    if (dossier.statut === STATUT_DOSSIER.TERMINE) {
      this.message(operateurId, `Dossier ${dossier.numero} clos : réouvrez-le pour engager un moyen.`);
      return;
    }
    if (!dossier.localisation) {
      this.message(operateurId, `Dossier ${dossier.numero} : le lieu n'est pas localisé, engagement impossible.`);
      return;
    }
    const v = this.moyenLePlusProche(types, dossier);
    if (!v) {
      this.message(operateurId, `Aucun moyen ${famille} disponible pour le dossier ${dossier.numero}.`);
      return;
    }
    this.engagerMoyen(operateurId, v.id, dossier.id);
    if (v.dossierId === dossier.id) this.message(operateurId, `${v.nom} engagé sur le dossier ${dossier.numero}.`);
  }

  static FAMILLES_RACCOURCI = {
    SMUR: ['VLM', 'AR', 'AR_PED'], VSAV: ['VSAV'], ASSU: ['ASSU'], VLSM: ['VLSM'], VL: ['VLSM', 'VLM'], HELI: ['HELI'],
  };

  /** Moyen engageable du type voulu le plus rapide sur les lieux. */
  moyenLePlusProche(types, dossier) {
    const lieu = dossier.localisation;
    if (!lieu) return null;
    return this.state.vehicules
      .filter((v) => types.includes(v.type) && moyens.STATUTS_ENGAGEABLES.includes(v.statut))
      .map((v) => ({ v, km: geo.distanceKm(this.positionVehicule(v), lieu) }))
      .sort((a, b) => a.km - b.km)
      .map((x) => x.v)[0] || null;
  }

  /**
   * Conduite à tenir appliquée par un collègue simulé, d'après la priorité
   * attendue : P0/P1 SMUR + VSAV, P2 VSAV (voie publique, traumatisme) ou
   * ambulance, P3 conseil médical. Puis il raccroche.
   */
  regulerAuto(opId, dossier, appel, variante) {
    const p = variante.attendu.priorite;
    const motif = String(variante.attendu.motif || '');
    dossier.regulation.motif = dossier.regulation.motif || motif;
    dossier.regulation.priorite = dossier.regulation.priorite || p;
    const qui = this.estMR(opId) ? 'MR' : 'ARM';
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const dehors = s && ['route', 'rue', 'public', 'travail', 'nature'].includes(s.lieuType);
    // Navire au large : ce n'est pas au SAMU d'engager, on transfère au CROSS (196).
    const ori = scenarios.orientations(dossier.scenarioId, dossier.varianteId) || {};
    if ([...(ori.arm || []), ...(ori.mr || [])].includes('transfert_cross')) {
      this.ligne(appel, qui, 'Vous êtes en mer, au-delà des 300 mètres : ce sont les secours maritimes qui interviennent. Je vous passe le CROSS, le 196, restez en ligne.');
      this.journal(dossier, `${this.nomOperateur(opId)} (simulé) : navire au large, transfert au CROSS (196)`);
      dossier.decision = dossier.decision || { type: 'conseil', label: 'Transfert au CROSS (196)', a: this.now() };
      this.raccrocher(opId);
      return;
    }
    const engages = [];
    const engager = (types) => {
      const deja = dossier.moyens.find((m) => types.includes(m.type) && !m.libereA);
      if (deja) return this.trouverVehicule(deja.vehiculeId);
      const v = this.moyenLePlusProche(types, dossier);
      if (v) { this.engagerMoyen(opId, v.id, dossier.id); if (v.dossierId === dossier.id) engages.push(v.nom); }
      return v;
    };
    if (p === 'P0' || p === 'P1') {
      engager(['VLM', 'HELI']);
      engager(['VSAV']);
    } else if (p === 'P2') {
      if (dehors || /^(TRAU|AVP|CIRC)/.test(motif)) engager(['VSAV']);
      else if (!engager(['ASSU'])) engager(['VSAV']);
    }
    if (engages.length) {
      this.ligne(appel, qui, `J'envoie ${engages.length > 1 ? 'des secours' : 'une équipe'} tout de suite. Restez auprès de la personne, ne lui donnez ni à boire ni à manger, et rappelez le 15 si ça change.`);
      this.journal(dossier, `${this.nomOperateur(opId)} (simulé) : ${p}, engagement ${engages.join(', ')}`);
      dossier.statut = STATUT_DOSSIER.ACTIF;
      this.raccrocher(opId);
    } else if (this.estMR(opId)) {
      this.appliquerDecision(opId, dossier, 'conseil');
      if (this.appelActif(opId)) this.raccrocher(opId);
    } else {
      this.ligne(appel, qui, 'Je vous donne un conseil : appelez votre médecin traitant, et rappelez le 15 si ça s\'aggrave.');
      dossier.decision = dossier.decision || { type: 'conseil', label: 'Conseil (ARM simulé)', a: this.now() };
      this.raccrocher(opId);
    }
  }

  /** Hôpital le plus proche qui a le service voulu (sinon ses urgences). */
  hopitalLePlusProche(dossier, service) {
    const lieu = dossier.localisation || dossier.lieuReel;
    if (!lieu) return null;
    const avec = (serv) => HOPITAUX.filter((h) => h.services.includes(serv))
      .sort((a, b) => geo.distanceKm(a, lieu) - geo.distanceKm(b, lieu))[0];
    return avec(service) || avec('SAU') || null;
  }

  /** Médecin simulé (option) : renforts demandés, orientations, appels des secours. */
  botBilans(op, mrJoueur) {
    // Délais d'un vrai médecin : lire un bilan, rappeler l'équipe, trouver un lit.
    const delaiBilan = (b) => {
      if (b.delaiBot === undefined) {
        b.delaiBot = b.type === 'flash' ? this.dureeBot(30, 90) : this.dureeBot(90, 240);
        if (mrJoueur) b.delaiBot += 20000;
      }
      return b.delaiBot;
    };
    let change = false;
    // Appels des secours (CTA-CODIS, VSAV sur place qui dicte son bilan) : il décroche.
    const secours = this.state.appels.find((a) => a.statut === STATUT_APPEL.ENTRANT && a.ligne && this.now() - a.recuA >= 10000
      && !this.appelActif(op.id));
    if (secours) {
      this.prendreEnCharge(op.id, secours);
      secours.decrocheA = this.now();
      const sc = scenarios.trouverScenario(secours.scenarioId);
      if (!secours.dossierId) {
        const d = this.creerDossier(secours, op.id);
        secours.dossierId = d.id;
        const v = sc && scenarios.trouverVariante(sc, secours.varianteId);
        if (v) {
          d.regulation.motif = v.attendu.motif;
          d.regulation.priorite = v.attendu.priorite;
        }
      }
      this.journal(this.trouverDossier(secours.dossierId), `Appel des secours pris par ${this.nomOperateur(op.id)} (simulé)`);
      this.lancerTache(op, secours, 'secours', [
        ['MR', 'Médecin régulateur, je vous écoute.'],
        ['APPELANT', secours.pitch ? this.texte(secours, secours.pitch) : this.pitchAppel(secours)],
        ['MR', 'D\'accord. Vous avez les constantes ?'],
      ], this.dureeBot(30, 75));
      return true;
    }
    for (const d of this.state.dossiers) {
      if (d.statut === STATUT_DOSSIER.TERMINE || d.novi) continue;
      for (const b of d.bilans) {
        if (b.traite || b.masque || this.now() - b.a < delaiBilan(b)) continue;
        // Un bilan à la fois : le médecin le traite, puis passe au suivant.
        if (change) return change;
        this.occuperBot(op, b.type === 'flash' ? 15 : 40, b.type === 'flash' ? 40 : 90);
        if (b.type === 'flash') {
          const infirmier = /infirmier/.test(b.demande || '');
          const v = this.moyenLePlusProche(infirmier ? ['VLSM', 'VLM'] : ['VLM', 'HELI'], d);
          if (v) this.engagerMoyen(op.id, v.id, d.id);
          if (!b.traite) {
            b.traite = true;
            b.suite = v ? `${v.nom} engagé (${this.nomOperateur(op.id)}, simulé)` : `Pas de renfort disponible (${this.nomOperateur(op.id)}, simulé)`;
          }
          this.journal(d, `Bilan flash de ${b.vehicule} : ${b.suite}`);
          change = true;
          continue;
        }
        const vehicule = this.trouverVehicule(b.vehiculeId);
        if (!vehicule || vehicule.dossierId !== d.id || ![STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(vehicule.statut)) continue;
        const plausible = this.orientationPlausible(d, b.victimeId || null);
        const laisser = /laiss[ée]e? sur place|pas de transport|retour (à|a) domicile|reste (à|a) domicile|refuse le transport/i.test(b.texte || '');
        const h = laisser ? null : this.hopitalLePlusProche(d, plausible.service);
        this.orienter(op.id, { dossierId: d.id, vehiculeId: vehicule.id, victimeId: b.victimeId || null, service: plausible.service }, h ? h.id : null);
        if (!b.traite) b.traite = true;
        this.journal(d, `Orientation décidée par ${this.nomOperateur(op.id)} (simulé) : ${h ? `${h.court} (${LIBELLES_SERVICES[this.serviceChoisi(h, plausible.service)] || 'urgences'})` : 'laissé sur place'}`);
        change = true;
      }
    }
    return change;
  }

  /**
   * Un ARM automatique (ARM-AUTO quand le joueur est seul MR, ou un ARM
   * simulé) a traité l'appel : dossier pré-rempli, résumé télégraphique,
   * transfert au médecin régulateur.
   */
  traiterParArmAuto(appel, scenario, variante, armId = 'ARM-AUTO') {
    const dossier = this.creerDossier(appel, armId);
    appel.dossierId = dossier.id;
    for (const [qui, texte] of this.lignesArmAuto(appel, dossier)) this.ligne(appel, qui, texte);
    this.ligne(appel, 'ARM', 'Je vous passe le médecin régulateur, restez en ligne.');
    this.ligne(appel, 'SYSTEME', 'Transféré en régulation médicale');
    this.remplirArmAuto(appel, dossier, scenario, variante, armId);
    dossier.statut = STATUT_DOSSIER.ATTENTE_RM;
    dossier.transfertRmA = this.now();
    this.journal(dossier, `Transféré en régulation médicale par ${armId === 'ARM-AUTO' ? 'l\'ARM' : this.nomOperateur(armId)}`);
    this.notifier('regulation', `Appel à réguler (${dossier.regulation.priorite}) : ${dossier.regulation.motif}`, { dossierId: dossier.id, pour: 'MR' });
    return dossier;
  }

  /** Questions de l'ARM automatique et réponses de l'appelant. */
  lignesArmAuto(appel, dossier) {
    const rep = (q) => this.texte(appel, this.reponseAppelant(appel, dossier, q));
    return [
      ['ARM', 'Le SAMU, j\'écoute.'],
      ['APPELANT', this.pitchAppel(appel)],
      ['ARM', 'Quelle est l\'adresse exacte, et la commune ?'],
      ['APPELANT', `${rep('adresse')} ${rep('commune')}`],
      ['ARM', 'Est-ce que la personne est consciente ? Est-ce qu\'elle respire ?'],
      ['APPELANT', `${rep('conscient')} ${rep('respire')}`],
      ['ARM', 'Quel âge a-t-elle ?'],
      ['APPELANT', rep('age')],
    ];
  }

  /** Dossier rempli par l'ARM automatique (lieu, motif, priorité, résumé) ; départ réflexe. */
  remplirArmAuto(appel, dossier, scenario, variante, armId) {
    Object.assign(dossier.circonstances, { adresse: appel.lieu.adresse, commune: appel.lieu.commune });
    dossier.localisation = {
      lat: appel.lieu.lat,
      lon: appel.lieu.lon,
      commune: appel.lieu.commune,
      precision: 'adresse',
      libelle: `${appel.lieu.adresse}, ${appel.lieu.commune}`,
    };
    dossier.regulation.motif = variante.attendu.motif;
    dossier.regulation.priorite = variante.attendu.priorite;
    dossier.regulation.resume = this.resumeArmAuto(appel, scenario, variante);
    // Départ réflexe : l'ARM engage le SMUR (et un VSAV) avant de passer l'appel.
    if (dossier.reflexeSmur) {
      for (const types of [['VLM', 'AR', 'HELI'], ['VSAV']]) {
        const v = this.moyenLePlusProche(types, dossier);
        if (v) this.engagerMoyen(armId, v.id, dossier.id);
      }
    }
  }

  /**
   * Résumé télégraphique de l'ARM automatique (« H 58 ANS // DOULEUR
   * THORACIQUE EN ETAU // EVA 7/10 // ATCD STENT // ») : seules les réponses
   * propres au scénario comptent, pas les réponses par défaut.
   */
  resumeArmAuto(appel, scenario, variante) {
    const propre = (q) => (variante.reponses && variante.reponses[q] !== undefined) || (scenario.reponses && scenario.reponses[q] !== undefined);
    const rep = (q, toujours = false) => (toujours || propre(q) ? scenarios.reponse(scenario.id, variante.id, q) : '');
    try {
      return resumeARM({
        sexe: scenarios.sexeVictime(scenario, variante),
        age: rep('age', true),
        pitch: this.pitchAppel(appel),
        quoi: rep('quoi'),
        depuis: rep('depuis'),
        conscient: rep('conscient', true),
        respire: rep('respire', true),
        douleurType: rep('douleur_type'),
        intensite: rep('intensite'),
        antecedents: rep('antecedents'),
        traitement: rep('traitement'),
        motif: variante.attendu.motif,
      });
    } catch {
      return `ARM : « ${this.pitchAppel(appel)} »`;
    }
  }

  /** Le médecin régulateur choisit un appel dans la file « En attente RM ». */
  prendreRegulation(operateurId, appelId) {
    if (!this.estMR(operateurId)) return;
    const appel = this.trouverAppel(appelId);
    if (!appel || appel.statut !== STATUT_APPEL.REGULATION) return;
    if (this.dossierEncoreOuvert(operateurId, appel.dossierId)) return;
    if (!this.libererLigne(operateurId)) return;
    this.prendreEnCharge(operateurId, appel);
    const dossier = this.trouverDossier(appel.dossierId);
    if (dossier && dossier.statut !== STATUT_DOSSIER.TERMINE) {
      dossier.statut = STATUT_DOSSIER.ACTIF;
      dossier.regulePar = this.nomOperateur(operateurId);
      this.journal(dossier, `Pris en régulation par ${dossier.regulePar}`);
    }
    this.ligne(appel, 'SYSTEME', `Pris en régulation par ${this.nomOperateur(operateurId)}`);
    this.ligne(appel, 'MR', 'Bonjour, je suis le médecin régulateur. Je vous écoute, que se passe-t-il ?');
    this.changed();
    // L'état du patient a changé depuis l'appel (arrêt, massage, reprise…) : l'appelant dit où on en est.
    const situation = dossier && this.etatAChange(dossier) ? scenarios.situationActuelle(appel.scenarioId, appel.varianteId, dossier.clinique.etat) : null;
    // Bilan dicté à l'ARM par le chef d'agrès : il attend la décision.
    const dicte = dossier && dossier.bilans.find((b) => b.telephone && !b.traite);
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', dicte
      ? `Oui docteur, ${dicte.vehicule}. Vous avez eu mon bilan par votre ARM : on attend votre décision pour l'orientation.`
      : situation ? this.texte(appel, situation)
        : appel.pitch ? this.texte(appel, appel.pitch) : this.pitchAppel(appel)));
  }

  /**
   * Un appel est déjà en ligne : il est mis en attente pour en prendre un
   * autre. Retourne false si la ligne ne peut pas être libérée.
   */
  libererLigne(operateurId) {
    const actif = this.appelActif(operateurId);
    if (!actif) return true;
    this.mettreEnAttente(operateurId);
    return !this.appelActif(operateurId);
  }

  appelSuivant(operateurId, appelId = null) {
    if (this.estMR(operateurId)) return;
    if (this.dossierEncoreOuvert(operateurId)) return;
    if (this.appelActif(operateurId)) {
      const existe = this.state.appels.some((a) => a.statut === STATUT_APPEL.ENTRANT && (!appelId || a.id === appelId));
      if (!existe || !this.libererLigne(operateurId)) return;
    }
    // « Prendre » un appel précis (ligne police, appel qui sonne depuis
    // longtemps…) ou, par défaut, le plus ancien.
    const appel = appelId
      ? this.state.appels.find((a) => a.id === appelId && a.statut === STATUT_APPEL.ENTRANT)
      : this.state.appels
        .filter((a) => a.statut === STATUT_APPEL.ENTRANT)
        .sort((a, b) => a.recuA - b.recuA)[0];
    if (!appel) return;
    this.prendreEnCharge(operateurId, appel);
    appel.decrocheA = this.now();
    if (!appel.dossierId) appel.dossierId = this.creerDossier(appel, operateurId).id;
    if (!this.operateur(operateurId).bot) this.operateur(operateurId).dossierOuvertId = appel.dossierId;
    if (!appel.ecall) this.demarrerGeoloc(appel);
    this.criseDe(appel);
    this.ligne(appel, 'ARM', 'Le SAMU, j\'écoute.');
    if (appel.ecall && appel.type === TYPE_APPEL.INITIAL) this.ligne(appel, 'SYSTEME', this.texteEcall(appel));
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', appel.pitch ? this.texte(appel, appel.pitch) : this.pitchAppel(appel)));
  }

  mettreEnAttente(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    this.ligne(appel, this.parleur(operateurId), 'Ne quittez pas, je vous mets en attente.');
    this.ligne(appel, 'SYSTEME', 'Appel mis en attente');
    appel.statut = STATUT_APPEL.EN_ATTENTE;
    appel.operateurId = null;
    appel.attenteDepuisA = this.now();
    appel.patienceA = this.patience(appel, 'attente');
    Object.assign(this.operateur(operateurId), { appelActifId: null, dossierOuvertId: null });
    this.changed();
  }

  reprendreAppel(operateurId, appelId) {
    const appel = this.trouverAppel(appelId);
    if (!appel || appel.statut !== STATUT_APPEL.EN_ATTENTE) return;
    if (this.dossierEncoreOuvert(operateurId, appel.dossierId)) return;
    if (!this.libererLigne(operateurId)) return;
    this.prendreEnCharge(operateurId, appel);
    this.ligne(appel, 'SYSTEME', 'Appel repris');
    this.ligne(appel, this.parleur(operateurId), 'Allô, vous êtes toujours là ?');
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', 'Oui, je suis là !'));
  }

  raccrocher(operateurId, parAppelant = false) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    if (!parAppelant) this.ligne(appel, 'SYSTEME', 'Appel terminé');
    this.terminerAppel(appel);
    const dossier = this.trouverDossier(appel.dossierId);
    // Joueur : le dossier reste ouvert à l'écran (on peut encore engager des
    // moyens) jusqu'à ce qu'il le ferme. Opérateur simulé : fermé aussitôt.
    const op = this.operateur(operateurId);
    if (op.bot || op.dossierOuvertId !== (dossier && dossier.id)) this.classerSansSuite(operateurId, dossier);
    this.changed();
  }

  /** « Appel suivant » refusé tant que le dossier de l'appel précédent est à l'écran. */
  dossierEncoreOuvert(operateurId, dossierId = null) {
    const op = this.operateur(operateurId);
    if (!op.dossierOuvertId || this.appelActif(operateurId) || op.dossierOuvertId === dossierId) return false;
    this.message(operateurId, 'Fermez le dossier actuel avant de prendre un autre appel.');
    return true;
  }

  /** « Fermer dossier » : l'écran de prise d'appel redevient vierge (raccroche si besoin). */
  fermerDossier(operateurId) {
    const op = this.operateur(operateurId);
    if (this.appelActif(operateurId)) this.raccrocher(operateurId);
    const dossier = this.trouverDossier(op.dossierOuvertId);
    op.dossierOuvertId = null;
    op.message = null;
    // Un autre appel du même dossier encore en ligne (contre-appel…) : rien à classer.
    if (dossier && !this.state.appels.some((a) => a.dossierId === dossier.id && a.statut === STATUT_APPEL.PRISE_EN_CHARGE)) {
      this.classerSansSuite(operateurId, dossier);
    }
    this.changed();
  }

  /** Dossier fermé sans moyen engagé : il n'a plus de raison de rester ouvert. */
  classerSansSuite(operateurId, dossier) {
    const effecteurEnCours = dossier && ((dossier.effecteur && ['en_route', 'sur_place', 'demande'].includes(dossier.effecteur.statut))
      || dossier.contactEffecteur || dossier.propositionEffecteur);
    if (dossier && dossier.statut === STATUT_DOSSIER.ACTIF && this.moyensDuDossier(dossier.id).length === 0
      && !effecteurEnCours && !(dossier.novi && !dossier.novi.termineA)) {
      const regule = !!dossier.decision || !!dossier.transfertRmA || this.estMR(operateurId);
      const fin = dossier.decision ? `Régulation médicale : ${dossier.decision.label}`
        : this.estMR(operateurId) ? 'Conseil médical, sans moyen' : 'Sans moyen engagé';
      // Ni secours ni régulation médicale : l'appel est classé dans « Autres »
      // (on peut le contre-appeler, et un rappel s'y rattache).
      if (!regule && !dossier.moyens.length) this.classerAutres(dossier);
      this.cloturerDossier(dossier.id, fin);
    }
  }

  /**
   * Dossier sans secours ni régulation médicale : liste « Autres », motif
   * « Autre motif » s'il n'a pas été rempli. Si la victime allait mal,
   * l'appelant rappellera (aggravation) sur le même dossier.
   */
  classerAutres(dossier) {
    dossier.classe = 'autres';
    if (!dossier.regulation.motif) dossier.regulation.motif = require('./motifs').motif('DIV08');
    this.journal(dossier, 'Classé dans « Autres » (ni secours engagé, ni transfert au médecin régulateur)');
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    if (!this.aleas || !v || dossier.suivi) return;
    const proba = { P0: 1, P1: 0.9, P2: 0.4, P3: 0.03 }[v.attendu.priorite] ?? 0;
    if (this.random() < proba) {
      const grave = ['P0', 'P1'].includes(v.attendu.priorite);
      dossier.suivi = { rappelA: this.now() + (grave ? 120000 + this.random() * 180000 : 600000 + this.random() * 900000), grave };
    }
  }

  /** L'appel part en file d'attente pour un médecin régulateur. */
  transfererRM(operateurId, texteTransmission) {
    const appel = this.appelActif(operateurId);
    if (!appel || this.estMR(operateurId)) return;
    const dossierT = this.trouverDossier(appel.dossierId);
    if (dossierT && typeof texteTransmission === 'string') {
      // Résumé oral de l'ARM au médecin (sans évaluation).
      dossierT.transmission = { texte: texteTransmission.trim(), par: this.nomOperateur(operateurId), a: this.now() };
      this.journal(dossierT, `Transmission ARM → MR : ${texteTransmission.trim() || '(vide)'}`);
    }
    this.ligne(appel, 'ARM', 'Je vous passe le médecin régulateur, restez en ligne.');
    this.ligne(appel, 'SYSTEME', 'Transféré en régulation médicale');
    appel.statut = STATUT_APPEL.REGULATION;
    appel.operateurId = null;
    appel.transfereRmA = this.now();
    appel.attenteDepuisA = this.now();
    appel.patienceA = this.patience(appel, 'regulation');
    Object.assign(this.operateur(operateurId), { appelActifId: null, dossierOuvertId: null });
    const dossier = this.trouverDossier(appel.dossierId);
    this.devoilerBilans(dossier);
    if (dossier && dossier.statut !== STATUT_DOSSIER.TERMINE) {
      dossier.statut = STATUT_DOSSIER.ATTENTE_RM;
      dossier.transfertRmA = this.now();
      this.journal(dossier, 'Transféré en régulation médicale');
      this.notifier('regulation', `Appel à réguler — dossier ${dossier.numero}${dossier.regulation.motif ? ` : ${dossier.regulation.motif}` : ''}`, { dossierId: dossier.id, pour: 'MR' });
    }
    this.changed();
  }

  /** L'ARM rappelle l'appelant d'un dossier (dossier non terminé). */
  contreAppel(operateurId, dossierId) {
    const dossier = this.trouverDossier(dossierId);
    if (this.appelActif(operateurId) || !dossier) return;
    if (this.dossierEncoreOuvert(operateurId, dossier.id)) return;
    // Un dossier « Autres » se rouvre pour le contre-appel.
    if (dossier.statut === STATUT_DOSSIER.TERMINE && dossier.classe === 'autres') {
      Object.assign(dossier, { statut: STATUT_DOSSIER.ACTIF, termineA: null, fin: null, classe: null });
      this.journal(dossier, 'Dossier « Autres » rouvert pour un contre-appel');
    }
    if (dossier.statut === STATUT_DOSSIER.TERMINE) return;
    const appel = this.nouvelAppel({
      telephone: dossier.appelant.rappel || dossier.appelant.telephone,
      type: TYPE_APPEL.CONTRE_APPEL,
      statut: STATUT_APPEL.PRISE_EN_CHARGE,
      scenarioId: dossier.scenarioId,
      varianteId: dossier.varianteId,
    });
    appel.dossierId = dossier.id;
    this.noterMR(operateurId, dossier);
    appel.lieu = dossier.lieuReel;
    appel.humeur = dossier.humeur;
    appel.trait = dossier.trait || null;
    appel.decrocheA = this.now();
    this.prendreEnCharge(operateurId, appel);
    dossier.appelIds.push(appel.id);
    this.journal(dossier, `Contre-appel vers ${appel.telephone}`);
    this.ligne(appel, 'SYSTEME', `Contre-appel vers ${appel.telephone} : ça sonne…`);
    // Le temps que l'appelant décroche, le poste entend le prédécroché.
    appel.sonneSortant = true;
    this.changed();
    this.schedule(() => {
      if (appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE || !appel.sonneSortant) return;
      appel.sonneSortant = false;
      appel.decrocheA = this.now();
      this.ligne(appel, 'APPELANT', 'Allô ?');
      this.ligne(appel, this.parleur(operateurId), this.estMR(operateurId)
        ? 'Bonjour, ici le médecin régulateur du SAMU. Je vous rappelle au sujet de votre appel.'
        : 'Bonjour, ici le SAMU. Je vous rappelle au sujet de votre appel.');
      this.changed();
      const imprevu = this.contreAppelImprevu(appel, dossier);
      this.plusTard(appel, () => this.ligne(appel, 'APPELANT', imprevu ? this.texte(appel, imprevu) : this.texte(appel,
        scenarios.reponseContreAppel(appel.scenarioId, appel.varianteId, this.etatPatient(dossier)))));
    }, this.aleas ? 3000 + this.random() * 5000 : 2500);
  }

  /** C'est la victime elle-même qui est au téléphone (on lui dit « vous »). */
  victimeAuTelephone(appel) {
    if (!appel || appel.interlocuteur || (appel.trait && appel.trait.type === 'enfant')) return false;
    const s = scenarios.trouverScenario(appel.scenarioId);
    const v = s && s.variantes.find((x) => x.id === appel.varianteId);
    return !!(s && v && scenarios.appelantEstVictime(s, v));
  }

  victimeFeminin(appel) {
    const s = scenarios.trouverScenario(appel.scenarioId);
    const v = s && s.variantes.find((x) => x.id === appel.varianteId);
    const p = s && v && scenarios.profilVictime(s, v, null);
    return !!(p && p.g && p.g.il === 'elle');
  }

  poserQuestion(operateurId, questionId) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    // Question du catalogue, ou question de « situation précise » de l'appel.
    const precise = String(questionId).startsWith('p:')
      ? scenarios.precisions(appel.scenarioId, appel.varianteId).find((p) => p.id === questionId)
      : null;
    const question = precise || catalog.QUESTIONS.find((q) => q.id === questionId);
    if (!question) return;
    this.ligne(appel, this.parleur(operateurId), catalog.texteQuestion(question, this.victimeAuTelephone(appel), this.victimeFeminin(appel)));
    const reposee = appel.questionsPosees.includes(questionId);
    if (!reposee) appel.questionsPosees.push(questionId);
    const enCrise = this.criseDe(appel);
    if (enCrise) enCrise.dernierA = this.now();
    this.changed();
    // La réponse est calculée au moment où l'appelant parle : son état a pu changer.
    this.plusTard(appel, () => {
      const dossier = this.trouverDossier(appel.dossierId);
      // Personne en crise suicidaire : sa réponse dépend du lien créé.
      if (enCrise && !precise && !enCrise.fini) {
        const v = scenarios.trouverVariante(scenarios.trouverScenario(appel.scenarioId), appel.varianteId);
        const rc = crise.repondre(v.crise, enCrise, questionId, this.random);
        if (rc) {
          crise.ajuster(enCrise, rc.delta);
          this.ligne(appel, 'APPELANT', this.texte(appel, rc.texte));
          appel.parleA = this.now();
          if (questionId === 'crise_ou' && enCrise.lieuDonne && dossier && !enCrise.lieuNote) {
            enCrise.lieuNote = true;
            this.journal(dossier, 'La personne a fini par dire où elle se trouve');
          }
          return;
        }
        crise.ajuster(enCrise, crise.deltaOrdinaire(questionId));
      }
      let reponse = this.reponseAppelant(appel, dossier, questionId);
      // Question reposée après un « je ne sais pas » : il a réfléchi, il sait.
      appel.nePasSavoir = appel.nePasSavoir || [];
      if (reposee && !precise && appel.nePasSavoir.includes(questionId) && !appel.trait && !this.tapotements(appel)) {
        const mieux = scenarios.reponseRelance(appel.scenarioId, appel.varianteId, questionId, this.etatPatient(dossier), this.random);
        if (mieux) reponse = mieux;
      }
      if (scenarios.NE_SAIT_PAS.test(reponse) && !appel.nePasSavoir.includes(questionId)) appel.nePasSavoir.push(questionId);
      // Appelant qui minimise : la vérité ne sort que si l'on insiste.
      let ment = false;
      if (appel.minimise && appel.minimise.includes(questionId)) {
        appel.minimiseDit = appel.minimiseDit || {};
        ment = true;
        if (!appel.minimiseDit[questionId]) {
          appel.minimiseDit[questionId] = 1;
          reponse = realisme.minimiser(questionId, this.random, appel.minimiseFeminin);
        } else if (appel.minimiseDit[questionId] === 1) {
          appel.minimiseDit[questionId] = 2;
          reponse = realisme.avouer(reponse, this.random);
          if (dossier) this.journal(dossier, `L'appelant avait minimisé (${questionId}), il rectifie`);
        }
      }
      // Parfois l'appelant enchaîne de lui-même sur un détail lié.
      if (!precise && !ment && !this.tapotements(appel) && this.random() >= 0.6) {
        const suite = this.enchainer(appel, dossier, questionId);
        if (suite) reponse = `${reponse} ${suite}`;
      }
      this.ligne(appel, 'APPELANT', this.texte(appel, reposee ? reponse : this.avecHumeur(appel.humeur, reponse, appel)));
      appel.parleA = this.now();
      appel.nbReponses = (appel.nbReponses || 0) + 1;
      if (dossier) this.precisionsAdresse(dossier, questionId, reponse, appel);
      if (appel.relais && appel.nbReponses >= appel.relais.apresQuestions) {
        this.schedule(() => { if (appel.statut === STATUT_APPEL.PRISE_EN_CHARGE) this.passerTelephone(appel); }, 2500);
      }
    });
  }

  /** L'ARM donne une consigne (geste, conduite à tenir) à l'appelant. */
  /**
   * Question que l'appelant vient de poser à l'ARM (« Vous envoyez quelqu'un ? »,
   * « Je continue ? ») : sa dernière réplique, si elle demande quelque chose et
   * qu'on n'y a pas encore répondu.
   * @returns {{ type: string, i: number } | null}
   */
  questionDeLAppelant(appel) {
    let i = appel.dialogue.length - 1;
    while (i >= 0 && appel.dialogue[i].qui === 'SYSTEME') i -= 1;
    const l = appel.dialogue[i];
    if (!l || l.qui !== 'APPELANT' || !/\?/.test(l.texte) || appel.reponduA === i) return null;
    const t = l.texte;
    const type = QUESTIONS_APPELANT.find(([, re]) => re.test(t));
    return { type: type ? type[0] : 'autre', i };
  }

  /** L'ARM répond « oui » ou « non » à l'appelant. */
  repondreAppelant(operateurId, oui) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    const dossier = this.trouverDossier(appel.dossierId);
    const q = this.questionDeLAppelant(appel);
    const type = q ? q.type : null;
    const parle = REPONSES_ARM[type] || ['Oui.', 'Non.'];
    this.ligne(appel, this.parleur(operateurId), oui ? parle[0] : parle[1]);
    if (q) appel.reponduA = q.i;
    if (dossier) this.journal(dossier, `Réponse à l'appelant : ${oui ? 'oui' : 'non'}`);
    this.changed();
    this.plusTard(appel, () => {
      const choix = (liste) => this.choisir(liste);
      const s = scenarios.trouverScenario(appel.scenarioId);
      const grave = scenarios.estGrave(appel.scenarioId, appel.varianteId, this.etatPatient(dossier));
      const secours = !!dossier && (this.moyensDuDossier(dossier.id).length > 0 || !!dossier.effecteur);
      let texte;
      if (!q) {
        texte = choix(['Pardon ? Oui quoi ?', 'Euh… pardon, je ne comprends pas.', 'Hein ? Je ne vous ai rien demandé…']);
      } else if (type === 'envoi') {
        if (oui) {
          appel.promis = true;
          texte = secours ? choix(['Ah, ils sont en route ? Merci… merci beaucoup.', 'D\'accord, merci ! On les attend.'])
            : choix(['Merci… merci. Dites-leur de faire vite.', 'D\'accord, merci ! Qu\'est-ce que je fais en attendant ?']);
        } else if (grave) {
          if (appel.humeur !== 'panique') appel.humeur = 'agace';
          texte = choix(['Comment ça, non ?! Mais il va très mal, là ! Vous vous rendez compte ?!', 'Non ?! Mais qu\'est-ce qu\'il faut pour que vous envoyiez quelqu\'un ?!']);
        } else {
          texte = choix(['Ah… bon. Alors je fais quoi, moi ?', 'D\'accord… Et s\'il ne va pas mieux, je rappelle ?']);
        }
      } else if (type === 'rester') {
        texte = oui ? choix(['Merci… Merci, ça me rassure.', 'D\'accord… merci, restez avec moi.'])
          : choix(['D\'accord… d\'accord, je comprends.', 'Bon… Je vous rappelle si ça change, alors.']);
        if (oui) appel.insiste = Math.max(appel.insiste || 0, 1);
      } else if (type === 'continuer') {
        texte = oui ? choix(['D\'accord, je continue ! Un, deux, trois…', 'Oui, oui, je continue, je ne lâche pas !'])
          : choix(['J\'arrête ? Vous êtes sûr ?', 'D\'accord… j\'arrête.']);
      } else if (type === 'grave') {
        texte = oui ? choix(['Oh mon Dieu… Faites quelque chose, s\'il vous plaît…', 'Ah… Bon. Je fais tout ce que vous me dites.'])
          : choix(['Ouf… Merci, ça me rassure.', 'Ah, tant mieux… J\'ai eu tellement peur.']);
      } else if (type === 'rassurer') {
        texte = oui ? choix(['Merci… Merci beaucoup.', 'D\'accord… je vais essayer de rester calme.'])
          : choix(['Comment ça ?! Ne me dites pas ça !', 'Vous… vous ne savez pas ? Oh non…']);
      } else if (type === 'questions') {
        texte = choix(['Bon, d\'accord… allez-y.', 'D\'accord, d\'accord. Je vous écoute.']);
      } else {
        texte = oui ? choix(['D\'accord.', 'Ah, d\'accord, très bien.', 'D\'accord, merci.'])
          : choix(['Ah… d\'accord.', 'Ah non ? Bon, d\'accord.', 'D\'accord, je ne fais rien alors.']);
      }
      this.ligne(appel, 'APPELANT', this.texte(appel, s && s.soignant ? texte.replace(/Oh mon Dieu… /, '') : texte));
    });
  }

  donnerConsigne(operateurId, consigneId) {
    const appel = this.appelActif(operateurId);
    const consigne = catalog.CONSIGNES.find((c) => c.id === consigneId);
    if (!appel || !consigne) return;
    const dossier = this.trouverDossier(appel.dossierId);
    const delai = consigneId === 'delai_secours';
    this.ligne(appel, this.parleur(operateurId), delai ? this.texteDelaiSecours(dossier) : consigne.texte);
    if (!appel.consignesDonnees.includes(consigneId)) appel.consignesDonnees.push(consigneId);
    const enCrise = this.criseDe(appel);
    if (enCrise) {
      enCrise.dernierA = this.now();
      if (consigneId === 'calme') crise.ajuster(enCrise, 5);
    }
    if (dossier) {
      dossier.consignes.push({ a: this.now(), id: consigneId });
      this.journal(dossier, `Consigne : ${consigne.label}`);
    }
    this.changed();
    if (consigneId === 'raccrocher') {
      this.plusTard(appel, () => this.laisserRaccrocher(appel, dossier));
      return;
    }
    if (consigneId === 'rcp_relance' || consigneId === 'rcp_relais') {
      this.plusTard(appel, () => this.relancerMassage(appel, dossier, consigneId));
      return;
    }
    this.plusTard(appel, () => {
      const etat = this.etatPatient(dossier);
      const tirage = this.random();
      const effet = scenarios.effetConsigne(appel.scenarioId, appel.varianteId, etat, consigneId, tirage);
      let texte = scenarios.reponseConsigne(appel.scenarioId, appel.varianteId, etat, consigneId, tirage);
      if (delai) {
        const enRoute = dossier && this.moyensDuDossier(dossier.id).length;
        texte = !enRoute ? 'Comment ça ?! Personne n\'est encore parti ?!'
          : appel.humeur === 'panique' ? 'D\'accord… mais dépêchez-vous, s\'il vous plaît !'
            : this.choisir(['Bon… d\'accord. Merci, on les attend.', 'D\'accord, merci. On allume dehors.', 'Ah… bon, ok. On attend alors.']);
        if (enRoute && appel.humeur === 'agace') appel.humeur = 'normale';
      }
      if (this.tapotements(appel)) {
        const code = appel.consignesDonnees.includes('code_tapes');
        texte = code ? '(toc) — un coup : oui.' : '… (silence… une respiration retenue) …';
        if (consigneId === 'code_tapes') {
          this.ligne(appel, 'SYSTEME', 'Elle ne peut que tapoter : 1 coup = oui, 2 coups = non. Posez des questions fermées (danger ? arme ? blessée ?) et localisez par la géolocalisation.');
        }
      }
      if (appel.trait) {
        const s = scenarios.trouverScenario(appel.scenarioId);
        const profil = scenarios.profilVictime(s, scenarios.trouverVariante(s, appel.varianteId), etat);
        texte = appelants.consigneTrait(appel.trait, consigneId, profil) || texte;
      }
      this.ligne(appel, 'APPELANT', this.texte(appel, texte));
      if (effet.vers && dossier && this.etatPatient(dossier) === etat) this.changerEtat(dossier, effet.vers, null);
      // Massage cardiaque : l'appelant va s'épuiser, il faudra le relancer.
      if (consigneId === 'rcp' && dossier && this.enArret(dossier) && !dossier.secoursA) {
        appel.rcp = { fatigueA: this.now() + this.delaiAleatoire(90000, 150000), epuiseA: null, relances: 0 };
      }
    });
  }

  /**
   * « Je vous laisse raccrocher » : l'appelant raccroche si la situation le
   * permet ; sinon il insiste pour rester en ligne (arrêt cardiaque, personne
   * envoyée, enfant seul, appelant paniqué…). L'ARM peut toujours raccrocher.
   */
  laisserRaccrocher(appel, dossier) {
    const s = scenarios.trouverScenario(appel.scenarioId);
    const v = scenarios.trouverVariante(s, appel.varianteId);
    const etat = this.etatPatient(dossier);
    const profil = scenarios.profilVictime(s, v, etat);
    const grave = scenarios.estGrave(appel.scenarioId, appel.varianteId, etat);
    const secours = !!dossier && (this.moyensDuDossier(dossier.id).length > 0 || !!dossier.effecteur);
    const decision = !!dossier && !!dossier.decision;
    const deja = appel.insiste || 0;
    const { il } = profil.g;
    let refus = null;
    if (dossier && this.enArret(dossier)) {
      const { Il, lui } = { Il: il === 'elle' ? 'Elle' : 'Il', lui: il === 'elle' ? 'elle' : 'lui' };
      refus = this.choisir([
        `Non ! Ne raccrochez pas ! ${Il} ne respire pas, qu'est-ce que je fais, moi ?!`,
        `Attendez, attendez ! Je suis tout seul avec ${lui}, ne me laissez pas, je continue à appuyer ?`,
      ]);
    } else if (!deja && appel.trait && appel.trait.type === 'enfant') {
      refus = "Non… ne raccroche pas s'il te plaît… j'ai peur tout seul…";
    } else if (!deja && grave && !secours && !decision && !appel.ligne && !appel.promis) {
      refus = this.choisir([
        "Attendez ! Vous envoyez quelqu'un ou pas ? Vous ne m'avez rien dit !",
        "Raccrocher ? Mais il se passe quoi, maintenant ? Quelqu'un va venir ?",
      ]);
    } else if (!deja && grave && (profil.conscience === 'aucune' || profil.respiration === 'absente')) {
      refus = `S'il vous plaît, restez avec moi, ${il} ne répond pas, je ne sais pas quoi faire en attendant…`;
    } else if (!deja && grave && appel.humeur === 'panique' && this.random() < 0.5) {
      refus = "Vous… vous pouvez rester un peu avec moi ? J'ai trop peur qu'il se passe quelque chose avant qu'ils arrivent…";
    }
    if (refus) {
      appel.insiste = deja + 1;
      this.ligne(appel, 'APPELANT', this.texte(appel, refus));
      if (dossier) this.journal(dossier, 'L\'appelant refuse de raccrocher');
      this.changed();
      return;
    }
    const au_revoir = appel.ligne ? 'Ça marche, merci, on reste en contact. Au revoir.'
      : this.choisir(secours || decision
        ? ['D\'accord… merci beaucoup, madame, monsieur. On les attend. Au revoir.', 'D\'accord, merci. Je raccroche alors. Au revoir.', 'Très bien, merci pour tout. Au revoir.']
        : ['D\'accord, merci, au revoir.', 'Bon… d\'accord. Merci, au revoir.', 'Très bien, je rappelle si ça change. Au revoir.']);
    this.ligne(appel, 'APPELANT', this.texte(appel, au_revoir));
    this.ligne(appel, 'SYSTEME', 'L\'appelant a raccroché');
    if (appel.operateurId) this.raccrocher(appel.operateurId, true);
  }

  /**
   * Met à jour des champs du dossier ({ 'patient.nom': 'Dupont', … }).
   * Seuls les champs décrits dans formulaire.js sont acceptés.
   */
  majDossier(dossierId, champs, tracer = false) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier || !champs || typeof champs !== 'object') return;
    let modifies = 0;
    for (const [champ, valeur] of Object.entries(champs)) {
      if (!CHAMPS_DOSSIER.has(champ)) continue;
      const [section, nom] = champ.split('.');
      const texte = String(valeur ?? '').slice(0, 2000);
      if (dossier[section][nom] !== texte) {
        dossier[section][nom] = texte;
        modifies += 1;
      }
    }
    if (!modifies) return;
    // Commune saisie à la main : si c'est une autre commune connue, on
    // localise à son centre. Une saisie partielle ne change rien.
    if (champs['circonstances.commune'] !== undefined) {
      const c = geo.commune(dossier.circonstances.commune);
      const loc = dossier.localisation;
      if (c && (!loc || geo.normaliser(loc.commune) !== geo.normaliser(c.nom))) {
        dossier.localisation = { lat: c.lat, lon: c.lon, commune: c.nom, precision: 'commune', libelle: c.nom };
      }
    }
    dossier.modifieA = this.now();
    if (tracer) this.journal(dossier, `Dossier modifié (${modifies} champ${modifies > 1 ? 's' : ''})`);
    this.changed();
  }

  /** Lieu d'intervention choisi dans les propositions d'adresse ou de commune. */
  localiser(dossierId, { adresse, commune, lat, lon, precision }) {
    const dossier = this.trouverDossier(dossierId);
    const la = Number(lat);
    const lo = Number(lon);
    if (!dossier || !Number.isFinite(la) || !Number.isFinite(lo)) return;
    // Hérault et alentours uniquement.
    if (la < 42.9 || la > 44.3 || lo < 2.4 || lo > 4.5) return;
    const avant = dossier.localisation;
    if (adresse !== undefined) dossier.circonstances.adresse = String(adresse).slice(0, 300);
    if (commune !== undefined) dossier.circonstances.commune = String(commune).slice(0, 100);
    // Choisir la commune après l'adresse ne fait pas perdre la position précise.
    if (precision !== 'adresse' && avant && avant.precision === 'adresse'
      && geo.normaliser(avant.commune) === geo.normaliser(dossier.circonstances.commune)) {
      this.changed();
      return;
    }
    dossier.localisation = {
      lat: la,
      lon: lo,
      commune: dossier.circonstances.commune,
      precision: precision === 'adresse' ? 'adresse' : 'commune',
      libelle: [dossier.circonstances.adresse, dossier.circonstances.commune].filter(Boolean).join(', '),
    };
    dossier.modifieA = this.now();
    this.journal(dossier, `Lieu localisé : ${dossier.localisation.libelle}`);
    this.changed();
  }

  /**
   * Lieu sur un établissement remarquable (EHPAD, école) : sa fiche est
   * rattachée au dossier. Renvoie true si le rattachement a changé.
   */
  reperesEtablissement(dossier) {
    dossier.lieuExamine = dossier.localisation.libelle;
    const e = trouverEtablissement(dossier.localisation);
    const id = e ? e.id : null;
    if (id === (dossier.etablissement || null)) return false;
    dossier.etablissement = id;
    if (e) this.journal(dossier, `Établissement remarquable : ${e.nom} (fiche disponible)`);
    return true;
  }

  /**
   * Engage un moyen sur un dossier (celui de l'appel en cours par défaut).
   * Il faut que le lieu d'intervention soit localisé.
   */
  engagerMoyen(operateurId, vehiculeId, dossierId) {
    const appel = this.appelActif(operateurId);
    const dossier = this.trouverDossier(dossierId || (appel && appel.dossierId) || this.operateur(operateurId).dossierOuvertId);
    const v = this.trouverVehicule(vehiculeId);
    if (!dossier || dossier.statut === STATUT_DOSSIER.TERMINE || !v) return;
    if (!moyens.STATUTS_ENGAGEABLES.includes(v.statut)) return;
    if (!dossier.localisation) {
      this.message(operateurId, 'Engagement impossible : le lieu d\'intervention n\'est pas localisé (adresse ou commune).');
      return;
    }
    const lieu = { lat: dossier.localisation.lat, lon: dossier.localisation.lon };
    const depart = this.positionVehicule(v);
    // Un moyen qui rentre à sa base repart sans délai de déclenchement.
    const declenchementMs = v.statut === STATUT_VEHICULE.RETOUR
      ? 0 : TYPES_MOYENS[v.type].declenchementS * 1000 * this.echelleTrajets;
    const trajetMs = this.dureeTrajetMs(v, depart, lieu);
    const now = this.now();
    v.statut = declenchementMs ? STATUT_VEHICULE.ALERTE : STATUT_VEHICULE.EN_ROUTE;
    v.dossierId = dossier.id;
    v.depuisA = now;
    v.position = depart;
    v.mission = {
      dossierId: dossier.id,
      depart,
      arrivee: lieu,
      departA: now + declenchementMs,
      arriveeA: now + declenchementMs + trajetMs,
      hopitalId: null,
      flashA: null,
      bilanA: null,
      finA: null,
    };
    this.demanderTrace(v);
    const victimeId = this.affecterVictime(dossier, v);
    dossier.moyens.push({
      victimeId,
      vehiculeId: v.id,
      nom: v.nom,
      type: v.type,
      engageA: now,
      departA: v.mission.departA,
      arriveeA: v.mission.arriveeA,
      surPlaceA: null,
      hopital: null,
      libereA: null,
    });
    const eta = `arrivée estimée ${this.heure(v.mission.arriveeA)}`;
    this.journal(dossier, `${v.nom} engagé (${eta})`);
    if (appel && appel.dossierId === dossier.id) this.ligne(appel, 'SYSTEME', `${v.nom} engagé — ${eta}`);
    if (BILANTEURS.includes(v.type)) this.suspendreBilansSecouristes(dossier, v);
    if (SMUR_REFLEXE.includes(v.type)) this.noterReflexe(operateurId, dossier, v);
    this.prevoirRelance(dossier);
    this.prevoirAnnulation(dossier);
    this.changed();
  }

  /**
   * Une équipe SMUR est engagée sur un dossier de départ réflexe : délai
   * relevé, et information prioritaire du médecin régulateur quand c'est
   * l'ARM qui l'a décidée avant de lui passer l'appel.
   */
  noterReflexe(operateurId, dossier, v) {
    const r = dossier.reflexeSmur;
    if (!r || r.statut === 'fait') return;
    const delai = this.now() - r.a;
    const parArm = operateurId && !this.estMR(operateurId) && !dossier.transfertRmA;
    Object.assign(r, { statut: 'fait', engageA: this.now(), delaiS: Math.round(delai / 1000), parArm, enRetard: r.statut === 'retard' || delai > DELAI_REFLEXE_MS });
    const min = delai < 60000 ? `${Math.max(1, Math.round(delai / 1000))} s` : `${Math.floor(delai / 60000)} min ${String(Math.round((delai % 60000) / 1000)).padStart(2, '0')}`;
    if (parArm) {
      this.journal(dossier, `Départ réflexe SMUR décidé par l'ARM (${v.nom}, ${min} après le décroché) — médecin régulateur informé`);
      this.notifier('regulation', `INFO PRIORITAIRE : départ réflexe ${v.nom} engagé par l'ARM — ${dossier.regulation.motif || 'urgence vitale'} (dossier ${dossier.numero})`, { dossierId: dossier.id, pour: 'MR' });
    } else {
      this.journal(dossier, `SMUR engagé ${min} après le décroché${r.enRetard ? ' : départ réflexe en retard' : ''}`);
    }
  }

  /** Départ réflexe attendu : signalé quand aucun SMUR n'est parti après 3 minutes. */
  surveillerReflexe(dossier) {
    if (dossier.statut === STATUT_DOSSIER.TERMINE) { dossier.reflexeSmur.statut = 'sans_objet'; return false; }
    if (this.now() - dossier.reflexeSmur.a < DELAI_REFLEXE_MS) return false;
    dossier.reflexeSmur.statut = 'retard';
    this.journal(dossier, '⚠ Départ réflexe : aucune équipe SMUR engagée 3 minutes après le décroché');
    this.notifier('alerte', `Départ réflexe SMUR oublié ? Dossier ${dossier.numero} (${dossier.regulation.motif || 'urgence vitale'}) : aucun SMUR engagé après 3 min.`, { dossierId: dossier.id });
    return true;
  }

  /**
   * Premier moyen engagé : si les secours tardent, l'appelant rappellera
   * (« Ils arrivent quand ? Ça fait 20 minutes ! »).
   */
  prevoirRelance(dossier, forcer = false) {
    if (dossier.relancePrevue || dossier.novi) return;
    dossier.relancePrevue = true;
    if (!forcer && (!this.relances || this.random() >= 0.6)) return;
    const sc = scenarios.trouverScenario(dossier.scenarioId);
    const v = sc && scenarios.trouverVariante(sc, dossier.varianteId);
    if (!sc || !v || sc.ligne || v.tapote || v.novi) return;
    dossier.relance = { a: this.now() + (forcer ? 0 : (7 + this.random() * 5) * 60000 * this.echelleTrajets) };
  }

  /**
   * Parfois, l'appelant rappelle avant l'arrivée des secours : « il va
   * mieux, vous pouvez annuler ». Au régulateur de maintenir ou non. Si on
   * annule alors que c'était grave, il rappelle plus tard : il est retombé.
   */
  prevoirAnnulation(dossier, forcer = false) {
    if (dossier.annulationTiree || dossier.novi) return;
    dossier.annulationTiree = true;
    if (!forcer && (!this.aleas || dossier.relance)) return;
    const sc = scenarios.trouverScenario(dossier.scenarioId);
    const v = sc && scenarios.trouverVariante(sc, dossier.varianteId);
    if (!sc || !v || sc.ligne || sc.soignant || sc.ecall || sc.origines || v.tapote || v.novi || v.crise) return;
    if (v.attendu.priorite === 'P0') return;
    const p = scenarios.profilVictime(sc, v, null);
    if (p.conscience === 'aucune' || p.decede) return;
    if (!forcer && this.random() >= 0.06) return;
    dossier.annulation = { etape: 'prevue', a: this.now() + (forcer ? 0 : (3 + this.random() * 4) * 60000 * this.echelleTrajets) };
  }

  suivreAnnulation(dossier) {
    const an = dossier.annulation;
    const now = this.now();
    if (now < an.a) return false;
    const engages = this.moyensDuDossier(dossier.id);
    const enRoute = [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE];
    const premier = this.trouverAppel(dossier.appelIds[0]);
    const sc = scenarios.trouverScenario(dossier.scenarioId);
    const v = scenarios.trouverVariante(sc, dossier.varianteId);
    const elle = scenarios.sexeVictime(sc, v) === 'F';
    const victime = scenarios.appelantEstVictime(sc, v);
    const rappeler = (pitch, humeur) => {
      const appel = this.nouvelAppel({
        telephone: dossier.appelant.rappel || (premier && premier.telephone) || this.numeroAleatoire(),
        type: TYPE_APPEL.RAPPEL, statut: STATUT_APPEL.ENTRANT, scenarioId: dossier.scenarioId, varianteId: dossier.varianteId,
      });
      Object.assign(appel, { dossierId: dossier.id, lieu: dossier.lieuReel || (premier && premier.lieu), trait: dossier.trait || null, humeur, pitch });
      dossier.appelIds.push(appel.id);
      return appel;
    };
    if (an.etape === 'prevue') {
      // Seulement si les secours n'y sont pas encore et que personne n'est en ligne.
      if (dossier.statut !== STATUT_DOSSIER.ACTIF || !engages.length || engages.some((x) => !enRoute.includes(x.statut))
        || this.state.appels.some((a) => a.dossierId === dossier.id && a.statut !== STATUT_APPEL.TERMINE)) {
        dossier.annulation = null;
        return false;
      }
      const pitch = victime
        ? this.choisir(['Allô, c\'est moi qui vous ai appelés tout à l\'heure… Finalement ça va mieux, je me sens bien. Vous pouvez annuler, je ne veux pas déranger.',
          'Oui, bonjour, c\'est encore moi. Ça s\'est calmé, franchement ça va. Vous pouvez annuler l\'ambulance.'])
        : this.choisir([`Allô, c'est moi qui ai appelé tout à l'heure… ${elle ? 'Elle' : 'Il'} va mieux, ${elle ? 'elle' : 'il'} s'est ${elle ? 'relevée' : 'relevé'}, ${elle ? 'elle' : 'il'} dit que ça va. Vous pouvez annuler, c'est bon.`,
          `Oui, bonjour, je vous rappelle : finalement ${elle ? 'elle' : 'il'} a l'air d'aller mieux, ${elle ? 'elle' : 'il'} ne veut pas aller à l'hôpital. On peut annuler ?`]);
      const appel = rappeler(pitch, 'calme');
      appel.annulation = true;
      an.etape = 'appel';
      an.appelA = now;
      this.journal(dossier, 'L\'appelant rappelle pour annuler les secours (« ça va mieux »)');
      this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
      return true;
    }
    if (an.etape === 'appel') {
      // Les secours sont arrivés : maintenus.
      if (engages.some((x) => !enRoute.includes(x.statut))) {
        dossier.annulation = null;
        return false;
      }
      if (engages.length && dossier.statut !== STATUT_DOSSIER.TERMINE) return false;
      // Tous les moyens ont été désengagés : annulé.
      this.journal(dossier, 'Secours annulés à la demande de l\'appelant');
      if (scenarios.estGrave(dossier.scenarioId, dossier.varianteId, null) || v.attendu.priorite === 'P1') {
        an.etape = 'retombe';
        an.a = now + (6 + this.random() * 8) * 60000 * this.echelleTrajets;
      } else dossier.annulation = null;
      return true;
    }
    // Annulé à tort : il rappelle, ça ne va plus.
    dossier.annulation = null;
    if (dossier.statut === STATUT_DOSSIER.TERMINE) this.reouvrirDossier(dossier.id);
    if (this.moyensDuDossier(dossier.id).length) return false;
    const cl = scenarios.clinique(dossier.scenarioId, dossier.varianteId);
    if (cl && cl.etats.pire && dossier.clinique) {
      Object.assign(dossier.clinique, { etat: 'pire', depuisA: now });
      dossier.clinique.historique.push({ a: now, etat: 'pire' });
    }
    const pitch = victime
      ? 'Allô… c\'est encore moi… je vous avais dit d\'annuler mais… ça recommence, c\'est pire qu\'avant… envoyez quelqu\'un…'
      : `C'est encore moi ! Je vous avais dit d'annuler mais ${elle ? 'elle' : 'il'} est ${elle ? 'retombée' : 'retombé'}, ${elle ? 'elle' : 'il'} va pas bien du tout ! Envoyez quelqu'un, vite !`;
    const appel = rappeler(pitch, 'panique');
    this.journal(dossier, 'Après l\'annulation, l\'appelant rappelle : aggravation');
    this.notifier('regulation', `Rappel après annulation : aggravation — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return true;
  }

  /** L'appelant rappelle pendant l'attente, énervé ; parfois l'état a changé. */
  relancer(dossier) {
    if (this.now() < dossier.relance.a) return false;
    dossier.relance = null;
    if (dossier.statut !== STATUT_DOSSIER.ACTIF) return false;
    const engages = this.moyensDuDossier(dossier.id);
    const attendus = [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE];
    if (!engages.length || engages.some((x) => !attendus.includes(x.statut))) return false;
    if (this.state.appels.some((a) => a.dossierId === dossier.id && a.statut !== STATUT_APPEL.TERMINE)) return false;
    const premier = this.trouverAppel(dossier.appelIds[0]);
    if (!premier) return false;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const v = scenarios.trouverVariante(s, dossier.varianteId);
    const attente = Math.max(5, Math.round((this.now() - premier.recuA) / 60000 / this.echelleTrajets));
    // Nouvelle information : l'état s'est aggravé pendant l'attente.
    let annonce = '';
    const cl = scenarios.clinique(dossier.scenarioId, dossier.varianteId);
    if (cl && cl.etats.pire && dossier.clinique && dossier.clinique.etat === cl.initial && this.random() < 0.4) {
      Object.assign(dossier.clinique, { etat: 'pire', depuisA: this.now() });
      dossier.clinique.historique.push({ a: this.now(), etat: 'pire' });
      annonce = cl.etats.pire.annonce || 'Et là ça va beaucoup plus mal !';
    } else if (!dossier.clinique && v && v.attendu.priorite === 'P1' && this.random() < 0.12) {
      const p = scenarios.profilVictime(s, v, null);
      if (p.conscience !== 'aucune') {
        dossier.clinique = { etat: 'gen_acr', depuisA: this.now(), historique: [{ a: this.now(), etat: 'gen_acr' }] };
        annonce = this.choisir(degradation.annonces(scenarios.sexeVictime(s, v)));
      }
    }
    const mr = this.seulementMR();
    const appel = this.nouvelAppel({
      telephone: dossier.appelant.rappel || premier.telephone,
      type: TYPE_APPEL.RAPPEL,
      statut: mr ? STATUT_APPEL.REGULATION : STATUT_APPEL.ENTRANT,
      scenarioId: dossier.scenarioId,
      varianteId: dossier.varianteId,
    });
    Object.assign(appel, {
      dossierId: dossier.id, lieu: dossier.lieuReel || premier.lieu, trait: dossier.trait || null,
      humeur: annonce ? 'panique' : 'agace', relance: true,
    });
    if (mr) { appel.transfereRmA = this.now(); dossier.statut = STATUT_DOSSIER.ATTENTE_RM; }
    const plainte = this.choisir([
      `Allô ?! Ils arrivent quand ? Ça fait ${attente} minutes qu'on attend !`,
      `C'est encore moi ! J'ai appelé il y a ${attente} minutes, il y a toujours personne ! Vous avez envoyé quelqu'un ou pas ?!`,
      `Allô ! Ça fait ${attente} minutes ! Ils sont où, vos secours ?!`,
      `Bon, c'est pour savoir… ils arrivent bientôt ? On attend depuis ${attente} minutes, là.`,
    ]);
    appel.pitch = annonce ? `${plainte} ${annonce}` : plainte;
    dossier.appelIds.push(appel.id);
    this.journal(dossier, annonce
      ? `Rappel de relance : l'appelant signale une aggravation pendant l'attente`
      : `Rappel de relance : l'appelant s'impatiente (${attente} min d'attente)`);
    if (annonce) this.notifier('regulation', `Rappel : aggravation pendant l'attente — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return true;
  }

  /** Données minimales (MSD) transmises par le véhicule lors d'un eCall. */
  texteEcall(appel) {
    const e = appel.ecall || {};
    const l = appel.lieu || {};
    return [
      `FLUX eCALL — déclenchement ${e.declenchement || 'automatique'}${e.declenchement === 'manuel' ? ' (bouton SOS)' : ' (capteurs de choc, airbags)'}`,
      `Véhicule : ${e.vehicule || 'véhicule léger'}`,
      `Position GPS : ${(l.lat || 0).toFixed(5)}, ${(l.lon || 0).toFixed(5)} — ${l.adresse || ''}, ${l.commune || ''}`,
      `Sens de circulation : ${e.sens || 'inconnu'}`,
      `Occupants (ceintures bouclées) : ${e.passagers || 'inconnu'}`,
    ].join(' · ');
  }

  /** Ce que l'ARM répond quand on lui demande le délai d'arrivée des secours. */
  texteDelaiSecours(dossier) {
    const engages = dossier ? this.moyensDuDossier(dossier.id) : [];
    if (!engages.length) return 'Je transmets au médecin, on vous envoie quelqu\'un. Restez joignable sur ce numéro.';
    if (engages.some((v) => ![STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(v.statut))) {
      return 'Les secours sont arrivés sur place, ils vont s\'occuper de vous.';
    }
    const arrivee = Math.min(...engages.map((v) => v.mission.arriveeA));
    const min = Math.max(1, Math.round((arrivee - this.now()) / 60000));
    return `Les secours sont en route, ils arrivent dans ${min <= 2 ? 'une ou deux minutes' : `environ ${min} minutes`}. Rappelez-nous si ça change, et allumez la lumière extérieure pour qu'ils vous trouvent.`;
  }


  /**
   * Un SMUR (VLM, AR, VLSM…) est engagé : la demande de renfort est
   * satisfaite et le bilan des secouristes ne sert plus à décider. C'est le
   * bilan de l'équipe médicale qui permettra d'orienter le patient.
   */
  suspendreBilansSecouristes(dossier, smur) {
    let suspendus = 0;
    const vid = this.victimeDe(smur);
    for (const b of this.bilansVictime(dossier, vid)) {
      if (b.traite) continue;
      const auteur = this.trouverVehicule(b.vehiculeId);
      // Un médecin engagé reprend aussi le bilan d'un infirmier (VLSM).
      const inferieur = (t) => !BILANTEURS.includes(t) || (TYPES_MOYENS[smur.type].medicalise && !TYPES_MOYENS[t].medicalise);
      if (b.type === 'flash' || (auteur && inferieur(auteur.type))) {
        b.traite = true;
        b.suspendu = true;
        b.suite = `${smur.nom} engagé`;
        suspendus += 1;
      }
    }
    for (const x of this.equipe(dossier, vid)) {
      if (x === smur) continue;
      const reprend = !BILANTEURS.includes(x.type) || (TYPES_MOYENS[smur.type].medicalise && !TYPES_MOYENS[x.type].medicalise);
      if (!reprend || ![STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(x.statut)) continue;
      x.statut = STATUT_VEHICULE.SUR_PLACE;
      x.mission.bilanA = null;
      x.mission.attendBilan = true;
    }
    if (suspendus) this.journal(dossier, `Bilan des secouristes clos : en attente du bilan de ${smur.nom}`);
  }

  /**
   * Décision d'orientation après le bilan, pour tout le dossier : le patient
   * est transporté vers un hôpital (par un moyen de transport, avec l'équipe
   * médicale si elle est là) ou laissé sur place. Les autres moyens rentrent.
   */
  /**
   * Orientation du patient d'un dossier. Avec un hôpital, tous les moyens
   * sur place partent avec le patient vers le même hôpital ; si
   * `smurTransporte` vaut false, l'équipe médicale (VLM, AR, VLSM…) fait
   * retour base et seul le VSAV / l'ASSU transporte. Sans hôpital : laissé
   * sur place, tout le monde rentre.
   */
  orienter(operateurId, { dossierId, vehiculeId, victimeId = null, smurTransporte = true, service = null, differee = false, evacuationPar = null }, hopitalId) {
    const v0 = vehiculeId && this.trouverVehicule(vehiculeId);
    const dossier = this.trouverDossier(dossierId || (v0 && v0.dossierId));
    if (!dossier) return;
    // Patient refusé à l'arrivée à l'hôpital : on le réoriente vers un autre établissement.
    const refuses = this.moyensDuDossier(dossier.id).filter((v) => v.mission && v.mission.refus
      && (!dossier.victimes || this.victimeDe(v) === (victimeId || this.victimeDe(v))));
    if (refuses.length) {
      if (!this.peutDecider(operateurId)) return;
      const h = hopitalId && HOPITAUX.find((x) => x.id === hopitalId);
      if (!h) { this.message(operateurId, 'Patient refusé : choisissez un autre établissement pour le transport.'); return; }
      const serv = this.serviceChoisi(h, service);
      const tete = refuses.find((v) => TYPES_MOYENS[v.type].transporte) || refuses[0];
      for (const v of [tete, ...refuses.filter((x) => x !== tete)]) {
        v.mission.refus = null;
        this.transporter(v, dossier, h, serv, v === tete ? null : tete);
      }
      this.journal(dossier, `Réorientation vers ${h.court} (${LIBELLES_SERVICES[serv] || 'urgences'}) après refus`);
      dossier.refusAdmission = null;
      this.changed();
      return;
    }
    // Plusieurs victimes : on oriente une victime à la fois (son équipe).
    let vid = null;
    if (dossier.victimes) {
      vid = victimeId || (v0 && this.victimeDe(v0))
        || (dossier.victimes.find((x) => x.statut === 'attente' && this.equipe(dossier, x.id).some((y) => y.statut === STATUT_VEHICULE.BILAN)) || {}).id || null;
      if (!vid) return;
    }
    const victime = vid ? dossier.victimes.find((x) => x.id === vid) : null;
    // Orientation différée (décidée plus tôt, le vecteur vient d'arriver) : déjà validée.
    if (!differee && !this.peutDecider(operateurId)) return;
    this.noterMR(operateurId, dossier);
    if (dossier.novi && !dossier.novi.termineA) {
      this.message(operateurId, 'Plan NOVI : triez et évacuez les victimes une par une dans le tableau des victimes.');
      return;
    }
    const surPlace = this.equipe(dossier, vid)
      .filter((v) => [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(v.statut));
    if (!surPlace.length) return;
    // Pas d'orientation tant que la demande de SMUR n'est pas tranchée ou
    // que l'équipe médicale engagée n'a pas passé son bilan.
    if (!differee && this.bilansVictime(dossier, vid).some((b) => b.type === 'flash' && !b.traite)) {
      this.message(operateurId, 'Demande de renfort SMUR en attente : engagez un moyen médicalisé ou refusez le renfort.');
      return;
    }
    const smur = this.equipe(dossier, vid).find((v) => BILANTEURS.includes(v.type)
      && [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE, STATUT_VEHICULE.SUR_PLACE].includes(v.statut));
    // « Évacuer par autre moyen » : AR, Dragon ou hélicoptère SMUR choisi par le régulateur.
    const impose = hopitalId && evacuationPar ? this.trouverVehicule(evacuationPar) : null;
    if (evacuationPar && hopitalId) {
      if (!impose || !TRANSPORTS_IMPOSABLES.includes(impose.type)) return;
      const ailleurs = impose.dossierId && impose.dossierId !== dossier.id;
      if (ailleurs || (!impose.dossierId && !moyens.STATUTS_ENGAGEABLES.includes(impose.statut))) {
        this.message(operateurId, `${impose.nom} n'est pas disponible : choisissez un autre moyen.`);
        return;
      }
    }
    if (smur && !differee && smur !== impose) {
      this.message(operateurId, `En attente du bilan de ${smur.nom} : c'est l'équipe médicale qui demandera l'orientation.`);
      return;
    }
    const equipeMedicale = (v) => TYPES_MOYENS[v.type].medicalise || v.type === 'VLSM';
    if (hopitalId) {
      const h = HOPITAUX.find((x) => x.id === hopitalId);
      if (!h) return;
      // Hôpital puis service : on n'est pas bloqué sans accord. Un service
      // spécialisé qui n'a pas été appelé râle à l'arrivée, et peut refuser.
      const serv = this.serviceChoisi(h, service);
      const transports = surPlace.filter((v) => TYPES_MOYENS[v.type].transporte);
      const imposeSurPlace = !!impose && surPlace.includes(impose);
      if (impose && !imposeSurPlace) {
        // Évacuation par un autre moyen : on l'engage (s'il ne l'est pas déjà),
        // l'équipe reste avec le patient jusqu'à sa prise en charge.
        if (!impose.dossierId) {
          this.engagerMoyen(operateurId, impose.id, dossier.id);
          if (impose.dossierId !== dossier.id) return;
        }
        if (vid) {
          impose.mission.victimeId = vid;
          const eng = this.engagement(dossier, impose.id);
          if (eng) eng.victimeId = vid;
        }
        const libServ = serv ? ` (${LIBELLES_SERVICES[serv]})` : '';
        dossier.orientationsEnAttente = dossier.orientationsEnAttente || {};
        dossier.orientationsEnAttente[vid || 'V1'] = {
          hopitalId: h.id, hopital: h.court, service: serv, smurTransporte: true, a: this.now(), par: this.nomOperateur(operateurId),
          vecteurId: impose.id, vecteur: impose.nom,
        };
        this.journal(dossier, `Évacuation par ${impose.nom} vers ${h.court}${libServ}${victime ? ` — ${this.libelleVictime(dossier, vid)}` : ''} ; ${surPlace.map((v) => v.nom).join(', ')} reste sur place jusqu'à la prise en charge`);
        for (const v of surPlace) this.radio(v, `${v.nom} : bien reçu, évacuation par ${impose.nom} sur ${h.court}${libServ}. On reste avec le patient jusqu'à son arrivée.`, dossier);
        this.bilansVictime(dossier, vid).forEach((x) => { x.traite = true; });
        this.changed();
        return;
      }
      if (!transports.length) {
        // VLSM ou VLM seule : l'orientation est décidée, l'équipe reste avec
        // le patient jusqu'à l'arrivée du moyen qui transporte.
        const libServ = serv ? ` (${LIBELLES_SERVICES[serv]})` : '';
        dossier.orientationsEnAttente = dossier.orientationsEnAttente || {};
        dossier.orientationsEnAttente[vid || 'V1'] = { hopitalId: h.id, hopital: h.court, service: serv, smurTransporte, a: this.now(), par: this.nomOperateur(operateurId) };
        const enRoute = this.equipe(dossier, vid).find((v) => TYPES_MOYENS[v.type].transporte
          && [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(v.statut));
        this.journal(dossier, `Orientation décidée : ${h.court}${libServ}${victime ? ` — ${this.libelleVictime(dossier, vid)}` : ''} ; ${surPlace.map((v) => v.nom).join(', ')} reste sur place en attendant ${enRoute ? enRoute.nom : 'un moyen de transport'}`);
        for (const v of surPlace) this.radio(v, `${v.nom} : bien reçu, ${h.court}${libServ}. On reste avec le patient en attendant le vecteur de transport.`, dossier);
        if (!enRoute) this.message(operateurId, 'Orientation notée : engagez un VSAV, une ASSU, une AR ou un hélicoptère pour le transport, l\'équipe l\'attend sur place.');
        this.bilansVictime(dossier, vid).forEach((x) => { x.traite = true; });
        this.changed();
        return;
      }
      if (dossier.relevage && !dossier.relevage.ok) {
        // Relevage difficile : le transport part quand le renfort est au complet.
        const libServ = serv ? ` (${LIBELLES_SERVICES[serv]})` : '';
        dossier.orientationsEnAttente = dossier.orientationsEnAttente || {};
        dossier.orientationsEnAttente[vid || 'V1'] = {
          hopitalId: h.id, hopital: h.court, service: serv, smurTransporte, a: this.now(), par: this.nomOperateur(operateurId), relevage: true,
        };
        const manque = dossier.relevage.requis - this.personnelsSurPlace(dossier);
        this.journal(dossier, `Orientation décidée : ${h.court}${libServ} ; départ quand le renfort pour le brancardage sera sur place`);
        for (const v of surPlace) this.radio(v, `${v.nom} : bien reçu, ${h.court}${libServ}. On attend le renfort pour descendre le patient (il manque ${manque} personnel${manque > 1 ? 's' : ''}).`, dossier);
        if (!differee) this.message(operateurId, `Relevage : il manque ${manque} personnel${manque > 1 ? 's' : ''} sur place (ASSU 2, VSAV 3, VLSM 1, VLM 3, VTU des pompiers 2). Le transport partira à leur arrivée.`);
        this.bilansVictime(dossier, vid).forEach((x) => { x.traite = true; });
        this.changed();
        return;
      }
      if (dossier.orientationsEnAttente) delete dossier.orientationsEnAttente[vid || 'V1'];
      // Vecteur : transport médicalisé (AR, hélico, Dragon) si le SMUR
      // transporte, sinon le VSAV ou l'ASSU (à défaut, le seul moyen capable
      // de transporter).
      const vecteur = imposeSurPlace ? impose : smurTransporte
        ? transports.find((v) => TYPES_MOYENS[v.type].medicalise) || transports[0]
        : transports.find((v) => !equipeMedicale(v)) || transports[0];
      // Une AR, l'hélico ou le Dragon fait à la fois SMUR et transport : son
      // équipe médicale suffit, les autres moyens rentrent.
      const vecteurComplet = imposeSurPlace || TYPES_MOYENS[vecteur.type].medicalise;
      const libServ = serv ? ` (${LIBELLES_SERVICES[serv]})` : '';
      dossier.orientation = victime ? [dossier.orientation, `V${vid.slice(1)} → ${h.court}${libServ}`].filter(Boolean).join(' ; ') : `${h.nom}${libServ}`;
      if (victime) Object.assign(victime, { statut: 'evacuee', orientation: `${h.court}${libServ}` });
      // Le vecteur part en premier, les autres moyens le suivent.
      for (const v of [vecteur, ...surPlace.filter((x) => x !== vecteur)]) {
        const suit = v === vecteur
          || (!vecteurComplet && !moyens.FAMILLES.AERO.includes(v.type) && (smurTransporte || !equipeMedicale(v)));
        if (suit) {
          this.transporter(v, dossier, h, serv, v === vecteur ? null : vecteur);
        } else {
          this.journal(dossier, imposeSurPlace
            ? `${v.nom} : patient pris en charge par ${vecteur.nom}, désengagé`
            : `${v.nom} : retour base, n'accompagne pas le transport`);
          this.rentrer(v);
        }
      }
      this.journal(dossier, `Transport ${smurTransporte && surPlace.some(equipeMedicale) ? 'médicalisé' : 'non médicalisé'} par ${vecteur.nom} vers ${h.court}${victime ? ` — ${this.libelleVictime(dossier, vid)}` : ''}`);
    } else {
      if (dossier.deces && !(dossier.prevenus && dossier.prevenus.FDO)) {
        this.message(operateurId, `Décès sur place : prévenez d'abord ${this.zonePolice(dossier) ? 'la police' : 'la gendarmerie'} (bouton PN/GN) avant de libérer l'équipe.`);
        return;
      }
      this.journal(dossier, victime ? `${cap(this.libelleVictime(dossier, vid))} laissée sur place` : 'Patient laissé sur place, fin d\'intervention');
      if (victime) {
        Object.assign(victime, { statut: 'laissee', orientation: 'Laissée sur place' });
        dossier.orientation = [dossier.orientation, `V${vid.slice(1)} laissée sur place`].filter(Boolean).join(' ; ');
      } else if (!dossier.orientation) dossier.orientation = 'Laissé sur place';
      surPlace.forEach((v) => this.rentrer(v));
    }
    this.bilansVictime(dossier, vid).forEach((b) => { b.traite = true; });
    this.changed();
    this.terminerSiFini(dossier);
  }

  /**
   * Orientation décidée sur le bilan d'une VLSM ou d'une VLM seule : dès que
   * le moyen qui transporte (VSAV, ASSU, AR, hélico) est sur place, le
   * transport part vers l'établissement choisi.
   */
  orientationsDifferees(dossier) {
    let change = false;
    for (const [vid, o] of Object.entries(dossier.orientationsEnAttente)) {
      const v2 = dossier.victimes ? vid : null;
      const surPlace = this.equipe(dossier, v2).filter((v) => [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(v.statut));
      const victime = dossier.victimes ? dossier.victimes.find((x) => x.id === vid) : null;
      if (o.relevage && dossier.relevage && !dossier.relevage.ok) continue;
      if (o.vecteurId) {
        const vec = this.trouverVehicule(o.vecteurId);
        if (!vec || vec.dossierId !== dossier.id) {
          // Le moyen choisi a été désengagé : l'orientation reste à décider.
          delete dossier.orientationsEnAttente[vid];
          this.journal(dossier, `${o.vecteur} désengagé : évacuation vers ${o.hopital} annulée, orientation à redécider`);
          this.bilansVictime(dossier, v2).filter((b) => b.type !== 'flash').slice(-1).forEach((b) => { b.traite = false; });
          change = true;
          continue;
        }
        if (!surPlace.includes(vec)) continue;
        delete dossier.orientationsEnAttente[vid];
        this.journal(dossier, `${vec.nom} sur place : prise en charge du patient, départ vers ${o.hopital} (évacuation décidée par ${o.par})`);
        this.orienter(this.hoteId || 'ARM-AUTO', {
          dossierId: dossier.id, victimeId: victime ? vid : null, smurTransporte: true, service: o.service, differee: true, evacuationPar: vec.id,
        }, o.hopitalId);
        change = true;
        continue;
      }
      if (!surPlace.some((v) => TYPES_MOYENS[v.type].transporte)) continue;
      delete dossier.orientationsEnAttente[vid];
      this.journal(dossier, o.relevage
        ? `Patient brancardé : départ vers ${o.hopital} (orientation décidée par ${o.par})`
        : `Moyen de transport sur place : départ vers ${o.hopital} (orientation décidée par ${o.par})`);
      // Même décision que si le régulateur la reprenait maintenant (sans repasser par les contrôles).
      this.orienter(this.hoteId || 'ARM-AUTO', {
        dossierId: dossier.id, victimeId: victime ? vid : null, smurTransporte: o.smurTransporte, service: o.service, differee: true,
      }, o.hopitalId);
      change = true;
    }
    if (!Object.keys(dossier.orientationsEnAttente).length) delete dossier.orientationsEnAttente;
    return change;
  }

  /**
   * Admission à l'arrivée. Urgences (adultes, pédiatriques) : sans appel
   * préalable. Service spécialisé (USIC, réa, UNV…) sans accord : il râle ;
   * il refuse s'il n'a plus de lit, si le patient ne relève pas de lui, ou
   * parfois simplement parce qu'on ne l'a pas appelé. Renvoie false si refus
   * (le moyen attend la réorientation devant l'hôpital).
   */
  admettre(v, dossier, h) {
    const m = v.mission;
    const vid = this.victimeDe(v) || 'V1';
    dossier.admissions = dossier.admissions || {};
    const cle = `${vid}|${h.id}`;
    const deja = dossier.admissions[cle];
    if (deja) {
      if (deja.refus) { m.refus = { ...deja.refus }; m.finA = Number.MAX_SAFE_INTEGER; }
      return !deja.refus;
    }
    const service = m.service || this.serviceChoisi(h, null);
    const victime = dossier.victimes && dossier.victimes.find((x) => x.id === vid);
    const { verdict, requis } = this.compatibiliteService(dossier, service, victime ? vid : null);
    const libS = LIBELLES_SERVICES[service] || 'urgences';
    const urgences = ['SAU', 'SAU_PED'].includes(service);
    const accord = dossier.accord && dossier.accord.hopitalId === h.id && (!dossier.accord.service || dossier.accord.service === service);
    let refus = null;
    if (verdict === 'absurde' && !accord) {
      // Orientation vraiment mauvaise (ACR en SOS Mains…) : refus, il faut retransporter.
      const fil = Object.values(lits.FILIERES).find((x) => x.service === service);
      const texte = this.texteMauvaiseOrientation('absurde', requis, libS, h, fil ? fil.specialiste : 'le médecin des urgences');
      this.journal(dossier, texte);
      this.notifier('demande', `${texte} — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
      dossier.erreursOrientation = (dossier.erreursOrientation || 0) + 1;
      refus = `orientation inadaptée : le patient relève de ${(LIBELLES_SERVICES[requis] || 'urgences').toLowerCase()}`;
    } else if (urgences) {
      if (verdict === 'discutable') {
        this.journal(dossier, `⚠ ${h.court} : patient relevant de ${LIBELLES_SERVICES[requis]} adressé aux urgences`);
      }
    } else if (!accord) {
      const places = (this.state.lits[h.id] || {})[service];
      const engueulade = `${libS} de ${h.court} : on n'a pas été prévenus ! Appelez-nous avant de nous envoyer un patient.`;
      this.journal(dossier, engueulade);
      this.notifier('demande', `${engueulade} — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
      if (places !== undefined && places <= 0) refus = 'plus de lit disponible';
      else if (verdict === 'pas_pour_nous') refus = `le patient ne relève pas de ${libS.toLowerCase()}`;
      else if (this.aleas && this.random() < 0.2) refus = 'patient non annoncé, pas de place prévue';
      if (!refus && places !== undefined) this.state.lits[h.id][service] = places - 1;
    }
    dossier.admissions[cle] = { a: this.now(), service, refus: refus ? { hopitalId: h.id, hopital: h.court, service, raison: refus } : null };
    if (!refus) return true;
    m.refus = dossier.admissions[cle].refus;
    m.finA = Number.MAX_SAFE_INTEGER; // attend la réorientation
    dossier.refusAdmission = { victimeId: victime ? vid : null, ...m.refus, a: this.now() };
    this.journal(dossier, `${h.court} refuse le patient (${refus}) : réorientation nécessaire`);
    this.radio(v, `${v.nom} : ${h.court} refuse le patient, ${refus}. On attend votre nouvelle destination.`, dossier, { urgent: true });
    this.notifier('demande', `${h.court} refuse le patient (${refus}) : réorientez — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
    return false;
  }

  /**
   * Orientation plausible d'un patient d'après son état : le service dont il
   * relève (USIC, UNV, déchocage…) ou les urgences.
   */
  orientationPlausible(dossier, victimeId = null) {
    const victime = victimeId && dossier.victimes && dossier.victimes.find((x) => x.id === victimeId);
    const f = !victime || victime.principale ? this.filiereDossier(dossier) : null;
    if (f) {
      const fil = lits.FILIERES[f];
      return { filiere: f, service: fil.service, libelle: `${LIBELLES_SERVICES[fil.service]}${fil.alerte ? ` — ${fil.alerte}` : ''}`, criteres: fil.criteres || '', specialiste: fil.specialiste };
    }
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const etat = this.etatPatient(dossier);
    const age = s ? lits.ageAns(scenarios.reponse(dossier.scenarioId, dossier.varianteId, 'age', etat)) : null;
    const service = age !== null && age < 15 ? 'SAU_PED' : 'SAU';
    return { filiere: null, service, libelle: `${LIBELLES_SERVICES[service]} (pas de service spécialisé nécessaire)`, criteres: '', specialiste: null };
  }

  /** Service d'admission : celui choisi s'il existe dans l'établissement, sinon ses urgences. */
  serviceChoisi(h, service) {
    if (service && h.services.includes(service)) return service;
    return h.services.includes('SAU') ? 'SAU' : h.services.includes('SAU_PED') ? 'SAU_PED' : (h.services[0] || null);
  }

  transporter(v, dossier, h, service = this.serviceChoisi(h, null), escorte = null) {
    const now = this.now();
    // Un moyen qui accompagne le transport roule derrière le vecteur, à sa vitesse.
    const suit = escorte && escorte !== v && escorte.mission && escorte.statut === STATUT_VEHICULE.TRANSPORT ? escorte.mission : null;
    const depart = suit ? { ...suit.depart } : this.positionVehicule(v);
    v.statut = STATUT_VEHICULE.TRANSPORT;
    v.depuisA = now;
    Object.assign(v.mission, {
      depart,
      arrivee: { lat: h.lat, lon: h.lon },
      departA: suit ? suit.departA : now,
      arriveeA: suit ? suit.arriveeA : now + this.dureeTrajetMs(v, depart, h),
      escorte: suit ? escorte.id : null,
      trace: suit ? suit.trace || null : null,
      hopitalId: h.id,
      service,
      refus: null,
      flashA: null,
      bilanA: null,
    });
    this.radio(v, suit
      ? `${v.nom}, on accompagne ${escorte.nom} vers ${h.court}, on roule derrière.`
      : `${v.nom}, on quitte les lieux, on fait route vers ${h.court}. Arrivée dans ${this.minutes(v.mission.arriveeA - now)}.`, dossier);
    this.demanderTrace(v);
    const engagement = this.engagement(dossier, v.id);
    if (engagement) engagement.hopital = h.court;
    this.journal(dossier, `${v.nom} : transport vers ${h.nom}`);
  }

  /** Les moyens qui accompagnent le transport recopient la marche du vecteur (tracé routier reçu). */
  synchroEscortes(vecteur) {
    const m = vecteur.mission;
    if (!m) return;
    for (const s of this.state.vehicules) {
      if (s === vecteur || !s.mission || s.mission.escorte !== vecteur.id || s.statut !== STATUT_VEHICULE.TRANSPORT) continue;
      Object.assign(s.mission, { depart: { ...m.depart }, departA: m.departA, arriveeA: m.arriveeA, trace: m.trace || null });
    }
  }

  /** Désengage un moyen (annulation ou fin de mission) : il rentre à sa base. */
  libererMoyen(vehiculeId) {
    const v = this.trouverVehicule(vehiculeId);
    if (!v || !v.dossierId) return;
    const dossier = this.trouverDossier(v.dossierId);
    this.journal(dossier, `${v.nom} libéré`);
    const vid = this.victimeDe(v);
    this.marquerBilansTraites(dossier, v.id);
    if (v.statut === STATUT_VEHICULE.ALERTE) {
      // Pas encore parti : il redevient disponible tout de suite.
      const engagement = this.engagement(dossier, v.id);
      if (engagement) engagement.libereA = this.now();
      Object.assign(v, { statut: STATUT_VEHICULE.DISPONIBLE, dossierId: null, mission: null, depuisA: this.now() });
      this.partirSurFile(v);
    } else {
      this.rentrer(v);
    }
    this.debloquerBilan(dossier, vid);
    this.changed();
  }

  /** Passe le dossier en "Terminé" : libère ses moyens et clôt ses appels. */
  cloturerDossier(dossierId, fin) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier || dossier.statut === STATUT_DOSSIER.TERMINE) return;
    const enLigne = this.state.appels.some(
      (a) => a.dossierId === dossierId && a.statut === STATUT_APPEL.PRISE_EN_CHARGE,
    );
    if (enLigne) return; // on ne clôt pas un dossier dont l'appel est en ligne
    this.moyensDuDossier(dossierId).forEach((v) => this.libererMoyen(v.id));
    this.state.appels
      .filter((a) => a.dossierId === dossierId && a.statut !== STATUT_APPEL.TERMINE)
      .forEach((a) => this.terminerAppel(a));
    this.verifierCarence(dossier);
    this.verifierConference(dossier);
    dossier.statut = STATUT_DOSSIER.TERMINE;
    dossier.termineA = this.now();
    dossier.fin = fin;
    this.journal(dossier, `Dossier terminé — ${fin}`);
    this.changed();
  }

  /** Lance un cas piège précis (ou au hasard) : appel d'entraînement. */
  simulerPiege(operateurId, scenarioId = null, varianteId = null) {
    if (!this.hoteId || operateurId !== this.hoteId) {
      this.message(operateurId, 'Seul l\'hôte de la partie peut lancer un cas piège.');
      return;
    }
    const pieges = scenarios.SCENARIOS.filter((x) => x.piege);
    const s = (scenarioId && pieges.find((x) => x.id === scenarioId)) || this.choisir(pieges);
    const v = (varianteId && scenarios.trouverVariante(s, varianteId)) || this.choisir(s.variantes);
    const appel = this.seulementMR() ? this.genererAppelRegulation({ scenario: s, variante: v }) : this.genererAppel({ scenario: s, variante: v });
    if (appel) appel.piege = true;
    this.message(operateurId, 'Cas piège lancé : l\'appel arrive en file. Débriefing à la clôture du dossier.');
  }

  /**
   * Aide à la prise d'appel (menu ? → Aide appel) : à chaque demande, une
   * piste de plus sur l'appel en cours — questions encore utiles, motif
   * probable, type de réponse. Pas de note ni de jugement.
   */
  aideAppel(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel) {
      this.message(operateurId, 'Aide appel : aucun appel en cours.');
      return null;
    }
    const s = scenarios.trouverScenario(appel.scenarioId);
    const v = s && scenarios.trouverVariante(s, appel.varianteId);
    if (!s || !v) return null;
    const aide = appel.aide || (appel.aide = { niveau: 0, indices: [] });
    const niveau = Math.min(3, aide.niveau + 1);
    const indices = [];
    // 1. Questions qui apportent quelque chose sur cet appel et pas encore posées.
    const dit = this.dejaDit(appel);
    const utiles = new Set([...Object.keys(v.reponses || {}), ...Object.keys(s.reponses || {})]);
    const aPoser = catalog.QUESTIONS.filter((q) => utiles.has(q.id) && !dit.has(q.id)).slice(0, 6).map((q) => q.label);
    indices.push(aPoser.length
      ? `Questions encore utiles sur cet appel : ${aPoser.join(' · ')}`
      : 'Les questions utiles sur cet appel ont été posées : faites la synthèse (motif, priorité, lieu).');
    const lieu = this.trouverDossier(appel.dossierId);
    if (lieu && !lieu.localisation) indices[0] += `${/[?.]$/.test(indices[0]) ? ' ' : '. '}Le lieu n'est pas encore localisé.`;
    if (niveau >= 2) {
      const motif = String((v.attendu && v.attendu.motif) || '').replace(/^[A-Z]+\d*\s*-\s*/, '');
      indices.push(motif ? `Motif de recours le plus proche : ${motif}.` : 'Motif de recours : à préciser avec l\'appelant.');
    }
    if (niveau >= 3) {
      const ori = scenarios.orientations(s.id, v.id) || { arm: [], mr: [] };
      const prio = v.attendu && v.attendu.priorite;
      const reponse = (ori.arm || []).includes('transfert_cross') ? 'transfert au CROSS (196) : navire au-delà des 300 m'
        : prio === 'P0' ? 'urgence vitale : départ réflexe SMUR, puis information du médecin'
        : prio === 'P1' ? 'urgence : SMUR ou secours rapides, avis du médecin régulateur'
        : prio === 'P2' ? 'secours (VSAV / ambulance) et avis du médecin régulateur'
        : prio === 'P3' ? 'pas d\'urgence : conseil, orientation ou médecin, après avis médical si besoin'
        : 'selon la situation';
      indices.push(`Priorité habituelle pour ce type d'appel : ${prio || '—'} — ${reponse}.`);
    }
    Object.assign(aide, { niveau, indices, a: this.now() });
    this.changed();
    return aide;
  }

  /** Lance le scénario choisi par l'hôte (variante précise ou au hasard). */
  simulerScenario(operateurId, scenarioId, varianteId = null) {
    if (!this.hoteId || operateurId !== this.hoteId) {
      this.message(operateurId, 'Seul l\'hôte de la partie peut lancer un scénario.');
      return null;
    }
    const s = scenarios.trouverScenario(scenarioId);
    if (!s || !(s.variantes || []).length) return null;
    const v = (varianteId && scenarios.trouverVariante(s, varianteId)) || this.choisir(s.variantes);
    const appel = this.seulementMR() ? this.genererAppelRegulation({ scenario: s, variante: v }) : this.genererAppel({ scenario: s, variante: v });
    if (appel && s.piege) appel.piege = true;
    this.message(operateurId, `Scénario lancé : « ${s.titre} — ${v.titre} ». L'appel arrive en file.`);
    return appel;
  }

  /** Réouvre un dossier terminé (clôturé par erreur). */
  reouvrirDossier(dossierId) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier || dossier.statut !== STATUT_DOSSIER.TERMINE) return;
    dossier.statut = STATUT_DOSSIER.ACTIF;
    dossier.termineA = null;
    dossier.fin = null;
    dossier.classe = null;
    this.journal(dossier, 'Dossier réouvert');
    this.changed();
  }

  // ---- Utilitaires internes ---------------------------------------------

  nouvelAppel({ telephone, type, statut, scenarioId, varianteId }) {
    const n = ++this.state.seq.appel;
    const appel = {
      id: `A${n}`,
      numero: n,
      telephone,
      type,
      statut,
      scenarioId,
      varianteId,
      recuA: this.now(),
      decrocheA: null,
      termineA: null,
      transfereRmA: null,
      operateurId: null,
      dossierId: null,
      lieu: null, // { adresse, commune, lat, lon } : où se trouve l'appelant
      pitch: null, // phrase d'accroche particulière (rappel de l'appelant)
      dialogue: [],
      questionsPosees: [],
      consignesDonnees: [],
      humeur: 'normale',
      // Questions de situation précise propres à l'appel (sans les réponses).
      precisions: scenarios.precisions(scenarioId, varianteId).map(({ id, label, texte }) => ({ id, label, texte })),
    };
    if (statut === STATUT_APPEL.ENTRANT) appel.patienceA = this.patience(appel, 'sonnerie');
    this.state.appels.push(appel);
    return appel;
  }

  terminerAppel(appel) {
    this.devoilerBilans(this.trouverDossier(appel.dossierId));
    if (appel.operateurId) this.operateur(appel.operateurId).appelActifId = null;
    appel.statut = STATUT_APPEL.TERMINE;
    appel.termineA = this.now();
    appel.operateurId = null;
  }

  prendreEnCharge(operateurId, appel) {
    appel.patienceA = null;
    appel.statut = STATUT_APPEL.PRISE_EN_CHARGE;
    appel.operateurId = operateurId;
    const op = this.operateur(operateurId);
    op.appelActifId = appel.id;
    // Joueur : le dossier reste à l'écran après le raccroché, jusqu'à « Fermer dossier ».
    if (!op.bot && appel.dossierId) op.dossierOuvertId = appel.dossierId;
  }

  creerDossier(appel, operateurId) {
    const n = ++this.state.seq.dossier;
    const d = this.dateJeu();
    const pad = (x, l = 2) => String(x).padStart(l, '0');
    const dossier = {
      id: `D${n}`,
      numero: `${pad(d.getFullYear() % 100)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(n, 4)}`,
      creeA: this.now(),
      creePar: operateurId,
      // ARM qui a décroché l'appel initial (affiché dans la fiche du dossier).
      priseParARM: operateurId === 'ARM-AUTO' ? 'ARM automatique' : this.estMR(operateurId) ? null : this.nomOperateur(operateurId),
      modifieA: this.now(),
      statut: STATUT_DOSSIER.ACTIF,
      termineA: null,
      fin: null, // raison de la clôture
      transfertRmA: null,
      scenarioId: appel.scenarioId,
      varianteId: appel.varianteId,
      lieuReel: appel.lieu, // lieu réel de l'appel (vérité du scénario)
      appelIds: [appel.id],
      localisation: null, // { lat, lon, commune, precision, libelle }
      orientation: null,
      moyens: [], // historique des engagements
      bilans: [], // bilans passés par les moyens sur place
      fiches: {}, // fiches bilan saisies au CRRA, par victime (V1, V2…)
      consignes: [], // consignes données à l'appelant
      journal: [], // événements du dossier
      clinique: null, // état du patient (évolution selon le temps et les consignes)
      secoursA: null, // arrivée du premier moyen sur place
      ...dossierVide({ telephone: appel.telephone }),
    };
    dossier.humeur = appel.humeur || 'normale';
    const sc = scenarios.trouverScenario(appel.scenarioId);
    for (const service of (sc && sc.deja) || []) {
      dossier.prevenus = dossier.prevenus || {};
      dossier.prevenus[service] = { a: this.now(), unite: service === 'SP' ? 'Sapeurs-pompiers' : 'Forces de l\'ordre', repondu: true, surPlace: true };
    }
    const cl = scenarios.clinique(appel.scenarioId, appel.varianteId);
    if (cl) dossier.clinique = { etat: cl.initial, depuisA: this.now(), historique: [{ a: this.now(), etat: cl.initial }] };
    if (appel.trait) dossier.trait = appel.trait;
    this.state.dossiers.push(dossier);
    this.journal(dossier, 'Création du dossier');
    const v = scenarios.trouverVariante(sc, appel.varianteId);
    // Aggravation brutale possible pendant l'appel (victime grave, consciente).
    if (!cl && sc && v && this.probaDegradation > 0 && !sc.soignant && !sc.ligne && !v.novi && !appel.doublon) {
      const p = scenarios.profilVictime(sc, v, null);
      if (p.grave && p.conscience !== 'aucune' && p.respiration !== 'absente' && !p.decede && !p.etouffe
        && this.random() < this.probaDegradation) {
        dossier.degradation = { a: this.now() + 45000 + this.random() * 95000 };
      }
    }
    // Afflux de victimes : les victimes à trier et à évacuer.
    if (v && v.novi && !appel.doublon) this.creerNovi(dossier, v.novi);
    // Départ réflexe SMUR attendu de l'ARM (arrêt cardiaque, pendaison…).
    if (v && !appel.doublon && operateurId !== 'CODIS' && estReflexeSmur(sc, v)) dossier.reflexeSmur = { a: this.now(), statut: 'attendu' };
    // eCall : la position GPS du véhicule arrive avec l'appel.
    if (sc && sc.ecall && appel.lieu) {
      const e = appel.ecall || {};
      Object.assign(dossier.circonstances, { adresse: appel.lieu.adresse, commune: appel.lieu.commune });
      dossier.appelant.provenance = 'Flux data eCall';
      dossier.localisation = {
        lat: appel.lieu.lat, lon: appel.lieu.lon, commune: appel.lieu.commune, precision: 'adresse',
        libelle: `${appel.lieu.adresse}, ${appel.lieu.commune} (GPS eCall)`,
      };
      this.journal(dossier, `eCall : position GPS du véhicule reçue (${appel.lieu.lat.toFixed(5)}, ${appel.lieu.lon.toFixed(5)}), ${e.passagers || '?'} occupant(s) déclaré(s)`);
    }
    // Ligne partenaire : l'adresse est transmise, un VSAV peut déjà être sur place.
    if (sc && sc.ligne && appel.lieu) {
      Object.assign(dossier.circonstances, { adresse: appel.lieu.adresse, commune: appel.lieu.commune });
      dossier.localisation = {
        lat: appel.lieu.lat, lon: appel.lieu.lon, commune: appel.lieu.commune, precision: 'adresse',
        libelle: `${appel.lieu.adresse}, ${appel.lieu.commune}`,
      };
      this.journal(dossier, `Adresse transmise par le ${sc.ligne === 'CODIS' ? 'CTA-CODIS' : 'service appelant'} : ${dossier.localisation.libelle}`);
      if (sc.surPlace) this.placerMoyenPartenaire(dossier, sc.surPlace);
    }
    return dossier;
  }

  /**
   * Le CODIS appelle avec un VSAV déjà sur les lieux : le plus proche
   * disponible est engagé, sur place, et passe son bilan tout de suite.
   */
  placerMoyenPartenaire(dossier, type) {
    const lieu = dossier.localisation;
    const v = this.state.vehicules
      .filter((x) => x.type === type && x.statut === STATUT_VEHICULE.DISPONIBLE && !x.dossierId)
      .sort((a, b) => geo.distanceKm(a.position, lieu) - geo.distanceKm(b.position, lieu))[0];
    if (!v) return;
    const now = this.now();
    Object.assign(v, { statut: STATUT_VEHICULE.EN_ROUTE, dossierId: dossier.id, depuisA: now, position: { lat: lieu.lat, lon: lieu.lon } });
    v.mission = {
      dossierId: dossier.id, depart: { lat: lieu.lat, lon: lieu.lon }, arrivee: { lat: lieu.lat, lon: lieu.lon },
      departA: now, arriveeA: now, hopitalId: null, flashA: null, bilanA: null, finA: null,
    };
    dossier.moyens.push({
      vehiculeId: v.id, nom: v.nom, type: v.type, engageA: now, departA: now, arriveeA: now, surPlaceA: null, hopital: null, libereA: null, parPartenaire: true,
    });
    this.journal(dossier, type === 'ASSU'
      ? `${v.nom} : ambulance déjà avec le patient (transport programmé)`
      : `${v.nom} engagé par le CTA-CODIS, déjà sur les lieux`);
    this.arriverSurPlace(v, dossier);
    // Le bilan est l'objet de l'appel : le chef d'agrès le dicte au
    // téléphone (bilan complet, avec sa demande de renfort s'il y a lieu).
    v.mission.parTelephone = true;
    v.mission.flashA = null;
    v.mission.bilanA = now;
  }

  journal(dossier, texte) {
    if (dossier) dossier.journal.push({ a: this.now(), texte });
  }

  /** Délai au hasard entre min et max (fixe, au milieu, sans aléas). */
  delaiAleatoire(min, max) {
    return this.aleas ? min + this.random() * (max - min) : (min + max) / 2;
  }

  /** L'appelant est-il seul auprès de la victime ? */
  appelantSeul(appel) {
    const s = scenarios.trouverScenario(appel.scenarioId);
    if (s && s.appelant && s.appelant.seul) return true;
    const e = scenarios.reponse(appel.scenarioId, appel.varianteId, 'entourage', null);
    return /^non|seul|personne/i.test(String(e || '').trim());
  }

  /**
   * Massage en cours au téléphone : l'appelant s'épuise. Sans relance (ou
   * sans relais) dans les 30 s, il arrête de masser.
   */
  massagesEnCours() {
    let change = false;
    const now = this.now();
    for (const appel of this.state.appels) {
      if (!appel.rcp || appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE) continue;
      const dossier = this.trouverDossier(appel.dossierId);
      const citoyen = dossier && dossier.citoyens && dossier.citoyens.statut === 'sur_place';
      if (!dossier || !this.enArret(dossier) || dossier.secoursA || citoyen) { appel.rcp = null; continue; }
      const r = appel.rcp;
      if (!r.epuiseA && now >= r.fatigueA) {
        r.epuiseA = now;
        this.ligne(appel, 'APPELANT', this.choisir([
          'Je… je n\'en peux plus… j\'ai mal aux bras… je ralentis…',
          'C\'est trop dur… je suis épuisé… je n\'arrive plus à appuyer fort…',
          'Attendez… je fatigue… mes bras tremblent… ils arrivent quand ?!',
        ]));
        change = true;
      } else if (r.epuiseA && now >= r.epuiseA + 30000) {
        appel.rcp = null;
        this.ligne(appel, 'APPELANT', 'J\'ai… j\'ai arrêté… je n\'y arrive plus… pardon…');
        this.journal(dossier, 'Massage cardiaque interrompu : l\'appelant est épuisé (ni relance ni relais)');
        const etat = this.etatPatient(dossier) || '';
        const prolonge = etat.replace(/_rcp(_tardive|_choc|_sans_choc)?$/, '_prolonge');
        const cl = scenarios.clinique(dossier.scenarioId, dossier.varianteId);
        const etats = (cl && cl.etats) || {};
        if (prolonge !== etat && (etats[prolonge] || prolonge.startsWith('gen_'))) {
          Object.assign(dossier.clinique, { etat: prolonge, depuisA: now });
          dossier.clinique.historique.push({ a: now, etat: prolonge });
        }
        change = true;
      }
    }
    return change;
  }

  /** « Continuez ! » ou « Passez le relais » pendant le massage. */
  relancerMassage(appel, dossier, consigneId) {
    const r = appel.rcp;
    if (!r) {
      this.ligne(appel, 'APPELANT', dossier && this.enArret(dossier) && !dossier.secoursA
        ? 'Je… je dois masser ? Je n\'ai pas commencé… vous me dites comment ?'
        : 'Euh… je ne masse pas, là. Il faut que je fasse quoi ?');
      this.changed();
      return;
    }
    if (consigneId === 'rcp_relais') {
      if (this.appelantSeul(appel)) {
        this.ligne(appel, 'APPELANT', 'Mais il n\'y a personne d\'autre, je suis tout seul ! Je continue… un… deux… trois…');
        r.fatigueA = this.now() + this.delaiAleatoire(40000, 60000);
      } else {
        this.ligne(appel, 'APPELANT', this.choisir([
          'Attendez… voilà, mon voisin prend le relais… il appuie… un, deux, trois, quatre…',
          'D\'accord… je laisse la place… c\'est quelqu\'un d\'autre qui masse maintenant… on compte avec vous…',
        ]));
        r.fatigueA = this.now() + this.delaiAleatoire(120000, 180000);
      }
    } else {
      r.relances += 1;
      this.ligne(appel, 'APPELANT', this.choisir([
        'D\'accord… d\'accord… un, deux, trois, quatre… je continue… je suis votre rythme…',
        'Oui… oui… j\'appuie fort… un, deux, trois… je ne lâche pas…',
      ]));
      // Chaque relance tient un peu moins longtemps.
      r.fatigueA = this.now() + this.delaiAleatoire(60000, 90000) / Math.min(2, 1 + r.relances * 0.25);
    }
    r.epuiseA = null;
    this.changed();
  }

  /** Ce que l'appelant a déjà dit (questions posées et détails donnés de lui-même). */
  dejaDit(appel) {
    return new Set([...appel.questionsPosees, ...(appel.ditSpontanement || [])]);
  }

  /** Détail lié à la question que l'appelant ajoute de lui-même (ou null). */
  enchainer(appel, dossier, questionId) {
    if (appel.trait && ['enfant', 'etranger'].includes(appel.trait.type)) return null;
    const etat = this.etatPatient(dossier);
    const info = (q) => scenarios.info(appel.scenarioId, appel.varianteId, q, etat);
    const suite = parole.enchainement(questionId, info, this.dejaDit(appel), this.random);
    if (!suite) return null;
    (appel.ditSpontanement = appel.ditSpontanement || []).push(suite.questionId);
    return suite.texte;
  }

  /**
   * Urgences : de temps en temps, l'appelant donne de lui-même un détail
   * (« Il devient tout bleu ! », « Elle saigne beaucoup ! ») sans qu'on lui
   * ait posé la question, surtout s'il n'a rien dit depuis un moment.
   */
  parolesSpontanees() {
    let change = false;
    const now = this.now();
    for (const appel of this.state.appels) {
      if (appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE || appel.scenarioId === 'novi') continue;
      if (!appel.decrocheA || now - appel.decrocheA < 15000) continue;
      const s = scenarios.trouverScenario(appel.scenarioId);
      const v = scenarios.trouverVariante(s, appel.varianteId);
      if (!v || !['P0', 'P1'].includes(v.attendu.priorite)) continue;
      if (!appel.spontaneA) { appel.spontaneA = now + 20000 + this.random() * 20000; continue; }
      if (now < appel.spontaneA) continue;
      appel.spontaneA = now + 25000 + this.random() * 25000;
      // Pas pendant un échange : seulement après un silence de l'appelant.
      const dernier = appel.dialogue[appel.dialogue.length - 1];
      if (dernier && now - dernier.a < 8000) continue;
      if (this.tapotements(appel)) {
        // Elle ne parle pas : on n'entend que ce qui se passe autour.
        const bruits = ['… (au loin, une porte claque) …', '… (une voix d\'homme, plus proche : « T\'es où, là ?! ») …',
          '… (des pas dans le couloir… puis plus rien) …', '… (un sanglot étouffé) …'];
        const n = appel.bruitsTapote || 0;
        if (n < bruits.length) {
          appel.bruitsTapote = n + 1;
          this.ligne(appel, 'APPELANT', bruits[n]);
          change = true;
        }
        continue;
      }
      if (this.random() < 0.35 || (appel.trait && ['enfant', 'etranger'].includes(appel.trait.type))) continue;
      const dossier = this.trouverDossier(appel.dossierId);
      const etat = this.etatPatient(dossier);
      const info = (q) => scenarios.info(appel.scenarioId, appel.varianteId, q, etat);
      const dit = parole.spontane(info, this.dejaDit(appel), appel.humeur, this.random);
      if (!dit) continue;
      (appel.ditSpontanement = appel.ditSpontanement || []).push(dit.questionId);
      this.ligne(appel, 'APPELANT', this.texte(appel, dit.texte));
      change = true;
    }
    return change;
  }

  ligne(appel, qui, texte) {
    const l = { a: this.now(), qui, texte };
    if (qui === 'APPELANT') {
      if (!appel.voix) appel.voix = this.voixAppel(appel);
      if (appel.interlocuteur) l.nom = appel.interlocuteur;
      // Mauvaise ligne : des mots se perdent (« … crr… »).
      if (appel.ligneQualite) {
        const degrade = realisme.degrader(texte, appel.ligneQualite, this.random);
        if (degrade !== texte) { l.texte = degrade; l.degrade = true; }
      }
    }
    appel.dialogue.push(l);
  }

  /** Réponse différée de l'appelant, seulement s'il est toujours en ligne. */
  plusTard(appel, fn) {
    // Si l'appelant a été interrompu (aggravation soudaine), il ne répond
    // plus à ce qu'on lui demandait avant.
    const coupure = appel.coupure || 0;
    this.schedule(() => {
      if (appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE || (appel.coupure || 0) !== coupure) return;
      fn();
      this.changed();
    }, DELAI_REPONSE_MS);
  }

  // ---- Moyens : déplacements, bilans ----------------------------------------

  positionVehicule(v) {
    return moyens.positionVehicule(v, this.now());
  }

  /**
   * Demande le tracé routier de la mission en cours (sauf moyens aériens).
   * Le moyen roule en ligne droite tant que le tracé n'est pas arrivé.
   */
  demanderTrace(v) {
    const m = v.mission;
    if (!this.itineraire || !m || m.escorte || moyens.FAMILLES.AERO.includes(v.type)) return;
    let promesse;
    try {
      promesse = Promise.resolve(this.itineraire(m.depart, m.arrivee));
    } catch (e) {
      return;
    }
    promesse.then((trace) => {
      if (!trace || v.mission !== m) return;
      m.trace = trace;
      this.recalerSurRoute(v, trace);
      this.changed();
    }).catch(() => {});
  }

  /**
   * Le tracé routier est connu : la durée du trajet suit la longueur réelle
   * de la route (au lieu de la ligne droite majorée), en gardant la
   * progression déjà faite.
   */
  recalerSurRoute(v, trace) {
    const m = v.mission;
    if (!m || ![STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE, STATUT_VEHICULE.TRANSPORT, STATUT_VEHICULE.RETOUR].includes(v.statut)) return;
    let kmRoute = 0;
    for (let i = 1; i < trace.length; i++) kmRoute += ITINERAIRE.km(trace[i - 1], trace[i]);
    if (!(kmRoute > 0)) return;
    const now = this.now();
    const ancienne = m.arriveeA - m.departA;
    const nouvelle = this.dureeTrajetMs(v, m.depart, m.arrivee, kmRoute);
    if (now < m.departA) {
      m.arriveeA = m.departA + nouvelle;
    } else {
      const f = ancienne > 0 ? Math.min(1, (now - m.departA) / ancienne) : 0;
      m.departA = now - f * nouvelle;
      m.arriveeA = m.departA + nouvelle;
    }
    const dossier = this.trouverDossier(v.dossierId);
    const engagement = this.engagement(dossier, v.id);
    if (engagement && v.statut !== STATUT_VEHICULE.TRANSPORT && !engagement.surPlaceA) engagement.arriveeA = m.arriveeA;
    if (v.statut === STATUT_VEHICULE.TRANSPORT) this.synchroEscortes(v);
  }

  dureeTrajetMs(v, depart, arrivee, kmRoute = null) {
    const t = TYPES_MOYENS[v.type];
    const s = kmRoute ? (kmRoute / t.vitesseKmh) * 3600 : moyens.tempsTrajetS(v, depart, arrivee);
    return Math.max(20000, s * 1000 * this.echelleTrajets * this.facteurTrafic(v, depart, arrivee));
  }

  /** Trafic routier à l'heure de jeu (les moyens aériens n'y sont pas soumis). */
  facteurTrafic(v, depart, arrivee) {
    if (!this.trafic || moyens.FAMILLES.AERO.includes(v.type)) return 1;
    return horaires.facteurTrafic(this.dateJeu(), depart, arrivee);
  }

  engagement(dossier, vehiculeId) {
    return (dossier && dossier.moyens.find((m) => m.vehiculeId === vehiculeId && !m.libereA)) || null;
  }

  /** Fait avancer un moyen dans sa mission. Renvoie true si quelque chose a changé. */
  avancerVehicule(v) {
    const m = v.mission;
    const now = this.now();
    const dossier = this.trouverDossier(v.dossierId);
    switch (v.statut) {
      case STATUT_VEHICULE.ALERTE:
        if (now < m.departA) return false;
        v.statut = STATUT_VEHICULE.EN_ROUTE;
        v.depuisA = now;
        this.journal(dossier, `${v.nom} parti`);
        this.radio(v, `${v.nom}, parti${this.communeDossier(dossier) ? ` sur ${this.communeDossier(dossier)}` : ''}. Arrivée estimée dans ${this.minutes(m.arriveeA - now)}.`, dossier);
        return true;
      case STATUT_VEHICULE.EN_ROUTE:
        if (now < m.arriveeA) return false;
        // Imprévu : l'équipe ne trouve pas l'adresse.
        if (m.introuvable) return this.chercherAdresse(v, dossier);
        if (!m.incidentTire) {
          m.incidentTire = true;
          if (this.tirerAdresseIntrouvable(v, dossier)) return true;
        }
        this.arriverSurPlace(v, dossier);
        return true;
      case STATUT_VEHICULE.SUR_PLACE:
        // Imprévu : porte fermée, chien, portail, digicode, contrôle d'accès.
        if (m.porte && !m.porte.ouverte) return this.porteFermee(v, dossier);
        // Imprévu : personne sur place, le patient est parti.
        if (m.absent) return this.chercherPatient(v, dossier);
        if (m.smurInutileA && now >= m.smurInutileA) {
          m.smurInutileA = null;
          if (this.smurInutile(v, dossier)) return true;
        }
        if (m.flashA && now >= m.flashA) {
          m.flashA = null;
          // Une seule demande de SMUR par dossier ; une VLSM engagée la fait
          // elle-même (pas de doublon avec le VSAV).
          if (dossier && (this.bilansVictime(dossier, this.victimeDe(v)).some((b) => b.type === 'flash') || this.vlsmPrendLaMain(v, dossier))) return true;
          this.emettreBilan(v, dossier, 'flash');
          return true;
        }
        if (m.bilanA && now >= m.bilanA) {
          // Demande de SMUR pas encore tranchée : le bilan attend la décision.
          if (!BILANTEURS.includes(v.type) && dossier && this.bilansVictime(dossier, this.victimeDe(v)).some((b) => b.type === 'flash' && !b.traite)) {
            m.bilanA = now + REPORT_BILAN_MS;
            return false;
          }
          m.bilanA = null;
          // Un VLM, VLSM ou AR est engagé : c'est lui qui passera le bilan.
          if (!BILANTEURS.includes(v.type) && dossier
            && this.equipe(dossier, this.victimeDe(v)).some((x) => BILANTEURS.includes(x.type))) {
            m.attendBilan = true;
            return true;
          }
          // Un bilan complet a déjà été passé (arrivée tardive) : pas de doublon.
          const dejaPasse = dossier && this.bilansVictime(dossier, this.victimeDe(v)).some((b) => b.type === 'complet' && !b.traite);
          if (!dejaPasse) this.emettreBilan(v, dossier, 'complet');
          // Tous les moyens sur place attendent désormais l'orientation.
          const surPlace = dossier ? this.equipe(dossier, this.victimeDe(v)) : [v];
          for (const x of surPlace) {
            if (x.statut === STATUT_VEHICULE.SUR_PLACE || x === v) {
              x.statut = STATUT_VEHICULE.BILAN;
              x.depuisA = now;
              x.mission.bilanA = null;
            }
          }
          return true;
        }
        return false;
      case STATUT_VEHICULE.TRANSPORT: {
        if (now < m.arriveeA) return false;
        const h = HOPITAUX.find((x) => x.id === m.hopitalId);
        v.statut = STATUT_VEHICULE.HOPITAL;
        v.depuisA = now;
        v.position = { ...m.arrivee };
        m.finA = now + TRANSMISSION_HOPITAL_MS * this.echelleTrajets;
        this.journal(dossier, `${v.nom} arrivé à ${h ? h.court : 'l\'hôpital'}`);
        // Service spécialisé non prévenu : il râle, et peut refuser le patient.
        if (h && dossier && !this.admettre(v, dossier, h)) return true;
        this.radio(v, `${v.nom}, arrivé ${h ? `au ${h.court}` : 'à l\'hôpital'}, on transmet le patient.`, dossier);
        this.bloquerBrancard(v, dossier, h);
        if (dossier && dossier.accord && dossier.accord.hopitalId === m.hopitalId && dossier.accord.erreurs.length && !dossier.accord.signale) {
          dossier.accord.signale = true;
          this.journal(dossier, `${h ? h.court : 'L\'hôpital'} : le patient ne correspond pas à ce qui avait été annoncé (${dossier.accord.erreurs.join(', ')})`);
          this.notifier('demande', `${h ? h.court : 'Hôpital'} : patient différent de la transmission — dossier ${dossier.numero}`, { dossierId: dossier.id });
        }
        this.notifier('hopital', `${v.nom} arrivé à ${h ? h.court : 'l\'hôpital'}${dossier ? ` — dossier ${dossier.numero}` : ''}`, { dossierId: dossier && dossier.id });
        return true;
      }
      case STATUT_VEHICULE.HOPITAL:
        if (now < m.finA) return false;
        if (m.brancard) {
          const minutes = Math.round((now - m.brancard.depuisA) / 60000 / this.echelleTrajets);
          this.journal(dossier, `${v.nom} : brancard récupéré après ${minutes} min d'attente aux urgences`);
          this.radio(v, `${v.nom}, on a enfin récupéré notre brancard, on se remet disponible.`, dossier);
          m.brancard = null;
        }
        this.journal(dossier, `${v.nom} : patient transmis, fin de mission`);
        this.rentrer(v);
        this.terminerSiFini(dossier);
        return true;
      case STATUT_VEHICULE.RETOUR:
        if (now < m.arriveeA) return false;
        Object.assign(v, {
          statut: STATUT_VEHICULE.DISPONIBLE, mission: null, depuisA: now, position: { ...v.basePosition },
        });
        return true;
      default:
        return false;
    }
  }

  /**
   * Urgences saturées : le VSAV ou l'ASSU attend qu'un brancard se libère
   * (10 à 20 minutes) avant de repartir. Jamais quand une équipe médicale
   * du même dossier arrive au même hôpital (le patient passe en priorité),
   * ni pour une admission directe en service (accord de filière).
   * Renvoie true si l'équipage est bloqué.
   */
  bloquerBrancard(v, dossier, h, forcer = false) {
    if (!dossier || !h || !['VSAV', 'ASSU'].includes(v.type)) return false;
    if (!forcer && !this.saturation) return false;
    if (!h.services.includes('SAU')) return false;
    const m = v.mission;
    if (dossier.accord && dossier.accord.hopitalId === h.id) return false;
    const medicaliseAvec = this.equipe(dossier, this.victimeDe(v)).some((x) => x !== v
      && (TYPES_MOYENS[x.type].medicalise || x.type === 'VLSM')
      && x.mission && x.mission.hopitalId === h.id
      && [STATUT_VEHICULE.TRANSPORT, STATUT_VEHICULE.HOPITAL].includes(x.statut));
    if (medicaliseAvec) return false;
    if (!forcer) {
      // Plus fréquent en fin de journée et en soirée, quand les urgences débordent.
      const hh = this.dateJeu().getHours();
      const proba = hh >= 16 && hh < 24 ? 0.55 : hh >= 9 ? 0.4 : 0.25;
      if (this.random() >= proba) return false;
    }
    const attente = (10 + this.random() * 10) * 60000 * this.echelleTrajets;
    m.brancard = { depuisA: this.now() };
    m.finA += attente;
    this.journal(dossier, `${v.nom} bloqué aux urgences de ${h.court} : pas de brancard disponible`);
    this.radio(v, `${v.nom}, on est bloqués aux urgences du ${h.court}, pas de brancard dispo pour nous libérer. On vous dit quand on repart.`, dossier);
    this.mainCourante(`${v.nom} bloqué aux urgences de ${h.court} (attente brancard)`);
    return true;
  }

  /**
   * L'appelant avait rappelé pour savoir quand arrivent les secours : ils
   * arrivent entre-temps, il raccroche (en ligne, en attente ou avant même
   * qu'on décroche).
   */
  secoursArrivesPendantRelance(dossier, v) {
    const relances = this.state.appels.filter((a) => a.dossierId === dossier.id && a.relance && a.statut !== STATUT_APPEL.TERMINE);
    for (const appel of relances) {
      if (appel.statut === STATUT_APPEL.PRISE_EN_CHARGE) {
        const qui = ['VSAV', 'FPT'].includes(v.type) ? 'les pompiers' : v.type === 'ASSU' ? 'l\'ambulance' : 'le SAMU';
        this.ligne(appel, 'APPELANT', this.choisir([
          `Ah attendez… ça y est, je les vois, ${qui} arrive${qui === 'les pompiers' ? 'nt' : ''} ! Bon, je vous laisse, merci !`,
          `Ah, c'est bon, ${qui} ${qui === 'les pompiers' ? 'sont' : 'est'} là ! Je raccroche, merci, au revoir !`,
          `Oh, j'entends la sirène… oui, ${qui} ${qui === 'les pompiers' ? 'sont' : 'est'} devant la porte ! Je vous laisse !`,
        ]));
        this.ligne(appel, 'SYSTEME', 'L\'appelant a raccroché : les secours sont arrivés');
        const operateurId = appel.operateurId;
        if (operateurId) {
          this.raccrocher(operateurId, true);
          this.message(operateurId, `L'appelant a raccroché : ${v.nom} vient d'arriver sur place.`);
        } else this.terminerAppel(appel);
      } else {
        this.ligne(appel, 'SYSTEME', 'L\'appelant a raccroché avant la réponse : les secours sont arrivés entre-temps');
        this.terminerAppel(appel);
        appel.patienceA = null;
        if (dossier.statut === STATUT_DOSSIER.ATTENTE_RM) dossier.statut = STATUT_DOSSIER.ACTIF;
      }
      this.journal(dossier, `Rappel de relance : l'appelant raccroche, ${v.nom} est arrivé sur place`);
    }
  }

  arriverSurPlace(v, dossier, apresPorte = false) {
    const now = this.now();
    const m = v.mission;
    if (!apresPorte) {
      v.statut = STATUT_VEHICULE.SUR_PLACE;
      v.depuisA = now;
      v.position = { ...m.arrivee };
      const engagement = this.engagement(dossier, v.id);
      if (engagement) engagement.surPlaceA = now;
      this.journal(dossier, `${v.nom} sur place`);
    }
    if (!dossier) return;
    if (!apresPorte) this.radio(v, `${v.nom}, sur les lieux.`, dossier);
    if (!dossier.novi && !apresPorte && (this.controleAcces(v, dossier) || this.tirerPorteFermee(v, dossier) || this.tirerAcces(v, dossier) || this.tirerAbsent(v, dossier))) return;
    if (!dossier.secoursA) dossier.secoursA = now;
    this.secoursArrivesPendantRelance(dossier, v);
    this.arriveeCrise(dossier);
    const smur = BILANTEURS.includes(v.type);
    this.notifier(smur ? 'smur' : 'arrivee', `${v.nom} sur place — dossier ${dossier.numero}`, { dossierId: dossier.id });
    this.demandesPartenaires(v, dossier);
    if (dossier.novi) {
      this.reconnaissanceNovi(v, dossier);
      return;
    }
    const tirer = ([min, max]) => now + min + this.random() * (max - min);
    // Victime grave sans équipe médicale : bilan flash avec demande de SMUR.
    const etat = this.etatPatient(dossier);
    const vid = this.victimeDe(v);
    const victime = vid && dossier.victimes ? dossier.victimes.find((x) => x.id === vid) : null;
    const besoin = this.besoinMedical(dossier, vid, etat);
    const medicalEngage = this.equipe(dossier, vid).some((x) => TYPES_MOYENS[x.type].medicalise);
    this.demanderRenforts(v, dossier);
    // Besoin d'un infirmier seulement : la VLSM sur place n'appelle personne.
    const suffit = besoin === 'infirmier' && v.type === 'VLSM';
    if (!TYPES_MOYENS[v.type].medicalise && !medicalEngage && !this.bilansVictime(dossier, vid).some((b) => b.type === 'flash')
      && !this.vlsmPrendLaMain(v, dossier) && besoin && !suffit) {
      m.flashA = tirer(BILAN_FLASH_MS);
    }
    m.bilanA = tirer(BILAN_COMPLET_MS);
    // Le VSAV ou l'ASSU arrive le premier et ne voit rien de grave : le SMUR en route est-il utile ?
    if (!TYPES_MOYENS[v.type].medicalise && v.type !== 'VLSM' && !besoin && !dossier.smurInutile
      && this.equipe(dossier, vid).some((x) => TYPES_MOYENS[x.type].medicalise && [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(x.statut))) {
      m.smurInutileA = tirer([60000, 110000]);
    }
    this.tirerRelevage(v, dossier);
  }

  // ---- Imprévus sur place -------------------------------------------------------

  /** Personnels sur place pour porter le patient (moyens arrivés, VTU des pompiers). */
  personnelsSurPlace(dossier) {
    let n = 0;
    for (const x of this.moyensDuDossier(dossier.id)) {
      if ([STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(x.statut) && !(x.mission && (x.mission.porte || x.mission.absent))) n += PERSONNELS[x.type] || 0;
    }
    const sp = dossier.prevenus && dossier.prevenus.SP;
    if (sp && sp.repondu && this.now() >= sp.reponseA + VTU_TRAJET_MS * this.echelleTrajets) n += PERSONNELS_VTU;
    return n;
  }

  /**
   * Relevage ou brancardage difficile (patient lourd, étage sans ascenseur,
   * patient coincé) : l'équipe demande des personnels en plus. Le transport
   * ne part qu'une fois le compte atteint (ASSU 2, VSAV 3, VLSM 1, VLM 3,
   * VTU des pompiers 2).
   */
  tirerRelevage(v, dossier) {
    if (dossier.relevageTire || dossier.novi || moyens.FAMILLES.AERO.includes(v.type)) return false;
    dossier.relevageTire = true;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const vSc = s && scenarios.trouverVariante(s, dossier.varianteId);
    if (!s || !vSc || s.ligne) return false;
    const force = vSc.relevage;
    if (!force && (!this.aleas || !['domicile', 'appartement'].includes(s.lieuType) || this.random() >= 0.05)) return false;
    const present = this.personnelsSurPlace(dossier);
    const manque = (typeof force === 'number' ? force : 2 + Math.floor(this.random() * 3));
    const raison = typeof force === 'string' ? force : this.choisir([
      'patient de plus de 150 kilos, on n\'arrivera pas à le descendre',
      'quatrième étage sans ascenseur, escalier très étroit',
      'patient coincé au sol entre la baignoire et le mur',
      'maison de plain-pied mais accès par un jardin en pente, impossible avec le brancard à deux',
    ]);
    dossier.relevage = { requis: present + manque, a: this.now(), par: v.nom, raison, ok: false };
    const texte = `${v.nom} : ${raison}. On est ${present} ; il nous faut ${manque} personnel${manque > 1 ? 's' : ''} de plus pour le brancardage`;
    this.journal(dossier, `${texte} (relevage)`);
    this.radio(v, `${texte}. Vous nous envoyez un renfort ?`, dossier, { urgent: true });
    dossier.demandesPart = dossier.demandesPart || [];
    if (!(dossier.prevenus && dossier.prevenus.SP)) {
      dossier.demandesPart.push({
        id: `DP${dossier.demandesPart.length + 1}`, service: 'SP', a: this.now(), vehicule: v.nom,
        fdo: this.zonePolice(dossier) ? 'POLICE' : 'GENDARMERIE', motif: `relevage, brancardage : ${manque} personnel${manque > 1 ? 's' : ''} de plus (VTU)`, ignoree: false,
      });
    }
    return true;
  }

  /** Le renfort est-il au complet ? L'équipe peut alors brancarder le patient. */
  suivreRelevage(dossier) {
    const r = dossier.relevage;
    if (r.ok || dossier.statut === STATUT_DOSSIER.TERMINE) return false;
    if (this.personnelsSurPlace(dossier) < r.requis) return false;
    r.ok = true;
    r.okA = this.now();
    const v = this.moyensDuDossier(dossier.id).find((x) => x.nom === r.par) || this.moyensDuDossier(dossier.id)[0];
    this.journal(dossier, `Relevage : renfort au complet après ${this.minutes(this.now() - r.a)}, brancardage du patient`);
    if (v) this.radio(v, `${v.nom} : le renfort est là, on brancarde le patient.`, dossier);
    return true;
  }

  /**
   * Accès bloqué à l'arrivée : chien menaçant, portail fermé, digicode.
   * Le requérant recontacté règle le problème ; sinon pompiers (portail),
   * forces de l'ordre (chien), ou un voisin au bout d'un long moment.
   */
  tirerAcces(v, dossier) {
    if (!this.aleas || v.mission.accesTire || moyens.FAMILLES.AERO.includes(v.type)) return false;
    v.mission.accesTire = true;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    if (!s || s.ligne || !['domicile', 'appartement'].includes(s.lieuType)) return false;
    if (this.moyensDuDossier(dossier.id).some((x) => x !== v && [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(x.statut))) return false;
    if (this.random() >= 0.04) return false;
    const motif = s.lieuType === 'appartement' ? this.choisir(['digicode', 'chien']) : this.choisir(['chien', 'portail']);
    this.bloquerAcces(v, dossier, motif);
    return true;
  }

  /** Prison, centre de rétention : contrôle d'accès au portail avant de voir le patient. */
  controleAcces(v, dossier) {
    const s = scenarios.trouverScenario(dossier.scenarioId);
    if (!s || s.ligne !== 'PRISON' || v.mission.controleFait) return false;
    v.mission.controleFait = true;
    const now = this.now();
    v.mission.porte = { a: now, ouvertureA: now + (this.aleas ? 3 + this.random() * 4 : 5) * 60000, ouverte: false, motif: 'prison', par: 'controle' };
    this.journal(dossier, `${v.nom} : contrôle d'accès au portail de l'établissement`);
    this.radio(v, `${v.nom} : on est au portail, contrôle des identités et du matériel, on attend qu'on nous conduise à l'unité sanitaire.`, dossier);
    return true;
  }

  bloquerAcces(v, dossier, motif) {
    v.mission.porte = { a: this.now(), ouvertureA: null, ouverte: false, motif };
    const textes = {
      chien: `${v.nom} : un gros chien menaçant dans le jardin, on ne peut pas entrer ! Faites-le attacher par le requérant, ou il nous faut les forces de l'ordre.`,
      portail: `${v.nom} : portail fermé, personne ne répond à l'interphone. Vous pouvez recontacter le requérant pour qu'il vienne ouvrir ?`,
      digicode: `${v.nom} : porte de l'immeuble fermée, on n'a pas le code. Vous pouvez rappeler le requérant pour le digicode ?`,
    };
    this.journal(dossier, `${v.nom} : accès bloqué (${{ chien: 'chien menaçant', portail: 'portail fermé', digicode: 'digicode inconnu' }[motif]})`);
    this.radio(v, textes[motif], dossier, { urgent: true });
  }

  /**
   * Personne sur place : le patient est parti (à pied, raccompagné, chez
   * lui). Le requérant recontacté dit où il est ; sinon l'équipe finit par
   * le trouver, ou le régulateur lève l'intervention.
   */
  tirerAbsent(v, dossier) {
    if (!this.aleas || v.mission.absentTire || moyens.FAMILLES.AERO.includes(v.type)) return false;
    v.mission.absentTire = true;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const vSc = s && scenarios.trouverVariante(s, dossier.varianteId);
    if (!s || !vSc || s.ligne || s.ecall || s.soignant || vSc.attendu.priorite === 'P0') return false;
    if (this.moyensDuDossier(dossier.id).some((x) => x !== v && [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(x.statut))) return false;
    const profil = scenarios.profilVictime(s, vSc, this.etatPatient(dossier));
    if (profil.conscience === 'aucune' || profil.decede || this.enArret(dossier)) return false;
    const dehors = ['rue', 'public', 'route'].includes(s.lieuType);
    const alcool = /alcool|ivre|bu\b|verres/i.test(scenarios.reponse(s.id, vSc.id, 'alcool', null) || '');
    if (this.random() >= (dehors ? (alcool ? 0.15 : 0.06) : 0.01)) return false;
    v.mission.absent = { a: this.now(), retrouveA: null };
    this.journal(dossier, `${v.nom} : personne sur place, patient introuvable`);
    this.radio(v, `${v.nom} : on est sur les lieux, il n'y a personne ! Ni le patient ni le requérant. Vous pouvez recontacter l'appelant ?`, dossier, { urgent: true });
    return true;
  }

  chercherPatient(v, dossier) {
    const a = v.mission.absent;
    const now = this.now();
    if (!a.retrouveA) {
      if (now < a.a + 12 * 60000 * this.echelleTrajets) return false;
      a.retrouveA = now + 30000;
      this.radio(v, `${v.nom} : on a fait le tour du secteur, on vient de le retrouver assis un peu plus loin. On le prend en charge.`, dossier);
      if (dossier) this.journal(dossier, `${v.nom} : patient retrouvé sans précisions, après ${this.minutes(now - a.a)} de recherche`);
      return true;
    }
    if (now < a.retrouveA) return false;
    v.mission.absent = null;
    if (dossier) {
      this.journal(dossier, `${v.nom} : patient retrouvé, prise en charge`);
      if (!dossier.secoursA) dossier.secoursA = now;
    }
    this.arriverSurPlace(v, dossier, true);
    return true;
  }

  /** Recontacté, le requérant débloque la situation (chien, portail, digicode, patient parti). */
  contreAppelImprevu(appel, dossier) {
    for (const v of this.moyensDuDossier(dossier.id)) {
      const m = v.mission;
      if (!m || v.statut !== STATUT_VEHICULE.SUR_PLACE) continue;
      if (m.absent && !m.absent.retrouveA) {
        const t = this.choisir([
          'Ah, il est parti à pied, il ne voulait plus attendre ! Vers la place, il a un blouson foncé, il ne doit pas être loin.',
          'Oui, on l\'a raccompagné chez lui, c\'est deux rues plus loin, au numéro 12. Désolé, on aurait dû vous rappeler !',
          'Il est allé s\'asseoir au café d\'en face, il avait froid. Je vais faire signe à l\'ambulance !',
        ]);
        m.absent.retrouveA = this.now() + (2 + this.random() * 2) * 60000;
        this.radio(v, `CRRA 34 pour ${v.nom} : précisions du requérant — « ${t} »`, dossier, { sens: 'emis' });
        this.journal(dossier, `Précisions sur le patient parti transmises à ${v.nom}`);
        return t;
      }
      const p = m.porte;
      if (p && !p.ouverte && !p.ouvertureA && ['chien', 'portail', 'digicode'].includes(p.motif)) {
        const t = {
          chien: 'Oh pardon ! Le chien ! Je l\'enferme dans le garage tout de suite, ils peuvent entrer.',
          portail: 'Ah, ils sont là ? J\'arrive, je descends leur ouvrir le portail !',
          digicode: `Le code, c'est ${Math.floor(1000 + this.random() * 9000)} B, et c'est au deuxième. Désolé !`,
        }[p.motif];
        p.ouvertureA = this.now() + 60000;
        p.par = 'appelant';
        this.radio(v, `CRRA 34 pour ${v.nom} : le requérant s'en occupe — « ${t} »`, dossier, { sens: 'emis' });
        this.journal(dossier, `Accès débloqué par le requérant (${p.motif})`);
        return t;
      }
    }
    return null;
  }

  /** Le VSAV ne voit rien de grave et demande si le SMUR en route est maintenu. */
  smurInutile(v, dossier) {
    if (!dossier || dossier.smurInutile) return false;
    const smur = this.equipe(dossier, this.victimeDe(v)).find((x) => TYPES_MOYENS[x.type].medicalise
      && [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(x.statut));
    if (!smur) return false;
    dossier.smurInutile = { a: this.now(), par: v.nom, smur: smur.nom };
    const texte = `${v.nom} : patient conscient, constantes dans les normes, rien d'inquiétant pour nous. Le ${smur.nom} est toujours nécessaire ? On peut s'en passer`;
    this.journal(dossier, texte);
    this.radio(v, `${texte}, à vous de voir.`, dossier, { urgent: true });
    this.notifier('demande', `${v.nom} : le SMUR (${smur.nom}) est-il maintenu ? — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
    return true;
  }

  /** L'état du patient a-t-il évolué depuis le début (aggravation, arrêt, massage, reprise…) ? */
  etatAChange(dossier) {
    const etat = this.etatPatient(dossier);
    if (!etat) return false;
    const c = scenarios.clinique(dossier.scenarioId, dossier.varianteId);
    return etat !== ((c && c.initial) || null);
  }

  /**
   * Équipe dont la victime a besoin en plus des secouristes : 'smur',
   * 'infirmier' (une VLSM suffit) ou null (le VSAV suffit, patient stable).
   * P0, arrêt cardiaque ou aggravation : SMUR. Sinon, pour un patient grave,
   * le niveau découle du bilan (constantes, signes de détresse), une fois
   * pour le dossier.
   */
  besoinMedical(dossier, vid = null, etat = this.etatPatient(dossier)) {
    const victime = vid && dossier.victimes ? dossier.victimes.find((x) => x.id === vid) : null;
    if (victime && !victime.principale) return victime.grave ? 'smur' : null;
    if (!scenarios.estGrave(dossier.scenarioId, dossier.varianteId, etat)) return null;
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    const aggrave = this.etatAChange(dossier);
    // Infarctus avec sus-décalage ST : toujours un SMUR (thrombolyse, coronarographie).
    const stPlus = v && (v.filiere === 'CATHE' || /^st_/.test(v.ecg || '') || (/sus-décalage/i.test(v.bilan || '') && !/sans sus-décalage/i.test(v.bilan || '')));
    if (!v || v.attendu.priorite === 'P0' || this.enArret(dossier) || aggrave || dossier.novi || stPlus) return 'smur';
    if (!dossier.besoin) {
      // Selon le bilan lui-même : détresse vitale → SMUR, signe de gravité
      // modéré → infirmier (analgésie, surveillance scopée), rien → le
      // VSAV suffit. Pas de tirage au sort : la demande se justifie.
      const { niveau } = gravite({
        texte: scenarios.bilan(dossier.scenarioId, dossier.varianteId, etat, 'complet'),
        motif: v.attendu.motif,
        graine: `${dossier.id}|${etat || ''}`,
        reponse: (q) => scenarios.reponse(dossier.scenarioId, dossier.varianteId, q, etat),
        ecg: v.ecg || null,
      });
      dossier.besoin = niveau === 'vital' ? 'smur' : niveau === 'modere' ? 'infirmier' : 'aucun';
    }
    return dossier.besoin === 'aucun' ? null : dossier.besoin;
  }

  /**
   * Un VSAV ou une ASSU laisse la demande de SMUR à la VLSM (infirmier)
   * engagée sur le même dossier, même si elle n'est pas encore arrivée.
   */
  vlsmPrendLaMain(v, dossier) {
    if (v.type === 'VLSM') return false;
    return this.equipe(dossier, this.victimeDe(v)).some((x) => x.type === 'VLSM' && x !== v);
  }

  /** Premier moyen sur un afflux : bilan de reconnaissance (nombre de victimes). */
  reconnaissanceNovi(v, dossier) {
    const novi = dossier.novi;
    if (novi.reconnaissanceA) return;
    const now = this.now();
    novi.reconnaissanceA = now;
    const compte = (c) => novi.victimes.filter((x) => x.categorie === c).length;
    const n = novi.victimes.length;
    const { environ } = GameEngine;
    const ua = compte('UA');
    const ur = compte('UR');
    const imp = compte('IMP');
    const dcd = compte('DCD');
    novi.annonce = { total: environ(n), UA: ua, UR: ur, IMP: environ(imp), DCD: dcd };
    const texte = `Bilan de reconnaissance : ${novi.titre}. ${n > 8 ? `Environ ${environ(n)} d'impliqués` : `${n} impliqués`} : `
      + `${ua} urgence(s) absolue(s), ${ur} urgence(s) relative(s), ${environ(imp)} impliqué(s) indemne(s)${dcd ? `, ${dcd} décédé(s)` : ''}. `
      + `${novi.declareA ? 'Plan NOVI déclenché : ' : 'Demande de déclenchement du plan NOVI, '}renforts SMUR et moyens de transport nécessaires. `
      + 'Bilans individuels à suivre, des plus graves aux moins graves.';
    dossier.bilans.push({
      id: `B${++this.state.seq.bilan}`, a: now, vehiculeId: v.id, vehicule: v.nom, type: 'novi', texte, niveau: null, demande: 'Renforts', traite: false,
    });
    // Ordre des bilans individuels : du plus grave au moins grave.
    const rang = { UA: 0, UR: 1, IMP: 2, DCD: 3 };
    novi.ordre = [...novi.victimes].sort((a, b) => rang[a.categorie] - rang[b.categorie]).map((x) => x.id);
    novi.prochainBilanA = now + NOVI_BILAN_MS[0] + this.random() * (NOVI_BILAN_MS[1] - NOVI_BILAN_MS[0]);
    this.journal(dossier, `${v.nom} : bilan de reconnaissance, ${n > 8 ? `environ ${environ(n)}` : n} impliqués (${ua} UA, ${ur} UR)`);
    this.notifier('novi', `${v.nom} : ${ua} UA, ${ur} UR, ${environ(imp)} impliqués — dossier ${dossier.numero}`, { dossierId: dossier.id });
    this.emit('change', { type: 'BILAN', dossierId: dossier.id });
  }

  /** Bilans individuels des victimes d'un afflux, un par un, les plus graves d'abord. */
  bilansVictimesNovi(dossier) {
    const novi = dossier.novi;
    if (!novi.prochainBilanA || this.now() < novi.prochainBilanA) return false;
    const id = (novi.ordre || []).find((i) => !novi.victimes.find((x) => x.id === i).connueA);
    const x = id && novi.victimes.find((y) => y.id === id);
    if (!x) {
      novi.prochainBilanA = null;
      return false;
    }
    x.connueA = this.now();
    this.journal(dossier, `Bilan ${x.id} : ${x.desc}`);
    // Les impliqués indemnes sont vus plus vite que les blessés.
    const [min, max] = x.categorie === 'IMP' ? NOVI_BILAN_IMP_MS : NOVI_BILAN_MS;
    novi.prochainBilanA = this.now() + min + this.random() * (max - min);
    return true;
  }

  /** Laisse sur place, d'un coup, tous les impliqués déjà triés « impliqué ». */
  laisserImpliques(operateurId, dossierId) {
    const dossier = this.trouverDossier(dossierId);
    const novi = dossier && dossier.novi;
    if (!novi) return;
    const liste = novi.victimes.filter((x) => x.statut === 'sur_place' && x.connueA && x.tri === 'IMP');
    if (!liste.length) {
      this.message(operateurId, 'Aucune victime triée « impliqué » à laisser sur place.');
      return;
    }
    const now = this.now();
    for (const x of liste) Object.assign(x, { statut: 'laisse', a: now });
    this.journal(dossier, `${liste.length} impliqué(s) laissé(s) sur place (${liste.map((x) => x.id).join(', ')})`);
    const ua = liste.filter((x) => x.categorie === 'UA');
    if (ua.length) this.journal(dossier, `⚠ ${ua.map((x) => x.id).join(', ')} : urgence(s) absolue(s) laissée(s) sur place`);
    this.finirNoviSiTermine(dossier);
    this.changed();
  }

  emettreBilan(v, dossier, type) {
    if (!dossier) return;
    const etat = this.etatPatient(dossier);
    const flash = type === 'flash';
    const vid = this.victimeDe(v);
    const victime = vid && dossier.victimes ? dossier.victimes.find((x) => x.id === vid) : null;
    const besoin = this.besoinMedical(dossier, vid, etat);
    let texte = flash ? this.texteBilanFlash(dossier, etat) : this.texteBilanComplet(v, dossier, etat, besoin);
    // Un infirmier suffit : la demande de renfort vise une VLSM, pas un SMUR.
    const infirmier = flash && besoin === 'infirmier';
    if (infirmier) texte = demandeInfirmier(texte);
    if (victime && !victime.principale) {
      // Autre victime : son propre bilan (décrit dans la variante).
      const def = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId).victimes[Number(vid.slice(1)) - 1];
      texte = flash ? (def.flash || def.bilan) : composerBilan({
        texte: def.bilan, niveau: niveauBilan(v.type), grave: !!def.grave, type: v.type,
        motif: def.motif || '', hypothese: def.label, reponse: () => '', graine: `${dossier.id}|${vid}`,
      });
    }
    if (victime) texte = `[${cap(this.libelleVictime(dossier, vid))}] ${texte}`;
    const bilan = {
      id: `B${++this.state.seq.bilan}`,
      a: this.now(),
      vehiculeId: v.id,
      vehicule: v.nom,
      victimeId: vid,
      type,
      texte,
      niveau: flash ? null : niveauBilan(v.type),
      demande: flash ? (infirmier ? 'Renfort infirmier (VLSM)' : 'Renfort SMUR') : 'Orientation',
      traite: false,
    };
    // Douleur thoracique, malaise, palpitations sans SMUR : l'équipe
    // télétransmet un ECG que le médecin régulateur doit lire.
    const trace = (!victime || victime.principale) ? this.traceEcg(v, dossier, etat) : null;
    // VLSM et SMUR : un ECG est toujours joint au bilan complet (hors arrêt cardiaque).
    const equipeEcg = !flash && (v.type === 'VLSM' || TYPES_MOYENS[v.type].medicalise)
      && !/arrêt cardio-respiratoire|pas de pouls carotidien/i.test(texte)
      && !dossier.bilans.some((b) => b.vehiculeId === v.id && b.ecg);
    if (!trace && equipeEcg) {
      const variante = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
      const def = victime && !victime.principale && variante && variante.victimes ? variante.victimes[Number(vid.slice(1)) - 1] : null;
      const t = def ? ecgDeduit(def.bilan) : (variante && variante.ecg) || ecgDeduit(scenarios.bilan(dossier.scenarioId, dossier.varianteId, etat, 'complet'));
      if (TYPES_MOYENS[v.type].medicalise) {
        // Le médecin du SMUR a lu son tracé : le régulateur le consulte.
        const lecture = /^st_/.test(t) ? 'st' : t === 'normal' ? 'normal' : 'rythme';
        bilan.ecg = { trace: t, lecture, luPar: `${v.nom} (médecin SMUR)`, juste: true, parSmur: true };
      } else {
        bilan.ecg = { trace: t, lecture: null, luPar: null };
      }
    }
    if (trace) {
      bilan.ecg = { trace, lecture: null, luPar: null };
      // Les secouristes ne posent pas le diagnostic : c'est au régulateur de lire.
      bilan.texte = bilan.texte.replace(/,? ?(avec (un )?)?sus-décalage (du segment )?ST[^.,]*/gi, '').replace(/ +\./g, '.');
      bilan.texte += ' ECG 12 dérivations réalisé et télétransmis au CRRA : à interpréter par le médecin régulateur.';
      dossier.ecgTransmis = true;
    }
    if (v.mission && v.mission.parTelephone && !v.mission.bilanDicte) {
      v.mission.bilanDicte = true;
      bilan.telephone = true;
      const appel = this.state.appels.find((a) => a.dossierId === dossier.id && a.statut === STATUT_APPEL.PRISE_EN_CHARGE);
      // L'ARM prend le bilan au téléphone : il n'apparaît dans les bilans
      // (avec ses boutons d'orientation) qu'une fois transmis au médecin.
      if (appel && !this.estMR(appel.operateurId)) {
        bilan.masque = true;
        this.dicterBilan(appel, dossier, v, bilan);
      }
    }
    dossier.bilans.push(bilan);
    // Bilan télétransmis : ses données remplissent directement la fiche BILAN du patient.
    if (!bilan.telephone) this.remplirFicheTeletransmise(dossier, v, bilan);
    // Orientation plausible du patient, affichée dans sa DÉCISION MÉDICALE.
    if (!dossier.novi) {
      dossier.plausibles = dossier.plausibles || {};
      dossier.plausibles[vid || 'V1'] = this.orientationPlausible(dossier, vid);
    }
    this.journal(dossier, `Bilan ${flash ? 'flash' : 'complet'} de ${v.nom}${bilan.telephone ? ' (dicté au téléphone)' : ''}`);
    if (!flash && (!victime || victime.principale)) this.constaterDeces(v, dossier, etat, bilan);
    if (!bilan.masque) this.notifier(flash ? 'bilan_flash' : 'bilan', flash
      ? `${v.nom} : bilan flash, demande de renfort ${infirmier ? 'infirmier (VLSM)' : 'SMUR'} — dossier ${dossier.numero}`
      : `${v.nom} : bilan ${bilan.niveau === 'medical' ? 'médical' : bilan.niveau === 'infirmier' ? 'infirmier' : 'secouriste'} — dossier ${dossier.numero}`, { dossierId: dossier.id });
    this.emit('change', { type: 'BILAN', dossierId: dossier.id, bilanId: bilan.id });
  }

  /**
   * Tracé ECG télétransmis par un VSAV, une ASSU ou un VLSM (pas de SMUR
   * engagé) pour un motif cardiaque : 'normal', 'st_ant', 'st_inf', 'bav',
   * 'fa' ou 'tv' ; null si pas d'ECG.
   */
  traceEcg(v, dossier, etat) {
    if (dossier.ecgTransmis || !['VSAV', 'ASSU', 'VLSM'].includes(v.type)) return null;
    const smur = this.equipe(dossier, this.victimeDe(v)).some((x) => TYPES_MOYENS[x.type].medicalise);
    if (smur) return null;
    const variante = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    if (!variante) return null;
    if (variante.ecg) return variante.ecg;
    if (!/^CARD0[1-4]/.test(String(variante.attendu.motif))) return null;
    return GameEngine.ecgDuBilan(scenarios.bilan(dossier.scenarioId, dossier.varianteId, etat, 'complet'));
  }

  /** Tracé ECG déduit du bilan médical d'une variante. */
  static ecgDuBilan(texte) {
    const b = String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/sus-decalage|st\+|sca st|stemi/.test(b) && !/sans sus-decalage|pas de sus/.test(b)) {
      return /inferieur|inferieure/.test(b) ? 'st_inf' : 'st_ant';
    }
    if (/tachycardie ventriculaire|\btv\b/.test(b)) return 'tv';
    if (/\bbav\b|bloc auriculo/.test(b)) return 'bav';
    if (/fibrillation|acfa|\bfa\b/.test(b)) return 'fa';
    return 'normal';
  }

  /**
   * Le médecin régulateur lit l'ECG télétransmis : 'normal', 'st' (sus-
   * décalage : alerte cathétérisme) ou 'rythme' (trouble du rythme ou de la
   * conduction).
   */
  lireEcg(operateurId, dossierId, bilanId, lecture) {
    const dossier = this.trouverDossier(dossierId);
    const bilan = dossier && dossier.bilans.find((b) => b.id === bilanId);
    if (!bilan || !bilan.ecg || bilan.ecg.lecture || !['normal', 'st', 'rythme'].includes(lecture)) return;
    // Sans médecin régulateur connecté (ARM seul), l'ARM le lit lui-même.
    if (!this.estMR(operateurId) && this.mrPresent()) {
      this.message(operateurId, 'Seul le médecin régulateur interprète l\'ECG : transférez-lui le bilan.');
      return;
    }
    const t = bilan.ecg.trace;
    const vrai = /^st_/.test(t) ? 'st' : t === 'normal' ? 'normal' : 'rythme';
    const LIB = {
      normal: 'ECG sans anomalie aiguë', st: 'sus-décalage du segment ST', rythme: 'trouble du rythme ou de la conduction',
    };
    const DETAIL = {
      normal: 'rythme sinusal, pas de trouble de la repolarisation', st_ant: 'sus-décalage ST en antérieur (V1-V4)',
      st_inf: 'sus-décalage ST en inférieur (DII, DIII, aVF)', bav: 'bloc auriculo-ventriculaire complet',
      fa: 'fibrillation atriale rapide', tv: 'tachycardie ventriculaire',
    };
    Object.assign(bilan.ecg, { lecture, luPar: this.nomOperateur(operateurId), juste: lecture === vrai });
    this.journal(dossier, `ECG télétransmis lu par ${this.nomOperateur(operateurId)} : ${LIB[lecture]}`);
    if (lecture !== vrai) {
      this.journal(dossier, `⚠ ECG mal interprété : le tracé montrait ${DETAIL[t]}`);
    } else if (vrai === 'st') {
      dossier.alerteCathe = true;
      this.journal(dossier, 'Alerte cathétérisme : SCA ST+ — appeler le cardiologue de garde pour une admission directe en salle de cathétérisme, sans passer par les urgences');
      this.notifier('demande', `ECG : sus-décalage ST — alerte cathétérisme, dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
    }
    this.changed();
  }

  /** Bilan complet, plus ou moins détaillé selon l'équipe qui le passe. */
  /** Bilan flash structuré (motif, conscience, ventilation, circulation, gestes, demande). */
  texteBilanFlash(dossier, etat) {
    const { scenarioId, varianteId } = dossier;
    const variante = scenarios.trouverVariante(scenarios.trouverScenario(scenarioId), varianteId);
    return composerFlash({
      flash: scenarios.bilan(scenarioId, varianteId, etat, 'flash'),
      complet: scenarios.bilan(scenarioId, varianteId, etat, 'complet'),
      motif: variante ? variante.attendu.motif : '',
      reponse: (q) => scenarios.reponse(scenarioId, varianteId, q, etat),
      graine: `${dossier.id}|${etat || ''}`,
      ecg: variante && variante.ecg ? variante.ecg : null,
      titre: variante ? variante.titre : '',
    });
  }

  texteBilanComplet(v, dossier, etat, besoin = this.besoinMedical(dossier, this.victimeDe(v), etat)) {
    const { scenarioId, varianteId } = dossier;
    const variante = scenarios.trouverVariante(scenarios.trouverScenario(scenarioId), varianteId);
    return composerBilan({
      texte: scenarios.bilan(scenarioId, varianteId, etat, 'complet'),
      niveau: niveauBilan(v.type),
      type: v.type,
      grave: !!besoin,
      sansSmur: besoin !== 'smur',
      motif: variante ? variante.attendu.motif : '',
      hypothese: variante ? variante.titre : 'non précisée',
      reponse: (q) => scenarios.reponse(scenarioId, varianteId, q, etat),
      // Constantes complétées de la même façon d'un bilan à l'autre.
      graine: `${dossier.id}|${etat || ''}`,
      ecg: variante && variante.ecg ? variante.ecg : null,
    });
  }

  /**
   * Bilan pris en compte. Pour un bilan flash, c'est le refus du renfort
   * SMUR : les secouristes poursuivent et passeront leur bilan complet.
   */
  acquitterBilan(operateurId, dossierId, bilanId) {
    const dossier = this.trouverDossier(dossierId);
    const b = dossier && dossier.bilans.find((x) => x.id === bilanId);
    if (!b || b.traite) return;
    if (b.type === 'flash' && !this.peutDecider(operateurId)) return;
    b.traite = true;
    if (b.type === 'flash') {
      const quoi = /infirmier/.test(b.demande || '') ? 'infirmier' : 'SMUR';
      b.suite = `Pas de renfort ${quoi}`;
      this.journal(dossier, `Renfort ${quoi} non engagé (${this.nomOperateur(operateurId)}) : ${b.vehicule} poursuit son bilan`);
    }
    this.changed();
  }

  /** Bilan dicté au téléphone : transmis au médecin (transfert, fin d'appel). */
  devoilerBilans(dossier) {
    if (!dossier) return;
    for (const b of dossier.bilans.filter((x) => x.masque)) {
      b.masque = false;
      this.notifier('bilan', `${b.vehicule} : bilan transmis par téléphone — dossier ${dossier.numero}`, { dossierId: dossier.id });
    }
  }

  /**
   * Le CTA met en relation avec le chef d'agrès, qui dicte son bilan
   * rubrique par rubrique (l'ARM le reporte dans la fiche BILAN).
   */
  dicterBilan(appel, dossier, v, bilan) {
    const lignes = String(bilan.texte).split('\n').map((l) => l.trim()).filter((l) => l && !/^BILAN [A-ZÉ ()]+$/.test(l));
    // L'opérateur du CTA se présente d'abord, puis passe le chef d'agrès.
    const debut = DELAI_REPONSE_MS + 1500;
    this.schedule(() => {
      if (appel.statut === STATUT_APPEL.TERMINE) return;
      const qui = v.type === 'ASSU' ? 'Ambulancier' : 'Chef d\'agrès';
      this.ligne(appel, 'SYSTEME', `Mise en relation avec ${v.type === 'ASSU' ? 'l\'ambulancier' : 'le chef d\'agrès'} du ${v.nom}`);
      appel.interlocuteur = `${qui} ${v.nom}`;
      this.ligne(appel, 'APPELANT', `${qui} du ${v.nom}, je vous passe mon bilan, vous êtes prêt ?`);
      this.changed();
    }, debut);
    lignes.forEach((texte, i) => {
      this.schedule(() => {
        if (appel.statut === STATUT_APPEL.TERMINE) return;
        appel.dialogue.push({ a: this.now(), qui: 'APPELANT', nom: appel.interlocuteur, texte, bilan: true });
        if (i === lignes.length - 1) {
          appel.dialogue.push({ a: this.now(), qui: 'APPELANT', nom: appel.interlocuteur, texte: 'Fin de bilan, on attend la décision du médecin régulateur.' });
          // Sans médecin régulateur connecté, l'ARM décide lui-même.
          if (!this.mrPresent()) this.devoilerBilans(dossier);
        }
        this.changed();
      }, debut + DELAI_DICTEE_MS * (i + 1));
    });
  }

  /** Fiche BILAN (constantes, plaintes…) saisie au CRRA pour une victime. */
  saisirFiche(operateurId, dossierId, victimeId, champs) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier || !champs || typeof champs !== 'object') return;
    const vid = /^V\d{1,2}$/.test(String(victimeId || '')) ? victimeId : 'V1';
    dossier.fiches = dossier.fiches || {};
    const fiche = dossier.fiches[vid] || {};
    if (fiche.terminee) return; // fiche terminée : « Corriger » d'abord
    let modifies = 0;
    for (const [k, val] of Object.entries(champs)) {
      if (!CHAMPS_FICHE.includes(k)) continue;
      const texte = String(val ?? '').slice(0, 600);
      if (fiche[k] !== texte) { fiche[k] = texte; modifies += 1; }
    }
    if (!modifies) return;
    fiche.par = this.nomOperateur(operateurId);
    fiche.a = this.now();
    dossier.fiches[vid] = fiche;
    this.journal(dossier, `Fiche bilan ${vid === 'V1' ? 'du patient' : `de la victime ${vid.slice(1)}`} complétée (${fiche.par})`);
    this.changed();
  }

  /** Fiche BILAN terminée (cases grisées) ou rouverte pour correction. */
  terminerFiche(operateurId, dossierId, victimeId, terminee) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier) return;
    const vid = /^V\d{1,2}$/.test(String(victimeId || '')) ? victimeId : 'V1';
    dossier.fiches = dossier.fiches || {};
    const fiche = dossier.fiches[vid] || {};
    if (!!fiche.terminee === terminee) return;
    fiche.terminee = terminee;
    if (terminee) { fiche.termineePar = this.nomOperateur(operateurId); fiche.termineeA = this.now(); }
    dossier.fiches[vid] = fiche;
    this.journal(dossier, `Fiche bilan du patient ${vid.slice(1)} ${terminee ? 'terminée' : 'rouverte pour correction'} (${this.nomOperateur(operateurId)})`);
    this.changed();
  }

  /** Bilan télétransmis : la fiche BILAN du patient est remplie avec ses données. */
  remplirFicheTeletransmise(dossier, v, bilan) {
    const vid = bilan.victimeId || (dossier.affectations && dossier.affectations[v.id]) || 'V1';
    dossier.fiches = dossier.fiches || {};
    const fiche = dossier.fiches[vid] || {};
    Object.assign(fiche, ficheDepuisBilan(bilan.texte, v.nom, v.type), {
      par: `${v.nom} (télétransmis)`, a: this.now(), terminee: true, teletransmis: true, bilanId: bilan.id,
    });
    dossier.fiches[vid] = fiche;
  }

  /**
   * Identité d'un patient du dossier : le patient 1 est la section
   * « patient » du dossier, les suivants sont rangés dans `patients`.
   */
  saisirPatient(dossierId, victimeId, champs) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier || !champs || typeof champs !== 'object') return;
    const vid = /^V\d{1,2}$/.test(String(victimeId || '')) ? victimeId : null;
    if (!vid) return;
    if (vid === 'V1') {
      const prefixes = Object.fromEntries(Object.entries(champs).map(([k, v]) => [`patient.${k}`, v]));
      this.majDossier(dossierId, prefixes);
      return;
    }
    dossier.patients = dossier.patients || {};
    const fiche = dossier.patients[vid] || { ageUnite: 'ans' };
    let modifies = 0;
    for (const [k, val] of Object.entries(champs)) {
      if (!CHAMPS_DOSSIER.has(`patient.${k}`)) continue;
      const texte = String(val ?? '').slice(0, 2000);
      if (fiche[k] !== texte) { fiche[k] = texte; modifies += 1; }
    }
    if (!modifies) return;
    dossier.patients[vid] = fiche;
    dossier.modifieA = this.now();
    this.changed();
  }

  /**
   * Rattache un moyen du dossier à l'un de ses patients (onglet « Patient N »).
   * Sur un dossier à plusieurs victimes simulées, le moyen part s'occuper de
   * cette victime tant qu'il n'est pas encore sur place auprès d'une autre.
   */
  affecterPatient(operateurId, dossierId, vehiculeId, victimeId) {
    const dossier = this.trouverDossier(dossierId);
    const v = this.state.vehicules.find((x) => x.id === vehiculeId);
    if (!dossier || !v || v.dossierId !== dossier.id || !/^V\d{1,2}$/.test(String(victimeId || ''))) return;
    if (dossier.victimes) {
      if (!dossier.victimes.some((x) => x.id === victimeId) || !v.mission) return;
      if (this.victimeDe(v) === victimeId) return;
      if (![STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(v.statut)) {
        this.journal(dossier, `${v.nom} déjà auprès de la victime ${this.victimeDe(v).slice(1)} : affectation refusée`);
        this.changed();
        return;
      }
      v.mission.victimeId = victimeId;
      const eng = this.engagement(dossier, v.id);
      if (eng) eng.victimeId = victimeId;
    } else {
      dossier.affectations = dossier.affectations || {};
      if ((dossier.affectations[v.id] || 'V1') === victimeId) return;
      dossier.affectations[v.id] = victimeId;
    }
    this.journal(dossier, `${v.nom} affecté au patient ${victimeId.slice(1)} (${this.nomOperateur(operateurId)})`);
    this.changed();
  }

  marquerBilansTraites(dossier, vehiculeId) {
    if (!dossier) return;
    dossier.bilans.filter((b) => b.vehiculeId === vehiculeId).forEach((b) => { b.traite = true; });
  }

  /** Le moyen quitte le dossier et rentre à sa base (il reste engageable). */
  rentrer(v) {
    const dossier = this.trouverDossier(v.dossierId);
    if (dossier) this.radio(v, `${v.nom}, disponible, on rentre ${v.base ? `sur ${v.base}` : 'à la base'}.`, dossier);
    const engagement = this.engagement(dossier, v.id);
    if (engagement) engagement.libereA = this.now();
    const depart = this.positionVehicule(v);
    const now = this.now();
    v.statut = STATUT_VEHICULE.RETOUR;
    v.dossierId = null;
    v.depuisA = now;
    v.position = depart;
    v.mission = {
      dossierId: null,
      depart,
      arrivee: { ...v.basePosition },
      departA: now,
      arriveeA: now + this.dureeTrajetMs(v, depart, v.basePosition),
      hopitalId: null,
      flashA: null,
      bilanA: null,
      finA: null,
    };
    this.demanderTrace(v);
    this.partirSurFile(v);
  }

  // ---- File d'attente d'une ASSU ----------------------------------------------

  /** Rang d'urgence d'un dossier (P0 = 0 ; sans priorité : en dernier). */
  rangPriorite(dossier) {
    const r = { P0: 0, P1: 1, P2: 2, P3: 3 }[dossier && dossier.regulation && dossier.regulation.priorite];
    return r === undefined ? 4 : r;
  }

  /**
   * Met un dossier dans la file d'une ASSU occupée : dès qu'elle finit, elle
   * part dessus. Une ASSU disponible est engagée tout de suite.
   */
  mettreEnFile(operateurId, vehiculeId, dossierId) {
    const v = this.trouverVehicule(vehiculeId);
    const appel = this.appelActif(operateurId);
    const dossier = this.trouverDossier(dossierId || (appel && appel.dossierId) || this.operateur(operateurId).dossierOuvertId);
    if (!v || v.type !== 'ASSU' || !dossier || dossier.statut === STATUT_DOSSIER.TERMINE) return;
    if (v.dossierId === dossier.id) return;
    if (!dossier.localisation) {
      this.message(operateurId, 'Mise en attente impossible : le lieu d\'intervention n\'est pas localisé.');
      return;
    }
    if (moyens.STATUTS_ENGAGEABLES.includes(v.statut)) {
      this.engagerMoyen(operateurId, v.id, dossier.id);
      return;
    }
    if (['indisponible', 'hors_garde'].includes(v.statut)) {
      this.message(operateurId, `${v.nom} n'est pas de garde ou est indisponible.`);
      return;
    }
    v.file = v.file || [];
    if (v.file.some((x) => x.dossierId === dossier.id)) return;
    v.file.push({ dossierId: dossier.id, a: this.now(), par: this.nomOperateur(operateurId) });
    this.journal(dossier, `Mis en attente de ${v.nom} (${v.file.length}${v.file.length > 1 ? 'e' : 'er'} dans sa file) : elle partira dès la fin de sa mission`);
    this.suivreFile(v);
    this.changed();
  }

  retirerDeFile(vehiculeId, dossierId) {
    const v = this.trouverVehicule(vehiculeId);
    if (!v || !v.file) return;
    const avant = v.file.length;
    v.file = v.file.filter((x) => x.dossierId !== dossierId);
    if (v.file.length !== avant) {
      this.journal(this.trouverDossier(dossierId), `Retiré de la file d'attente de ${v.nom}`);
      this.changed();
    }
  }

  /**
   * File d'une ASSU, du plus urgent au moins urgent (P0, P1…), puis du plus
   * ancien au plus récent. Les dossiers terminés en sortent.
   */
  fileTriee(v) {
    v.file = (v.file || []).filter((x) => {
      const d = this.trouverDossier(x.dossierId);
      return d && d.statut !== STATUT_DOSSIER.TERMINE && d.localisation;
    });
    return v.file.slice().sort((a, b) => this.rangPriorite(this.trouverDossier(a.dossierId)) - this.rangPriorite(this.trouverDossier(b.dossierId)) || a.a - b.a);
  }

  /** Fin de mission : l'ASSU part sur le dossier le plus urgent de sa file. */
  partirSurFile(v) {
    if (!v.file || !v.file.length || !moyens.STATUTS_ENGAGEABLES.includes(v.statut)) return false;
    const suivant = this.fileTriee(v)[0];
    if (!suivant) return false;
    v.file = v.file.filter((x) => x !== suivant);
    const dossier = this.trouverDossier(suivant.dossierId);
    this.engagerMoyen(null, v.id, dossier.id);
    if (v.dossierId !== dossier.id) return false;
    this.radio(v, `${v.nom}, fin de mission, on part directement sur ${dossier.circonstances.commune || 'l\'intervention suivante'} (dossier ${dossier.numero}).`, dossier);
    this.notifier('arrivee', `${v.nom} part sur le dossier ${dossier.numero} (file d'attente)`, { dossierId: dossier.id });
    return true;
  }

  /**
   * En route vers un appel, l'ASSU se détourne si un appel plus urgent (P0
   * ou P1) attend dans sa file ; le dossier quitté y retourne.
   */
  suivreFile(v) {
    if (moyens.STATUTS_ENGAGEABLES.includes(v.statut)) return this.partirSurFile(v);
    if (![STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(v.statut) || !v.dossierId) return false;
    const courant = this.trouverDossier(v.dossierId);
    const urgent = this.fileTriee(v)[0];
    if (!courant || !urgent) return false;
    const rang = this.rangPriorite(this.trouverDossier(urgent.dossierId));
    if (rang > 1 || rang >= this.rangPriorite(courant)) return false;
    const engagement = this.engagement(courant, v.id);
    const position = this.positionVehicule(v);
    if (engagement) engagement.libereA = this.now();
    this.marquerBilansTraites(courant, v.id);
    v.file = v.file.filter((x) => x !== urgent);
    // Le dossier quitté repasse dans la file, avec son ancienneté.
    v.file.unshift({ dossierId: courant.id, a: engagement ? engagement.engageA : this.now(), par: 'détournement' });
    Object.assign(v, { statut: STATUT_VEHICULE.RETOUR, dossierId: null, mission: null, position, depuisA: this.now() });
    const cible = this.trouverDossier(urgent.dossierId);
    this.journal(courant, `${v.nom} détourné vers un appel plus urgent (dossier ${cible.numero}, ${cible.regulation.priorite}) : remis en file d'attente`);
    this.engagerMoyen(null, v.id, cible.id);
    this.radio(v, `${v.nom} : bien reçu, on se détourne sur le dossier ${cible.numero}.`, cible);
    this.notifier('demande', `${v.nom} détourné vers le dossier ${cible.numero} (${cible.regulation.priorite}) — dossier ${courant.numero} remis en attente`, { dossierId: courant.id });
    return true;
  }

  /** Clôture automatique quand tous les moyens ont fini et que personne n'est en ligne. */
  terminerSiFini(dossier) {
    if (!dossier || dossier.statut !== STATUT_DOSSIER.ACTIF || dossier.moyens.length === 0) return false;
    if (this.moyensDuDossier(dossier.id).length) return false;
    if (dossier.novi && !dossier.novi.termineA) return false;
    if (dossier.effecteur && ['en_route', 'sur_place'].includes(dossier.effecteur.statut)) return false;
    const enLigne = this.state.appels.some((a) => a.dossierId === dossier.id
      && [STATUT_APPEL.PRISE_EN_CHARGE, STATUT_APPEL.EN_ATTENTE, STATUT_APPEL.ENTRANT].includes(a.statut));
    if (enLigne) return false;
    this.cloturerDossier(dossier.id, `Intervention terminée — ${dossier.orientation || 'fin de mission'}`);
    this.notifier('cloture', `Dossier ${dossier.numero} clôturé : intervention terminée`, { dossierId: dossier.id });
    return true;
  }

  // ---- Patient : évolution clinique -------------------------------------------

  etatPatient(dossier) {
    return (dossier && dossier.clinique && dossier.clinique.etat) || null;
  }

  /** Aggravation spontanée tant qu'aucun secours n'est sur place. */
  evolutionClinique(dossier) {
    if (dossier.statut === STATUT_DOSSIER.TERMINE || dossier.secoursA) return false;
    const { etat, depuisA } = dossier.clinique;
    const ecoule = (this.now() - depuisA) / 1000;
    if (!scenarios.regleTemporelle(dossier.scenarioId, dossier.varianteId, etat, ecoule)) return false;
    const regle = scenarios.regleTemporelle(dossier.scenarioId, dossier.varianteId, etat, ecoule, this.random());
    this.changerEtat(dossier, regle.vers, regle.annonce);
    return true;
  }

  /**
   * Change l'état du patient. S'il y a une annonce, l'appelant la dit s'il
   * est en ligne ; sinon il rappelle le 15.
   */
  changerEtat(dossier, vers, annonceRegle) {
    const cl = dossier.clinique;
    cl.etat = vers;
    cl.depuisA = this.now();
    cl.historique.push({ a: this.now(), etat: vers });
    const annonce = annonceRegle !== undefined && annonceRegle !== null
      ? annonceRegle
      : scenarios.etatClinique(dossier.scenarioId, dossier.varianteId, vers).annonce;
    if (!annonce) return;
    const appels = this.state.appels.filter((a) => a.dossierId === dossier.id);
    const enLigne = appels.find((a) => a.statut === STATUT_APPEL.PRISE_EN_CHARGE);
    if (enLigne) {
      // L'appelant coupe la conversation : il n'attend pas la question suivante.
      const grave = scenarios.estGrave(dossier.scenarioId, dossier.varianteId, vers);
      enLigne.coupure = (enLigne.coupure || 0) + 1;
      enLigne.dialogue.push({ a: this.now(), qui: 'APPELANT', texte: this.texte(enLigne, annonce), urgent: grave });
      this.journal(dossier, `Aggravation pendant l'appel : « ${this.texte(enLigne, annonce)} »`);
      this.changed(grave ? { type: 'INTERRUPTION', appelId: enLigne.id, dossierId: dossier.id } : null);
      return;
    }
    // Appelant en attente ou qui sonne déjà : il ne peut pas rappeler.
    if (appels.some((a) => [STATUT_APPEL.EN_ATTENTE, STATUT_APPEL.ENTRANT, STATUT_APPEL.REGULATION].includes(a.statut))) return;
    if (dossier.statut === STATUT_DOSSIER.TERMINE) return;
    const premier = this.trouverAppel(dossier.appelIds[0]);
    const rappel = this.nouvelAppel({
      telephone: dossier.appelant.rappel || (premier && premier.telephone) || this.numeroAleatoire(),
      type: TYPE_APPEL.RAPPEL,
      statut: STATUT_APPEL.ENTRANT,
      scenarioId: dossier.scenarioId,
      varianteId: dossier.varianteId,
    });
    rappel.dossierId = dossier.id;
    rappel.lieu = dossier.lieuReel;
    rappel.humeur = dossier.humeur;
    rappel.trait = dossier.trait || null;
    rappel.pitch = `C'est encore moi, je vous ai appelés tout à l'heure ! ${annonce}`;
    dossier.appelIds.push(rappel.id);
    this.journal(dossier, 'L\'appelant rappelle');
    this.changed({ type: 'APPEL_ENTRANT', appelId: rappel.id });
  }

  // ---- Localisation de l'appelant (article D98-8 du CPCE) -----------------------
  //
  // Lors d'un appel d'urgence, l'opérateur met sans délai à disposition du
  // centre, sans qu'on ait rien à demander :
  //  - l'adresse de l'abonné, issue de la liste d'abonnés (pas forcément le
  //    lieu de l'appel ; rien pour une carte prépayée) ;
  //  - pour un mobile, la localisation la plus précise que son réseau sait
  //    donner (antenne, à quelques centaines de mètres près) ;
  //  - et celle que fournit le téléphone s'il en est capable (AML : GPS ou
  //    Wi-Fi, 5 à 50 m). Pas d'AML avec un vieux téléphone ou sans données.
  // C'est la position du téléphone, pas forcément celle du patient.

  demarrerGeoloc(appel) {
    if (appel.geoloc || !appel.lieu || !Number.isFinite(appel.lieu.lat) || appel.type === TYPE_APPEL.CONTRE_APPEL) return;
    const s = scenarios.trouverScenario(appel.scenarioId);
    if (!s || s.ligne || s.origines) return; // lignes partenaires, établissements : pas de géolocalisation
    const v = scenarios.trouverVariante(s, appel.varianteId);
    const dossier = this.trouverDossier(appel.dossierId);
    if (dossier && dossier.geoloc) { appel.geoloc = dossier.geoloc; return; }
    const now = this.now();
    // Position du téléphone : sur le lieu, ou ailleurs si l'appelant n'est pas auprès du patient.
    const loin = this.appelantAilleurs(s, v);
    let position = appel.lieu;
    if (loin) {
      const proches = geo.COMMUNES.filter((c) => { const d = geo.distanceKm(c, appel.lieu); return d > 6 && d < 40; });
      const c = proches.length ? proches[Math.floor(this.random() * proches.length)] : null;
      position = c ? geo.decaler(c, `${appel.id}-tel`, 0.3) : geo.decaler(appel.lieu, `${appel.id}-tel`, 8);
    }
    // Réseau : la cellule qui capte le téléphone, plus petite en ville.
    const commune = geo.COMMUNES.slice().sort((a, b) => geo.distanceKm(a, position) - geo.distanceKm(b, position))[0];
    const ville = commune && commune.population > 20000;
    const rayonReseau = this.aleas ? Math.round((ville ? 150 + this.random() * 450 : 500 + this.random() * 1500) / 10) * 10 : (ville ? 300 : 800);
    const r = geo.decaler(position, `${appel.id}-reseau`, (rayonReseau * 0.5) / 1000);
    // Pas d'AML : vieux téléphone (variante), zone blanche (une fois sur deux), ou au hasard (rare).
    const sansAml = (v && v.aml === false)
      || (appel.ligneQualite === 'zone_blanche' && this.random() < 0.5)
      || (this.aleas && this.random() < 0.04);
    let aml = null;
    if (!sansAml) {
      const rayon = this.aleas ? 5 + Math.round(this.random() * 45) : 12;
      const p = geo.decaler(position, `${appel.id}-aml`, (rayon * 0.5) / 1000);
      aml = { lat: p.lat, lon: p.lon, rayon, source: rayon <= 15 ? 'GPS' : 'Wi-Fi', recuA: now + (this.aleas ? 6000 + this.random() * 14000 : 10000) };
    }
    appel.geoloc = {
      etat: 'attente', a: now, lat: r.lat, lon: r.lon, rayon: rayonReseau, source: 'réseau',
      recuA: now + (this.aleas ? 2000 + this.random() * 4000 : 3000),
      aml, sansAml: !aml, abonne: this.adresseAbonne(appel, s, v, loin, position),
      ...(loin ? { ailleurs: true } : {}),
    };
    if (dossier) dossier.geoloc = appel.geoloc;
  }

  /**
   * Adresse de l'abonné selon la liste d'abonnés : celle du lieu si
   * l'appelant appelle de chez lui, sinon son domicile ailleurs ; null pour
   * une carte prépayée ou un abonné non renseigné.
   */
  adresseAbonne(appel, s, v, loin, position) {
    const mode = v && v.abonne !== undefined ? v.abonne : null;
    if (mode === false || (mode === null && this.aleas && this.random() < 0.12)) return null;
    const chezLui = mode === 'lieu' || (mode === null && !loin && (s.lieuType || 'domicile') === 'domicile' && appel.lieu.adresse
      && !(this.aleas && !scenarios.appelantEstVictime(s, v) && this.random() < 0.3));
    if (chezLui) return { adresse: appel.lieu.adresse, commune: appel.lieu.commune, lat: appel.lieu.lat, lon: appel.lieu.lon };
    // Domicile de l'appelant : une vraie adresse près de l'endroit d'où il appelle.
    const communes = geo.COMMUNES.filter((c) => geo.ADRESSES[c.code] && geo.distanceKm(c, position) < 25);
    const c = communes.length ? communes[Math.floor(this.random() * communes.length)] : null;
    if (!c) return null;
    const liste = geo.ADRESSES[c.code].filter(([adresse]) => adresse !== appel.lieu.adresse);
    if (!liste.length) return null;
    const [adresse, lat, lon] = liste[Math.floor(this.random() * liste.length)];
    return { adresse, commune: c.nom, lat, lon };
  }

  /** L'appelant n'est pas auprès du patient (il appelle de chez lui pour un proche). */
  appelantAilleurs(s, v) {
    if (!s || scenarios.appelantEstVictime(s, v)) return false;
    // Seulement quand l'appelant dit être ailleurs (« chez moi », « à Lyon »…) :
    // « pas à côté » (enfermé dans la chambre, voisin du dessus) reste sur place.
    const r = (v && v.reponses && v.reponses.aupres) || (s.reponses && s.reponses.aupres) || '';
    return /^non\b/i.test(r) && /chez moi(?!, (au-dessus|en dessous|juste))|au bureau|au laboratoire|je suis à [A-ZÉ]|pas sur place/.test(r);
  }

  /** Les données de localisation de l'opérateur, puis l'AML du téléphone, arrivent. */
  geolocs() {
    let change = false;
    const now = this.now();
    for (const d of this.state.dossiers) {
      const g = d.geoloc;
      if (!g || d.statut === STATUT_DOSSIER.TERMINE) continue;
      // Anciennes sauvegardes : position approximative, AML absente ou réquisition en cours.
      if (g.etat === 'approx' && now >= g.preciseA) {
        const appel = this.state.appels.find((a) => a.geoloc === g || (a.dossierId === d.id && a.geoloc));
        const lieu = (appel && appel.lieu) || d.lieuReel;
        if (!lieu) continue;
        const p = geo.decaler(lieu, `${d.id}-precis`, 0.006);
        Object.assign(g, { lat: p.lat, lon: p.lon, rayon: 12, etat: 'precise', source: 'GPS', precisA: now });
        change = true;
      } else if (['absente', 'requisition'].includes(g.etat)) {
        const appel = this.state.appels.find((a) => a.dossierId === d.id && a.lieu && Number.isFinite(a.lieu.lat));
        const lieu = (appel && appel.lieu) || d.lieuReel;
        if (!lieu) continue;
        const p = geo.decaler(lieu, `${d.id}-reseau`, 0.4);
        Object.assign(g, { lat: p.lat, lon: p.lon, rayon: 800, etat: 'reseau', source: 'réseau', sansAml: true, precisA: now });
        change = true;
      } else if (g.etat === 'attente' && now >= g.recuA) {
        g.etat = 'reseau';
        g.precisA = now;
        const ab = g.abonne;
        this.journal(d, `Données de l'opérateur reçues : localisation réseau ± ${g.rayon} m${ab ? `, abonné ${ab.adresse}, ${ab.commune}` : ', pas d\'adresse d\'abonné (carte prépayée)'}`);
        if (g.sansAml) this.journal(d, 'Pas de géolocalisation AML : le téléphone n\'envoie pas sa position');
        change = true;
      } else if (g.etat === 'reseau' && g.aml && now >= g.aml.recuA) {
        const { lat, lon, rayon, source } = g.aml;
        Object.assign(g, { lat, lon, rayon, source, etat: 'precise', precisA: now, reseau: { rayon: g.rayon } });
        g.aml = null;
        this.journal(d, `Géolocalisation AML reçue : ± ${rayon} m (${source})${g.ailleurs ? ', position du téléphone de l\'appelant' : ''}`);
        change = true;
      }
    }
    return change;
  }

  /** Localise le dossier sur la position de géolocalisation (AML, ou réseau). */
  localiserGeoloc(operateurId, dossierId) {
    const appel = this.appelActif(operateurId);
    const dossier = this.trouverDossier(dossierId || (appel && appel.dossierId) || this.operateur(operateurId).dossierOuvertId);
    const g = dossier && dossier.geoloc;
    if (!g || !GEOLOC_RECUE.includes(g.etat)) return;
    const commune = geo.COMMUNES.slice().sort((a, b) => geo.distanceKm(a, g) - geo.distanceKm(b, g))[0];
    const nom = dossier.circonstances.commune || (commune && commune.nom) || '';
    const precise = g.etat === 'precise';
    // Une adresse déjà localisée précisément n'est pas remplacée par une zone approximative.
    if (!precise && dossier.localisation && dossier.localisation.precision === 'adresse') {
      this.message(operateurId, 'Le lieu est déjà localisé à l\'adresse : la localisation réseau ne le remplace pas.');
      return;
    }
    dossier.circonstances.commune = nom;
    dossier.localisation = {
      lat: g.lat, lon: g.lon, commune: nom,
      precision: precise ? 'adresse' : 'commune',
      geoloc: precise ? 'precise' : 'approx',
      libelle: `${precise ? `Géolocalisation AML ± ${g.rayon} m` : g.etat === 'approx' ? `Zone géolocalisée ± ${g.rayon} m` : `Localisation réseau ± ${g.rayon} m`}${nom ? `, ${nom}` : ''}`,
    };
    dossier.modifieA = this.now();
    this.journal(dossier, `Lieu localisé : ${dossier.localisation.libelle}`);
    this.changed();
  }

  /** Localise le dossier à l'adresse de l'abonné transmise par l'opérateur. */
  localiserAbonne(operateurId, dossierId) {
    const appel = this.appelActif(operateurId);
    const dossier = this.trouverDossier(dossierId || (appel && appel.dossierId) || this.operateur(operateurId).dossierOuvertId);
    const g = dossier && dossier.geoloc;
    const ab = g && GEOLOC_RECUE.includes(g.etat) && g.abonne;
    if (!ab) return;
    this.localiser(dossier.id, { adresse: ab.adresse, commune: ab.commune, lat: ab.lat, lon: ab.lon, precision: 'adresse' });
  }

  // ---- Canal radio ---------------------------------------------------------------

  /** Message radio (reçu d'une équipe, ou émis par le CRRA). */
  radio(v, texte, dossier = null, { sens = 'recu', urgent = false } = {}) {
    const r = (this.state.radio = this.state.radio || []);
    r.push({
      id: `R${(this.state.seq.radio = (this.state.seq.radio || 0) + 1)}`, a: this.now(), sens, urgent, texte,
      vehiculeId: v ? v.id : null, vehicule: v ? v.nom : null,
      dossierId: dossier ? dossier.id : null, dossier: dossier ? dossier.numero : null,
    });
    if (r.length > 80) r.splice(0, r.length - 80);
    if (urgent && dossier) this.notifier('radio', texte, { dossierId: dossier.id });
  }

  minutes(ms) {
    const n = Math.max(1, Math.round(ms / 60000));
    return `${n} minute${n > 1 ? 's' : ''}`;
  }

  communeDossier(dossier) {
    return dossier ? ((dossier.localisation && dossier.localisation.commune) || dossier.circonstances.commune || '') : '';
  }

  /** « Où en êtes-vous ? » : le CRRA appelle une équipe. */
  radioAppeler(operateurId, vehiculeId) {
    const v = this.trouverVehicule(vehiculeId);
    if (!v) return;
    const dossier = this.trouverDossier(v.dossierId);
    this.radio(v, `CRRA 34 pour ${v.nom}, où en êtes-vous ?`, dossier, { sens: 'emis' });
    this.changed();
    this.schedule(() => {
      const m = v.mission;
      const now = this.now();
      const h = m && m.hopitalId && HOPITAUX.find((x) => x.id === m.hopitalId);
      let t;
      switch (v.statut) {
        case STATUT_VEHICULE.ALERTE: t = 'On s\'équipe, on part dans une minute.'; break;
        case STATUT_VEHICULE.EN_ROUTE:
          if (m.introuvable) t = 'On tourne sur zone, on ne trouve toujours pas l\'adresse ! Vous pouvez rappeler le requérant pour avoir des repères ?';
          else t = `On est à ${this.minutes(m.arriveeA - now)}${this.communeDossier(dossier) ? `, on arrive sur ${this.communeDossier(dossier)}` : ''}.`;
          break;
        case STATUT_VEHICULE.SUR_PLACE:
          t = m.absent ? 'Toujours personne, on cherche le patient dans le secteur. Le requérant ne peut pas nous dire où il est parti ?'
            : m.porte && !m.porte.ouverte ? ({
              chien: 'Toujours bloqués par le chien, on ne peut pas entrer !',
              portail: 'Toujours devant le portail, personne ne vient ouvrir.',
              digicode: 'Toujours devant l\'immeuble, on n\'a pas le code.',
              prison: 'On est au portail de l\'établissement, contrôle d\'accès en cours.',
            }[m.porte.motif] || 'Toujours devant la porte, personne n\'ouvre. Il nous faut les pompiers pour l\'ouverture !')
              : dossier && dossier.relevage && !dossier.relevage.ok ? 'On attend le renfort pour brancarder le patient.'
                : 'Sur place, on s\'occupe du patient, on vous passe le bilan dans un instant.';
          break;
        case STATUT_VEHICULE.BILAN: t = 'Bilan passé, on attend votre décision pour l\'orientation.'; break;
        case STATUT_VEHICULE.TRANSPORT: t = `En route vers ${h ? h.court : 'l\'hôpital'}, on y est dans ${this.minutes(m.arriveeA - now)}.`; break;
        case STATUT_VEHICULE.HOPITAL: t = `À ${h ? h.court : 'l\'hôpital'}, on transmet le patient, on est disponibles bientôt.`; break;
        case STATUT_VEHICULE.RETOUR: t = `Retour base, disponibles. On y est dans ${this.minutes(m.arriveeA - now)}.`; break;
        case STATUT_VEHICULE.DISPONIBLE: t = 'Disponibles en base.'; break;
        default: t = 'Indisponibles pour le moment.';
      }
      this.radio(v, `${v.nom} : ${t}`, dossier);
      this.changed();
    }, 3000);
  }

  /** L'adresse est-elle introuvable pour cette équipe ? (adresse imprécise surtout) */
  tirerAdresseIntrouvable(v, dossier) {
    if (!this.aleas || !dossier || dossier.novi || moyens.FAMILLES.AERO.includes(v.type)) return false;
    if (this.moyensDuDossier(dossier.id).some((x) => x !== v && [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(x.statut))) return false;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const precision = dossier.localisation && dossier.localisation.precision;
    const p = !dossier.localisation || precision === 'commune' ? 0.4
      : s && ['nature', 'route'].includes(s.lieuType) ? 0.12 : 0.03;
    if (this.random() >= p) return false;
    v.mission.introuvable = { depuisA: this.now(), trouveA: null };
    this.journal(dossier, `${v.nom} : adresse introuvable, demande de précisions`);
    this.radio(v, `${v.nom} : on est sur zone, on ne trouve pas l'adresse ! Vous pouvez recontacter le requérant pour avoir plus de précisions (repères, accès, étage) ?`, dossier, { urgent: true });
    return true;
  }

  /** L'équipe cherche l'adresse : précisions du requérant, ou elle finit par trouver seule. */
  chercherAdresse(v, dossier) {
    const m = v.mission;
    const now = this.now();
    if (m.introuvable.trouveA && now >= m.introuvable.trouveA) {
      m.introuvable = null;
      this.radio(v, `${v.nom} : c'est bon, on a trouvé, on arrive sur les lieux.`, dossier);
      this.arriverSurPlace(v, dossier);
      return true;
    }
    if (!m.introuvable.trouveA && now >= m.introuvable.depuisA + 300000) {
      m.introuvable.trouveA = now + 30000;
      if (dossier) this.journal(dossier, `${v.nom} : adresse trouvée sans précisions, après ${this.minutes(now - m.introuvable.depuisA)} de recherche`);
      this.radio(v, `${v.nom} : un passant nous guide, on devrait y être d'ici peu.`, dossier);
      return true;
    }
    return false;
  }

  /** Le requérant donne des précisions sur le lieu : transmises par radio à l'équipe qui cherche. */
  precisionsAdresse(dossier, questionId, reponse, appel) {
    if (!['adresse', 'reperes', 'acces', 'etage', 'panneau', 'gps', 'lieu'].includes(questionId)) return;
    for (const v of this.moyensDuDossier(dossier.id)) {
      const m = v.mission;
      if (v.statut !== STATUT_VEHICULE.EN_ROUTE || !m || !m.introuvable || m.introuvable.trouveA) continue;
      m.introuvable.trouveA = this.now() + 40000 + this.random() * 40000;
      this.radio(v, `CRRA 34 pour ${v.nom} : précisions du requérant — « ${this.texte(appel, reponse)} »`, dossier, { sens: 'emis' });
      this.schedule(() => { this.radio(v, `${v.nom} : bien reçu, on y va.`, dossier); this.changed(); }, 3000);
      this.journal(dossier, `Précisions d'adresse transmises à ${v.nom}`);
    }
  }

  /** Porte fermée à l'arrivée (personne seule à domicile surtout) ? */
  tirerPorteFermee(v, dossier) {
    if (!this.aleas || v.mission.porteTiree || familleSP(v.type) || moyens.FAMILLES.AERO.includes(v.type)) return false;
    v.mission.porteTiree = true;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    if (!s || !['domicile', 'appartement'].includes(s.lieuType)) return false;
    if (this.moyensDuDossier(dossier.id).some((x) => familleSP(x.type) || (x !== v && [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(x.statut)))) return false;
    const vSc = scenarios.trouverVariante(s, dossier.varianteId);
    const p = scenarios.appelantEstVictime(s, vSc) ? 0.12 : 0.03;
    if (this.random() >= p) return false;
    v.mission.porte = { a: this.now(), ouvertureA: null, ouverte: false };
    this.journal(dossier, `${v.nom} : porte fermée, personne n'ouvre`);
    this.radio(v, `${v.nom} : porte fermée, personne ne répond ! Demandons les sapeurs-pompiers pour une ouverture de porte.`, dossier, { urgent: true });
    return true;
  }

  /** Devant la porte : on attend les sapeurs-pompiers (ou un voisin avec un double, bien plus tard). */
  porteFermee(v, dossier) {
    const p = v.mission.porte;
    const now = this.now();
    const motif = p.motif || 'porte';
    if (!p.ouvertureA) {
      const sp = (dossier && dossier.prevenus && dossier.prevenus.SP && dossier.prevenus.SP.repondu)
        || (dossier && this.moyensDuDossier(dossier.id).some((x) => familleSP(x.type)));
      const fdo = dossier && dossier.prevenus && dossier.prevenus.FDO && dossier.prevenus.FDO.repondu;
      if (sp && ['porte', 'portail'].includes(motif)) { p.ouvertureA = now + 60000; p.par = 'sp'; } else if (fdo && motif === 'chien') {
        p.ouvertureA = now + 120000; p.par = 'fdo';
      } else if (now >= p.a + 600000) { p.ouvertureA = now; p.par = 'tard'; }
      return false;
    }
    if (now < p.ouvertureA) return false;
    p.ouverte = true;
    const textes = {
      porte: `porte ouverte${p.par === 'tard' ? ' (un voisin avait un double)' : ' par les sapeurs-pompiers'}`,
      portail: p.par === 'appelant' ? 'le requérant nous a ouvert le portail' : p.par === 'sp' ? 'portail ouvert par les sapeurs-pompiers' : 'un voisin nous a ouvert le portail',
      digicode: p.par === 'appelant' ? 'on a le code, on est dans l\'immeuble' : 'un voisin nous a ouvert la porte de l\'immeuble',
      chien: p.par === 'appelant' ? 'le chien est enfermé' : p.par === 'fdo' ? 'les forces de l\'ordre ont maîtrisé le chien' : 'le propriétaire a fini par rentrer le chien',
      prison: 'contrôle d\'accès passé, on est à l\'unité sanitaire avec le patient',
    };
    this.radio(v, `${v.nom} : ${textes[motif] || textes.porte}, on accède au patient.`, dossier);
    if (dossier) {
      this.journal(dossier, `${v.nom} : accès au patient après ${this.minutes(now - p.a)} devant la porte`);
      if (!dossier.secoursA) dossier.secoursA = now;
    }
    v.mission.porte = null;
    // La prise en charge commence maintenant : bilans comme à l'arrivée.
    this.arriverSurPlace(v, dossier, true);
    return true;
  }

  /** Décès constaté sur place : il faut prévenir les forces de l'ordre. */
  constaterDeces(v, dossier, etat, bilan) {
    if (dossier.deces || dossier.novi) return;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const profil = s ? scenarios.profilVictime(s, scenarios.trouverVariante(s, dossier.varianteId), etat) : {};
    if (!profil.decede && !/d[ée]c[èe]s|d[ée]c[ée]d|DCD/.test(bilan.texte)) return;
    dossier.deces = { a: this.now(), par: v.nom };
    this.journal(dossier, `${v.nom} : décès constaté sur place`);
    const fdo = this.zonePolice(dossier) ? 'la police' : 'la gendarmerie';
    if (dossier.prevenus && dossier.prevenus.FDO) {
      this.radio(v, `${v.nom} : décès constaté. Les forces de l'ordre sont prévenues, on les attend.`, dossier);
      return;
    }
    this.radio(v, `${v.nom} : décès constaté sur place. Merci de prévenir ${fdo} pour le constat.`, dossier, { urgent: true });
    dossier.demandes = dossier.demandes || [];
    if (!dossier.demandes.includes('FDO')) dossier.demandes.push('FDO');
  }

  // ---- Partenaires : forces de l'ordre, sapeurs-pompiers -------------------------

  /** Dossier visé par une action : celui donné, sinon celui de l'appel en cours. */
  dossierCible(operateurId, dossierId) {
    const appel = this.appelActif(operateurId);
    const dossier = this.trouverDossier(dossierId || (appel && appel.dossierId) || this.operateur(operateurId).dossierOuvertId);
    return dossier && dossier.statut !== STATUT_DOSSIER.TERMINE ? dossier : null;
  }

  /** Commune du dossier en zone police (sinon : gendarmerie). */
  zonePolice(dossier) {
    const commune = geo.normaliser((dossier.localisation && dossier.localisation.commune) || dossier.circonstances.commune || '');
    return ZONE_POLICE.some((c) => geo.normaliser(c) === commune);
  }

  /** Prévient les forces de l'ordre ('FDO') ou les sapeurs-pompiers ('SP'). */
  prevenir(operateurId, dossierId, service) {
    if (!['FDO', 'SP'].includes(service)) return;
    const dossier = this.dossierCible(operateurId, dossierId);
    if (!dossier) return;
    dossier.prevenus = dossier.prevenus || {};
    if (dossier.prevenus[service]) {
      this.message(operateurId, `${dossier.prevenus[service].unite} déjà prévenu(e) pour ce dossier.`);
      return;
    }
    const unite = service === 'SP' ? 'CTA-CODIS 34'
      : this.zonePolice(dossier) ? 'Police nationale (CIC)' : 'Gendarmerie (CORG)';
    const [min, max] = REPONSE_PARTENAIRE_MS;
    dossier.prevenus[service] = {
      a: this.now(), unite, par: this.nomOperateur(operateurId), repondu: false,
      reponseA: this.now() + min + this.random() * (max - min),
    };
    this.journal(dossier, `${unite} prévenu(e) par ${this.nomOperateur(operateurId)}`);
    const appel = this.appelActif(operateurId);
    if (appel && appel.dossierId === dossier.id) this.ligne(appel, 'SYSTEME', `${unite} prévenu(e)`);
    this.changed();
  }

  /**
   * Conférence à trois : l'ARM ou le médecin met l'appelant en relation avec
   * le centre antipoison, les pompiers ou la police, sans raccrocher.
   * Le partenaire entend directement l'appelant et lui donne ses consignes ;
   * pompiers et forces de l'ordre engagent leurs moyens dans la foulée.
   */
  conference(operateurId, partenaire) {
    const appel = this.appelActif(operateurId);
    if (!appel || !['CAP', 'SP', 'FDO'].includes(partenaire)) return;
    const dossier = this.trouverDossier(appel.dossierId);
    if (!dossier) return;
    if (appel.conference) {
      this.message(operateurId, 'Une conférence est déjà en cours sur cet appel.');
      return;
    }
    dossier.conferences = dossier.conferences || [];
    if (dossier.conferences.includes(partenaire)) {
      this.message(operateurId, 'Ce partenaire a déjà été mis en conférence pour ce dossier.');
      return;
    }
    const police = this.zonePolice(dossier);
    const noms = {
      CAP: ['Centre antipoison', 'CENTRE ANTIPOISON'],
      SP: ['CTA-CODIS 34', 'CTA-CODIS'],
      FDO: police ? ['Police nationale (CIC)', 'POLICE (CIC)'] : ['Gendarmerie (CORG)', 'GENDARMERIE (CORG)'],
    };
    const [unite, nom] = noms[partenaire];
    dossier.conferences.push(partenaire);
    appel.conference = partenaire;
    this.ligne(appel, 'SYSTEME', `Conférence à trois : ${unite} en ligne avec l'appelant`);
    this.journal(dossier, `Conférence à trois avec ${unite} (par ${this.nomOperateur(operateurId)})`);
    const s = scenarios.trouverScenario(appel.scenarioId);
    const v = scenarios.trouverVariante(s, appel.varianteId);
    const conf = (v && v.conference && v.conference.partenaire === partenaire && v.conference) || {};
    const commune = (dossier.localisation && dossier.localisation.commune) || 'votre commune';
    const etat = this.etatPatient(dossier);
    const decrit = conf.appelant
      || scenarios.reponse(appel.scenarioId, appel.varianteId, 'quoi', etat, this.random)
      || 'Je vous ai tout dit, il faut venir !';
    const accueil = {
      CAP: 'Centre antipoison, bonjour, je suis le médecin toxicologue. Dites-moi : quel produit, quelle quantité, à quelle heure, et pour qui ?',
      SP: 'CTA-CODIS 34, je vous écoute. Qu\'est-ce qui se passe exactement, et où ?',
      FDO: `${police ? 'Police secours' : 'Gendarmerie'}, je vous écoute. Où êtes-vous, et qu'est-ce qui se passe ?`,
    }[partenaire];
    const reponseDefaut = {
      CAP: 'Avec ce que vous me décrivez, je n\'ai pas d\'élément de toxicité particulière à vous signaler. Je laisse le médecin du SAMU décider de la suite.',
      SP: `Bien reçu, on engage des engins sur ${commune}. Si vous êtes en danger, sortez et fermez la porte derrière vous.`,
      FDO: 'Une patrouille part tout de suite. Mettez-vous en sécurité, enfermez-vous si vous le pouvez, et restez en ligne avec le SAMU.',
    }[partenaire];
    const script = [
      ['PARTENAIRE', accueil],
      ['APPELANT', decrit],
      ...(conf.question ? [['PARTENAIRE', conf.question], ['APPELANT', conf.reponse || 'Je… je ne sais pas.']] : []),
      ['PARTENAIRE', this.texte(appel, conf.avis || reponseDefaut)],
    ];
    let delai = 0;
    const coupure = appel.coupure || 0;
    appel.sonneSortant = true; // le partenaire n'a pas encore décroché
    script.forEach(([qui, texte], i) => {
      delai += i === 0 ? (this.aleas ? 3000 + this.random() * 4000 : 2500) : 3000 + Math.min(4000, texte.length * 25);
      this.schedule(() => {
        if (i === 0) appel.sonneSortant = false;
        if (appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE || (appel.coupure || 0) !== coupure) { appel.conference = null; return; }
        if (qui === 'PARTENAIRE') appel.dialogue.push({ a: this.now(), qui: 'PARTENAIRE', nom, texte });
        else this.ligne(appel, 'APPELANT', this.texte(appel, texte));
        if (i === script.length - 1) this.finConference(appel, dossier, partenaire, unite, conf);
        this.changed();
      }, delai);
    });
    this.changed();
  }

  /** Fin de la conférence : avis du centre antipoison, moyens des partenaires. */
  finConference(appel, dossier, partenaire, unite, conf) {
    appel.conference = null;
    this.ligne(appel, 'SYSTEME', `${unite} a quitté la conférence`);
    if (partenaire === 'CAP') {
      dossier.avisCap = conf.resume || 'pas d\'élément de toxicité particulière';
      this.journal(dossier, `Avis du centre antipoison : ${dossier.avisCap}`);
      return;
    }
    dossier.prevenus = dossier.prevenus || {};
    if (!dossier.prevenus[partenaire]) {
      dossier.prevenus[partenaire] = { a: this.now(), unite, par: 'conférence à trois', repondu: false, reponseA: this.now() + 5000 };
    }
  }

  /** Les partenaires prévenus accusent réception et engagent leurs moyens. */
  reponsesPartenaires(dossier) {
    if (dossier.statut === STATUT_DOSSIER.TERMINE) return false;
    let change = false;
    for (const [service, p] of Object.entries(dossier.prevenus)) {
      if (p.repondu || this.now() < p.reponseA) continue;
      p.repondu = true;
      const commune = (dossier.localisation && dossier.localisation.commune) || dossier.circonstances.commune || 'les lieux';
      const texte = service === 'SP'
        ? `CTA-CODIS : engins sapeurs-pompiers engagés sur ${commune} — dossier ${dossier.numero}`
        : `${p.unite} : patrouille engagée sur ${commune} — dossier ${dossier.numero}`;
      this.journal(dossier, texte);
      this.notifier('partenaire', texte, { dossierId: dossier.id });
      change = true;
    }
    return change;
  }

  /** Partenaires attendus sur les lieux pour ce dossier ('FDO', 'SP'). */
  servicesAttendus(dossier) {
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    if (!v) return [];
    if (v.prevenir) return v.prevenir;
    const code = String(v.attendu.motif).split(' ')[0];
    return [...(MOTIFS_FDO.test(code) ? ['FDO'] : []), ...(MOTIFS_SP.test(code) ? ['SP'] : [])];
  }

  /** Pourquoi l'équipe demande les sapeurs-pompiers (d'après le motif du dossier). */
  motifDemandeSP(dossier) {
    const code = String(dossier.regulation.motif || this.motifAttendu(dossier) || '');
    if (/^AVP/.test(code)) return 'balisage, sécurisation de la chaussée, désincarcération éventuelle';
    if (/INC|BRUL|BRÛL/.test(code)) return 'incendie, fumées : extinction et mise en sécurité';
    if (/NOY/.test(code)) return 'sauvetage aquatique';
    if (/INTOX|CO/.test(code)) return 'mesure du monoxyde de carbone, aération, mise en sécurité des lieux';
    return 'renfort humain, relevage ou accès difficile';
  }

  /** Pourquoi l'équipe demande les forces de l'ordre. */
  motifDemandeFDO(dossier) {
    const code = String(dossier.regulation.motif || this.motifAttendu(dossier) || '');
    if (/^AVP/.test(code)) return 'circulation, constatations de l\'accident';
    if (/VIOL|AGRESS|PSY|RIXE|ARME/.test(code)) return 'sécurité de l\'équipe : personne agitée ou violente, agression';
    if (/DCD|MORT|DECES/.test(code)) return 'décès : obstacle médico-légal possible';
    return 'sécurisation des lieux';
  }

  motifAttendu(dossier) {
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    return v ? v.attendu.motif : '';
  }

  /** La demande de partenaire est vue mais non suivie (le régulateur l'écarte). */
  ignorerDemande(operateurId, dossierId, demandeId) {
    const dossier = this.trouverDossier(dossierId);
    const dem = dossier && (dossier.demandesPart || []).find((x) => x.id === demandeId);
    if (!dem || dem.ignoree) return;
    dem.ignoree = true;
    this.journal(dossier, `Demande ${dem.service === 'SP' ? 'des sapeurs-pompiers' : 'des forces de l\'ordre'} (${dem.vehicule}) non suivie (${this.nomOperateur(operateurId)})`);
    this.changed();
  }

  /** Arrivé sur place, un moyen demande les partenaires qui manquent. */
  demandesPartenaires(v, dossier) {
    dossier.demandes = dossier.demandes || [];
    for (const service of this.servicesAttendus(dossier)) {
      if ((dossier.prevenus && dossier.prevenus[service]) || dossier.demandes.includes(service)) continue;
      // Des sapeurs-pompiers sont déjà là (VSAV, VLSM engagés).
      if (service === 'SP' && this.moyensDuDossier(dossier.id).some((x) => familleSP(x.type))) continue;
      dossier.demandes.push(service);
      const texte = service === 'SP'
        ? `${v.nom} : demande l'engagement des sapeurs-pompiers (sécurisation, désincarcération) — dossier ${dossier.numero}`
        : `${v.nom} : demande les forces de l'ordre (${this.zonePolice(dossier) ? 'police' : 'gendarmerie'}) sur les lieux — dossier ${dossier.numero}`;
      // Encadré dans les bilans jusqu'à ce que le partenaire soit prévenu.
      dossier.demandesPart = dossier.demandesPart || [];
      dossier.demandesPart.push({
        id: `DP${dossier.demandesPart.length + 1}`, service, a: this.now(), vehicule: v.nom, fdo: this.zonePolice(dossier) ? 'POLICE' : 'GENDARMERIE',
        motif: service === 'SP' ? this.motifDemandeSP(dossier) : this.motifDemandeFDO(dossier), ignoree: false,
      });
      this.journal(dossier, texte);
      this.notifier('demande', texte, { dossierId: dossier.id });
    }
  }

  // ---- Citoyens sauveteurs (application d'alerte) --------------------------------

  /** Alerte les citoyens sauveteurs proches (SAUV Life / Staying Alive). */
  alerterCitoyens(operateurId, dossierId) {
    const dossier = this.dossierCible(operateurId, dossierId);
    if (!dossier) return;
    if (!dossier.localisation) {
      this.message(operateurId, 'Alerte impossible : le lieu d\'intervention n\'est pas localisé.');
      return;
    }
    if (dossier.citoyens) {
      this.message(operateurId, 'Les citoyens sauveteurs ont déjà été alertés pour ce dossier.');
      return;
    }
    const [min, max] = RECHERCHE_CITOYEN_MS;
    dossier.citoyens = {
      alerteA: this.now(), statut: 'recherche', nom: null, arriveeA: null, daeA: null,
      reponseA: this.now() + min + this.random() * (max - min),
      dae: this.random() < 0.45, // le citoyen passe prendre un défibrillateur
    };
    this.journal(dossier, `Alerte citoyens sauveteurs (SAUV Life) déclenchée par ${this.nomOperateur(operateurId)}`);
    const appel = this.appelActif(operateurId);
    if (appel && appel.dossierId === dossier.id) this.ligne(appel, 'SYSTEME', 'Alerte SAUV Life envoyée aux citoyens sauveteurs proches');
    this.changed();
  }

  /** La victime est-elle en arrêt cardiaque en ce moment ? */
  enArret(dossier) {
    const etat = this.etatPatient(dossier);
    if (etat) return /^(gen_)?acr/.test(etat) && !/acr_dae$/.test(etat);
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    return !!v && /^ACR0[1-4]/.test(v.attendu.motif);
  }

  avancerCitoyens(dossier) {
    const c = dossier.citoyens;
    const now = this.now();
    if (dossier.statut === STATUT_DOSSIER.TERMINE) return false;
    const enLigne = this.state.appels.find((a) => a.dossierId === dossier.id && a.statut === STATUT_APPEL.PRISE_EN_CHARGE);
    if (c.statut === 'recherche' && now >= c.reponseA) {
      const commune = geo.commune((dossier.localisation && dossier.localisation.commune) || '');
      const pop = (commune && commune.population) || 2000;
      const chance = pop > 50000 ? 0.9 : pop > 10000 ? 0.75 : pop > 3000 ? 0.55 : 0.35;
      if (this.random() < chance) {
        const [min, max] = ARRIVEE_CITOYEN_MS;
        c.statut = 'en_route';
        c.nom = PRENOMS_CITOYENS[Math.floor(this.random() * PRENOMS_CITOYENS.length)];
        c.arriveeA = now + (min + this.random() * (max - min)) * this.echelleTrajets;
        const texte = `SAUV Life : ${c.nom}, citoyen sauveteur, accepte l'alerte${c.dae ? ' et passe prendre un défibrillateur' : ''} — arrivée vers ${this.heure(c.arriveeA)} (dossier ${dossier.numero})`;
        this.journal(dossier, texte);
        this.notifier('citoyen', texte, { dossierId: dossier.id });
      } else {
        c.statut = 'aucun';
        const texte = `SAUV Life : aucun citoyen sauveteur disponible à proximité — dossier ${dossier.numero}`;
        this.journal(dossier, texte);
        this.notifier('citoyen', texte, { dossierId: dossier.id });
      }
      return true;
    }
    if (c.statut === 'en_route' && now >= c.arriveeA) {
      c.statut = 'sur_place';
      if (dossier.secoursA) {
        this.journal(dossier, `Citoyen sauveteur (${c.nom}) arrivé : les secours sont déjà sur place`);
        return true;
      }
      if (this.enArret(dossier)) {
        const effet = scenarios.effetConsigne(dossier.scenarioId, dossier.varianteId, this.etatPatient(dossier), 'rcp');
        if (effet.vers) this.changerEtat(dossier, effet.vers, null);
        if (c.dae) c.daeA = now + POSE_DAE_CITOYEN_MS * this.echelleTrajets;
        const texte = `Citoyen sauveteur (${c.nom}) sur place : massage cardiaque en cours — dossier ${dossier.numero}`;
        this.journal(dossier, texte);
        this.notifier('citoyen', texte, { dossierId: dossier.id });
        if (enLigne) this.ligne(enLigne, 'APPELANT', this.texte(enLigne, `Quelqu'un vient d'arriver en courant, il dit qu'il a reçu une alerte sur son téléphone ! Il s'appelle ${c.nom}, il prend le relais pour masser !`));
      } else {
        const texte = `Citoyen sauveteur (${c.nom}) sur place : la victime n'est pas en arrêt cardiaque, il reste auprès d'elle — dossier ${dossier.numero}`;
        this.journal(dossier, texte);
        this.notifier('citoyen', texte, { dossierId: dossier.id });
        if (enLigne) this.ligne(enLigne, 'APPELANT', `Il y a un monsieur qui arrive, ${c.nom}, il dit qu'il a reçu une alerte… Il reste avec nous.`);
      }
      return true;
    }
    if (c.statut === 'sur_place' && c.daeA && now >= c.daeA) {
      c.daeA = null;
      if (dossier.secoursA || !this.enArret(dossier)) return false;
      const effet = scenarios.effetConsigne(dossier.scenarioId, dossier.varianteId, this.etatPatient(dossier), 'dae', this.random());
      if (effet.vers) this.changerEtat(dossier, effet.vers, null);
      const resultat = effet.reprise ? ', choc délivré, reprise d\'une respiration' : effet.choc ? ', choc délivré, pas de reprise' : ', pas de choc indiqué';
      const texte = `Citoyen sauveteur (${c.nom}) : défibrillateur posé${resultat} — dossier ${dossier.numero}`;
      this.journal(dossier, texte);
      this.notifier('citoyen', texte, { dossierId: dossier.id });
      if (enLigne) {
        const sc = scenarios.trouverScenario(dossier.scenarioId);
        const f = scenarios.sexeVictime(sc, scenarios.trouverVariante(sc, dossier.varianteId)) === 'F';
        const pronoms = (t) => t.replace(/\{Il\}/g, f ? 'Elle' : 'Il').replace(/\{il\}/g, f ? 'elle' : 'il');
        this.ligne(enLigne, 'APPELANT', pronoms(effet.reprise ? 'Il a mis le défibrillateur… il a envoyé un choc ! {Il}… {il} respire !'
          : effet.choc ? 'Il a mis le défibrillateur, il a envoyé un choc… mais {il} ne respire toujours pas, il continue de masser !'
            : 'Il a mis le défibrillateur, il dit « pas de choc indiqué », il continue de masser.'));
      }
      return true;
    }
    return false;
  }

  // ---- Aggravation brutale pendant l'appel ---------------------------------------

  /** La victime fait un arrêt cardiaque (« Attendez… il ne respire plus ! »). */
  declencherDegradation(dossier) {
    if (dossier.secoursA || dossier.statut === STATUT_DOSSIER.TERMINE) {
      dossier.degradation = null;
      return false;
    }
    if (this.now() < dossier.degradation.a) return false;
    dossier.degradation = null;
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const sexe = scenarios.sexeVictime(s, scenarios.trouverVariante(s, dossier.varianteId));
    dossier.clinique = { etat: 'gen_pre', depuisA: this.now(), historique: [] };
    this.changerEtat(dossier, 'gen_acr', this.choisir(degradation.annonces(sexe)));
    return true;
  }

  // ---- Décision du médecin régulateur sans moyen de secours ----------------------

  /**
   * Conseil médical ou orientation vers un effecteur libéral : médecin
   * traitant, SOS Médecins, médecin de garde, maison médicale de garde,
   * pharmacie, urgences par ses propres moyens.
   */
  decisionMedicale(operateurId, dossierId, decision) {
    const eff = horaires.EFFECTEURS[decision];
    if (!eff) return;
    if (!this.estMR(operateurId)) {
      this.message(operateurId, 'Seul le médecin régulateur prend une décision médicale : transférez l\'appel au MR.');
      return;
    }
    const dossier = this.dossierCible(operateurId, dossierId);
    if (!dossier) return;
    this.noterMR(operateurId, dossier);
    const commune = (dossier.localisation && dossier.localisation.commune) || dossier.circonstances.commune || '';
    const dispo = horaires.disponibilite(decision, this.dateJeu(), commune);
    if (!dispo.ouvert) {
      this.message(operateurId, `${eff.label} : ${dispo.raison}.`);
      return;
    }
    if (eff.visite && !dossier.localisation) {
      this.message(operateurId, 'Visite impossible : le lieu n\'est pas localisé.');
      return;
    }
    if (eff.visite) {
      this.contacterEffecteur(operateurId, dossier, decision);
      return;
    }
    this.appliquerDecision(operateurId, dossier, decision);
  }

  /**
   * Le médecin régulateur appelle SOS Médecins ou le médecin de garde : il
   * répond quelques secondes plus tard (accepte, ne passe que dans 2 h, ou
   * refuse).
   */
  contacterEffecteur(operateurId, dossier, decision) {
    const eff = horaires.EFFECTEURS[decision];
    if (dossier.contactEffecteur || dossier.propositionEffecteur) {
      this.message(operateurId, 'Un médecin est déjà en cours de contact pour ce dossier.');
      return;
    }
    if ((dossier.refusEffecteurs || []).includes(decision)) {
      this.message(operateurId, `${eff.label} : a déjà refusé pour ce dossier, choisissez une autre solution.`);
      return;
    }
    if (dossier.effecteur && ['en_route', 'sur_place', 'differe'].includes(dossier.effecteur.statut)) {
      this.message(operateurId, `${dossier.effecteur.nom} est déjà prévu pour ce dossier.`);
      return;
    }
    const noms = decision === 'sos' ? ['Dr Benoît', 'Dr Lacombe', 'Dr Ait-Ali', 'Dr Rey'] : ['Dr Granier', 'Dr Vidal', 'Dr Pons', 'Dr Mas'];
    dossier.contactEffecteur = {
      type: decision, par: operateurId, nom: `${eff.court} (${this.choisir(noms)})`,
      reponseA: this.now() + (this.aleas ? 6000 + this.random() * 8000 : 5000),
    };
    this.journal(dossier, `Contact de ${dossier.contactEffecteur.nom} pour une visite à domicile`);
    const appel = this.appelActif(operateurId);
    if (appel && appel.dossierId === dossier.id) {
      this.ligne(appel, 'MR', `Je contacte ${decision === 'sos' ? 'SOS Médecins' : 'le médecin de garde'}, restez en ligne un instant.`);
    }
    this.changed();
  }

  /** Réponse du médecin contacté (dans tick). */
  reponseEffecteur(dossier) {
    const c = dossier.contactEffecteur;
    if (this.now() < c.reponseA) return false;
    dossier.contactEffecteur = null;
    if (dossier.statut === STATUT_DOSSIER.TERMINE) return true;
    const grave = scenarios.estGrave(dossier.scenarioId, dossier.varianteId, this.etatPatient(dossier));
    const r = this.aleas ? this.random() : 0;
    const nuit = this.estNuit();
    let issue = 'accepte';
    if (grave) issue = 'refus_grave';
    else if (r >= (nuit ? 0.45 : 0.6)) issue = r >= (nuit ? 0.75 : 0.85) ? 'refus' : 'differe';
    const appel = this.state.appels.find((a) => a.dossierId === dossier.id && a.statut === STATUT_APPEL.PRISE_EN_CHARGE);
    if (issue === 'accepte') {
      this.appliquerDecision(c.par, dossier, c.type, c.nom);
      return true;
    }
    if (issue === 'differe') {
      const delaiMin = this.choisir([90, 120, 120, 150]);
      dossier.propositionEffecteur = { type: c.type, nom: c.nom, delaiMin, a: this.now() };
      const texte = `${c.nom} : ne peut passer que dans ${Math.floor(delaiMin / 60)} h${delaiMin % 60 ? ` ${delaiMin % 60}` : ''} (visites en attente) — acceptez le délai ou choisissez une autre solution`;
      this.journal(dossier, texte);
      this.notifier('regulation', `${texte} — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
      return true;
    }
    (dossier.refusEffecteurs = dossier.refusEffecteurs || []).push(c.type);
    const raison = issue === 'refus_grave'
      ? 'refuse : « ça ne relève pas d\'une visite, il faut le SMUR ou les pompiers »'
      : this.choisir(['refuse : déjà en visite à l\'autre bout du secteur, ne peut pas se déplacer',
        'refuse : ne se déplace pas pour ce motif, le patient doit venir au cabinet de garde',
        'ne répond pas : injoignable (messagerie)']);
    const texte = `${c.nom} ${raison}`;
    this.journal(dossier, texte);
    this.notifier('regulation', `${texte} — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
    if (appel) this.ligne(appel, 'APPELANT', 'Allô ? Vous êtes toujours là ? Alors, quelqu\'un va venir ?');
    return true;
  }

  /** Le médecin régulateur accepte (ou non) le délai proposé par le médecin de garde. */
  repondreEffecteur(operateurId, dossierId, accepter) {
    if (!this.estMR(operateurId)) return;
    const dossier = this.dossierCible(operateurId, dossierId);
    if (!dossier || !dossier.propositionEffecteur) return;
    const p = dossier.propositionEffecteur;
    dossier.propositionEffecteur = null;
    if (!accepter) {
      (dossier.refusEffecteurs = dossier.refusEffecteurs || []).push(p.type);
      this.journal(dossier, `Délai de ${p.nom} jugé trop long : autre solution recherchée`);
      this.changed();
      return;
    }
    this.appliquerDecision(operateurId, dossier, p.type, p.nom, p.delaiMin);
  }

  /** Décision prise (conseil, orientation, ou visite acceptée par le médecin). */
  appliquerDecision(operateurId, dossier, decision, nomEffecteur = null, differeMin = null) {
    const eff = horaires.EFFECTEURS[decision];
    const appel = this.appelActif(operateurId);
    const enLigne = appel && appel.dossierId === dossier.id ? appel : null;
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    const grave = scenarios.estGrave(dossier.scenarioId, dossier.varianteId, this.etatPatient(dossier));
    const delaiS = eff.visite ? eff.visite[0] + this.random() * (eff.visite[1] - eff.visite[0]) : 0;
    const visiteMin = Math.max(10, Math.round(delaiS / 60 / 5) * 5 * 2);
    // Conseils adaptés au motif (celui saisi par la régulation, sinon le vrai).
    const motifConseil = (dossier.regulation && dossier.regulation.motif) || (v && v.attendu.motif) || '';
    const femme = scenarios.sexeVictime(scenarios.trouverScenario(dossier.scenarioId), v) === 'F';
    const attente = conseils.enAttendant(motifConseil, femme);
    const mortReelle = !!(v && /^ACR05/.test(v.attendu.motif));
    const vSuspect = !!(v && ((v.prevenir || []).includes('FDO') || /FDO|police|gendarmerie|médico-légal/i.test(v.bilan || '')));
    const heures = differeMin ? `${Math.floor(differeMin / 60)} heure${differeMin >= 120 ? 's' : ''}${differeMin % 60 ? ` et demie` : ''}` : '';
    const textes = {
      conseil: conseils.conseil(motifConseil, femme),
      pharmacie: `Vous pouvez aller à la pharmacie de garde : appelez le 3237 pour la trouver.${attente} Rappelez-nous si ça s'aggrave.`,
      medecin_traitant: `Appelez votre médecin traitant pour qu'il vous voie aujourd'hui.${attente} Si ça s'aggrave d'ici là, rappelez le 15.`,
      mmg: `Allez à la maison médicale de garde la plus proche, sans rendez-vous.${attente} Rappelez le 15 si ça s'aggrave.`,
      mort_apparente: conseils.mortApparente({ suspect: vSuspect, seul: /seul/i.test((v && v.r && v.r.entourage) || '') }),
      urgences_moyens: 'Il faut être vu aux urgences, mais vous pouvez y aller par vos propres moyens, accompagné. Ne conduisez pas vous-même.',
      sos: `Je vous envoie un médecin de SOS Médecins à domicile, il sera là d'ici ${visiteMin} minutes environ.${attente} Rappelez si ça s'aggrave avant.`,
      pdsa: `Le médecin de garde va passer vous voir, d'ici ${visiteMin} minutes environ.${attente} Rappelez le 15 si ça s'aggrave.`,
      dentiste: 'Il faut voir un dentiste : appelez le dentiste de garde du département, je vous donne le numéro. Pour la douleur, paracétamol en attendant. Rappelez si le visage gonfle ou si vous avez de la fièvre.',
      infirmier: 'Je vais faire passer un infirmier à domicile, ou contactez le vôtre : c\'est lui qui peut s\'en occuper. Rappelez le 15 si ça s\'aggrave.',
      specialiste: 'Il faut consulter un spécialiste, mais ce n\'est pas une urgence vitale : prenez rendez-vous rapidement, ou allez à sa consultation de garde. Rappelez le 15 si ça s\'aggrave.',
    };
    if (differeMin) {
      textes[decision] = `${decision === 'sos' ? 'SOS Médecins' : 'Le médecin de garde'} passera vous voir, mais pas avant ${heures} environ : il a d'autres visites avant vous. Si ça s'aggrave d'ici là, rappelez le 15 immédiatement.`;
    }
    dossier.decision = { type: decision, label: differeMin ? `${eff.label}, dans ${heures}` : eff.label, a: this.now(), par: this.nomOperateur(operateurId) };
    this.journal(dossier, `Décision médicale (${dossier.decision.par}) : ${dossier.decision.label}`);
    if (decision === 'mort_apparente') {
      this.mortApparente(operateurId, dossier, { enLigne, mortReelle, vSuspect, texte: textes[decision] });
      return;
    }
    if (enLigne) {
      this.ligne(enLigne, 'MR', textes[decision]);
      const proteste = grave && decision !== 'urgences_moyens'
        ? (eff.visite ? 'Un médecin ? Mais c\'est grave, là ! Il faut une ambulance, tout de suite !'
          : 'Quoi ?! Mais c\'est grave, vous n\'envoyez personne ?!')
        : this.choisir(['D\'accord, merci docteur.', 'Très bien, je fais comme ça. Merci.', 'D\'accord… et je vous rappelle si ça ne va pas.']);
      this.plusTard(enLigne, () => this.ligne(enLigne, 'APPELANT', proteste));
    }
    dossier.suivi = null;
    const noms = decision === 'sos' ? ['Dr Benoît', 'Dr Lacombe', 'Dr Ait-Ali', 'Dr Rey'] : ['Dr Granier', 'Dr Vidal', 'Dr Pons', 'Dr Mas'];
    const nom = nomEffecteur || `${eff.court} (${this.choisir(noms)})`;
    if (eff.visite && differeMin) {
      // Visite différée : le dossier se clôt, l'appelant rappellera si ça s'aggrave.
      dossier.effecteur = { type: decision, nom, statut: 'differe', engageA: this.now(), arriveeA: this.now() + differeMin * 60000, bilanA: null };
      this.journal(dossier, `${nom} : visite à domicile différée, passage vers ${this.heure(dossier.effecteur.arriveeA)}`);
      const v2 = v && v.attendu.priorite;
      const p = grave ? 1 : v2 === 'P2' ? 0.6 : 0.1;
      if (this.random() < p) {
        const [min, max] = grave ? [60000, 150000] : [300000, 900000];
        dossier.suivi = { rappelA: this.now() + min + this.random() * (max - min), grave };
      }
    } else if (eff.visite) {
      // La nuit, SOS Médecins est débordé : délais plus longs.
      const facteur = decision === 'sos' && this.estNuit() ? 1.5 : 1;
      dossier.effecteur = {
        type: decision, nom, statut: 'en_route', engageA: this.now(),
        arriveeA: this.now() + delaiS * 1000 * facteur * this.echelleTrajets, bilanA: null,
      };
      this.journal(dossier, `${dossier.effecteur.nom} : visite à domicile, arrivée vers ${this.heure(dossier.effecteur.arriveeA)}`);
    } else {
      // Sans visite : l'appelant rappellera peut-être (selon la gravité réelle).
      const priorite = (v && v.attendu.priorite) || 'P3';
      const p = grave ? 1 : (RAPPEL_CONSEIL[priorite] || RAPPEL_CONSEIL.P3)(decision);
      if (this.random() < p) {
        const [min, max] = grave ? [60000, 150000] : priorite === 'P2' ? [150000, 300000] : [200000, 400000];
        dossier.suivi = { rappelA: this.now() + min + this.random() * (max - min), grave };
      }
    }
    this.changed();
  }

  /**
   * Procédure « mort apparente » : le MR fait arrêter (ou ne pas débuter) le
   * massage devant des signes de mort évidente, et oriente vers le médecin
   * traitant (certificat de décès) puis les pompes funèbres. Les forces de
   * l'ordre sont à prévenir si la mort est suspecte ou la personne vivait seule.
   */
  mortApparente(operateurId, dossier, { enLigne, mortReelle, vSuspect, texte }) {
    dossier.suivi = null;
    dossier.mortApparente = { a: this.now(), justifiee: mortReelle };
    if (enLigne) {
      this.ligne(enLigne, 'MR', texte);
      this.plusTard(enLigne, () => this.ligne(enLigne, 'APPELANT', mortReelle
        ? this.choisir([
          'D\'accord… je m\'en doutais… Merci docteur, j\'appelle son médecin.',
          'Oui… il était tout froid… D\'accord, je ne touche à rien. Merci.',
          'D\'accord. Je vais prévenir la famille… et le médecin. Merci de m\'avoir aidé.',
        ])
        : 'Comment ça, plus rien à faire ?! Mais… vous êtes sûr ? Il faut envoyer quelqu\'un !'));
    }
    if (!mortReelle) {
      this.journal(dossier, '⚠ Procédure mort apparente alors que le patient n\'avait pas de signe de mort évidente');
      this.notifier('alerte', `⚠ Mort apparente déclarée à tort — dossier ${dossier.numero} : le patient n'avait pas de signe de mort évidente`, { dossierId: dossier.id, pour: 'MR' });
      // Le patient réellement en arrêt ou vivant : l'appelant rappellera.
      dossier.suivi = { rappelA: this.now() + 60000 + this.random() * 60000, grave: true };
    } else {
      this.journal(dossier, 'Procédure mort apparente : pas de réanimation, médecin traitant pour le certificat de décès, pompes funèbres ensuite');
      if (vSuspect && !(dossier.prevenus && dossier.prevenus.FDO)) {
        this.message(operateurId, 'Mort suspecte ou personne seule : pensez à prévenir les forces de l\'ordre (bouton FDO).');
      }
    }
    this.changed();
  }

  /** Visite de SOS Médecins ou du médecin de garde. */
  avancerEffecteur(dossier) {
    const e = dossier.effecteur;
    const now = this.now();
    if (e.statut === 'differe') {
      // Visite tardive : le médecin passe, sauf si l'appelant a rappelé entre-temps.
      if (now < e.arriveeA) return false;
      e.statut = 'termine';
      dossier.suivi = null;
      this.journal(dossier, `${e.nom} : visite effectuée, patient laissé à domicile`);
      return true;
    }
    if (dossier.statut === STATUT_DOSSIER.TERMINE || e.statut === 'termine' || e.statut === 'annule') return false;
    if (e.statut === 'en_route' && now >= e.arriveeA) {
      e.statut = 'sur_place';
      e.bilanA = now + (120000 + this.random() * 120000) * this.echelleTrajets;
      if (!dossier.secoursA) dossier.secoursA = now;
      this.journal(dossier, `${e.nom} sur place`);
      this.notifier('arrivee', `${e.nom} sur place — dossier ${dossier.numero}`, { dossierId: dossier.id });
      return true;
    }
    if (e.statut === 'sur_place' && now >= e.bilanA) {
      const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
      const etat = this.etatPatient(dossier);
      const grave = scenarios.estGrave(dossier.scenarioId, dossier.varianteId, etat);
      const priorite = (v && v.attendu.priorite) || 'P3';
      const examen = scenarios.bilan(dossier.scenarioId, dossier.varianteId, etat, 'complet');
      let demande;
      let suite;
      if (grave) {
        demande = 'Renfort SMUR';
        suite = 'Patient grave : demande l\'engagement d\'un SMUR et d\'un moyen de transport.';
        this.journal(dossier, `⚠ Effecteur libéral envoyé auprès d'un patient grave : ${e.nom} demande un SMUR`);
      } else if (priorite === 'P2') {
        demande = 'Transport';
        suite = 'Nécessite un passage aux urgences : demande une ambulance pour le transport.';
      } else {
        suite = 'Examen rassurant, ordonnance remise, patient laissé à domicile.';
      }
      e.statut = demande ? 'demande' : 'termine';
      dossier.bilans.push({
        id: `B${++this.state.seq.bilan}`, a: now, vehiculeId: null, vehicule: e.nom, type: grave ? 'flash' : 'effecteur',
        texte: `Visite médicale : ${examen}\n${suite}`, niveau: 'medical', demande: demande || 'Aucune', traite: !demande,
      });
      this.journal(dossier, `${e.nom} : ${suite}`);
      this.notifier(grave ? 'bilan_flash' : 'bilan', `${e.nom} : ${suite} — dossier ${dossier.numero}`, { dossierId: dossier.id });
      if (!demande) {
        const enLigne = this.state.appels.some((a) => a.dossierId === dossier.id && a.statut !== STATUT_APPEL.TERMINE);
        if (!enLigne && !this.moyensDuDossier(dossier.id).length) this.cloturerDossier(dossier.id, `Visite médicale (${e.nom}) : laissé à domicile`);
      }
      return true;
    }
    return false;
  }

  /** Après un conseil médical, l'appelant rappelle si ça ne va pas. */
  suiviConseil(dossier) {
    const suivi = dossier.suivi;
    if (this.now() < suivi.rappelA) return false;
    dossier.suivi = null;
    // Le médecin a changé d'avis entre-temps (moyen engagé, visite).
    const visiteEnCours = dossier.effecteur && ['en_route', 'sur_place', 'demande'].includes(dossier.effecteur.statut);
    if (this.moyensDuDossier(dossier.id).length || visiteEnCours
      || this.state.appels.some((a) => a.dossierId === dossier.id && a.statut !== STATUT_APPEL.TERMINE)) return false;
    if (dossier.effecteur && dossier.effecteur.statut === 'differe') {
      dossier.effecteur.statut = 'annule';
      this.journal(dossier, `${dossier.effecteur.nom} : visite différée en attente, l'appelant rappelle avant`);
    }
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const v = scenarios.trouverVariante(s, dossier.varianteId);
    // L'état s'aggrave : état « pire » du scénario, ou arrêt cardiaque.
    let annonce = '';
    const cl = scenarios.clinique(dossier.scenarioId, dossier.varianteId);
    if (suivi.grave && cl && cl.etats.pire && dossier.clinique && dossier.clinique.etat === cl.initial) {
      Object.assign(dossier.clinique, { etat: 'pire', depuisA: this.now() });
      dossier.clinique.historique.push({ a: this.now(), etat: 'pire' });
      annonce = cl.etats.pire.annonce || '';
    } else if (suivi.grave && !dossier.clinique) {
      const p = scenarios.profilVictime(s, v, null);
      if (p.conscience !== 'aucune' && this.random() < 0.5) {
        dossier.clinique = { etat: 'gen_acr', depuisA: this.now(), historique: [{ a: this.now(), etat: 'gen_acr' }] };
        annonce = this.choisir(degradation.annonces(scenarios.sexeVictime(s, v)));
      }
    }
    if (dossier.statut === STATUT_DOSSIER.TERMINE) {
      Object.assign(dossier, { statut: STATUT_DOSSIER.ACTIF, termineA: null, fin: null, classe: null });
      this.journal(dossier, 'Dossier rouvert : l\'appelant rappelle');
    }
    const premier = this.trouverAppel(dossier.appelIds[0]);
    const mr = this.seulementMR();
    const appel = this.nouvelAppel({
      telephone: dossier.appelant.rappel || (premier && premier.telephone) || this.numeroAleatoire(),
      type: TYPE_APPEL.RAPPEL,
      statut: mr ? STATUT_APPEL.REGULATION : STATUT_APPEL.ENTRANT,
      scenarioId: dossier.scenarioId,
      varianteId: dossier.varianteId,
    });
    Object.assign(appel, { dossierId: dossier.id, lieu: dossier.lieuReel, trait: dossier.trait || null, humeur: suivi.grave ? 'panique' : 'agace' });
    if (mr) { appel.transfereRmA = this.now(); dossier.statut = STATUT_DOSSIER.ATTENTE_RM; }
    appel.pitch = suivi.grave
      ? `Allô ?! J'ai appelé tout à l'heure, on m'a dit d'attendre, mais ça va beaucoup plus mal ! ${annonce}`.trim()
      : this.choisir(['Rebonjour, j\'ai appelé tout à l\'heure… ça ne passe pas, au contraire, ça empire. Qu\'est-ce que je fais ?',
        'Allô, c\'est encore moi… on a fait ce que le médecin a dit, mais ça ne va pas mieux du tout.']);
    dossier.appelIds.push(appel.id);
    this.journal(dossier, 'Rappel de l\'appelant après la décision médicale : l\'état ne s\'améliore pas');
    this.notifier('regulation', `Rappel après conseil médical — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return true;
  }

  // ---- Plan NOVI : afflux de victimes ---------------------------------------------

  creerNovi(dossier, modele) {
    const victimes = modele.victimes.map((x) => ({ ...x }));
    // La foule des impliqués (indemnes, choqués) s'ajoute aux victimes décrites.
    const foule = Math.round((modele.foule || 0) * (0.7 + this.random() * 0.6));
    for (let i = 0; i < foule; i++) victimes.push({ desc: this.impliqueAuHasard(), categorie: 'IMP' });
    for (let i = victimes.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [victimes[i], victimes[j]] = [victimes[j], victimes[i]];
    }
    dossier.novi = {
      titre: modele.titre.split(' — ')[0],
      declareA: null,
      reconnaissanceA: null,
      annonce: null,
      prochainBilanA: null,
      pmaA: null,
      pmaPret: false,
      termineA: null,
      victimes: victimes.map((x, i) => ({
        id: `V${i + 1}`, desc: x.desc, categorie: x.categorie, initiale: x.categorie, tri: null,
        statut: 'sur_place', vehicule: null, hopital: null, medicalise: false, a: null, connueA: null,
      })),
    };
  }

  /** Description d'un impliqué indemne (foule d'un afflux de victimes). */
  impliqueAuHasard() {
    const qui = this.choisir(['Homme ~20 ans', 'Homme ~35 ans', 'Homme ~50 ans', 'Homme ~70 ans', 'Femme ~25 ans', 'Femme ~40 ans',
      'Femme ~55 ans', 'Femme ~75 ans', 'Adolescent ~15 ans', 'Enfant ~9 ans']);
    const quoi = this.choisir(['indemne, choqué(e), tremble', 'indemne, pleure, cherche un proche', 'petite égratignure de la main, marche',
      'indemne, très angoissé(e), respire vite', 'contusion du genou, marche', 'indemne, calme, aide les secours',
      'indemne, mal à la tête après le choc émotionnel', 'indemne, veut rentrer chez lui/elle']);
    return `${qui}, ${quoi}`;
  }

  /** Nombre dit au premier bilan : exact s'il est petit, approximatif sinon. */
  static environ(n) {
    if (n <= 8) return String(n);
    if (n <= 12) return 'une dizaine';
    if (n <= 17) return 'une quinzaine';
    if (n <= 25) return 'une vingtaine';
    return 'une trentaine';
  }

  /** Le médecin régulateur (ou l'ARM) déclenche le plan NOVI. */
  declencherNovi(operateurId, dossierId) {
    const dossier = this.dossierCible(operateurId, dossierId);
    if (!dossier) return;
    if (dossier.noviDeclareA) {
      this.message(operateurId, 'Le plan NOVI est déjà déclenché pour ce dossier.');
      return;
    }
    dossier.noviDeclareA = this.now();
    const commune = (dossier.localisation && dossier.localisation.commune) || dossier.circonstances.commune || 'lieu à préciser';
    if (!dossier.novi) {
      this.journal(dossier, `Plan NOVI déclenché par ${this.nomOperateur(operateurId)} (une seule victime : déclenchement injustifié)`);
      this.notifier('novi', `Plan NOVI déclenché — ${commune} — dossier ${dossier.numero}`, { dossierId: dossier.id });
      this.changed();
      return;
    }
    dossier.novi.declareA = this.now();
    this.journal(dossier, `PLAN NOVI déclenché par ${this.nomOperateur(operateurId)} : DSM désigné, établissements alertés (CHU Lapeyronie, CH Béziers, CH Sète)`);
    this.mainCourante(`PLAN NOVI déclenché : ${dossier.novi.titre} à ${commune}`);
    this.notifier('novi', `PLAN NOVI déclenché : ${dossier.novi.titre} — ${commune}`, { dossierId: dossier.id });
    for (const service of ['SP', 'FDO']) if (!(dossier.prevenus && dossier.prevenus[service])) this.prevenir(operateurId, dossier.id, service);
    this.changed();
  }

  /** Catégorie de tri donnée à une victime (UA, UR, IMP, DCD). */
  trierVictime(operateurId, dossierId, victimeId, categorie) {
    const dossier = this.trouverDossier(dossierId);
    const x = dossier && dossier.novi && dossier.novi.victimes.find((y) => y.id === victimeId);
    if (!x || !x.connueA || !CATEGORIES_NOVI.includes(categorie) || x.statut !== 'sur_place') return;
    x.tri = categorie;
    this.journal(dossier, `Tri : ${x.id} classée ${categorie}`);
    this.changed();
  }

  /**
   * Évacue une victime avec un moyen sur place vers un hôpital (avec une
   * équipe médicale qui l'accompagne, éventuellement) ; sans hôpital, elle
   * est laissée sur place (impliqué) ou son décès est constaté.
   */
  evacuerVictime(operateurId, { dossierId, victimeId, vehiculeId, hopitalId, accompagnantId }) {
    const dossier = this.trouverDossier(dossierId);
    const novi = dossier && dossier.novi;
    const x = novi && novi.victimes.find((y) => y.id === victimeId);
    if (!x || x.statut !== 'sur_place') return;
    if (!novi.reconnaissanceA || !x.connueA) {
      this.message(operateurId, 'Aucun moyen sur place : les victimes ne sont pas encore abordées.');
      return;
    }
    if (!x.tri) {
      this.message(operateurId, `${x.id} : triez d'abord la victime (UA, UR, impliqué, décédé).`);
      return;
    }
    if (!hopitalId && vehiculeId) {
      this.message(operateurId, 'Évacuation impossible : choisissez un hôpital.');
      return;
    }
    if (!hopitalId) {
      x.statut = x.tri === 'DCD' ? 'decede' : 'laisse';
      x.a = this.now();
      this.journal(dossier, `${x.id} : ${x.statut === 'decede' ? 'décès constaté sur place' : 'laissée sur place (impliquée)'}`);
      if (x.categorie === 'UA' && x.statut !== 'decede') this.journal(dossier, `⚠ ${x.id} était une urgence absolue laissée sur place`);
      this.finirNoviSiTermine(dossier);
      this.changed();
      return;
    }
    const v = this.trouverVehicule(vehiculeId);
    const h = HOPITAUX.find((y) => y.id === hopitalId);
    const surPlace = (w) => w && w.dossierId === dossier.id && [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(w.statut);
    if (!h || !surPlace(v) || !TYPES_MOYENS[v.type].transporte) {
      this.message(operateurId, 'Évacuation impossible : choisissez un moyen de transport sur place et un hôpital.');
      return;
    }
    const acc = accompagnantId ? this.trouverVehicule(accompagnantId) : null;
    const accompagne = surPlace(acc) && acc !== v ? acc : null;
    this.transporter(v, dossier, h);
    v.mission.victimeId = x.id;
    if (accompagne) this.transporter(accompagne, dossier, h, undefined, v);
    Object.assign(x, {
      statut: 'evacuee', vehicule: accompagne ? `${v.nom} + ${accompagne.nom}` : v.nom, hopital: h.court, a: this.now(),
      medicalise: TYPES_MOYENS[v.type].medicalise || !!(accompagne && (TYPES_MOYENS[accompagne.type].medicalise || accompagne.type === 'VLSM')),
    });
    this.journal(dossier, `${x.id} (${x.tri}) évacuée par ${x.vehicule} vers ${h.court}`);
    if (x.categorie === 'UA' && !x.medicalise) this.journal(dossier, `⚠ ${x.id} : urgence absolue évacuée sans équipe médicale`);
    // Capacité d'accueil en urgence absolue des hôpitaux.
    const capacite = h.type === 'CHU' ? 6 : 3;
    const ua = novi.victimes.filter((y) => y.hopital === h.court && y.categorie === 'UA').length;
    if (x.categorie === 'UA' && ua > capacite) {
      this.journal(dossier, `⚠ ${h.court} : capacité d'accueil en urgence absolue dépassée (${ua} UA pour ${capacite} places)`);
      this.notifier('demande', `${h.court} saturé en urgences absolues — répartissez les victimes (dossier ${dossier.numero})`, { dossierId: dossier.id });
    }
    this.finirNoviSiTermine(dossier);
    this.changed();
  }

  /** Avancée de l'afflux : PMA, victimes qui s'aggravent faute d'évacuation. */
  avancerNovi(dossier) {
    const novi = dossier.novi;
    if (novi.termineA || !novi.reconnaissanceA || dossier.statut === STATUT_DOSSIER.TERMINE) return false;
    const now = this.now();
    let change = this.bilansVictimesNovi(dossier);
    const medical = this.moyensDuDossier(dossier.id).some((v) => BILANTEURS.includes(v.type)
      && [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(v.statut));
    // PMA : une fois le plan déclenché et une équipe médicale sur place.
    if (novi.declareA && medical && !novi.pmaA) {
      novi.pmaA = now + NOVI_PMA_MS * this.echelleTrajets;
      this.journal(dossier, 'Le DSM fait monter le poste médical avancé (PMA)');
      change = true;
    }
    if (novi.pmaA && !novi.pmaPret && now >= novi.pmaA) {
      novi.pmaPret = true;
      this.journal(dossier, 'PMA opérationnel : les victimes sont regroupées et prises en charge');
      this.notifier('novi', `PMA opérationnel — ${novi.titre} (dossier ${dossier.numero})`, { dossierId: dossier.id });
      change = true;
    }
    const ecoule = now - novi.reconnaissanceA;
    for (const x of novi.victimes) {
      if (x.statut !== 'sur_place') continue;
      const limiteUA = (medical ? NOVI_UA_SMUR_MS : NOVI_UA_MS) + (novi.pmaPret ? 600000 : 0);
      if (x.categorie === 'UA' && ecoule >= limiteUA) {
        Object.assign(x, { categorie: 'DCD', statut: 'decede', a: now, evitable: true });
        this.journal(dossier, `${x.id} décédée sur place faute d'évacuation`);
        this.notifier('novi', `Plan NOVI : ${x.id} est décédée sur place (urgence absolue non évacuée) — dossier ${dossier.numero}`, { dossierId: dossier.id });
        change = true;
      } else if (x.categorie === 'UR' && !novi.pmaPret && ecoule >= NOVI_UR_MS && !x.aggravee) {
        Object.assign(x, { categorie: 'UA', aggravee: true, desc: `${x.desc} — s'aggrave : pâle, pouls rapide, somnolent` });
        this.journal(dossier, `${x.id} s'aggrave (urgence relative devenue urgence absolue)`);
        change = true;
      }
    }
    if (change) this.finirNoviSiTermine(dossier);
    return change;
  }

  /** Toutes les victimes ont été prises en charge : bilan de l'afflux. */
  finirNoviSiTermine(dossier) {
    const novi = dossier.novi;
    if (novi.termineA || novi.victimes.some((x) => x.statut === 'sur_place')) return;
    novi.termineA = this.now();
    const vivants = novi.victimes.filter((x) => x.initiale !== 'DCD');
    const bienTriees = novi.victimes.filter((x) => x.tri && x.tri === x.initiale).length;
    const deces = novi.victimes.filter((x) => x.evitable).length;
    const uaSansMedical = novi.victimes.filter((x) => x.initiale === 'UA' && x.statut === 'evacuee' && !x.medicalise).length;
    novi.evaluation = {
      victimes: novi.victimes.length, bienTriees, deces, uaSansMedical, declare: !!novi.declareA,
      delaiDeclarationMin: novi.declareA ? Math.round((novi.declareA - dossier.creeA) / 60000) : null, vivants: vivants.length,
    };
    const texte = `Plan NOVI terminé — ${novi.titre} : tri correct ${bienTriees}/${novi.victimes.length}, `
      + `${deces} décès évitable${deces > 1 ? 's' : ''}, ${uaSansMedical} UA sans médicalisation, `
      + `${novi.declareA ? `plan déclenché à ${this.heure(novi.declareA)}` : 'plan NOVI jamais déclenché'}`;
    this.journal(dossier, texte);
    this.notifier('novi', `${texte} (dossier ${dossier.numero})`, { dossierId: dossier.id });
    dossier.orientation = 'Plan NOVI : victimes évacuées';
    dossier.bilans.forEach((b) => { b.traite = true; });
    for (const v of this.moyensDuDossier(dossier.id)) {
      if ([STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN, STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE].includes(v.statut)) this.rentrer(v);
    }
    this.terminerSiFini(dossier);
  }

  // ---- Session (hôte) et notifications ---------------------------------------------

  /** L'hôte règle la session : rythme des appels, pause. */
  reglerSession(operateurId, {
    rythmeAppels, pause, heureDebut, heureJeu, dateJeu, meteo, acrJour, acrNuit, botsArm, botsMr, botsMrBilans,
  }) {
    if (!this.hoteId || operateurId !== this.hoteId) {
      this.message(operateurId, 'Seul l\'hôte de la partie peut régler la session.');
      return;
    }
    const r = Number(rythmeAppels);
    const reglages = this.state.reglages;
    if (rythmeAppels !== undefined && Number.isFinite(r)) {
      const avant = reglages.rythmeAppels || 1;
      reglages.rythmeAppels = Math.min(RYTHME_APPELS[1], Math.max(RYTHME_APPELS[0], r));
      // Le prochain appel déjà programmé suit tout de suite le nouveau rythme
      // (sinon le réglage ne se ressent qu'après l'appel suivant, jusqu'à 3 min plus tard).
      const reste = this.prochainAppelA - this.now();
      if (reste > 0) this.prochainAppelA = this.now() + reste * (avant / reglages.rythmeAppels);
    }
    if (typeof pause === 'boolean') reglages.pause = pause;
    // Collègues simulés (ARM, médecins régulateurs).
    if (botsArm !== undefined || botsMr !== undefined || typeof botsMrBilans === 'boolean') {
      const b = reglages.bots = { arm: 0, mr: 0, mrBilans: false, ...(reglages.bots || {}) };
      const n = (x, max) => Math.min(max, Math.max(0, Math.round(Number(x) || 0)));
      if (botsArm !== undefined) b.arm = n(botsArm, 3);
      if (botsMr !== undefined) b.mr = n(botsMr, 2);
      if (typeof botsMrBilans === 'boolean') b.mrBilans = botsMrBilans;
      this.synchroniserBots();
    }
    // Part d'arrêts cardiaques (en %), le jour et la nuit.
    for (const [cle, val] of [['acrJour', acrJour], ['acrNuit', acrNuit]]) {
      const n = Number(String(val ?? '').replace(',', '.'));
      if (val === undefined || val === null || val === '' || !Number.isFinite(n)) continue;
      reglages[cle] = Math.round(Math.min(50, Math.max(0, n)) * 10) / 10;
      this.mainCourante(`Session : ${reglages[cle]} % d'arrêts cardiaques ${cle === 'acrJour' ? 'le jour' : 'la nuit'}`);
    }
    // Heure de jeu : « réelle » ou une heure de début (0 à 23).
    if (heureDebut === 'reelle') this.state.horloge.decalageMs = 0;
    else if (heureDebut !== undefined && Number.isInteger(Number(heureDebut)) && Number(heureDebut) >= 0 && Number(heureDebut) <= 23) {
      const maintenant = new Date(this.now());
      const cible = new Date(this.now());
      cible.setHours(Number(heureDebut), 0, 0, 0);
      this.state.horloge.decalageMs = cible.getTime() - maintenant.getTime();
      this.mainCourante(`Session : heure de jeu réglée sur ${String(heureDebut).padStart(2, '0')} h 00`);
    }
    // Heure (« HH:MM ») et date (« AAAA-MM-JJ ») précises, au choix de l'hôte.
    const hm = /^(\d{1,2}):(\d{2})$/.exec(String(heureJeu || ''));
    const jma = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateJeu || ''));
    if ((hm && Number(hm[1]) < 24 && Number(hm[2]) < 60) || jma) {
      const cible = this.dateJeu();
      if (jma) cible.setFullYear(Number(jma[1]), Number(jma[2]) - 1, Number(jma[3]));
      if (hm) cible.setHours(Number(hm[1]), Number(hm[2]), 0, 0);
      this.state.horloge.decalageMs = cible.getTime() - this.now();
      const date = cible.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      this.mainCourante(`Session : heure de jeu réglée sur ${date}, ${String(cible.getHours()).padStart(2, '0')} h ${String(cible.getMinutes()).padStart(2, '0')}`);
    }
    if (meteo && METEOS[meteo]) {
      const [min, max] = METEOS[meteo].duree;
      Object.assign(this.state.meteo, { type: meteo, depuisA: this.now(), jusquA: this.now() + min + this.random() * (max - min) });
      this.mainCourante(`Session : météo forcée — ${METEOS[meteo].label}`);
    }
    this.majIndisponibilites();
    // Effet immédiat : un rythme plus rapide rapproche le prochain appel.
    this.prochainAppelA = Math.min(this.prochainAppelA, this.now() + this.intervalleAppelMs());
    this.mainCourante(`Session : appels ${reglages.pause ? 'en pause' : `au rythme ×${reglages.rythmeAppels}`}`);
    this.changed();
  }

  /** L'hôte déclenche un afflux de victimes (entraînement). */
  simulerNovi(operateurId) {
    if (!this.hoteId || operateurId !== this.hoteId) {
      this.message(operateurId, 'Seul l\'hôte de la partie peut déclencher un afflux de victimes.');
      return;
    }
    if (this.noviActif()) {
      this.message(operateurId, 'Un afflux de victimes est déjà en cours.');
      return;
    }
    this.genererNovi();
  }

  /** Connexion réseau perdue : le joueur garde son poste le temps de revenir. */
  perteConnexion(operateurId) {
    const op = this.state.operateurs[operateurId];
    if (!op || !op.connecte) return;
    op.reseau = 'perdu';
    op.reseauPerduA = this.now();
    this.mainCourante(`${this.nomOperateur(operateurId)} : connexion perdue, reconnexion en cours…`);
    this.changed();
  }

  /**
   * Notification affichée aux joueurs (avec un son). `pour` : 'tous' ou
   * 'MR' (médecins régulateurs seulement).
   */
  notifier(type, texte, { dossierId = null, pour = 'tous', de = null } = {}) {
    const n = { id: ++this.state.seq.notif, a: this.now(), type, texte, dossierId, pour };
    if (de) n.de = de;
    this.state.notifications.push(n);
    if (this.state.notifications.length > 100) this.state.notifications.shift();
    return n;
  }

  /**
   * Interphone : un collègue n'a pas pu répondre, on lui laisse une demande de
   * rappel (motif court). Elle n'apparaît que chez lui, dans ses notifications.
   */
  demanderRappel(operateurId, a, motif) {
    const cible = this.state.operateurs[a];
    if (!cible || a === operateurId) return;
    const texte = String(motif || '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'sans motif précisé';
    this.notifier('rappel', `${this.nomOperateur(operateurId)} vous demande de le rappeler : ${texte}.`, { pour: a, de: operateurId });
    this.message(operateurId, `Demande de rappel laissée à ${this.nomOperateur(a)}.`);
    this.changed();
  }

  /**
   * Annonce à toute la salle (médecin régulateur ou hôte) : un message court
   * qui s'affiche sur tous les postes, avec accusé de lecture.
   */
  annoncerSalle(operateurId, texte) {
    const op = this.state.operateurs[operateurId];
    if (!op) return;
    if (op.fonction !== FONCTIONS.MR && operateurId !== this.hoteId) {
      this.message(operateurId, 'Les annonces à toute la salle sont réservées au médecin régulateur et à l\'hôte de la partie.');
      return;
    }
    const t = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!t) return;
    const n = this.notifier('annonce', t, { de: operateurId });
    n.lus = [];
    this.mainCourante(`Annonce à la salle de ${this.nomOperateur(operateurId)} : ${t}`);
    this.changed();
  }

  /** Accusé de lecture d'une annonce. */
  annonceLue(operateurId, notifId) {
    const n = this.state.notifications.find((x) => x.id === notifId && x.type === 'annonce');
    if (!n || n.de === operateurId || n.lus.includes(operateurId)) return;
    n.lus.push(operateurId);
    this.changed();
  }

  // ---- Divers -----------------------------------------------------------------

  /** Lieu de l'appel : une adresse réelle, commune tirée selon la population. */
  /**
   * Cadre de l'appel d'après le scénario, pour un lieu vraisemblable : la
   * plage sur le littoral, la randonnée dans l'arrière-pays, les vignes à
   * la campagne. null : n'importe où (au prorata de la population).
   */
  profilLieu(scenario, variante) {
    if (!scenario) return null;
    const texte = [scenario.titre, variante && variante.titre, (variante && variante.pitch) || scenario.pitch,
      variante ? scenarios.reponse(scenario.id, variante.id, 'lieu', null) : ''].join(' | ');
    if (/piscine|bassin|trampoline|karting|cité|bâtiment/i.test(texte.slice(String(scenario.titre).length))) return null;
    if (/jardin/i.test(texte.slice(String(scenario.titre).length)) && scenario.lieuType !== 'nature') return null;
    if (/plage|sable|méduse|\bvive\b|oursin|bodyboard|paddle|bord de mer|en mer\b|baigneur|front de mer/i.test(texte)) return 'littoral';
    if (/randonn|montagne|ravin|canyoning|parapent|égaré|gorges|falaise|spéléo|escalade/i.test(texte)) return 'montagne';
    if (/en pleine nature|vignes|vendange|tracteur|chass(e|eur)|bois de|forêt|centre équestre|ferme|vache|campagne|agricole/i.test(texte)
      || scenario.lieuType === 'nature') return 'campagne';
    return null;
  }

  /**
   * En pleine nature (randonnée, ravin, vignes…), la victime n'est pas à une
   * adresse du village : le lieu est déplacé de un à quelques kilomètres, sur
   * un sentier ou un chemin, et l'appelant le décrit par rapport au village.
   * La géolocalisation tombe alors en pleine nature.
   */
  horsAdresse(scenario, variante, lieu) {
    if (!lieu || !scenario || scenario.lieuType !== 'nature') return lieu;
    const profil = this.profilLieu(scenario, variante);
    if (!['montagne', 'campagne'].includes(profil)) return lieu;
    const R = (q) => (variante ? scenarios.reponse(scenario.id, variante.id, q, null) || '' : '');
    const texte = [variante && variante.titre, (variante && variante.pitch) || scenario.pitch, R('lieu'), R('acces')].join(' ');
    // Une maison, un mas, une ferme, une cité, une piscine : il y a une adresse.
    if (/\bmas\b|ferme|maison|portail|domicile|chez (nous|moi|lui|elle)|cuisine|garage|grange|jardin|cité|bâtiment|piscine|centre équestre|écurie|gîte|camping/i.test(texte)) return lieu;
    const montagne = profil === 'montagne';
    const eau = /rivière|rapide|kayak|canoë|pêch|hameçon|digue|\blac\b|berge/i.test(texte);
    const distance = montagne ? 2 + this.random() * 3 : 0.8 + this.random() * 1.4;
    const angle = this.random() * 2 * Math.PI;
    const lat = lieu.lat + (distance / 111) * Math.cos(angle);
    const lon = lieu.lon + (distance / (111 * Math.cos((lieu.lat * Math.PI) / 180))) * Math.sin(angle);
    const directions = ['au nord', 'au nord-est', 'à l\'est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l\'ouest', 'au nord-ouest'];
    const direction = directions[Math.round(angle / (Math.PI / 4)) % 8];
    const quoi = this.choisir(/canyon|gorges/i.test(texte) ? ['Fond des gorges, dans le canyon', 'Lit de la rivière, au fond des gorges']
      : eau
      ? ['Berge de la rivière', 'Bord de la rivière, sous le pont', 'Bord du lac, chemin de pêcheurs']
      : /vigne|vendang/i.test(texte) ? ['Chemin de terre dans les vignes', 'Parcelle de vigne, chemin d\'exploitation']
      : /chass|bois|forêt|battue/i.test(texte) ? ['Chemin forestier', 'Bois, piste de chasse', 'Piste en garrigue']
      : montagne
      ? ['Sentier de randonnée', 'Chemin forestier', 'Piste DFCI', 'Sentier balisé dans la colline']
      : ['Chemin de terre dans les vignes', 'Chemin agricole', 'Piste en garrigue', 'Bord de champ, chemin communal']);
    const km = distance < 1 ? 'à moins d\'un kilomètre' : `à environ ${Math.round(distance)} km`;
    return { adresse: `${quoi}, ${km} ${direction} du village`, commune: lieu.commune, lat, lon, horsAdresse: true };
  }

  tirerLieu(profil = null) {
    const toutes = geo.COMMUNES.filter((c) => geo.ADRESSES[c.code]);
    const filtre = PROFILS_LIEU[profil];
    const choix = filtre ? toutes.filter(filtre) : [];
    const communes = choix.length ? choix : toutes;
    // À la campagne et en montagne, les petites communes comptent autant que les bourgs.
    const poids = (c) => (filtre && profil !== 'littoral' ? Math.sqrt(c.population) : c.population);
    const total = communes.reduce((t, c) => t + poids(c), 0);
    let r = this.random() * total;
    const c = communes.find((x) => (r -= poids(x)) < 0) || communes[0];
    const liste = geo.ADRESSES[c.code];
    const [adresse, lat, lon] = liste[Math.floor(this.random() * liste.length)];
    return { adresse, commune: c.nom, lat, lon };
  }

  /** Remplace les repères du scénario ({adresse}, {commune}) par le lieu de l'appel. */
  texte(appel, t) {
    const lieu = (appel && appel.lieu) || { adresse: '1 place de la Comédie', commune: 'Montpellier' };
    const rue = String(lieu.adresse || '').replace(/^\d+\s*(bis|ter)?\s*,?\s*/i, '');
    return String(t).replace(/\{commune\}/g, lieu.commune).replace(/\{adresse\}/g, lieu.adresse).replace(/\{rue\}/g, rue);
  }

  /**
   * Un moyen en attente du bilan d'un VLM/VLSM/AR qui a été désengagé :
   * il passe son propre bilan.
   */
  debloquerBilan(dossier, victimeId = null) {
    if (!dossier || this.equipe(dossier, victimeId).some((x) => BILANTEURS.includes(x.type))) return;
    for (const v of this.equipe(dossier, victimeId)) {
      if (v.mission && v.mission.attendBilan) {
        v.mission.attendBilan = false;
        v.mission.bilanA = this.now();
      }
    }
  }

  /**
   * Les moyens ne sont pas tous disponibles en même temps et ça tourne :
   * un VSAV passe indisponible ou revient, une ASSU prend ou quitte la garde.
   */
  rotationMoyens() {
    const libres = (liste) => liste.filter((v) => v.statut === STATUT_VEHICULE.DISPONIBLE && !v.dossierId);
    const auHasard = (liste) => liste[Math.floor(this.random() * liste.length)];
    const tirage = this.random();
    if (tirage > 0.78) {
      // Une équipe SMUR immobilisée quelques minutes (il en reste toujours deux).
      const smur = libres(this.state.vehicules.filter((v) => ['VLM', 'AR'].includes(v.type)));
      if (smur.length <= 2) return;
      const v = auHasard(smur);
      const raison = auHasard(RAISONS_SMUR_INDISPO);
      const [min, max] = INDISPO_SMUR_MS;
      Object.assign(v, { statut: STATUT_VEHICULE.INDISPONIBLE, raison, depuisA: this.now(), retourDispoA: this.now() + min + this.random() * (max - min) });
      this.mainCourante(`${v.nom} indisponible — ${raison} (retour vers ${this.heure(v.retourDispoA)})`);
    } else if (tirage < 0.4) {
      const bases = [...new Set(this.state.vehicules.filter((v) => v.type === 'VSAV').map((v) => v.base))];
      const base = auHasard(bases);
      const vsav = this.state.vehicules.filter((v) => v.type === 'VSAV' && v.base === base);
      const indispo = vsav.filter((v) => v.statut === STATUT_VEHICULE.INDISPONIBLE);
      const dispo = libres(vsav);
      if (indispo.length && (this.random() < 0.5 || dispo.length < 2)) {
        const v = auHasard(indispo);
        Object.assign(v, { statut: STATUT_VEHICULE.DISPONIBLE, depuisA: this.now() });
        this.mainCourante(`${v.nom} (${v.base}) de nouveau disponible`);
      } else if (dispo.length >= 2) {
        const v = auHasard(dispo);
        Object.assign(v, { statut: STATUT_VEHICULE.INDISPONIBLE, depuisA: this.now() });
        this.mainCourante(`${v.nom} (${v.base}) indisponible`);
      }
    } else {
      const secteurs = [...new Set(this.state.vehicules.filter((v) => v.type === 'ASSU').map((v) => v.secteur))];
      const secteur = auHasard(secteurs);
      const assu = this.state.vehicules.filter((v) => v.type === 'ASSU' && v.secteur === secteur);
      const sortante = auHasard(libres(assu));
      const entrante = auHasard(assu.filter((v) => v.statut === STATUT_VEHICULE.HORS_GARDE));
      if (!sortante || !entrante) return;
      Object.assign(sortante, { statut: STATUT_VEHICULE.HORS_GARDE, garde: false, depuisA: this.now() });
      Object.assign(entrante, { statut: STATUT_VEHICULE.DISPONIBLE, garde: true, depuisA: this.now() });
      this.mainCourante(`Secteur ASSU ${secteur} : ${entrante.nom} prend la garde, ${sortante.nom} la quitte`);
    }
    if (this.aleas) this.mouvementsLits();
    this.changed();
  }

  /** Des lits se libèrent, d'autres se remplissent (sorties, admissions). */
  mouvementsLits() {
    const services = [];
    for (const [hopitalId, parService] of Object.entries(this.state.lits)) {
      for (const service of Object.keys(parService)) services.push([hopitalId, service]);
    }
    for (let i = 0; i < 2 && services.length; i++) {
      const [hopitalId, service] = services[Math.floor(this.random() * services.length)];
      const h = HOPITAUX.find((x) => x.id === hopitalId);
      const avant = this.state.lits[hopitalId][service];
      // Un peu plus de sorties que d'admissions : les lits pris par le SAMU se libèrent.
      const apres = Math.max(0, Math.min(lits.litsMax(h, service), avant + (this.random() < 0.55 ? 1 : -1)));
      if (apres === avant) continue;
      this.state.lits[hopitalId][service] = apres;
      if (apres === 0) this.mainCourante(`${h.court} : ${LIBELLES_SERVICES[service]} complet(e), plus de lit`);
      else if (avant === 0) this.mainCourante(`${h.court} : un lit se libère en ${LIBELLES_SERVICES[service]}`);
    }
  }

  // ---- Avis du spécialiste d'astreinte, accord et orientation ----------------

  /** Filière (USIC, UNV, déchocage…) dont relève le patient du dossier, ou null. */
  filiereDossier(dossier) {
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const v = scenarios.trouverVariante(s, dossier.varianteId);
    if (!v) return null;
    const etat = this.etatPatient(dossier);
    return lits.filiere({
      motif: v.attendu.motif,
      priorite: v.attendu.priorite,
      grave: scenarios.estGrave(dossier.scenarioId, dossier.varianteId, etat),
      age: lits.ageAns(scenarios.reponse(dossier.scenarioId, dossier.varianteId, 'age', etat)),
      force: v.filiere || null,
      bilan: scenarios.bilan(dossier.scenarioId, dossier.varianteId, etat, 'complet'),
    });
  }

  /** Ligne de l'échange téléphonique avec le spécialiste. */
  ligneAvis(dossier, qui, texte) {
    dossier.avis.lignes.push({ a: this.now(), qui, texte });
  }

  /**
   * Le régulateur appelle le service d'un établissement pour y adresser son
   * patient : le spécialiste de garde décroche (ou le service est plein).
   */
  /**
   * Le service choisi convient-il au patient (voir lits.compatibilite) ?
   * Renvoie { verdict, requis } : requis est le service plausible.
   */
  compatibiliteService(dossier, service, victimeId = null) {
    const victime = victimeId && dossier.victimes && dossier.victimes.find((x) => x.id === victimeId);
    const plausible = this.orientationPlausible(dossier, victime ? victimeId : null);
    const etat = this.etatPatient(dossier);
    const age = victime && !victime.principale ? null : lits.ageAns(scenarios.reponse(dossier.scenarioId, dossier.varianteId, 'age', etat));
    const grave = victime && !victime.principale ? !!victime.grave : scenarios.estGrave(dossier.scenarioId, dossier.varianteId, etat);
    const verdict = lits.compatibilite({ requis: plausible.service, service, age, arret: this.enArret(dossier), grave });
    return { verdict, requis: plausible.service };
  }

  /** Ce que dit un service à qui on adresse un patient qui ne relève pas de lui. */
  texteMauvaiseOrientation(verdict, requis, libS, h, specialiste) {
    const bon = LIBELLES_SERVICES[requis] || 'urgences';
    if (verdict === 'absurde') {
      return `${cap(specialiste)} de ${h.court} : vous plaisantez ?! Ce patient n'a rien à faire en ${libS.toLowerCase()} ! Il relève de : ${bon.toLowerCase()}. Rappelez le bon service, on ne le prend pas.`;
    }
    return `${cap(specialiste)} de ${h.court} : ce patient ne relève pas de notre service. Adressez-le plutôt en ${bon.toLowerCase()}.`;
  }

  appelerService(operateurId, dossierId, hopitalId, service = null) {
    const dossier = this.trouverDossier(dossierId);
    const h = HOPITAUX.find((x) => x.id === hopitalId);
    if (!dossier || !h || dossier.statut === STATUT_DOSSIER.TERMINE) return;
    if (dossier.avis && dossier.avis.statut === 'en_cours') {
      this.message(operateurId, 'Un échange avec un service est déjà en cours pour ce dossier.');
      return;
    }
    const bilan = dossier.bilans.slice().reverse().find((b) => b.type === 'complet') || dossier.bilans.slice().reverse().find((b) => b.type === 'flash');
    if (!bilan) {
      this.message(operateurId, 'Pas encore de bilan : attendez le bilan de l\'équipe sur place avant d\'appeler un service.');
      return;
    }
    // Le service choisi par le régulateur (à défaut, celui dont relève le patient).
    const serv = service ? this.serviceChoisi(h, service) : (this.orientationPlausible(dossier).service || this.serviceChoisi(h, null));
    const f = Object.keys(lits.FILIERES).find((k) => lits.FILIERES[k].service === serv) || null;
    const fil = f && lits.FILIERES[f];
    const libService = fil ? LIBELLES_SERVICES[fil.service] : (LIBELLES_SERVICES[serv] || 'urgences');
    const compat = this.compatibiliteService(dossier, serv);
    dossier.avis = {
      hopitalId, hopital: h.court, filiere: f, code: serv, service: libService, specialiste: fil ? fil.specialiste : 'médecin des urgences',
      statut: 'en_cours', etape: 'decroche', lignes: [], choix: null, erreurs: [], operateurId, compat,
    };
    this.journal(dossier, `Appel de ${libService} de ${h.court} par ${this.nomOperateur(operateurId)}`);
    this.ligneAvis(dossier, 'SAMU', `Bonjour, SAMU 34, médecin régulateur. J'aurais besoin ${fil ? `du ${fil.specialiste}` : 'des urgences'} pour un patient.`);
    this.changed();
    this.schedule(() => this.decrocheService(dossier, h, f, bilan), this.aleas ? 6000 + this.random() * 9000 : 2000);
  }

  decrocheService(dossier, h, f, bilan) {
    const avis = dossier.avis;
    if (!avis || avis.statut !== 'en_cours' || avis.hopitalId !== h.id) return;
    const fil = f && lits.FILIERES[f];
    const compat = avis.compat || { verdict: 'ok' };
    if (['absurde', 'pas_pour_nous'].includes(compat.verdict)) {
      const texte = this.texteMauvaiseOrientation(compat.verdict, compat.requis, avis.service, h, avis.specialiste);
      if (compat.verdict === 'absurde') {
        this.notifier('demande', `${h.court} vous a envoyé balader : mauvaise orientation — dossier ${dossier.numero}`, { dossierId: dossier.id, pour: 'MR' });
        dossier.erreursOrientation = (dossier.erreursOrientation || 0) + 1;
      }
      this.finAvis(dossier, 'refus', texte);
      return;
    }
    if (compat.verdict === 'discutable') {
      this.ligneAvis(dossier, 'SPECIALISTE', `Hmm… ce patient relèverait plutôt de : ${(LIBELLES_SERVICES[compat.requis] || 'urgences').toLowerCase()}. Mais bon, je vous écoute.`);
    }
    if (!fil) {
      // Pas de filière : les urgences générales acceptent (s'il y en a).
      if (!h.services.includes('SAU') && !h.services.includes('SAU_PED')) {
        this.finAvis(dossier, 'refus', `Ici ${h.court} : nous n'avons pas de service d'urgences ouvert pour ce type de patient, voyez un autre établissement.`);
      } else {
        this.finAvis(dossier, 'accord', 'Urgences, je vous écoute… D\'accord, envoyez-le-nous.');
      }
      return;
    }
    if (!h.services.includes(fil.service)) {
      this.finAvis(dossier, 'refus', `Ici le standard de ${h.court} : nous n'avons pas de service ${avis.service} dans l'établissement.`);
      return;
    }
    const places = (this.state.lits[h.id] || {})[fil.service] ?? 0;
    if (places <= 0) {
      const autre = HOPITAUX.find((x) => x.id !== h.id && ((this.state.lits[x.id] || {})[fil.service] || 0) > 0);
      this.finAvis(dossier, 'refus', `${cap(fil.specialiste)} de ${h.court} : désolé, nous sommes complets, je n'ai plus de lit.${autre ? ` Voyez avec ${autre.court}, ils avaient de la place.` : ' Voyez avec un autre établissement.'}`);
      return;
    }
    avis.bilan = bilan.texte;
    avis.etape = 'presentation';
    this.ligneAvis(dossier, 'SPECIALISTE', `${cap(fil.specialiste)} de ${h.court}, je vous écoute. Présentez-moi le patient.`);
    avis.choix = this.choixPresentation(dossier, f, bilan.texte);
    this.changed();
  }

  /** Trois façons de présenter le patient : la bonne, une trop vague, une erronée. */
  choixPresentation(dossier, f, bilanTexte) {
    const s = scenarios.trouverScenario(dossier.scenarioId);
    const v = scenarios.trouverVariante(s, dossier.varianteId);
    const age = scenarios.reponse(dossier.scenarioId, dossier.varianteId, 'age', this.etatPatient(dossier));
    // Le bilan d'un autre patient de la même filière (confusion de dossiers).
    const autres = [];
    for (const s2 of scenarios.SCENARIOS) {
      for (const v2 of s2.variantes) {
        if (v2 === v || !v2.bilan) continue;
        const grave2 = ['P0', 'P1'].includes(v2.attendu.priorite);
        if (lits.filiere({ motif: v2.attendu.motif, priorite: v2.attendu.priorite, grave: grave2, age: null, bilan: v2.bilan, force: v2.filiere || null }) === f) autres.push(v2.bilan);
      }
    }
    const autre = autres.length ? autres[Math.floor(this.random() * autres.length)] : 'Patient stable, sans particularité.';
    const choix = [
      { id: 'complete', texte: bilanTexte },
      { id: 'vague', texte: `${String(age || '').replace(/\.$/, '')}… pour ${v ? v.titre.toLowerCase() : 'un malaise'}. Je n'ai pas tous les détails.` },
      { id: 'erronee', texte: autre },
    ];
    // Ordre au hasard.
    return choix.map((c) => ({ c, r: this.random() })).sort((a, b) => a.r - b.r).map((x) => x.c);
  }

  /** Le régulateur répond au spécialiste (présentation, puis question clé). */
  repondreAvis(operateurId, dossierId, choixId) {
    const dossier = this.trouverDossier(dossierId);
    const avis = dossier && dossier.avis;
    if (!avis || avis.statut !== 'en_cours' || !avis.choix) return;
    const choix = avis.choix.find((c) => c.id === choixId);
    if (!choix) return;
    avis.choix = null;
    this.ligneAvis(dossier, 'SAMU', choix.texte);
    const f = avis.filiere;
    const fil = lits.FILIERES[f];
    const plusTard = (fn) => this.schedule(fn, this.aleas ? 3000 + this.random() * 3000 : 1500);
    if (avis.etape === 'presentation') {
      if (choixId === 'vague') {
        plusTard(() => {
          this.ligneAvis(dossier, 'SPECIALISTE', 'C\'est un peu court… Il me faut l\'âge, les antécédents, les constantes et l\'examen. Reprenez.');
          avis.choix = this.choixPresentation(dossier, f, avis.bilan);
          this.changed();
        });
      } else {
        if (choixId === 'erronee') avis.erreurs.push('présentation d\'un autre patient');
        plusTard(() => {
          avis.etape = 'question';
          this.ligneAvis(dossier, 'SPECIALISTE', fil.question.texte);
          avis.choix = [...fil.question.options, { id: 'verifier', texte: 'Je ne sais pas, je vérifie auprès de l\'équipe et je vous rappelle.' }];
          this.changed();
        });
      }
      this.changed();
      return;
    }
    if (avis.etape === 'question') {
      if (choixId === 'verifier') {
        plusTard(() => this.finAvis(dossier, 'attente', 'D\'accord, rappelez-moi quand vous avez l\'information.'));
        this.changed();
        return;
      }
      const etat = this.etatPatient(dossier);
      const R = (q) => scenarios.reponse(dossier.scenarioId, dossier.varianteId, q, etat);
      let vrai = lits.verite(f, {
        bilan: avis.bilan, heureDebut: R('heure_debut'), depuis: R('depuis'),
        grave: scenarios.estGrave(dossier.scenarioId, dossier.varianteId, etat),
      });
      // ECG télétransmis : c'est le tracé qui fait foi.
      const ecg = dossier.bilans.find((b) => b.ecg);
      if (f === 'USIC' && ecg) vrai = /^st_/.test(ecg.ecg.trace) ? 'st_plus' : ecg.ecg.trace === 'normal' ? 'pas_ecg' : 'st_moins';
      if (vrai && choixId !== vrai) avis.erreurs.push(`réponse inexacte à « ${fil.question.texte} »`);
      plusTard(() => {
        const places = this.state.lits[avis.hopitalId] || {};
        if ((places[fil.service] ?? 0) <= 0) {
          this.finAvis(dossier, 'refus', 'Attendez… on vient de me prendre mon dernier lit. Je suis désolé, voyez ailleurs.');
          return;
        }
        places[fil.service] -= 1;
        this.finAvis(dossier, 'accord', lits.decision(f, choixId));
      });
      this.changed();
    }
  }

  finAvis(dossier, statut, texte) {
    const avis = dossier.avis;
    avis.statut = statut;
    avis.choix = null;
    this.ligneAvis(dossier, 'SPECIALISTE', texte);
    if (statut === 'accord') {
      dossier.accord = { hopitalId: avis.hopitalId, filiere: avis.filiere, service: avis.code || null, a: this.now(), erreurs: avis.erreurs.slice() };
      const fil = avis.filiere && lits.FILIERES[avis.filiere];
      this.journal(dossier, `Accord de ${avis.hopital} (${avis.service})${fil && fil.alerte ? ` — ${fil.alerte}` : ''}${avis.erreurs.length ? ` — transmission à revoir : ${avis.erreurs.join(', ')}` : ''}`);
    } else {
      this.journal(dossier, `${avis.hopital} (${avis.service}) : ${statut === 'refus' ? 'refus' : 'en attente d\'informations'}`);
    }
    this.changed();
  }

  mainCourante(texte) {
    this.state.mainCourante.push({ a: this.now(), texte });
    if (this.state.mainCourante.length > 100) this.state.mainCourante.shift();
  }

  heure(ms) {
    const d = this.dateJeu(ms);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  /** Message d'information pour un opérateur (affiché dans sa barre d'état). */
  message(operateurId, texte) {
    this.operateur(operateurId).message = { a: this.now(), texte };
    this.changed();
  }

  /**
   * Numéro d'un nouvel appelant : jamais celui d'un autre appelant de la
   * partie (un même numéro, c'est la même personne, pour la même affaire).
   */
  numeroAleatoire() {
    const r = () => String(Math.floor(this.random() * 100)).padStart(2, '0');
    const pris = new Set([
      ...this.state.appels.map((a) => a.telephone),
      ...this.state.dossiers.flatMap((d) => [d.appelant && d.appelant.telephone, d.appelant && d.appelant.rappel]),
    ].filter(Boolean).map((t) => String(t).replace(/\D/g, '')));
    let n = '';
    for (let i = 0; i < 50; i++) {
      n = `0${this.random() < 0.7 ? 6 : 7} ${r()} ${r()} ${r()} ${r()}`;
      if (!pris.has(n.replace(/\D/g, ''))) return n;
    }
    // Hasard déterministe (tests) : numéro suivant le dernier attribué.
    const seq = (this.state.seq.numero = (this.state.seq.numero || 0) + 1);
    return `06 ${String(10 + (seq % 90)).padStart(2, '0')} ${String(Math.floor(seq / 90) % 100).padStart(2, '0')} 00 ${String(seq % 100).padStart(2, '0')}`;
  }

  changed(evenement) {
    this.emit('change', evenement || null);
  }
}

module.exports = {
  GameEngine,
  FONCTIONS,
  BILANTEURS,
  STATUT_APPEL,
  STATUT_DOSSIER,
  STATUT_VEHICULE,
  TYPE_APPEL,
  CHAMPS_DOSSIER,
};
