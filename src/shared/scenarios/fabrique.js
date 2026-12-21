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
  // La victime qui appelle se connaît elle-même.
  const connu = { ...d, patient: { ...d.patient, inconnu: false } };
  return {
    id: d.id,
    titre: d.titre,
    pitch: d.pitch,
    reponseParDefaut: d.reponseParDefaut || 'Je ne sais pas…',
    sexe: d.patient.sexe === 'F' ? 'F' : 'H',
    // Réponses banales pour une victime homme ou femme (une variante peut
    // changer le sexe de la victime).
    bases: { H: reponsesBanales(d, 'H'), F: reponsesBanales(d, 'F') },
    // Les mêmes, quand c'est la victime elle-même qui appelle (« je »).
    basesSoi: { H: { ...reponsesBanales(connu, 'H'), ...reponsesBanalesSoi(d, 'H') }, F: { ...reponsesBanales(connu, 'F'), ...reponsesBanalesSoi(d, 'F') } },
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
    // Appel eCall : flux de données du véhicule (position GPS, passagers).
    ...(d.ecall ? { ecall: true } : {}),
    // Partenaire à mettre en conférence avec l'appelant (CAP, SP, FDO).
    ...(d.conference ? { conference: d.conference } : {}),
    // Appelant à garder en ligne jusqu'aux secours ('enfant', 'nourrisson', 'detresse', 'danger').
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
 * Réponses banales à la première personne : c'est la victime qui appelle.
 * Seules celles qui parlent de la victime changent.
 */
function reponsesBanalesSoi(d, sexe) {
  const h = sexe !== 'F';
  const e = h ? '' : 'e';
  return {
    conscient: 'Oui, c\'est moi qui vous parle.',
    respire: 'Oui, je respire.',
    sexe: h ? 'Je suis un homme.' : 'Je suis une femme.',
    yeux: 'Oui, bien sûr.',
    parole: 'Oui, je vous parle normalement, non ?',
    oriente: 'Oui, je sais où je suis.',
    bouge: 'Oui, je bouge tout, des deux côtés.',
    visage: 'Non, je ne crois pas.',
    pc: 'Non, je n\'ai pas perdu connaissance.',
    respire_normal: 'Oui, ça va de ce côté-là.',
    phrases: 'Oui, vous voyez, j\'arrive à parler.',
    position: `Je suis assis${e}.`,
    couleur: 'Normale, je crois. Un peu pâle peut-être.',
    douleur_ou: 'Je n\'ai pas mal à un endroit précis.',
    douleur_type: 'Je ne sais pas trop.',
    intensite: 'Pas beaucoup.',
    hauteur: `Je ne suis pas tombé${e}.`,
    se_lever: 'Oui, je peux marcher.',
    enceinte: h ? 'Je suis un homme…' : 'Non, je ne pense pas.',
    entourage: d.appelant.seul ? `Non, je suis tout${e} seul${e}.` : 'Oui, il y a quelqu\'un avec moi.',
    aupres: 'C\'est moi le patient, c\'est pour moi que j\'appelle.',
    nom_patient: d.patient.nom || `C'est moi : ${d.appelant.nom}`,
    naissance: d.patient.naissance || `Je ne sais plus… attendez… je suis un peu perdu${e}, là.`,
    medecin: d.patient.medecin || 'Le docteur… je ne me souviens plus de son nom.',
    ouvrir: 'Oui, je vous ouvrirai.',
  };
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
    // Plusieurs victimes (AVP…) : les secours se les répartissent sur place.
    ...(o.victimes ? { victimes: o.victimes } : {}),
    // Réponse à tout ce que la variante ne précise pas (appelant qui ne peut pas parler).
    ...(o.autres ? { autresReponses: o.autres } : {}),
    // Appelant qui ne peut que tapoter sur le téléphone (1 coup : oui, 2 : non).
    ...(o.tapote ? { tapote: o.tapote } : {}),
    // eCall : données transmises par le véhicule { vehicule, passagers, declenchement, sens }.
    ...(o.ecall ? { ecall: o.ecall } : {}),
    // Lieux précis de la variante (grand événement) : [{ adresse, commune, lat, lon }].
    ...(o.lieux ? { lieux: o.lieux } : {}),
    // Partenaire à mettre en conférence ('CAP', 'SP', 'FDO') et sa réponse.
    ...(o.conference ? { conference: o.conference } : {}),
    // Tracé ECG transmis par l'équipe (sans SMUR) : 'st_ant', 'st_inf', 'bav', 'fa', 'tv', 'normal'.
    ...(o.ecg ? { ecg: o.ecg } : {}),
    // Filière à alerter (THROMBOLYSE, CATHE, TRAUMA, BRULES, CAISSON).
    ...(o.filiere ? { filiere: o.filiere } : {}),
    // Réponses logiques imposées (renseignement ARM, décision MR) au lieu de les déduire du bilan.
    ...(o.orientations ? { orientations: o.orientations } : {}),
    // Appelant à garder en ligne jusqu'aux secours (voir scenario).
    // Départ réflexe SMUR imposé (true) ou exclu (false), sinon déduit (departs-reflexes.js).
    ...(o.reflexe !== undefined ? { reflexe: o.reflexe } : {}),
    // Pas de géolocalisation AML (vieux téléphone, pas de données) : false.
    ...(o.aml === false ? { aml: false } : {}),
    // Adresse de l'abonné fournie par l'opérateur : false (carte prépayée),
    // 'ailleurs' (l'appelant n'est pas chez lui) ou 'lieu' (il appelle de chez lui).
    ...(o.abonne !== undefined ? { abonne: o.abonne } : {}),
    // Crise suicidaire en ligne : l'appelant est la personne en crise (voir crise.js).
    ...(o.crise ? { crise: o.crise } : {}),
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
