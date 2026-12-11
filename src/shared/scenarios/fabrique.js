// Outils pour écrire des scénarios courts : la fabrique complète toutes les
// réponses que le scénario ne précise pas avec des réponses banales,
// accordées au sexe du patient.

const { motif } = require('../motifs');

/**
 * @param {object} d
 * @param {string} d.id
 * @param {string} d.titre
 * @param {string} d.pitch           première phrase de l'appelant
 * @param {object} d.appelant        { nom, qualite, auprès?: bool, seul?: bool }
 * @param {object} d.patient         { sexe: 'H'|'F', age, nom?, naissance?, medecin?, inconnu?: bool }
 * @param {object} [d.lieu]          { type, etage?, acces? } type : domicile, appartement, rue, travail, public, route, nature
 * @param {object} [d.reponses]      réponses propres au scénario
 * @param {string[]} [d.origines]   établissements d'où part l'appel (lieu = l'établissement)
 * @param {boolean} [d.soignant]    appelant professionnel (pas de panique)
 * @param {string} [d.contreAppel]   ce que dit l'appelant au contre-appel
 * @param {Array}  d.variantes       variantes (voir `variante`)
 */
function scenario(d) {
  return {
    id: d.id,
    titre: d.titre,
    pitch: d.pitch,
    reponseParDefaut: d.reponseParDefaut || 'Je ne sais pas…',
    sexe: d.patient.sexe === 'F' ? 'F' : 'H',
    // Réponses banales pour une victime homme ou femme (une variante peut
    // changer le sexe de la victime).
    bases: { H: reponsesBanales(d, 'H'), F: reponsesBanales(d, 'F') },
    // Ce que l'auteur a écrit (âge, noms…) compte comme réponse du scénario.
    reponses: {
      age: d.patient.age,
      quoi: d.pitch,
      nom_appelant: d.appelant.nom,
      qualite: d.appelant.qualite,
      ...(d.patient.nom ? { nom_patient: d.patient.nom } : {}),
      ...(d.lieu && d.lieu.acces ? { acces: d.lieu.acces } : {}),
      ...(d.reponses || {}),
    },
    patient: d.patient,
    appelant: d.appelant,
    reponseContreAppel: d.contreAppel || 'Allô ? Oui, c\'est toujours pareil.',
    consignes: d.consignes,
    variantes: d.variantes,
    ...(d.precisions ? { precisions: d.precisions } : {}),
    // Établissements d'où part l'appel (transports secondaires).
    ...(d.origines ? { origines: d.origines } : {}),
    // Appelant professionnel : il garde son calme.
    soignant: !!d.soignant,
    // Partenaires déjà sur place ('SP', 'FDO') : ce sont eux qui appellent.
    ...(d.deja ? { deja: d.deja } : {}),
    // Type de lieu (domicile, rue, route…), pour les appelants perdus.
    lieuType: (d.lieu && d.lieu.type) || 'domicile',
    // Ligne partenaire (CODIS, POLICE) : l'appel n'arrive pas sur le 15.
    ...(d.ligne ? { ligne: d.ligne } : {}),
    // Moyen des partenaires déjà sur place (un VSAV pour le CODIS).
    ...(d.surPlace ? { surPlace: d.surPlace } : {}),
    // Plus fréquent la nuit ('nuit') ou le jour ('jour').
    ...(d.moment ? { moment: d.moment } : {}),
    // Jamais tiré au hasard (afflux de victimes, déclenché à part).
    ...(d.rare ? { rare: true } : {}),
  };
}

