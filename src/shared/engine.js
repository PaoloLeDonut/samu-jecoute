// Moteur de jeu : il détient TOUT l'état (appels, dossiers, moyens) et
// c'est la seule chose qui le modifie, à travers des "actions".
//
// Il ne dépend pas d'Electron : aujourd'hui il tourne dans le processus
// principal de l'application, demain il pourra tourner tel quel sur un
// serveur multijoueur. Les interfaces ne font qu'envoyer des actions et
// afficher l'état qu'on leur renvoie.

const EventEmitter = require('events');
const catalog = require('./catalog');
const { choisirScenario, trouverScenario } = require('./scenarios');
const { creerFlotte } = require('./vehicules');

const STATUT_APPEL = {
  ENTRANT: 'entrant', // sonne, personne n'a décroché
  PRISE_EN_CHARGE: 'prise_en_charge', // un ARM est en ligne
  EN_ATTENTE: 'en_attente', // mis en attente par l'ARM
  REGULATION: 'regulation', // transféré au médecin régulateur (à venir)
  TERMINE: 'termine',
};

const TYPE_APPEL = { INITIAL: 'initial', RAPPEL: 'rappel' };

// Champs du dossier modifiables depuis l'interface.
const CHAMPS_DOSSIER = new Set([
  'appelant.nom',
  'appelant.prenom',
  'appelant.telephone',
  'appelant.qualite',
  'intervention.adresse',
  'intervention.commune',
  'intervention.complement',
  'intervention.patientNom',
  'intervention.patientPrenom',
  'intervention.sexe',
  'intervention.age',
  'intervention.motif',
  'intervention.observations',
  'priorite',
]);

const DELAI_REPONSE_MS = 1200; // temps avant que l'appelant réponde

class GameEngine extends EventEmitter {
  /**
   * @param {object} [opts]
   * @param {() => number} [opts.now] horloge (ms), injectable pour les tests
   * @param {() => number} [opts.random] générateur aléatoire [0,1)
   * @param {(fn: Function, ms: number) => any} [opts.schedule] minuterie
   * @param {number} [opts.premierAppelMs] délai avant le premier appel
   * @param {[number, number]} [opts.intervalleAppelsMs] min/max entre deux appels
   */
  constructor(opts = {}) {
    super();
    this.now = opts.now || (() => Date.now());
    this.random = opts.random || Math.random;
    this.schedule = opts.schedule || ((fn, ms) => setTimeout(fn, ms));
    this.intervalleAppelsMs = opts.intervalleAppelsMs || [40000, 90000];
    this.state = {
      appels: [],
      dossiers: [],
      vehicules: creerFlotte(),
      operateurs: {},
      seq: { appel: 0, dossier: 0 },
    };
    this.prochainAppelA = this.now() + (opts.premierAppelMs ?? 3000);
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
    if (this.now() >= this.prochainAppelA) {
      this.genererAppel();
      const [min, max] = this.intervalleAppelsMs;
      this.prochainAppelA = this.now() + min + this.random() * (max - min);
    }
  }

  // ---- Lecture de l'état ------------------------------------------------

