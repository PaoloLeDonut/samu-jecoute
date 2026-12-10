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
const geo = require('./geo');
const { HOPITAUX, LIBELLES_SERVICES } = require('./hopitaux');
const moyens = require('./moyens');

const { STATUT_VEHICULE, TYPES_MOYENS } = moyens;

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
    this.state = {
      appels: [],
      dossiers: [],
      vehicules: moyens.creerFlotte(this.random),
      operateurs: {},
      seq: { appel: 0, dossier: 0, bilan: 0 },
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
    let change = false;
    for (const v of this.state.vehicules) if (v.mission && this.avancerVehicule(v)) change = true;
    for (const d of this.state.dossiers) if (d.clinique && this.evolutionClinique(d)) change = true;
    if (change) this.changed();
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
      APPEL_SUIVANT: () => this.appelSuivant(operateurId),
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
      ORIENTER: () => this.orienter(action.vehiculeId, action.hopitalId || null),
      ACQUITTER_BILAN: () => this.acquitterBilan(action.dossierId, action.bilanId),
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
    appel.commune = this.tirerCommune();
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
    appel.commune = dossier.lieuReel;
    appel.decrocheA = this.now();
    this.prendreEnCharge(operateurId, appel);
    dossier.appelIds.push(appel.id);
    this.journal(dossier, `Contre-appel vers ${appel.telephone}`);
    this.ligne(appel, 'SYSTEME', `Contre-appel vers ${appel.telephone}`);
    this.ligne(appel, 'ARM', 'Bonjour, ici le SAMU. Je vous rappelle au sujet de votre appel.');
    this.changed();
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', this.texte(appel,
      scenarios.reponseContreAppel(appel.scenarioId, appel.varianteId, this.etatPatient(dossier)))));
  }

  poserQuestion(operateurId, questionId) {
    const appel = this.appelActif(operateurId);
    const question = catalog.QUESTIONS.find((q) => q.id === questionId);
    if (!appel || !question) return;
    this.ligne(appel, 'ARM', question.texte);
    if (!appel.questionsPosees.includes(questionId)) appel.questionsPosees.push(questionId);
    this.changed();
    // La réponse est calculée au moment où l'appelant parle : son état a pu changer.
    this.plusTard(appel, () => this.ligne(appel, 'APPELANT', this.texte(appel, scenarios.reponse(
      appel.scenarioId, appel.varianteId, questionId, this.etatPatient(this.trouverDossier(appel.dossierId)),
    ))));
  }

  /** L'ARM donne une consigne (geste, conduite à tenir) à l'appelant. */
  donnerConsigne(operateurId, consigneId) {
    const appel = this.appelActif(operateurId);
    const consigne = catalog.CONSIGNES.find((c) => c.id === consigneId);
    if (!appel || !consigne) return;
    const dossier = this.trouverDossier(appel.dossierId);
    this.ligne(appel, 'ARM', consigne.texte);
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
    // Commune saisie à la main : on localise au centre de la commune.
    if (champs['circonstances.commune'] !== undefined) {
      const c = geo.commune(dossier.circonstances.commune);
      const loc = dossier.localisation;
      if (!c) dossier.localisation = null;
      else if (!loc || geo.normaliser(loc.commune) !== geo.normaliser(c.nom)) {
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
    if (adresse !== undefined) dossier.circonstances.adresse = String(adresse).slice(0, 300);
    if (commune !== undefined) dossier.circonstances.commune = String(commune).slice(0, 100);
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
    this.changed();
  }

  /** Décision d'orientation après le bilan : un hôpital, ou laissé sur place. */
  orienter(vehiculeId, hopitalId) {
    const v = this.trouverVehicule(vehiculeId);
    if (!v || !v.mission || ![STATUT_VEHICULE.SUR_PLACE, STATUT_VEHICULE.BILAN].includes(v.statut)) return;
    const dossier = this.trouverDossier(v.dossierId);
    const engagement = this.engagement(dossier, v.id);
    if (hopitalId) {
      const h = HOPITAUX.find((x) => x.id === hopitalId);
      if (!h) return;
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
      if (engagement) engagement.hopital = h.court;
      if (dossier) {
        dossier.orientation = h.nom;
        this.journal(dossier, `${v.nom} : transport vers ${h.nom}`);
      }
    } else {
      this.journal(dossier, `${v.nom} : patient laissé sur place, fin d'intervention`);
      if (dossier && !dossier.orientation) dossier.orientation = 'Laissé sur place';
      this.rentrer(v);
    }
    this.marquerBilansTraites(dossier, v.id);
    this.changed();
    this.terminerSiFini(dossier);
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
      commune: null, // commune où se trouve l'appelant (vérité du scénario)
      pitch: null, // phrase d'accroche particulière (rappel de l'appelant)
      dialogue: [],
      questionsPosees: [],
      consignesDonnees: [],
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
      lieuReel: appel.commune,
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
          m.bilanA = null;
          v.statut = STATUT_VEHICULE.BILAN;
          v.depuisA = now;
          this.emettreBilan(v, dossier, 'complet');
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
    const tirer = ([min, max]) => now + min + this.random() * (max - min);
    // Victime grave sans équipe médicale : bilan flash avec demande de SMUR.
    const etat = this.etatPatient(dossier);
    const medicalEngage = this.moyensDuDossier(dossier.id).some((x) => TYPES_MOYENS[x.type].medicalise);
    if (!TYPES_MOYENS[v.type].medicalise && !medicalEngage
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
      texte: scenarios.bilan(dossier.scenarioId, dossier.varianteId, etat, type),
      demande: flash ? 'Renfort SMUR' : 'Orientation',
      traite: false,
    };
    dossier.bilans.push(bilan);
    this.journal(dossier, `Bilan ${flash ? 'flash' : 'complet'} de ${v.nom}`);
    this.emit('change', { type: 'BILAN', dossierId: dossier.id, bilanId: bilan.id });
  }

  /** L'ARM a pris connaissance d'un bilan (bilan flash notamment). */
  acquitterBilan(dossierId, bilanId) {
    const dossier = this.trouverDossier(dossierId);
    const b = dossier && dossier.bilans.find((x) => x.id === bilanId);
    if (!b || b.traite) return;
    b.traite = true;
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
    if (!dossier || dossier.statut !== STATUT_DOSSIER.ACTIF || dossier.moyens.length === 0) return;
    if (this.moyensDuDossier(dossier.id).length) return;
    const enLigne = this.state.appels.some((a) => a.dossierId === dossier.id
      && [STATUT_APPEL.PRISE_EN_CHARGE, STATUT_APPEL.EN_ATTENTE, STATUT_APPEL.ENTRANT].includes(a.statut));
    if (enLigne) return;
    this.cloturerDossier(dossier.id, `Intervention terminée — ${dossier.orientation || 'fin de mission'}`);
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
    rappel.commune = dossier.lieuReel;
    rappel.pitch = `C'est encore moi, je vous ai appelés tout à l'heure ! ${annonce}`;
    dossier.appelIds.push(rappel.id);
    this.journal(dossier, 'L\'appelant rappelle');
    this.changed({ type: 'APPEL_ENTRANT', appelId: rappel.id });
  }

  // ---- Divers -----------------------------------------------------------------

  /** Commune de l'appel, tirée au sort selon la population. */
  tirerCommune() {
    const total = geo.COMMUNES.reduce((t, c) => t + c.population, 0);
    let r = this.random() * total;
    for (const c of geo.COMMUNES) {
      r -= c.population;
      if (r < 0) return c.nom;
    }
    return 'Montpellier';
  }

  /** Remplace les repères du scénario ({commune}) par la situation de l'appel. */
  texte(appel, t) {
    return String(t).replace(/\{commune\}/g, (appel && appel.commune) || 'Montpellier');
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
  STATUT_APPEL,
  STATUT_DOSSIER,
  STATUT_VEHICULE,
  TYPE_APPEL,
  CHAMPS_DOSSIER,
};