/** Réponses banales d'un scénario, accordées au sexe de la victime. */
function reponsesBanales(d, sexe) {
  const h = sexe !== 'F';
  const il = h ? 'il' : 'elle';
  const Il = h ? 'Il' : 'Elle';
  const e = h ? '' : 'e';
  const le = h ? 'le' : 'la';
  const inconnu = d.patient.inconnu ? `Je ne sais pas, je ne ${le} connais pas.` : null;
  const lieu = d.lieu || { type: 'domicile' };
  const LIEUX = {
    domicile: ['À la maison.', 'C\'est une maison, au rez-de-chaussée.'],
    appartement: ['Dans un appartement.', lieu.etage || 'Au deuxième étage, le code c\'est 2468.'],
    rue: ['Dans la rue, sur le trottoir.', 'On est dehors.'],
    travail: ['Sur mon lieu de travail.', lieu.etage || 'Au rez-de-chaussée, à l\'accueil.'],
    public: ['Dans un lieu public, il y a du monde.', 'Au rez-de-chaussée.'],
    route: ['Sur la route, au bord de la chaussée.', 'On est sur la route.'],
    nature: ['En pleine nature, sur un chemin.', 'On est dehors.'],
    sante: ['Dans l\'établissement, dans le service.', lieu.etage || 'Au rez-de-chaussée.'],
  };
  const [lieuTexte, etage] = LIEUX[lieu.type] || LIEUX.domicile;
  const base = {
    conscient: `Oui, ${il} est conscient${e}, ${il} me parle.`,
    respire: 'Oui, normalement.',
    saigne_abondamment: 'Non.',
    sexe: h ? 'Un homme.' : 'Une femme.',
    age: d.patient.age,
    quoi: d.pitch,
    depuis: 'Ça vient d\'arriver, il y a quelques minutes.',
    debut: 'D\'un coup.',
    activite: 'Rien de spécial.',
    deja_arrive: 'Non, jamais comme ça.',
    evolution: 'C\'est pareil, ça ne s\'améliore pas.',
    yeux: 'Oui.',
    parole: 'Oui, normalement.',
    oriente: 'Oui, je crois.',
    bouge: 'Oui, des deux côtés.',
    visage: 'Non.',
    pc: 'Non.',
    convulsions: 'Non.',
    respire_normal: 'Oui, normalement.',
    phrases: 'Oui.',
    bruit: 'Non.',
    frequence: 'Non, normalement.',
    position: `${Il} est assis${e}.`,
    toux: 'Non.',
    couleur: 'Normale. Un peu pâle peut-être.',
    sueurs: 'Non.',
    froid: 'Non.',
    palpitations: 'Non.',
    jambes: 'Non.',
    douleur: 'Non, pas vraiment.',
    douleur_ou: `${Il} n'a pas mal à un endroit précis.`,
    douleur_type: 'Je ne sais pas.',
    irradiation: 'Non.',
    intensite: 'Pas beaucoup, je crois.',
    respiration_douleur: 'Non.',
    ventre: 'Non.',
    chute: 'Non.',
    hauteur: `${Il} n'est pas tombé${e}.`,
    tete: 'Non.',
    deformation: 'Non.',
    se_lever: 'Oui, je pense.',
    nuque: 'Non.',
    ou_saigne: 'Ça ne saigne pas.',
    quantite: 'Il n\'y a pas de sang.',
    vomit_sang: 'Non.',
    antecedents: inconnu || 'Rien de particulier.',
    cardiaque: inconnu || 'Non.',
    traitement: inconnu || 'Rien, à part du Doliprane de temps en temps.',
    anticoagulants: inconnu || 'Non.',
    diabete: inconnu || 'Non.',
    allergies: inconnu || 'Pas que je sache.',
    operation: inconnu || 'Non.',
    tabac: inconnu || 'Non.',
    alcool: 'Non.',
    enceinte: h ? 'C\'est un homme…' : 'Non, je ne pense pas.',
    adresse: '{adresse}.',
    commune: 'À {commune}.',
    lieu: lieuTexte,
    etage,
    acces: lieu.acces || 'Je vous attendrai devant.',
    nom_appelant: d.appelant.nom,
    rappel: 'Ce numéro-là, c\'est mon portable.',
    qualite: d.appelant.qualite,
    nom_patient: d.patient.nom || inconnu || 'Je ne sais pas.',
    naissance: d.patient.naissance || inconnu || 'Je ne sais plus exactement.',
    medecin: d.patient.medecin || inconnu || 'Le docteur… je ne me souviens plus du nom.',
    entourage: d.appelant.seul ? 'Non, je suis tout seul.' : 'Oui, il y a du monde autour.',
    aupres: d.appelant.aupres === false ? 'Non, je ne suis pas à côté.' : 'Oui, je suis juste à côté.',
    danger: 'Non, pas de danger.',
    autres_secours: 'Non, juste vous.',
    ouvrir: 'Oui, j\'ouvrirai.',
    dae: 'Je ne sais pas.',
  };
  return base;
}

/**
 * Variante : v('id', 'Titre', 'CARD01', 'P1', { pitch, r, bilan, flash, consignes, clinique, contreAppel })
 */
function variante(id, titre, code, priorite, o = {}) {
  return {
    id,
    titre,
    ...(o.pitch ? { pitch: o.pitch } : {}),
    attendu: { motif: motif(code), priorite },
    bilan: o.bilan,
    ...(o.flash ? { bilanFlash: o.flash } : {}),
    ...(o.consignes ? { consignes: o.consignes } : {}),
    ...(o.contreAppel ? { reponseContreAppel: o.contreAppel } : {}),
    ...(o.clinique ? { clinique: o.clinique } : {}),
    ...(o.precisions ? { precisions: o.precisions } : {}),
    ...(o.novi ? { novi: o.novi } : {}),
    ...(o.prevenir ? { prevenir: o.prevenir } : {}),
    reponses: o.r || {},
  };
}

/**
 * Évolution simple à deux issues : la bonne consigne avant `apresS`
 * secondes améliore l'état ('mieux'), sinon il s'aggrave ('pire').
 * @param {string} consigne
 * @param {number} apresS
 * @param {object} o { reponse, mieux: {reponses, bilan, contreAppel}, pire: {annonce, reponses, bilan, flash, contreAppel} }
 */
function evolution(consigne, apresS, o) {
  const etat = (x = {}, grave) => ({
    ...(grave !== undefined ? { grave } : {}),
    ...(x.annonce ? { annonce: x.annonce } : {}),
    reponses: x.reponses || {},
    ...(x.bilan ? { bilan: x.bilan } : {}),
    ...(x.flash ? { bilanFlash: x.flash } : {}),
    ...(x.contreAppel ? { reponseContreAppel: x.contreAppel } : {}),
    ...(x.consignes ? { consignes: x.consignes } : {}),
  });
  return {
    initial: 'initial',
    etats: {
      initial: etat(o.initial || {}),
      mieux: etat(o.mieux, o.mieux && o.mieux.grave),
      pire: etat(o.pire, true),
    },
    regles: [
      { de: 'initial', consigne, vers: 'mieux', reponse: o.reponse },
      { de: 'initial', apresS, vers: 'pire' },
      ...(o.pire && o.pire.consigne ? [{ de: 'pire', consigne: o.pire.consigne, vers: 'mieux', reponse: o.pire.reponseConsigne }] : []),
    ],
  };
}

module.exports = { scenario, variante, evolution };
