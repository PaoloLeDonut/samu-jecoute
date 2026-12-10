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
const { ONGLETS_DOSSIER, CHAMPS_DOSSIER, dossierVide } = require('./formulaire');
const { creerFlotte } = require('./vehicules');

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

const STATUT_VEHICULE = {
  DISPONIBLE: 'disponible',
  ENGAGE: 'engage', // en route
  SUR_PLACE: 'sur_place',
};

const DELAI_REPONSE_MS = 1200; // temps avant que l'appelant réponde
const TRAJET_MS = [60000, 180000]; // temps de trajet simulé d'un moyen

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
    // Arrivée sur place des moyens engagés.
    for (const v of this.state.vehicules) {
      if (v.statut === STATUT_VEHICULE.ENGAGE && this.now() >= v.arriveeA) {
        v.statut = STATUT_VEHICULE.SUR_PLACE;
        v.depuisA = this.now();
        this.journal(this.trouverDossier(v.dossierId), `${v.nom} sur place`);
        this.changed();
      }
    }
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
      catalog: { ...catalog, ONGLETS_DOSSIER },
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

  /** Moyens actuellement engagés (en route ou sur place) sur un dossier. */
  moyensDuDossier(dossierId) {
    return this.state.vehicules.filter((v) => v.dossierId === dossierId);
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
      TRANSFERER_RM: () => this.transfererRM(operateurId),
      CONTRE_APPEL: () => this.contreAppel(operateurId, action.dossierId),
      POSER_QUESTION: () => this.poserQuestion(operateurId, action.questionId),
      MAJ_DOSSIER: () => this.majDossier(action.dossierId, { [action.champ]: action.valeur }),
      MAJ_DOSSIER_MULTI: () => this.majDossier(action.dossierId, action.champs, true),
      ENGAGER_MOYEN: () => this.engagerMoyen(operateurId, action.vehiculeId),
      LIBERER_MOYEN: () => this.libererMoyen(action.vehiculeId),
      CLOTURER_DOSSIER: () => this.cloturerDossier(action.dossierId, 'Clôturé par l\'ARM'),
      REOUVRIR_DOSSIER: () => this.reouvrirDossier(action.dossierId),
      SIMULER_APPEL: () => this.genererAppel(),
    }[action.type];
    if (handler) handler();
  }

  operateur(id) {
    if (!this.state.operateurs[id]) this.state.operateurs[id] = { id, appelActifId: null };
    return this.state.operateurs[id];
  }

  genererAppel() {
    const { scenario, variante } = scenarios.tirerScenario(this.random);
    const appel = this.nouvelAppel({
      telephone: this.numeroAleatoire(),
      type: TYPE_APPEL.INITIAL,
      statut: STATUT_APPEL.ENTRANT,
      scenarioId: scenario.id,
      varianteId: variante.id,
    });
    this.changed({ type: 'APPEL_ENTRANT', appelId: appel.id });
    return appel;
  }

  appelSuivant(operateurId) {
    if (this.appelActif(operateurId)) return;
    const appel = this.state.appels
      .filter((a) => a.statut === STATUT_APPEL.ENTRANT)
      .sort((a, b) => a.recuA - b.recuA)[0];
    if (!appel) return;
    this.prendreEnCharge(operateurId, appel);
    appel.decrocheA = this.now();
    const dossier = this.creerDossier(appel, operateurId);
    appel.dossierId = dossier.id;
    this.ligne(appel, 'ARM', 'Le SAMU, j\'écoute.');
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', scenarios.pitch(appel.scenarioId, appel.varianteId)));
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
    this.terminerAppel(appel);
    // Sans moyen engagé, le dossier n'a plus de raison de rester ouvert.
    const dossier = this.trouverDossier(appel.dossierId);
    if (dossier && dossier.statut === STATUT_DOSSIER.ACTIF && this.moyensDuDossier(dossier.id).length === 0) {
      this.cloturerDossier(dossier.id, 'Sans moyen engagé');
    }
    this.changed();
  }

  /** L'appel part en file d'attente pour un médecin régulateur. */
  transfererRM(operateurId) {
    const appel = this.appelActif(operateurId);
    if (!appel) return;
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
    appel.decrocheA = this.now();
    this.prendreEnCharge(operateurId, appel);
    dossier.appelIds.push(appel.id);
    this.journal(dossier, `Contre-appel vers ${appel.telephone}`);
    this.ligne(appel, 'SYSTEME', `Contre-appel vers ${appel.telephone}`);
    this.ligne(appel, 'ARM', 'Bonjour, ici le SAMU. Je vous rappelle au sujet de votre appel.');
    this.changed();
    this.plusTard(appel, () => this.ligne(
      appel, 'APPELANT', scenarios.reponseContreAppel(appel.scenarioId, appel.varianteId),
    ));
  }

  poserQuestion(operateurId, questionId) {
    const appel = this.appelActif(operateurId);
    const question = catalog.QUESTIONS.find((q) => q.id === questionId);
    if (!appel || !question) return;
    this.ligne(appel, 'ARM', question.texte);
    if (!appel.questionsPosees.includes(questionId)) appel.questionsPosees.push(questionId);
    this.changed();
    const texte = scenarios.reponse(
      appel.scenarioId, appel.varianteId, questionId, appel.type === TYPE_APPEL.CONTRE_APPEL,
    );
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', texte));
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
    dossier.modifieA = this.now();
    if (tracer) this.journal(dossier, `Dossier modifié (${modifies} champ${modifies > 1 ? 's' : ''})`);
    this.changed();
  }

  /** Engage un moyen disponible sur le dossier de l'appel en cours. */
  engagerMoyen(operateurId, vehiculeId) {
    const appel = this.appelActif(operateurId);
    const dossier = appel && this.trouverDossier(appel.dossierId);
    const v = this.trouverVehicule(vehiculeId);
    if (!dossier || !v || v.statut !== STATUT_VEHICULE.DISPONIBLE) return;
    const [min, max] = TRAJET_MS;
    v.statut = STATUT_VEHICULE.ENGAGE;
    v.dossierId = dossier.id;
    v.depuisA = this.now();
    v.arriveeA = this.now() + min + this.random() * (max - min);
    dossier.moyens.push({ vehiculeId: v.id, nom: v.nom, engageA: this.now(), libereA: null });
    this.journal(dossier, `${v.nom} engagé`);
    this.ligne(appel, 'SYSTEME', `${v.nom} engagé`);
    this.changed();
  }

  /** Rend un moyen disponible (fin de mission ou annulation). */
  libererMoyen(vehiculeId) {
    const v = this.trouverVehicule(vehiculeId);
    if (!v || v.statut === STATUT_VEHICULE.DISPONIBLE) return;
    const dossier = this.trouverDossier(v.dossierId);
    const engagement = dossier && dossier.moyens.find((m) => m.vehiculeId === v.id && !m.libereA);
    if (engagement) engagement.libereA = this.now();
    this.journal(dossier, `${v.nom} libéré`);
    v.statut = STATUT_VEHICULE.DISPONIBLE;
    v.dossierId = null;
    v.depuisA = this.now();
    v.arriveeA = null;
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
      dialogue: [],
      questionsPosees: [],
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
      appelIds: [appel.id],
      moyens: [], // historique des engagements
      journal: [], // événements du dossier
      ...dossierVide({ telephone: appel.telephone }),
    };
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
  STATUT_APPEL,
  STATUT_DOSSIER,
  STATUT_VEHICULE,
  TYPE_APPEL,
  CHAMPS_DOSSIER,
};
