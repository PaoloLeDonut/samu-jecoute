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
const { composerBilan, niveauBilan } = require('./scenarios/bilans');
const { ONGLETS_DOSSIER, CHAMPS_DOSSIER, dossierVide } = require('./formulaire');
const geo = require('./geo');
const { HOPITAUX, LIBELLES_SERVICES } = require('./hopitaux');
const moyens = require('./moyens');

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
const BILANTEURS = ['VLM', 'VLSM', 'AR', 'AR_PED', 'HELI'];
const FONCTIONS = { ARM: 'ARM', MR: 'MR' };
const REPORT_BILAN_MS = 15000; // bilan secouriste reporté tant que la demande de SMUR n'est pas tranchée
const RECHERCHE_CITOYEN_MS = [15000, 35000]; // l'application cherche un citoyen sauveteur
const ARRIVEE_CITOYEN_MS = [80000, 220000]; // il court jusqu'à la victime
const POSE_DAE_CITOYEN_MS = 40000;
const REPONSE_PARTENAIRE_MS = [15000, 45000]; // CODIS, CIC, CORG accusent réception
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
// Humeur de l'appelant, tirée à chaque appel : ses réponses changent de ton.
const HUMEURS = [['normale', 45], ['panique', 25], ['agace', 12], ['sourd', 8], ['calme', 10]];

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
    this.intervalleAppelsMs = opts.intervalleAppelsMs || [40000, 90000];
    this.echelleTrajets = opts.echelleTrajets ?? 0.5;
    // Opérateur hôte de la partie : lui seul règle la session (rythme des appels).
    this.hoteId = opts.hoteId || null;
    this.recents = []; // derniers scénarios tirés (pour varier)
    this.state = {
      appels: [],
      dossiers: [],
      vehicules: moyens.creerFlotte(this.random),
      operateurs: {},
      seq: { appel: 0, dossier: 0, bilan: 0, notif: 0 },
      mainCourante: [], // événements généraux (disponibilité des moyens…)
      notifications: [], // alertes affichées aux joueurs (arrivée SMUR, bilan…)
      reglages: { rythmeAppels: 1, pause: false },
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
    for (const v of this.state.vehicules) if (v.mission && this.avancerVehicule(v)) change = true;
    for (const d of this.state.dossiers) if (d.clinique && this.evolutionClinique(d)) change = true;
    for (const d of this.state.dossiers) {
      if (d.citoyens && this.avancerCitoyens(d)) change = true;
      if (d.prevenus && this.reponsesPartenaires(d)) change = true;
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
    } else if (this.now() >= this.prochainAppelA) {
      // Que des médecins régulateurs connectés : un ARM « automatique »
      // décroche et leur transfère les appels.
      if (this.seulementMR()) this.genererAppelRegulation();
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
    const n = Math.max(1, Object.values(this.state.operateurs).filter((o) => o.connecte).length);
    const [min, max] = this.intervalleAppelsMs;
    return (min + this.random() * (max - min)) / n / this.state.reglages.rythmeAppels;
  }

  // ---- Lecture de l'état ------------------------------------------------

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
    };
  }

  /** Données fixes (listes, communes, hôpitaux…), envoyées une seule fois. */
  getReferentiel() {
    return {
      catalog: { ...catalog, ONGLETS_DOSSIER },
      communes: geo.COMMUNES.map(({ nom, cp, lat, lon }) => ({ nom, cp, lat, lon })),
      hopitaux: HOPITAUX,
      services: LIBELLES_SERVICES,
      typesMoyens: TYPES_MOYENS,
      familles: moyens.FAMILLES,
      echelleTrajets: this.echelleTrajets,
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

  // ---- Actions ----------------------------------------------------------

  /** Point d'entrée unique pour toutes les actions des joueurs. */
  dispatch(operateurId, action) {
    if (!action || typeof action.type !== 'string') return;
    this.operateur(operateurId);
    const handler = {
      CONNEXION: () => this.connecter(operateurId, action),
      DECONNEXION: () => this.deconnecter(operateurId),
      APPEL_SUIVANT: () => this.appelSuivant(operateurId),
      PRENDRE_REGULATION: () => this.prendreRegulation(operateurId, action.appelId),
      METTRE_EN_ATTENTE: () => this.mettreEnAttente(operateurId),
      REPRENDRE_APPEL: () => this.reprendreAppel(operateurId, action.appelId),
      RACCROCHER: () => this.raccrocher(operateurId),
      TRANSFERER_RM: () => this.transfererRM(operateurId),
      CONTRE_APPEL: () => this.contreAppel(operateurId, action.dossierId),
      POSER_QUESTION: () => this.poserQuestion(operateurId, action.questionId),
      MAJ_DOSSIER: () => this.majDossier(action.dossierId, { [action.champ]: action.valeur }),
      MAJ_DOSSIER_MULTI: () => this.majDossier(action.dossierId, action.champs, true),
      DONNER_CONSIGNE: () => this.donnerConsigne(operateurId, action.consigneId),
      LOCALISER: () => this.localiser(action.dossierId, action),
      ENGAGER_MOYEN: () => this.engagerMoyen(operateurId, action.vehiculeId, action.dossierId),
      ORIENTER: () => this.orienter(operateurId, action, action.hopitalId || null),
      ACQUITTER_BILAN: () => this.acquitterBilan(operateurId, action.dossierId, action.bilanId),
      REFUSER_SMUR: () => this.acquitterBilan(operateurId, action.dossierId, action.bilanId),
      PREVENIR: () => this.prevenir(operateurId, action.dossierId, action.service),
      ALERTER_CITOYENS: () => this.alerterCitoyens(operateurId, action.dossierId),
      REGLER_SESSION: () => this.reglerSession(operateurId, action),
      LIBERER_MOYEN: () => this.libererMoyen(action.vehiculeId),
      CLOTURER_DOSSIER: () => this.cloturerDossier(action.dossierId, `Clôturé par ${this.nomOperateur(operateurId)}`),
      REOUVRIR_DOSSIER: () => this.reouvrirDossier(action.dossierId),
      SIMULER_APPEL: () => this.genererAppel(),
    }[action.type];
    if (handler) handler();
  }

  operateur(id) {
    if (!this.state.operateurs[id]) {
      this.state.operateurs[id] = {
        id, nom: '', prenom: '', fonction: FONCTIONS.ARM, connecte: false, appelActifId: null, message: null,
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
    op.connecte = true;
    // Poste : ARM-01, ARM-02, MR-01… dans l'ordre de connexion.
    if (!op.poste || !op.poste.startsWith(op.fonction)) {
      this.state.seq.postes = this.state.seq.postes || {};
      const n = (this.state.seq.postes[op.fonction] || 0) + 1;
      this.state.seq.postes[op.fonction] = n;
      op.poste = `${op.fonction}-${String(n).padStart(2, '0')}`;
    }
    this.mainCourante(`${this.nomOperateur(operateurId)} connecté(e) (${op.fonction})`);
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
      const dossier = this.trouverDossier(appel.dossierId);
      if (dossier && op.fonction === FONCTIONS.MR && dossier.statut === STATUT_DOSSIER.ACTIF) {
        dossier.statut = STATUT_DOSSIER.ATTENTE_RM;
      }
    }
    op.appelActifId = null;
    op.connecte = false;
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
  seulementMR() {
    const connectes = Object.values(this.state.operateurs).filter((o) => o.connecte);
    return connectes.length > 0 && connectes.every((o) => o.fonction === FONCTIONS.MR);
  }

  /** Tire le scénario d'un nouvel appel, en évitant les plus récents. */
  tirerScenario() {
    const tirage = scenarios.tirerScenario(this.random, this.recents);
    this.recents = [tirage.scenario.id, ...this.recents].slice(0, 12);
    return tirage;
  }

  genererAppel() {
    const { scenario, variante } = this.tirerScenario();
    const appel = this.nouvelAppel({
      telephone: this.numeroAleatoire(),
      type: TYPE_APPEL.INITIAL,
      statut: STATUT_APPEL.ENTRANT,
      scenarioId: scenario.id,
      varianteId: variante.id,
    });
    appel.lieu = this.lieuScenario(scenario);
    appel.humeur = this.tirerHumeur(scenario);
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  /** Lieu de l'appel : un établissement pour les transferts, sinon une adresse au hasard. */
  lieuScenario(scenario) {
    const origines = (scenario.origines || []).map((id) => HOPITAUX.find((h) => h.id === id)).filter(Boolean);
    if (!origines.length) return this.tirerLieu();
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
  avecHumeur(humeur, texte) {
    const choisir = (liste) => liste[Math.floor(this.random() * liste.length)];
    const t = String(texte);
    if (humeur === 'panique') {
      const debut = this.random() < 0.35 ? choisir(['Euh… ', 'Je… je sais pas… attendez… ', 'Mon Dieu… ', 'Attendez, attendez… ']) : '';
      const fin = this.random() < 0.25 ? choisir([' Faites vite, s\'il vous plaît !', ' Dépêchez-vous !', ' J\'ai peur…']) : '';
      return `${debut}${t}${fin}`;
    }
    if (humeur === 'agace' && this.random() < 0.3) {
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
  genererAppelRegulation() {
    const { scenario, variante } = this.tirerScenario();
    const appel = this.nouvelAppel({
      telephone: this.numeroAleatoire(),
      type: TYPE_APPEL.INITIAL,
      statut: STATUT_APPEL.REGULATION,
      scenarioId: scenario.id,
      varianteId: variante.id,
    });
    appel.lieu = this.lieuScenario(scenario);
    appel.humeur = this.tirerHumeur(scenario);
    appel.decrocheA = this.now();
    appel.transfereRmA = this.now();
    const dossier = this.creerDossier(appel, 'ARM-AUTO');
    appel.dossierId = dossier.id;
    const rep = (q) => this.texte(appel, scenarios.reponse(scenario.id, variante.id, q, this.etatPatient(dossier)));
    this.ligne(appel, 'ARM', 'Le SAMU, j\'écoute.');
    this.ligne(appel, 'APPELANT', scenarios.pitch(scenario.id, variante.id));
    this.ligne(appel, 'ARM', 'Quelle est l\'adresse exacte, et la commune ?');
    this.ligne(appel, 'APPELANT', `${rep('adresse')} ${rep('commune')}`);
    this.ligne(appel, 'ARM', 'Est-ce que la personne est consciente ? Est-ce qu\'elle respire ?');
    this.ligne(appel, 'APPELANT', `${rep('conscient')} ${rep('respire')}`);
    this.ligne(appel, 'ARM', 'Quel âge a-t-elle ?');
    this.ligne(appel, 'APPELANT', rep('age'));
    this.ligne(appel, 'ARM', 'Je vous passe le médecin régulateur, restez en ligne.');
    this.ligne(appel, 'SYSTEME', 'Transféré en régulation médicale');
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
    dossier.regulation.resume = `ARM : « ${scenarios.pitch(scenario.id, variante.id)} »`;
    dossier.statut = STATUT_DOSSIER.ATTENTE_RM;
    dossier.transfertRmA = this.now();
    this.journal(dossier, 'Transféré en régulation médicale par l\'ARM');
    this.notifier('regulation', `Appel à réguler (${dossier.regulation.priorite}) : ${dossier.regulation.motif}`, { dossierId: dossier.id, pour: 'MR' });
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  /** Le médecin régulateur choisit un appel dans la file « En attente RM ». */
  prendreRegulation(operateurId, appelId) {
    if (!this.estMR(operateurId) || this.appelActif(operateurId)) return;
    const appel = this.trouverAppel(appelId);
    if (!appel || appel.statut !== STATUT_APPEL.REGULATION) return;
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
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', scenarios.pitch(appel.scenarioId, appel.varianteId)));
  }

  appelSuivant(operateurId) {
    if (this.estMR(operateurId) || this.appelActif(operateurId)) return;
    const appel = this.state.appels
      .filter((a) => a.statut === STATUT_APPEL.ENTRANT)
      .sort((a, b) => a.recuA - b.recuA)[0];
    if (!appel) return;
    this.prendreEnCharge(operateurId, appel);
    appel.decrocheA = this.now();
    if (!appel.dossierId) appel.dossierId = this.creerDossier(appel, operateurId).id;
    this.ligne(appel, 'ARM', 'Le SAMU, j\'écoute.');
    this.changed();
    this.plusTard(appel, () => this.ligne(
      appel, 'APPELANT', appel.pitch || scenarios.pitch(appel.scenarioId, appel.varianteId),
    ));
  }

  mettreEnAttente(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    this.ligne(appel, this.parleur(operateurId), 'Ne quittez pas, je vous mets en attente.');
    this.ligne(appel, 'SYSTEME', 'Appel mis en attente');
    appel.statut = STATUT_APPEL.EN_ATTENTE;
    appel.operateurId = null;
    this.operateur(operateurId).appelActifId = null;
    this.changed();
  }

  reprendreAppel(operateurId, appelId) {
    if (this.appelActif(operateurId)) return;
    const appel = this.trouverAppel(appelId);
    if (!appel || appel.statut !== STATUT_APPEL.EN_ATTENTE) return;
    this.prendreEnCharge(operateurId, appel);
    this.ligne(appel, 'SYSTEME', 'Appel repris');
    this.ligne(appel, this.parleur(operateurId), 'Allô, vous êtes toujours là ?');
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', 'Oui, je suis là !'));
  }

  raccrocher(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    this.ligne(appel, 'SYSTEME', 'Appel terminé');
    this.terminerAppel(appel);
    // Sans moyen engagé, le dossier n'a plus de raison de rester ouvert.
    const dossier = this.trouverDossier(appel.dossierId);
    if (dossier && dossier.statut === STATUT_DOSSIER.ACTIF && this.moyensDuDossier(dossier.id).length === 0) {
      this.cloturerDossier(dossier.id, this.estMR(operateurId) ? 'Conseil médical, sans moyen' : 'Sans moyen engagé');
    }
    this.changed();
  }

  /** L'appel part en file d'attente pour un médecin régulateur. */
  transfererRM(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel || this.estMR(operateurId)) return;
    this.ligne(appel, 'ARM', 'Je vous passe le médecin régulateur, restez en ligne.');
    this.ligne(appel, 'SYSTEME', 'Transféré en régulation médicale');
    appel.statut = STATUT_APPEL.REGULATION;
    appel.operateurId = null;
    appel.transfereRmA = this.now();
    this.operateur(operateurId).appelActifId = null;
    const dossier = this.trouverDossier(appel.dossierId);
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
    if (this.appelActif(operateurId) || !dossier || dossier.statut === STATUT_DOSSIER.TERMINE) return;
    const appel = this.nouvelAppel({
      telephone: dossier.appelant.rappel || dossier.appelant.telephone,
      type: TYPE_APPEL.CONTRE_APPEL,
      statut: STATUT_APPEL.PRISE_EN_CHARGE,
      scenarioId: dossier.scenarioId,
      varianteId: dossier.varianteId,
    });
    appel.dossierId = dossier.id;
    appel.lieu = dossier.lieuReel;
    appel.humeur = dossier.humeur;
    appel.decrocheA = this.now();
    this.prendreEnCharge(operateurId, appel);
    dossier.appelIds.push(appel.id);
    this.journal(dossier, `Contre-appel vers ${appel.telephone}`);
    this.ligne(appel, 'SYSTEME', `Contre-appel vers ${appel.telephone}`);
    this.ligne(appel, this.parleur(operateurId), this.estMR(operateurId)
      ? 'Bonjour, ici le médecin régulateur du SAMU. Je vous rappelle au sujet de votre appel.'
      : 'Bonjour, ici le SAMU. Je vous rappelle au sujet de votre appel.');
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', this.texte(appel,
      scenarios.reponseContreAppel(appel.scenarioId, appel.varianteId, this.etatPatient(dossier)))));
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
    this.ligne(appel, this.parleur(operateurId), question.texte);
    if (!appel.questionsPosees.includes(questionId)) appel.questionsPosees.push(questionId);
    this.changed();
    // La réponse est calculée au moment où l'appelant parle : son état a pu changer.
    this.plusTard(appel, () => {
      const reponse = precise ? precise.reponse : scenarios.reponse(
        appel.scenarioId, appel.varianteId, questionId, this.etatPatient(this.trouverDossier(appel.dossierId)),
      );
      this.ligne(appel, 'APPELANT', this.texte(appel, this.avecHumeur(appel.humeur, reponse)));
    });
  }

  /** L'ARM donne une consigne (geste, conduite à tenir) à l'appelant. */
  donnerConsigne(operateurId, consigneId) {
    const appel = this.appelActif(operateurId);
    const consigne = catalog.CONSIGNES.find((c) => c.id === consigneId);
    if (!appel || !consigne) return;
    const dossier = this.trouverDossier(appel.dossierId);
    this.ligne(appel, this.parleur(operateurId), consigne.texte);
    if (!appel.consignesDonnees.includes(consigneId)) appel.consignesDonnees.push(consigneId);
    if (dossier) {
      dossier.consignes.push({ a: this.now(), id: consigneId });
      this.journal(dossier, `Consigne : ${consigne.label}`);
    }
    this.changed();
    this.plusTard(appel, () => {
      const etat = this.etatPatient(dossier);
      const effet = scenarios.effetConsigne(appel.scenarioId, appel.varianteId, etat, consigneId);
      this.ligne(appel, 'APPELANT', this.texte(appel, effet.texte || consigne.reponse));
      if (effet.vers && dossier && this.etatPatient(dossier) === etat) this.changerEtat(dossier, effet.vers, null);
    });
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
   * Engage un moyen sur un dossier (celui de l'appel en cours par défaut).
   * Il faut que le lieu d'intervention soit localisé.
   */
  engagerMoyen(operateurId, vehiculeId, dossierId) {
    const appel = this.appelActif(operateurId);
    const dossier = this.trouverDossier(dossierId || (appel && appel.dossierId));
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
    dossier.moyens.push({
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
    this.changed();
  }

  /**
   * Un SMUR (VLM, AR, VLSM…) est engagé : la demande de renfort est
   * satisfaite et le bilan des secouristes ne sert plus à décider. C'est le
   * bilan de l'équipe médicale qui permettra d'orienter le patient.
   */
  suspendreBilansSecouristes(dossier, smur) {
    let suspendus = 0;
    for (const b of dossier.bilans) {
      if (b.traite) continue;
      const auteur = this.trouverVehicule(b.vehiculeId);
      if (b.type === 'flash' || (auteur && !BILANTEURS.includes(auteur.type))) {
        b.traite = true;
        b.suite = `${smur.nom} engagé`;
        suspendus += 1;
      }
    }
    for (const x of this.moyensDuDossier(dossier.id)) {
      if (BILANTEURS.includes(x.type) || ![STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(x.statut)) continue;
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
  orienter(operateurId, { dossierId, vehiculeId, smurTransporte = true }, hopitalId) {
    const v0 = vehiculeId && this.trouverVehicule(vehiculeId);
    const dossier = this.trouverDossier(dossierId || (v0 && v0.dossierId));
    if (!dossier) return;
    const surPlace = this.moyensDuDossier(dossier.id)
      .filter((v) => [STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(v.statut));
    if (!surPlace.length) return;
    // Pas d'orientation tant que la demande de SMUR n'est pas tranchée ou
    // que l'équipe médicale engagée n'a pas passé son bilan.
    if (dossier.bilans.some((b) => b.type === 'flash' && !b.traite)) {
      this.message(operateurId, 'Demande de renfort SMUR en attente : engagez un moyen médicalisé ou refusez le renfort.');
      return;
    }
    const smur = this.moyensDuDossier(dossier.id).find((v) => BILANTEURS.includes(v.type)
      && [STATUT_VEHICULE.ALERTE, STATUT_VEHICULE.EN_ROUTE, STATUT_VEHICULE.SUR_PLACE].includes(v.statut));
    if (smur) {
      this.message(operateurId, `En attente du bilan de ${smur.nom} : c'est l'équipe médicale qui demandera l'orientation.`);
      return;
    }
    const equipeMedicale = (v) => TYPES_MOYENS[v.type].medicalise || v.type === 'VLSM';
    if (hopitalId) {
      const h = HOPITAUX.find((x) => x.id === hopitalId);
      if (!h) return;
      const transports = surPlace.filter((v) => TYPES_MOYENS[v.type].transporte);
      if (!transports.length) {
        this.message(operateurId, 'Aucun moyen de transport sur place : engagez un VSAV, une ASSU ou une AR.');
        return;
      }
      // Vecteur : transport médicalisé (AR, hélico) si le SMUR transporte,
      // sinon le VSAV ou l'ASSU (à défaut, le seul moyen capable de transporter).
      const vecteur = smurTransporte
        ? transports.find((v) => TYPES_MOYENS[v.type].medicalise) || transports[0]
        : transports.find((v) => !equipeMedicale(v)) || transports[0];
      dossier.orientation = h.nom;
      for (const v of surPlace) {
        const suit = v === vecteur
          || (v.type !== 'HELI' && (smurTransporte || !equipeMedicale(v)));
        if (suit) {
          this.transporter(v, dossier, h);
        } else {
          this.journal(dossier, `${v.nom} : retour base, n'accompagne pas le transport`);
          this.rentrer(v);
        }
      }
      this.journal(dossier, `Transport ${smurTransporte && surPlace.some(equipeMedicale) ? 'médicalisé' : 'non médicalisé'} par ${vecteur.nom} vers ${h.court}`);
    } else {
      this.journal(dossier, 'Patient laissé sur place, fin d\'intervention');
      if (!dossier.orientation) dossier.orientation = 'Laissé sur place';
      surPlace.forEach((v) => this.rentrer(v));
    }
    dossier.bilans.forEach((b) => { b.traite = true; });
    this.changed();
    this.terminerSiFini(dossier);
  }

  transporter(v, dossier, h) {
    const depart = this.positionVehicule(v);
    const now = this.now();
    v.statut = STATUT_VEHICULE.TRANSPORT;
    v.depuisA = now;
    Object.assign(v.mission, {
      depart,
      arrivee: { lat: h.lat, lon: h.lon },
      departA: now,
      arriveeA: now + this.dureeTrajetMs(v, depart, h),
      hopitalId: h.id,
      flashA: null,
      bilanA: null,
    });
    const engagement = this.engagement(dossier, v.id);
    if (engagement) engagement.hopital = h.court;
    this.journal(dossier, `${v.nom} : transport vers ${h.nom}`);
  }

  /** Désengage un moyen (annulation ou fin de mission) : il rentre à sa base. */
  libererMoyen(vehiculeId) {
    const v = this.trouverVehicule(vehiculeId);
    if (!v || !v.dossierId) return;
    const dossier = this.trouverDossier(v.dossierId);
    this.journal(dossier, `${v.nom} libéré`);
    this.marquerBilansTraites(dossier, v.id);
    if (v.statut === STATUT_VEHICULE.ALERTE) {
      // Pas encore parti : il redevient disponible tout de suite.
      const engagement = this.engagement(dossier, v.id);
      if (engagement) engagement.libereA = this.now();
      Object.assign(v, { statut: STATUT_VEHICULE.DISPONIBLE, dossierId: null, mission: null, depuisA: this.now() });
    } else {
      this.rentrer(v);
    }
    this.debloquerBilan(dossier);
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
    dossier.statut = STATUT_DOSSIER.TERMINE;
    dossier.termineA = this.now();
    dossier.fin = fin;
    this.journal(dossier, `Dossier terminé — ${fin}`);
    this.changed();
  }

  /** Réouvre un dossier terminé (clôturé par erreur). */
  reouvrirDossier(dossierId) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier || dossier.statut !== STATUT_DOSSIER.TERMINE) return;
    dossier.statut = STATUT_DOSSIER.ACTIF;
    dossier.termineA = null;
    dossier.fin = null;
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
    this.state.appels.push(appel);
    return appel;
  }

  terminerAppel(appel) {
    if (appel.operateurId) this.operateur(appel.operateurId).appelActifId = null;
    appel.statut = STATUT_APPEL.TERMINE;
    appel.termineA = this.now();
    appel.operateurId = null;
  }

  prendreEnCharge(operateurId, appel) {
    appel.statut = STATUT_APPEL.PRISE_EN_CHARGE;
    appel.operateurId = operateurId;
    this.operateur(operateurId).appelActifId = appel.id;
  }

  creerDossier(appel, operateurId) {
    const n = ++this.state.seq.dossier;
    const d = new Date(this.now());
    const pad = (x, l = 2) => String(x).padStart(l, '0');
    const dossier = {
      id: `D${n}`,
      numero: `${pad(d.getFullYear() % 100)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(n, 4)}`,
      creeA: this.now(),
      creePar: operateurId,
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
    this.state.dossiers.push(dossier);
    this.journal(dossier, 'Création du dossier');
    return dossier;
  }

  journal(dossier, texte) {
    if (dossier) dossier.journal.push({ a: this.now(), texte });
  }

  ligne(appel, qui, texte) {
    appel.dialogue.push({ a: this.now(), qui, texte });
  }

  /** Réponse différée de l'appelant, seulement s'il est toujours en ligne. */
  plusTard(appel, fn) {
    this.schedule(() => {
      if (appel.statut !== STATUT_APPEL.PRISE_EN_CHARGE) return;
      fn();
      this.changed();
    }, DELAI_REPONSE_MS);
  }

  // ---- Moyens : déplacements, bilans ----------------------------------------

  positionVehicule(v) {
    return moyens.positionVehicule(v, this.now());
  }

  dureeTrajetMs(v, depart, arrivee) {
    return Math.max(20000, moyens.tempsTrajetS(v, depart, arrivee) * 1000 * this.echelleTrajets);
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
        return true;
      case STATUT_VEHICULE.EN_ROUTE:
        if (now < m.arriveeA) return false;
        this.arriverSurPlace(v, dossier);
        return true;
      case STATUT_VEHICULE.SUR_PLACE:
        if (m.flashA && now >= m.flashA) {
          m.flashA = null;
          this.emettreBilan(v, dossier, 'flash');
          return true;
        }
        if (m.bilanA && now >= m.bilanA) {
          // Demande de SMUR pas encore tranchée : le bilan attend la décision.
          if (!BILANTEURS.includes(v.type) && dossier && dossier.bilans.some((b) => b.type === 'flash' && !b.traite)) {
            m.bilanA = now + REPORT_BILAN_MS;
            return false;
          }
          m.bilanA = null;
          // Un VLM, VLSM ou AR est engagé : c'est lui qui passera le bilan.
          if (!BILANTEURS.includes(v.type) && dossier
            && this.moyensDuDossier(dossier.id).some((x) => BILANTEURS.includes(x.type))) {
            m.attendBilan = true;
            return true;
          }
          // Un bilan complet a déjà été passé (arrivée tardive) : pas de doublon.
          const dejaPasse = dossier && dossier.bilans.some((b) => b.type === 'complet' && !b.traite);
          if (!dejaPasse) this.emettreBilan(v, dossier, 'complet');
          // Tous les moyens sur place attendent désormais l'orientation.
          const surPlace = dossier ? this.moyensDuDossier(dossier.id) : [v];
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
        this.notifier('hopital', `${v.nom} arrivé à ${h ? h.court : 'l\'hôpital'}${dossier ? ` — dossier ${dossier.numero}` : ''}`, { dossierId: dossier && dossier.id });
        return true;
      }
      case STATUT_VEHICULE.HOPITAL:
        if (now < m.finA) return false;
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

  arriverSurPlace(v, dossier) {
    const now = this.now();
    const m = v.mission;
    v.statut = STATUT_VEHICULE.SUR_PLACE;
    v.depuisA = now;
    v.position = { ...m.arrivee };
    const engagement = this.engagement(dossier, v.id);
    if (engagement) engagement.surPlaceA = now;
    this.journal(dossier, `${v.nom} sur place`);
    if (!dossier) return;
    if (!dossier.secoursA) dossier.secoursA = now;
    const smur = BILANTEURS.includes(v.type);
    this.notifier(smur ? 'smur' : 'arrivee', `${v.nom} sur place — dossier ${dossier.numero}`, { dossierId: dossier.id });
    this.demandesPartenaires(v, dossier);
    const tirer = ([min, max]) => now + min + this.random() * (max - min);
    // Victime grave sans équipe médicale : bilan flash avec demande de SMUR.
    const etat = this.etatPatient(dossier);
    const medicalEngage = this.moyensDuDossier(dossier.id).some((x) => TYPES_MOYENS[x.type].medicalise);
    if (!TYPES_MOYENS[v.type].medicalise && !medicalEngage && !dossier.bilans.some((b) => b.type === 'flash')
      && scenarios.estGrave(dossier.scenarioId, dossier.varianteId, etat)) {
      m.flashA = tirer(BILAN_FLASH_MS);
    }
    m.bilanA = tirer(BILAN_COMPLET_MS);
  }

  emettreBilan(v, dossier, type) {
    if (!dossier) return;
    const etat = this.etatPatient(dossier);
    const flash = type === 'flash';
    const bilan = {
      id: `B${++this.state.seq.bilan}`,
      a: this.now(),
      vehiculeId: v.id,
      vehicule: v.nom,
      type,
      texte: flash
        ? scenarios.bilan(dossier.scenarioId, dossier.varianteId, etat, type)
        : this.texteBilanComplet(v, dossier, etat),
      niveau: flash ? null : niveauBilan(v.type),
      demande: flash ? 'Renfort SMUR' : 'Orientation',
      traite: false,
    };
    dossier.bilans.push(bilan);
    this.journal(dossier, `Bilan ${flash ? 'flash' : 'complet'} de ${v.nom}`);
    this.notifier(flash ? 'bilan_flash' : 'bilan', flash
      ? `${v.nom} : bilan flash, demande de renfort SMUR — dossier ${dossier.numero}`
      : `${v.nom} : bilan ${bilan.niveau === 'medical' ? 'médical' : bilan.niveau === 'infirmier' ? 'infirmier' : 'secouriste'} — dossier ${dossier.numero}`, { dossierId: dossier.id });
    this.emit('change', { type: 'BILAN', dossierId: dossier.id, bilanId: bilan.id });
  }

  /** Bilan complet, plus ou moins détaillé selon l'équipe qui le passe. */
  texteBilanComplet(v, dossier, etat) {
    const { scenarioId, varianteId } = dossier;
    const variante = scenarios.trouverVariante(scenarios.trouverScenario(scenarioId), varianteId);
    return composerBilan({
      texte: scenarios.bilan(scenarioId, varianteId, etat, 'complet'),
      niveau: niveauBilan(v.type),
      grave: scenarios.estGrave(scenarioId, varianteId, etat),
      motif: variante ? variante.attendu.motif : '',
      hypothese: variante ? variante.titre : 'non précisée',
      reponse: (q) => scenarios.reponse(scenarioId, varianteId, q, etat),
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
    b.traite = true;
    if (b.type === 'flash') {
      b.suite = 'Pas de renfort SMUR';
      this.journal(dossier, `Renfort SMUR non engagé (${this.nomOperateur(operateurId)}) : ${b.vehicule} poursuit son bilan`);
    }
    this.changed();
  }

  marquerBilansTraites(dossier, vehiculeId) {
    if (!dossier) return;
    dossier.bilans.filter((b) => b.vehiculeId === vehiculeId).forEach((b) => { b.traite = true; });
  }

  /** Le moyen quitte le dossier et rentre à sa base (il reste engageable). */
  rentrer(v) {
    const dossier = this.trouverDossier(v.dossierId);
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
  }

  /** Clôture automatique quand tous les moyens ont fini et que personne n'est en ligne. */
  terminerSiFini(dossier) {
    if (!dossier || dossier.statut !== STATUT_DOSSIER.ACTIF || dossier.moyens.length === 0) return false;
    if (this.moyensDuDossier(dossier.id).length) return false;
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
    const regle = scenarios.regleTemporelle(dossier.scenarioId, dossier.varianteId, etat, (this.now() - depuisA) / 1000);
    if (!regle) return false;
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
      this.ligne(enLigne, 'APPELANT', this.texte(enLigne, annonce));
      this.changed();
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
    rappel.pitch = `C'est encore moi, je vous ai appelés tout à l'heure ! ${annonce}`;
    dossier.appelIds.push(rappel.id);
    this.journal(dossier, 'L\'appelant rappelle');
    this.changed({ type: 'APPEL_ENTRANT', appelId: rappel.id });
  }

  // ---- Partenaires : forces de l'ordre, sapeurs-pompiers -------------------------

  /** Dossier visé par une action : celui donné, sinon celui de l'appel en cours. */
  dossierCible(operateurId, dossierId) {
    const appel = this.appelActif(operateurId);
    const dossier = this.trouverDossier(dossierId || (appel && appel.dossierId));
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
    if (etat) return /^acr/.test(etat) && etat !== 'acr_dae';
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
      const effet = scenarios.effetConsigne(dossier.scenarioId, dossier.varianteId, this.etatPatient(dossier), 'dae');
      if (effet.vers) this.changerEtat(dossier, effet.vers, null);
      const texte = `Citoyen sauveteur (${c.nom}) : défibrillateur posé${effet.vers ? ', choc délivré' : ''} — dossier ${dossier.numero}`;
      this.journal(dossier, texte);
      this.notifier('citoyen', texte, { dossierId: dossier.id });
      if (enLigne) this.ligne(enLigne, 'APPELANT', effet.vers ? 'Il a mis le défibrillateur… il a envoyé un choc ! Il… il respire !' : 'Il a mis le défibrillateur, il dit « pas de choc », il continue de masser.');
      return true;
    }
    return false;
  }

  // ---- Session (hôte) et notifications ---------------------------------------------

  /** L'hôte règle la session : rythme des appels, pause. */
  reglerSession(operateurId, { rythmeAppels, pause }) {
    if (!this.hoteId || operateurId !== this.hoteId) {
      this.message(operateurId, 'Seul l\'hôte de la partie peut régler la session.');
      return;
    }
    const r = Number(rythmeAppels);
    const reglages = this.state.reglages;
    if (rythmeAppels !== undefined && Number.isFinite(r)) {
      reglages.rythmeAppels = Math.min(RYTHME_APPELS[1], Math.max(RYTHME_APPELS[0], r));
    }
    if (typeof pause === 'boolean') reglages.pause = pause;
    // Effet immédiat : un rythme plus rapide rapproche le prochain appel.
    this.prochainAppelA = Math.min(this.prochainAppelA, this.now() + this.intervalleAppelMs());
    this.mainCourante(`Session : appels ${reglages.pause ? 'en pause' : `au rythme ×${reglages.rythmeAppels}`}`);
    this.changed();
  }

  /**
   * Notification affichée aux joueurs (avec un son). `pour` : 'tous' ou
   * 'MR' (médecins régulateurs seulement).
   */
  notifier(type, texte, { dossierId = null, pour = 'tous' } = {}) {
    this.state.notifications.push({ id: ++this.state.seq.notif, a: this.now(), type, texte, dossierId, pour });
    if (this.state.notifications.length > 40) this.state.notifications.shift();
  }

  // ---- Divers -----------------------------------------------------------------

  /** Lieu de l'appel : une adresse réelle, commune tirée selon la population. */
  tirerLieu() {
    const communes = geo.COMMUNES.filter((c) => geo.ADRESSES[c.code]);
    const total = communes.reduce((t, c) => t + c.population, 0);
    let r = this.random() * total;
    const c = communes.find((x) => (r -= x.population) < 0) || communes[0];
    const liste = geo.ADRESSES[c.code];
    const [adresse, lat, lon] = liste[Math.floor(this.random() * liste.length)];
    return { adresse, commune: c.nom, lat, lon };
  }

  /** Remplace les repères du scénario ({adresse}, {commune}) par le lieu de l'appel. */
  texte(appel, t) {
    const lieu = (appel && appel.lieu) || { adresse: '1 place de la Comédie', commune: 'Montpellier' };
    return String(t).replace(/\{commune\}/g, lieu.commune).replace(/\{adresse\}/g, lieu.adresse);
  }

  /**
   * Un moyen en attente du bilan d'un VLM/VLSM/AR qui a été désengagé :
   * il passe son propre bilan.
   */
  debloquerBilan(dossier) {
    if (!dossier || this.moyensDuDossier(dossier.id).some((x) => BILANTEURS.includes(x.type))) return;
    for (const v of this.moyensDuDossier(dossier.id)) {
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
    if (this.random() < 0.5) {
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
      Object.assign(sortante, { statut: STATUT_VEHICULE.HORS_GARDE, depuisA: this.now() });
      Object.assign(entrante, { statut: STATUT_VEHICULE.DISPONIBLE, depuisA: this.now() });
      this.mainCourante(`Secteur ASSU ${secteur} : ${entrante.nom} prend la garde, ${sortante.nom} la quitte`);
    }
    this.changed();
  }

  mainCourante(texte) {
    this.state.mainCourante.push({ a: this.now(), texte });
    if (this.state.mainCourante.length > 100) this.state.mainCourante.shift();
  }

  heure(ms) {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  /** Message d'information pour un opérateur (affiché dans sa barre d'état). */
  message(operateurId, texte) {
    this.operateur(operateurId).message = { a: this.now(), texte };
    this.changed();
  }

  numeroAleatoire() {
    const r = () => String(Math.floor(this.random() * 100)).padStart(2, '0');
    return `0${this.random() < 0.7 ? 6 : 7} ${r()} ${r()} ${r()} ${r()}`;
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