  getState() {
    return {
      serverTime: this.now(),
      appels: this.state.appels,
      dossiers: this.state.dossiers,
      vehicules: this.state.vehicules,
      operateurs: this.state.operateurs,
      catalog,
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

  // ---- Actions ----------------------------------------------------------

  /** Point d'entrée unique pour toutes les actions des joueurs. */
  dispatch(operateurId, action) {
    if (!action || typeof action.type !== 'string') return;
    this.operateur(operateurId);
    const handler = {
      APPEL_SUIVANT: () => this.appelSuivant(operateurId),
      METTRE_EN_ATTENTE: () => this.mettreEnAttente(operateurId),
      REPRENDRE_APPEL: () => this.reprendreAppel(operateurId, action.appelId),
      RACCROCHER: () => this.raccrocher(operateurId),
      POSER_QUESTION: () => this.poserQuestion(operateurId, action.questionId),
      MAJ_DOSSIER: () => this.majDossier(action.dossierId, action.champ, action.valeur),
      SIMULER_APPEL: () => this.genererAppel(),
    }[action.type];
    if (handler) handler();
  }

  operateur(id) {
    if (!this.state.operateurs[id]) this.state.operateurs[id] = { id, appelActifId: null };
    return this.state.operateurs[id];
  }

  genererAppel() {
    const scenario = choisirScenario(this.random);
    const n = ++this.state.seq.appel;
    const appel = {
      id: `A${n}`,
      numero: n,
      telephone: this.numeroAleatoire(),
      type: TYPE_APPEL.INITIAL,
      statut: STATUT_APPEL.ENTRANT,
      scenarioId: scenario.id,
      recuA: this.now(),
      decrocheA: null,
      termineA: null,
      operateurId: null,
      dossierId: null,
      dialogue: [],
    };
    this.state.appels.push(appel);
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  appelSuivant(operateurId) {
    if (this.appelActif(operateurId)) return;
    const appel = this.state.appels
      .filter((a) => a.statut === STATUT_APPEL.ENTRANT)
      .sort((a, b) => a.recuA - b.recuA)[0];
    if (!appel) return;
    const scenario = trouverScenario(appel.scenarioId);
    this.prendreEnCharge(operateurId, appel);
    appel.decrocheA = this.now();
    appel.dossierId = this.creerDossier(appel).id;
    this.ligne(appel, 'ARM', 'Le SAMU, j\'écoute.');
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', scenario.pitch));
  }

  mettreEnAttente(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    this.ligne(appel, 'ARM', 'Ne quittez pas, je vous mets en attente.');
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
    this.ligne(appel, 'ARM', 'Allô, vous êtes toujours là ?');
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', 'Oui, je suis là !'));
  }

  raccrocher(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
    this.ligne(appel, 'SYSTEME', 'Appel terminé');
    appel.statut = STATUT_APPEL.TERMINE;
    appel.termineA = this.now();
    appel.operateurId = null;
    this.operateur(operateurId).appelActifId = null;
    this.changed();
  }

  poserQuestion(operateurId, questionId) {
    const appel = this.appelActif(operateurId);
    const question = catalog.QUESTIONS.find((q) => q.id === questionId);
    if (!appel || !question) return;
    const scenario = trouverScenario(appel.scenarioId);
    this.ligne(appel, 'ARM', question.texte);
    this.changed();
    const reponse = scenario.reponses[questionId] || scenario.reponseParDefaut;
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', reponse));
  }

  majDossier(dossierId, champ, valeur) {
    const dossier = this.trouverDossier(dossierId);
    if (!dossier || !CHAMPS_DOSSIER.has(champ)) return;
    const texte = String(valeur ?? '').slice(0, 2000);
    const [a, b] = champ.split('.');
    if (b) dossier[a][b] = texte;
    else dossier[a] = texte;
    dossier.modifieA = this.now();
    this.changed();
  }

  // ---- Utilitaires internes ---------------------------------------------

  prendreEnCharge(operateurId, appel) {
    appel.statut = STATUT_APPEL.PRISE_EN_CHARGE;
    appel.operateurId = operateurId;
    this.operateur(operateurId).appelActifId = appel.id;
  }

  creerDossier(appel) {
    const n = ++this.state.seq.dossier;
    const d = new Date(this.now());
    const pad = (x, l = 2) => String(x).padStart(l, '0');
    const dossier = {
      id: `D${n}`,
      numero: `${pad(d.getFullYear() % 100)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(n, 4)}`,
      creeA: this.now(),
      modifieA: this.now(),
      statut: 'ouvert',
      appelIds: [appel.id],
      priorite: '',
      appelant: { nom: '', prenom: '', telephone: appel.telephone, qualite: '' },
      intervention: {
        adresse: '',
        commune: '',
        complement: '',
        patientNom: '',
        patientPrenom: '',
        sexe: '',
        age: '',
        motif: '',
        observations: '',
      },
    };
    this.state.dossiers.push(dossier);
    return dossier;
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

  numeroAleatoire() {
    const r = () => String(Math.floor(this.random() * 100)).padStart(2, '0');
    return `0${this.random() < 0.7 ? 6 : 7} ${r()} ${r()} ${r()} ${r()}`;
  }

  changed(evenement) {
    this.emit('change', evenement || null);
  }
}

module.exports = { GameEngine, STATUT_APPEL, TYPE_APPEL, CHAMPS_DOSSIER };
