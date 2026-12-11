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
const parole = require('./scenarios/parole');
const { composerBilan, niveauBilan } = require('./scenarios/bilans');
const { ONGLETS_DOSSIER, CHAMPS_DOSSIER, dossierVide } = require('./formulaire');
const geo = require('./geo');
const { HOPITAUX, LIBELLES_SERVICES } = require('./hopitaux');
const moyens = require('./moyens');
const horaires = require('./horaires');
const appelants = require('./scenarios/appelants');
const degradation = require('./scenarios/degradation');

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
// Patience de l'appelant avant de raccrocher (ms) : appel qui sonne, mis en
// attente, en attente du médecin régulateur. Il rappelle ensuite, énervé.
// Patience d'un appelant qui attend (sonnerie ou mise en attente) avant de
// raccrocher : 5 min pour une urgence, 15 à 25 min sinon. En attente du
// médecin régulateur, il ne raccroche pas.
const PATIENCE_MS = { urgent: [285000, 315000], autre: [900000, 1500000] };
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
      seq: { appel: 0, dossier: 0, bilan: 0, notif: 0 },
      mainCourante: [], // événements généraux (disponibilité des moyens…)
      notifications: [], // alertes affichées aux joueurs (arrivée SMUR, bilan…)
      reglages: { rythmeAppels: 1, pause: false },
      // Heure de jeu = heure réelle + décalage (l'hôte choisit l'heure de début).
      horloge: { decalageMs: opts.decalageMs || 0 },
      meteo: { type: 'clair', depuisA: this.now(), jusquA: this.now() + METEOS.clair.duree[0] },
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
    if (this.gererAttentes()) change = true;
    if (this.parolesSpontanees()) change = true;
    for (const v of this.state.vehicules) if (v.mission && this.avancerVehicule(v)) change = true;
    for (const d of this.state.dossiers) if (d.clinique && this.evolutionClinique(d)) change = true;
    for (const d of this.state.dossiers) {
      if (d.citoyens && this.avancerCitoyens(d)) change = true;
      if (d.prevenus && this.reponsesPartenaires(d)) change = true;
      if (d.degradation && this.declencherDegradation(d)) change = true;
      if (d.effecteur && this.avancerEffecteur(d)) change = true;
      if (d.suivi && this.suiviConseil(d)) change = true;
      if (d.novi && this.avancerNovi(d)) change = true;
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
      horloge: this.state.horloge,
      meteo: { ...this.state.meteo, label: METEOS[this.state.meteo.type].label, vol: METEOS[this.state.meteo.type].vol },
      nuit: this.estNuit(),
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
    return change;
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
      p.fn();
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
      DECISION_MEDICALE: () => this.decisionMedicale(operateurId, action.dossierId, action.decision),
      DECLENCHER_NOVI: () => this.declencherNovi(operateurId, action.dossierId),
      TRIER_VICTIME: () => this.trierVictime(operateurId, action.dossierId, action.victimeId, action.categorie),
      EVACUER_VICTIME: () => this.evacuerVictime(operateurId, action),
      LAISSER_IMPLIQUES: () => this.laisserImpliques(operateurId, action.dossierId),
      SIMULER_NOVI: () => this.simulerNovi(operateurId),
      PERTE_CONNEXION: () => this.perteConnexion(operateurId),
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
    const retour = op.reseau === 'perdu';
    op.connecte = true;
    op.reseau = null;
    // Poste : ARM-01, ARM-02, MR-01… dans l'ordre de connexion.
    if (!op.poste || !op.poste.startsWith(op.fonction)) {
      this.state.seq.postes = this.state.seq.postes || {};
      const n = (this.state.seq.postes[op.fonction] || 0) + 1;
      this.state.seq.postes[op.fonction] = n;
      op.poste = `${op.fonction}-${String(n).padStart(2, '0')}`;
    }
    this.mainCourante(retour ? `${this.nomOperateur(operateurId)} reconnecté(e)` : `${this.nomOperateur(operateurId)} connecté(e) (${op.fonction})`);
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
  seulementMR() {
    const connectes = Object.values(this.state.operateurs).filter((o) => o.connecte);
    return connectes.length > 0 && connectes.every((o) => o.fonction === FONCTIONS.MR);
  }

  /** Tire le scénario d'un nouvel appel, en évitant les plus récents (la nuit : appels de nuit). */
  tirerScenario() {
    const tirage = scenarios.tirerScenario(this.random, this.recents, { nuit: this.estNuit() });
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
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  /** Lieu, humeur, ligne et profil particulier de l'appelant d'un nouvel appel. */
  preparerAppel(appel, scenario, variante) {
    appel.lieu = this.lieuScenario(scenario);
    appel.humeur = this.tirerHumeur(scenario);
    if (scenario.ligne) appel.ligne = scenario.ligne;
    if (variante.novi) appel.novi = true;
    if (this.traits) {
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
    if (appel.statut === STATUT_APPEL.ENTRANT) appel.patienceA = this.patience(appel, 'sonnerie');
  }

  /**
   * Réponse de l'appelant à une question (catalogue ou « situation
   * précise »), selon l'état actuel de la victime et le profil de l'appelant.
   */
  reponseAppelant(appel, dossier, questionId) {
    const etat = this.etatPatient(dossier);
    const precise = String(questionId).startsWith('p:')
      ? scenarios.precisions(appel.scenarioId, appel.varianteId).find((p) => p.id === questionId) : null;
    const brute = precise ? precise.reponse : scenarios.reponse(appel.scenarioId, appel.varianteId, questionId, etat, this.random);
    if (!appel.trait) return brute;
    const s = scenarios.trouverScenario(appel.scenarioId);
    const profil = scenarios.profilVictime(s, scenarios.trouverVariante(s, appel.varianteId), etat);
    return appelants.transformer(appel.trait, questionId, brute, profil, this.random);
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
    const dossier = this.creerDossier(appel, 'ARM-AUTO');
    appel.dossierId = dossier.id;
    const rep = (q) => this.texte(appel, this.reponseAppelant(appel, dossier, q));
    this.ligne(appel, 'ARM', 'Le SAMU, j\'écoute.');
    this.ligne(appel, 'APPELANT', this.pitchAppel(appel));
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
    dossier.regulation.resume = `ARM : « ${this.pitchAppel(appel)} »`;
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
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', appel.pitch ? this.texte(appel, appel.pitch) : this.pitchAppel(appel)));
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

  raccrocher(operateurId, parAppelant = false) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    if (!parAppelant) this.ligne(appel, 'SYSTEME', 'Appel terminé');
    this.terminerAppel(appel);
    // Sans moyen engagé, le dossier n'a plus de raison de rester ouvert.
    const dossier = this.trouverDossier(appel.dossierId);
    const effecteurEnCours = dossier && dossier.effecteur && !['termine'].includes(dossier.effecteur.statut);
    if (dossier && dossier.statut === STATUT_DOSSIER.ACTIF && this.moyensDuDossier(dossier.id).length === 0
      && !effecteurEnCours && !(dossier.novi && !dossier.novi.termineA)) {
      const fin = dossier.decision ? `Régulation médicale : ${dossier.decision.label}`
        : this.estMR(operateurId) ? 'Conseil médical, sans moyen' : 'Sans moyen engagé';
      this.cloturerDossier(dossier.id, fin);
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
    appel.attenteDepuisA = this.now();
    appel.patienceA = this.patience(appel, 'regulation');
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
    appel.trait = dossier.trait || null;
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
      const dossier = this.trouverDossier(appel.dossierId);
      let reponse = this.reponseAppelant(appel, dossier, questionId);
      // Parfois l'appelant enchaîne de lui-même sur un détail lié.
      if (!precise && this.random() >= 0.6) {
        const suite = this.enchainer(appel, dossier, questionId);
        if (suite) reponse = `${reponse} ${suite}`;
      }
      this.ligne(appel, 'APPELANT', this.texte(appel, this.avecHumeur(appel.humeur, reponse)));
      appel.parleA = this.now();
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
    if (consigneId === 'raccrocher') {
      this.plusTard(appel, () => this.laisserRaccrocher(appel, dossier));
      return;
    }
    this.plusTard(appel, () => {
      const etat = this.etatPatient(dossier);
      const effet = scenarios.effetConsigne(appel.scenarioId, appel.varianteId, etat, consigneId);
      let texte = scenarios.reponseConsigne(appel.scenarioId, appel.varianteId, etat, consigneId);
      if (appel.trait) {
        const s = scenarios.trouverScenario(appel.scenarioId);
        const profil = scenarios.profilVictime(s, scenarios.trouverVariante(s, appel.varianteId), etat);
        texte = appelants.consigneTrait(appel.trait, consigneId, profil) || texte;
      }
      this.ligne(appel, 'APPELANT', this.texte(appel, texte));
      if (effet.vers && dossier && this.etatPatient(dossier) === etat) this.changerEtat(dossier, effet.vers, null);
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
    } else if (!deja && grave && !secours && !decision && !appel.ligne) {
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
    this.demanderTrace(v);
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
    if (dossier.novi && !dossier.novi.termineA) {
      this.message(operateurId, 'Plan NOVI : triez et évacuez les victimes une par une dans le tableau des victimes.');
      return;
    }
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
    this.demanderTrace(v);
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
    if (statut === STATUT_APPEL.ENTRANT) appel.patienceA = this.patience(appel, 'sonnerie');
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
    appel.patienceA = null;
    appel.statut = STATUT_APPEL.PRISE_EN_CHARGE;
    appel.operateurId = operateurId;
    this.operateur(operateurId).appelActifId = appel.id;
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
    this.journal(dossier, `${v.nom} engagé par le CTA-CODIS, déjà sur les lieux`);
    this.arriverSurPlace(v, dossier);
    // Le bilan est transmis tout de suite (c'est l'objet de l'appel).
    if (v.mission.flashA) v.mission.flashA = now;
    else v.mission.bilanA = now;
  }

  journal(dossier, texte) {
    if (dossier) dossier.journal.push({ a: this.now(), texte });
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
    appel.dialogue.push({ a: this.now(), qui, texte });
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
    if (!this.itineraire || !m || moyens.FAMILLES.AERO.includes(v.type)) return;
    let promesse;
    try {
      promesse = Promise.resolve(this.itineraire(m.depart, m.arrivee));
    } catch (e) {
      return;
    }
    promesse.then((trace) => {
      if (!trace || v.mission !== m) return;
      m.trace = trace;
      this.changed();
    }).catch(() => {});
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
          // Une seule demande de SMUR par dossier ; une VLSM engagée la fait
          // elle-même (pas de doublon avec le VSAV).
          if (dossier && (dossier.bilans.some((b) => b.type === 'flash') || this.vlsmPrendLaMain(v, dossier))) return true;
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
    if (dossier.novi) {
      this.reconnaissanceNovi(v, dossier);
      return;
    }
    const tirer = ([min, max]) => now + min + this.random() * (max - min);
    // Victime grave sans équipe médicale : bilan flash avec demande de SMUR.
    const etat = this.etatPatient(dossier);
    const medicalEngage = this.moyensDuDossier(dossier.id).some((x) => TYPES_MOYENS[x.type].medicalise);
    if (!TYPES_MOYENS[v.type].medicalise && !medicalEngage && !dossier.bilans.some((b) => b.type === 'flash')
      && !this.vlsmPrendLaMain(v, dossier) && scenarios.estGrave(dossier.scenarioId, dossier.varianteId, etat)) {
      m.flashA = tirer(BILAN_FLASH_MS);
    }
    m.bilanA = tirer(BILAN_COMPLET_MS);
  }

  /**
   * Un VSAV ou une ASSU laisse la demande de SMUR à la VLSM (infirmier)
   * engagée sur le même dossier, même si elle n'est pas encore arrivée.
   */
  vlsmPrendLaMain(v, dossier) {
    if (v.type === 'VLSM') return false;
    return this.moyensDuDossier(dossier.id).some((x) => x.type === 'VLSM' && x !== v);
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
    this.demanderTrace(v);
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
    const appel = this.appelActif(operateurId);
    const enLigne = appel && appel.dossierId === dossier.id ? appel : null;
    const v = scenarios.trouverVariante(scenarios.trouverScenario(dossier.scenarioId), dossier.varianteId);
    const grave = scenarios.estGrave(dossier.scenarioId, dossier.varianteId, this.etatPatient(dossier));
    const delaiS = eff.visite ? eff.visite[0] + this.random() * (eff.visite[1] - eff.visite[0]) : 0;
    const visiteMin = Math.max(10, Math.round(delaiS / 60 / 5) * 5 * 2);
    const textes = {
      conseil: 'Voici ce que je vous conseille : du paracétamol, un gramme, jusqu\'à trois fois par jour, du repos et boire de l\'eau. Surveillez, et rappelez le 15 immédiatement si ça s\'aggrave.',
      pharmacie: 'Vous pouvez aller à la pharmacie de garde : appelez le 3237 pour la trouver. Rappelez-nous si ça s\'aggrave.',
      medecin_traitant: 'Appelez votre médecin traitant pour qu\'il vous voie aujourd\'hui. Si ça s\'aggrave d\'ici là, rappelez le 15.',
      mmg: 'Allez à la maison médicale de garde la plus proche, sans rendez-vous. Rappelez le 15 si ça s\'aggrave.',
      urgences_moyens: 'Il faut être vu aux urgences, mais vous pouvez y aller par vos propres moyens, accompagné. Ne conduisez pas vous-même.',
      sos: `Je vous envoie un médecin de SOS Médecins à domicile, il sera là d'ici ${visiteMin} minutes environ. Rappelez si ça s'aggrave avant.`,
      pdsa: `Le médecin de garde va passer vous voir, d'ici ${visiteMin} minutes environ. Rappelez le 15 si ça s'aggrave.`,
    };
    dossier.decision = { type: decision, label: eff.label, a: this.now(), par: this.nomOperateur(operateurId) };
    this.journal(dossier, `Décision médicale (${dossier.decision.par}) : ${eff.label}`);
    if (enLigne) {
      this.ligne(enLigne, 'MR', textes[decision]);
      const proteste = grave && decision !== 'urgences_moyens'
        ? (eff.visite ? 'Un médecin ? Mais c\'est grave, là ! Il faut une ambulance, tout de suite !'
          : 'Quoi ?! Mais c\'est grave, vous n\'envoyez personne ?!')
        : this.choisir(['D\'accord, merci docteur.', 'Très bien, je fais comme ça. Merci.', 'D\'accord… et je vous rappelle si ça ne va pas.']);
      this.plusTard(enLigne, () => this.ligne(enLigne, 'APPELANT', proteste));
    }
    dossier.suivi = null;
    if (eff.visite) {
      // La nuit, SOS Médecins est débordé : délais plus longs.
      const facteur = decision === 'sos' && this.estNuit() ? 1.5 : 1;
      const noms = decision === 'sos' ? ['Dr Benoît', 'Dr Lacombe', 'Dr Ait-Ali', 'Dr Rey'] : ['Dr Granier', 'Dr Vidal', 'Dr Pons', 'Dr Mas'];
      dossier.effecteur = {
        type: decision, nom: `${eff.court} (${this.choisir(noms)})`, statut: 'en_route', engageA: this.now(),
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

  /** Visite de SOS Médecins ou du médecin de garde. */
  avancerEffecteur(dossier) {
    const e = dossier.effecteur;
    const now = this.now();
    if (dossier.statut === STATUT_DOSSIER.TERMINE || e.statut === 'termine') return false;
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
    if (this.moyensDuDossier(dossier.id).length || dossier.effecteur
      || this.state.appels.some((a) => a.dossierId === dossier.id && a.statut !== STATUT_APPEL.TERMINE)) return false;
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
      Object.assign(dossier, { statut: STATUT_DOSSIER.ACTIF, termineA: null, fin: null });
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
    if (accompagne) this.transporter(accompagne, dossier, h);
    Object.assign(x, {
      statut: 'evacuee', vehicule: accompagne ? `${v.nom} + ${accompagne.nom}` : v.nom, hopital: h.court, a: this.now(),
      medicalise: TYPES_MOYENS[v.type].medicalise || !!(accompagne && (TYPES_MOYENS[accompagne.type].medicalise || accompagne.type === 'VLSM')),
    });
    this.journal(dossier, `${x.id} (${x.tri}) évacuée par ${x.vehicule} vers ${h.court}`);
    if (x.categorie === 'UA' && !x.medicalise) this.journal(dossier, `⚠ ${x.id} : urgence absolue évacuée sans équipe médicale`);
    // Capacité d'accueil en urgence absolue des hôpitaux.
    const capacite = h.type === 'CHU' ? 4 : 2;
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
    rythmeAppels, pause, heureDebut, heureJeu, dateJeu, meteo,
  }) {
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
    const rue = String(lieu.adresse || '').replace(/^\d+\s*(bis|ter)?\s*,?\s*/i, '');
    return String(t).replace(/\{commune\}/g, lieu.commune).replace(/\{adresse\}/g, lieu.adresse).replace(/\{rue\}/g, rue);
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
    const d = this.dateJeu(ms);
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
