// Description du dossier de régulation : onglets et champs.
// Sert à la fois au moteur (liste des champs modifiables, valeurs par
// défaut) et aux interfaces (construction des formulaires).
//
// Types de champ : texte, zone (texte long), liste (menu déroulant),
// motif (saisie avec recherche), priorite (boutons P0-P3).
// `large: true` = le champ prend toute la largeur.

const ONGLETS_DOSSIER = [
  {
    id: 'recap',
    label: 'Récapitulatif',
    champs: [
      { champ: 'regulation.motif', label: 'Motif de recours', type: 'motif', large: true },
      { champ: 'regulation.priorite', label: 'Priorité', type: 'priorite', large: true },
      { champ: 'regulation.evenementSSE', label: 'Événement SSE', type: 'liste', liste: 'EVENEMENTS_SSE' },
      { champ: 'circonstances.nature', label: 'Circonstances', type: 'liste', liste: 'CIRCONSTANCES' },
      { champ: 'regulation.resume', label: 'Résumé ARM', type: 'zone', large: true },
    ],
  },
  {
    id: 'circonstances',
    label: 'Circonstances',
    champs: [
      { champ: 'circonstances.nature', label: 'Nature de fait', type: 'liste', liste: 'CIRCONSTANCES' },
      { champ: 'circonstances.typeLieu', label: 'Type de lieu', type: 'liste', liste: 'TYPES_LIEU' },
      { champ: 'circonstances.adresse', label: 'Adresse', type: 'texte', large: true },
      { champ: 'circonstances.commune', label: 'Commune', type: 'texte' },
      { champ: 'circonstances.complement', label: 'Étage / digicode', type: 'texte' },
      { champ: 'circonstances.repere', label: 'Point de repère', type: 'texte' },
      { champ: 'circonstances.nbVictimes', label: 'Nombre de victimes', type: 'texte' },
      { champ: 'circonstances.details', label: 'Détails des circonstances', type: 'zone', large: true },
    ],
  },
  {
    id: 'patient',
    label: 'Patient',
    champs: [
      { champ: 'patient.nom', label: 'Nom', type: 'texte' },
      { champ: 'patient.prenom', label: 'Prénom', type: 'texte' },
      { champ: 'patient.sexe', label: 'Sexe', type: 'liste', liste: 'SEXES' },
      { champ: 'patient.dateNaissance', label: 'Date de naissance', type: 'texte', aide: 'JJ/MM/AAAA' },
      { champ: 'patient.age', label: 'Âge', type: 'texte' },
      { champ: 'patient.ageUnite', label: 'Unité', type: 'liste', liste: 'AGE_UNITES' },
      { champ: 'patient.conscience', label: 'Conscient', type: 'liste', liste: 'OUI_NON' },
      { champ: 'patient.respiration', label: 'Respire', type: 'liste', liste: 'OUI_NON' },
      { champ: 'patient.saignement', label: 'Saignement abondant', type: 'liste', liste: 'OUI_NON' },
      { champ: 'patient.medecinTraitant', label: 'Médecin traitant', type: 'texte' },
      { champ: 'patient.antecedents', label: 'Antécédents', type: 'zone', large: true },
      { champ: 'patient.traitements', label: 'Traitements', type: 'texte', large: true },
      { champ: 'patient.allergies', label: 'Allergies', type: 'texte', large: true },
    ],
  },
  {
    id: 'appelant',
    label: 'Appelant',
    champs: [
      { champ: 'appelant.nom', label: 'Nom', type: 'texte' },
      { champ: 'appelant.prenom', label: 'Prénom', type: 'texte' },
      { champ: 'appelant.telephone', label: 'Téléphone (présenté)', type: 'texte' },
      { champ: 'appelant.rappel', label: 'N° de rappel', type: 'texte' },
      { champ: 'appelant.type', label: 'Type de requérant', type: 'liste', liste: 'TYPES_REQUERANT', large: true },
      { champ: 'appelant.provenance', label: 'Provenance de l\'appel', type: 'liste', liste: 'PROVENANCES' },
      { champ: 'appelant.aupres', label: 'Auprès du patient', type: 'liste', liste: 'OUI_NON' },
    ],
  },
];

const CHAMPS_DOSSIER = new Set(ONGLETS_DOSSIER.flatMap((o) => o.champs.map((c) => c.champ)));

/** Contenu d'un dossier neuf (toutes les sections, valeurs par défaut). */
function dossierVide({ telephone = '' } = {}) {
  const d = {};
  for (const champ of CHAMPS_DOSSIER) {
    const [section, nom] = champ.split('.');
    d[section] = d[section] || {};
    d[section][nom] = '';
  }
  d.appelant.telephone = telephone;
  d.appelant.rappel = telephone;
  d.appelant.provenance = 'Ligne 15';
  d.patient.ageUnite = 'ans';
  d.circonstances.nbVictimes = '1';
  d.regulation.evenementSSE = 'Aucun';
  return d;
}

module.exports = { ONGLETS_DOSSIER, CHAMPS_DOSSIER, dossierVide };
