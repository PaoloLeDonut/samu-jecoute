// La parole de l'appelant : plusieurs façons de dire la même chose, des
// réactions cohérentes aux consignes, des réponses qui débordent un peu sur
// ce qu'on n'a pas encore demandé, et ce qu'il dit sans qu'on lui demande.
//
// Les réponses écrites dans les scénarios restent la référence : ce module
// ne fait que varier la forme des réponses banales (même sens), et dériver
// les réponses que les scénarios n'écrivent pas (consignes) à partir du
// profil de la victime, pour qu'elles ne contredisent jamais la situation.

const { sans, estNon } = require('./coherence');

// ---- Formulations équivalentes des réponses banales -------------------------
// question → [[réponse de référence, …variantes de même sens]]
// Gabarits : {il} {Il} {e} (accord féminin) {le} {lui} {un} ({un}e = une).

const ALTERNATIVES = {
  conscient: [[
    'Oui, {il} est conscient{e}, {il} me parle.',
    'Oui, oui, {il} est réveillé{e}, {il} me répond.',
    'Oui, {il} est conscient{e}. {Il} me parle normalement, {il} me regarde.',
    'Oui, {il} est bien réveillé{e}, {il} répond quand je {lui} parle.',
    'Oui, {il} est là, {il} est conscient{e}, {il} me parle même si {il} n\'est pas bien.',
  ]],
  respire: [[
    'Oui, normalement.',
    'Oui, oui, {il} respire normalement.',
    'Oui, je vois sa poitrine qui se soulève, ça a l\'air normal.',
    'Oui, {il} respire, pas de souci de ce côté-là.',
    'Oui, {il} respire bien, je crois.',
  ]],
  saigne_abondamment: [[
    'Non.',
    'Non, {il} ne saigne pas.',
    'Non, je ne vois pas de sang.',
    'Non, pas de sang, rien.',
    'Non… attendez, je regarde… non, rien qui saigne.',
  ]],
  depuis: [[
    'Ça vient d\'arriver, il y a quelques minutes.',
    'C\'est tout récent, ça fait cinq minutes à peine.',
    'Là, juste avant que je vous appelle.',
    'Il y a quelques minutes, j\'ai appelé tout de suite.',
  ]],
  debut: [[
    'D\'un coup.',
    'D\'un seul coup, sans prévenir.',
    'Brutalement, d\'une seconde à l\'autre.',
    'Ça a été très rapide, d\'un coup.',
  ]],
  activite: [[
    'Rien de spécial.',
    'Rien de particulier, {il} était tranquille.',
    'Rien, {il} ne faisait rien de spécial à ce moment-là.',
    'Pas grand-chose, la vie normale quoi.',
  ]],
  deja_arrive: [[
    'Non, jamais comme ça.',
    'Non, c\'est la première fois.',
    'Jamais, non. C\'est pour ça que je m\'inquiète.',
    'Non, je ne l\'ai jamais vu{e} comme ça.',
  ]],
  evolution: [[
    'C\'est pareil, ça ne s\'améliore pas.',
    'Pareil, ça ne bouge pas.',
    'Ni mieux ni pire… c\'est toujours pareil.',
    'Ça ne s\'arrange pas, en tout cas.',
  ]],
  yeux: [[
    'Oui.',
    'Oui, {il} a les yeux ouverts.',
    'Oui, {il} me regarde.',
    'Oui oui, les yeux sont ouverts.',
  ]],
  parole: [[
    'Oui, normalement.',
    'Oui, {il} parle normalement.',
    'Oui, ce qu\'{il} dit a du sens.',
    'Oui, {il} parle bien, {il} est cohérent{e}.',
  ]],
  oriente: [[
    'Oui, je crois.',
    'Oui, {il} sait où {il} est.',
    'Oui, {il} m\'a dit le jour, c\'est bon.',
    'Je pense, oui, {il} a l\'air de savoir où {il} est.',
  ]],
  bouge: [[
    'Oui, des deux côtés.',
    'Oui, {il} bouge les bras et les jambes, des deux côtés.',
    'Oui, tout bouge, pas de souci.',
    'Oui, {il} bouge tout normalement.',
  ]],
  visage: [[
    'Non.',
    'Non, le visage est normal.',
    'Non, la bouche n\'est pas tordue.',
    'Non, rien de bizarre sur son visage.',
  ]],
  pc: [[
    'Non.',
    'Non, {il} n\'a pas perdu connaissance.',
    'Non, {il} est resté{e} conscient{e} tout le temps.',
    'Non, je ne crois pas, {il} a toujours été réveillé{e}.',
  ]],
  convulsions: [[
    'Non.',
    'Non, pas de convulsions.',
    'Non, {il} n\'a pas tremblé, rien de ce genre.',
    'Non, pas du tout.',
  ]],
  respire_normal: [[
    'Oui, normalement.',
    'Oui, {il} respire normalement, sans difficulté.',
    'Oui, la respiration a l\'air normale.',
    'Oui, ça va de ce côté-là.',
  ]],
  phrases: [[
    'Oui.',
    'Oui, {il} parle sans s\'arrêter.',
    'Oui, {il} finit ses phrases sans problème.',
    'Oui, {il} n\'est pas essoufflé{e}.',
  ]],
  bruit: [[
    'Non.',
    'Non, pas de bruit.',
    'Non, ça ne siffle pas.',
    'Non, {il} respire sans bruit.',
  ]],
  frequence: [[
    'Non, normalement.',
    'Non, ça a l\'air normal.',
    'Non, pas spécialement vite.',
    'Non, une respiration normale.',
  ]],
  toux: [[
    'Non.',
    'Non, {il} ne tousse pas.',
    'Non, pas de toux.',
  ]],
  couleur: [[
    'Normale. Un peu pâle peut-être.',
    'Normale… peut-être un peu pâle.',
    'Ça va, {il} a sa couleur habituelle, un peu pâlot{e} peut-être.',
    'Un peu pâle, mais pas bleu{e}, non.',
  ]],
  sueurs: [[
    'Non.',
    'Non, {il} ne transpire pas.',
    'Non, {il} est sec{e}.',
  ]],
  froid: [[
    'Non.',
    'Non, ses mains sont normales.',
    'Non, elles sont tièdes.',
  ]],
  palpitations: [[
    'Non.',
    'Non, {il} ne sent rien de ce côté-là.',
    'Non, pas de palpitations.',
  ]],
  jambes: [[
    'Non.',
    'Non, les jambes sont normales.',
    'Non, ni gonflées ni douloureuses.',
  ]],
  douleur: [[
    'Non, pas vraiment.',
    'Non, {il} dit qu\'{il} n\'a pas mal.',
    'Pas vraiment, non.',
    'Non, {il} ne se plaint pas d\'avoir mal.',
  ]],
  intensite: [[
    'Pas beaucoup, je crois.',
    '2 ou 3 sur 10, pas plus.',
    'Pas beaucoup, {il} dit que ça va.',
  ]],
  respiration_douleur: [[
    'Non.',
    'Non, ça ne change rien quand {il} respire.',
    'Non, pas plus mal en respirant.',
  ]],
  ventre: [[
    'Non.',
    'Non, pas au ventre.',
    'Non, le ventre ça va.',
  ]],
  chute: [[
    'Non.',
    'Non, {il} n\'est pas tombé{e}.',
    'Non, pas de chute.',
  ]],
  tete: [[
    'Non.',
    'Non, {il} ne s\'est pas cogné{e}.',
    'Non, pas de choc à la tête.',
  ]],
  deformation: [[
    'Non.',
    'Non, rien de déformé.',
    'Non, les bras et les jambes ont l\'air normaux.',
  ]],
  se_lever: [[
    'Oui, je pense.',
    'Oui, {il} pourrait, je pense.',
    'Je crois, oui, {il} n\'a pas l\'air bloqué{e}.',
  ]],
  nuque: [[
    'Non.',
    'Non, ni au cou ni au dos.',
    'Non, {il} n\'a pas mal au dos.',
  ]],
  ou_saigne: [[
    'Ça ne saigne pas.',
    'Nulle part, ça ne saigne pas.',
    'Il n\'y a pas de sang, ça ne saigne pas.',
  ]],
  quantite: [[
    'Il n\'y a pas de sang.',
    'Il n\'y a pas de sang du tout.',
    'Non, rien, pas de sang.',
  ]],
  vomit_sang: [[
    'Non.',
    'Non, pas de sang.',
    'Non, {il} n\'a pas vomi de sang.',
  ]],
  antecedents: [[
    'Rien de particulier.',
    'Non, rien de particulier, {il} est en bonne santé.',
    'Pas que je sache, {il} n\'a jamais rien eu de grave.',
    'Rien de spécial, non.',
  ]],
  cardiaque: [[
    'Non.',
    'Non, pas de problème de cœur.',
    'Non, le cœur ça va, je crois.',
  ]],
  traitement: [[
    'Rien, à part du Doliprane de temps en temps.',
    'Pas de traitement, juste du Doliprane quand {il} a mal à la tête.',
    'Non, rien de régulier. Du Doliprane de temps en temps.',
  ]],
  anticoagulants: [[
    'Non.',
    'Non, rien pour le sang.',
    'Non, pas d\'anticoagulant.',
  ]],
  diabete: [[
    'Non.',
    'Non, pas diabétique.',
    'Non, pas de diabète.',
  ]],
  allergies: [[
    'Pas que je sache.',
    'Non, pas d\'allergie connue.',
    'Pas à ma connaissance, non.',
  ]],
  operation: [[
    'Non.',
    'Non, pas d\'opération récemment.',
    'Non, pas d\'hôpital ces derniers temps.',
  ]],
  tabac: [[
    'Non.',
    'Non, {il} ne fume pas.',
    'Non, jamais fumé.',
  ]],
  alcool: [[
    'Non.',
    'Non, rien du tout.',
    'Non, pas une goutte.',
  ]],
  acces: [[
    'Je vous attendrai devant.',
    'Je vais descendre vous attendre devant.',
    'Quelqu\'un vous attendra devant, je m\'en occupe.',
  ]],
  rappel: [[
    'Ce numéro-là, c\'est mon portable.',
    'Ce numéro-là, c\'est mon portable, je le garde sur moi.',
    'Le numéro qui s\'affiche, c\'est mon portable.',
  ]],
  danger: [[
    'Non, pas de danger.',
    'Non, on est en sécurité.',
    'Non, il n\'y a pas de danger ici.',
  ]],
  autres_secours: [[
    'Non, juste vous.',
    'Non, je vous ai appelé vous directement.',
    'Non, personne d\'autre.',
  ]],
  ouvrir: [[
    'Oui, j\'ouvrirai.',
    'Oui, j\'ouvrirai la porte, pas de souci.',
    'Oui, je laisse ouvert et je les attends.',
  ]],
  dae: [[
    'Je ne sais pas.',
    'Je ne sais pas… je n\'en ai jamais vu par ici.',
    'Aucune idée, je ne crois pas.',
  ]],
  aupres: [[
    'Oui, je suis juste à côté.',
    'Oui, je suis à côté, je ne {le} quitte pas.',
    'Oui, je suis juste là, à côté.',
  ]],
  // Réponses par défaut du catalogue (questions sans rapport avec l'appel).
  levres_bleues: [['Non, elles sont normales.', 'Non, ses lèvres sont normales, roses.', 'Non, pas bleues.']],
  ventoline: [['Non, pas de Ventoline.', 'Non, {il} n\'a pas de Ventoline.', 'Non, pas d\'asthme, pas de Ventoline.']],
  oxygene: [['Non, pas d\'oxygène.', 'Non, pas d\'oxygène à la maison.']],
  douleur_effort: [['Non, au repos.', 'Non, c\'est venu au repos.']],
  trinitrine: [['Non, pas de spray comme ça.', 'Non, {il} n\'a pas de spray pour le cœur.']],
  heure_debut: [['Je ne sais pas exactement… il y a peu de temps.', 'Je n\'ai pas regardé l\'heure… il y a peu de temps.']],
  sourire: [['Oui, c\'est symétrique.', 'Oui, {il} sourit normalement, des deux côtés.']],
  bras_leves: [['Non, {il} lève les deux bras.', 'Non, les deux bras tiennent bien.']],
  phrase_test: [['Oui, {il} la répète bien.', 'Oui, {il} la répète sans problème.']],
  tonus: [['Normal, pas mou du tout.', 'Normal, {il} est tonique.']],
  mange_boit: [['Oui, normalement.', 'Oui, comme d\'habitude.']],
  urines: [['Oui, normalement.', 'Oui, rien d\'anormal de ce côté-là.']],
  taches: [['Non, pas de taches.', 'Non, je ne vois aucune tache sur la peau.']],
  vomissements: [['Non, {il} n\'a pas vomi.', 'Non, pas de vomissement.']],
  fievre: [['Non, pas de fièvre.', 'Non, {il} n\'a pas l\'air d\'avoir de fièvre.']],
  voyage: [['Non.', 'Non, pas de voyage récent.']],
  stylo_adrenaline: [['Non.', 'Non, {il} n\'a pas de stylo comme ça.', 'Non, pas d\'Anapen ni rien.']],
  selles: [['Non.', 'Non, rien d\'anormal.']],
  odeur: [['Non, rien de spécial.', 'Non, ça ne sent rien de particulier.']],
  idees_noires: [['Non, jamais.', 'Non, jamais, {il} n\'a jamais parlé de ça.']],
  arme: [['Non, pas du tout.', 'Non, {il} est calme, pas d\'arme.']],
  suivi_psy: [['Non, pas à ma connaissance.', 'Non, pas de suivi psy.']],
  glycemie_mesuree: [['On n\'a pas d\'appareil pour ça.', 'Non, on n\'a pas d\'appareil à sucre.']],
  incarcere: [['Non, rien ne bloque.', 'Non, {il} n\'est pas coincé{e}.']],
  secours_place: [['Non, personne pour l\'instant.', 'Non, il n\'y a encore personne.']],
};

/** Remplit un gabarit avec le genre de la victime. */
// Formulations supplémentaires (formulations.js) : même sens, d'autres mots.
for (const [id, liste] of Object.entries(require('./formulations').PLUS)) {
  const groupe = ALTERNATIVES[id] && ALTERNATIVES[id][0];
  if (groupe) groupe.push(...liste.filter((t) => !groupe.includes(t)));
}

function accorder(gabarit, g) {
  const f = g.e === 'e';
  return gabarit
    .replace(/pâlot\{e\}/g, f ? 'pâlotte' : 'pâlot').replace(/sec\{e\}/g, f ? 'sèche' : 'sec')
    .replace(/mou\{e\}/g, f ? 'molle' : 'mou').replace(/tout\{e\} froid\{e\}/g, f ? 'toute froide' : 'tout froid')
    .replace(/\{il\}/g, g.il).replace(/\{Il\}/g, g.Il).replace(/\{e\}/g, g.e)
    .replace(/\{le\}/g, g.le).replace(/\{lui\}/g, g.lui || 'lui');
}

/**
 * Autre formulation, de même sens, d'une réponse banale (ou la réponse
 * telle quelle si elle est propre au scénario).
 */
function varier(questionId, texte, g, random, soi = false) {
  const groupes = (soi ? ALTERNATIVES_SOI : ALTERNATIVES)[questionId];
  if (!groupes || !random) return texte;
  for (const groupe of groupes) {
    const liste = groupe.map((t) => accorder(t, g));
    // Les réponses par défaut du catalogue parlent d'« elle » (mises au masculin
    // mot à mot) : on compare aussi à ces formes-là.
    const feminin = accorder(groupe[0], { il: 'elle', Il: 'Elle', e: 'e', le: 'la', lui: 'lui' });
    const ref = [liste[0], feminin, feminin.replace(/\belle\b/g, 'il').replace(/\bElle\b/g, 'Il')];
    if (ref.includes(texte)) {
      return liste[Math.floor(random() * liste.length)];
    }
  }
  return texte;
}

// ---- Quand c'est la victime qui appelle : « je » ---------------------------

const ALTERNATIVES_SOI = {
  respire: [['Oui, je respire.', 'Oui, je respire, ça va.', 'Oui oui, je respire normalement.', 'Oui, de ce côté-là ça va.']],
  saigne_abondamment: [['Non.', 'Non, je ne saigne pas.', 'Non, pas de sang.']],
  depuis: ALTERNATIVES.depuis,
  debut: ALTERNATIVES.debut,
  evolution: ALTERNATIVES.evolution,
  deja_arrive: [['Non, jamais comme ça.', 'Non, c\'est la première fois.', 'Jamais, non. C\'est pour ça que j\'appelle.']],
  antecedents: [['Rien de particulier.', 'Non, rien de particulier, je suis en bonne santé.', 'Rien de spécial, non.']],
  traitement: [['Rien, à part du Doliprane de temps en temps.', 'Pas de traitement, juste du Doliprane quand j\'ai mal à la tête.']],
  allergies: [['Pas que je sache.', 'Non, pas d\'allergie connue.']],
  tabac: [['Non.', 'Non, je ne fume pas.']],
  alcool: [['Non.', 'Non, rien du tout.', 'Non, pas une goutte.']],
  toux: [['Non.', 'Non, je ne tousse pas.']],
  sueurs: [['Non.', 'Non, je ne transpire pas.']],
  convulsions: [['Non.', 'Non, pas du tout.']],
  danger: ALTERNATIVES.danger,
  rappel: ALTERNATIVES.rappel,
};

/**
 * Met à la première personne une réponse écrite pour un témoin (« il est
 * assis » → « je suis assis »), quand c'est la victime qui appelle.
 */
function premierePersonne(texte) {
  let t = String(texte).replace(/\b(il|Il) y a\b/g, '§$1§');
  const sujet = '(?:il|elle|Il|Elle)';
  const r = (motif, rempl) => { t = t.replace(new RegExp(motif, 'g'), rempl); };
  r(`\\b${sujet} me parle\\b`, 'je vous parle');
  r(`\\b${sujet} me répond\\b`, 'je vous réponds');
  r(`\\b${sujet} me regarde\\b`, 'je vous entends');
  r(`\\b${sujet} n'est\\b`, 'je ne suis');
  r(`\\b${sujet} est\\b`, 'je suis');
  r(`\\b${sujet} n'a\\b`, 'je n\'ai');
  r(`\\b${sujet} a\\b`, 'j\'ai');
  r(`\\b${sujet} s'est\\b`, 'je me suis');
  r(`\\b${sujet} se\\b`, 'je me');
  r(`\\b${sujet} ne\\b`, 'je ne');
  r(`\\b${sujet} n'`, 'je n\'');
  r(`\\b${sujet} y\\b`, 'j\'y');
  const irreguliers = {
    peut: 'peux', sait: 'sais', fait: 'fais', dit: 'dis', veut: 'veux', doit: 'dois', prend: 'prends', boit: 'bois', tient: 'tiens', sent: 'sens',
    va: 'vais', vit: 'vis', voit: 'vois', dort: 'dors', vient: 'viens', répond: 'réponds', entend: 'entends', comprend: 'comprends', sort: 'sors', part: 'pars',
  };
  const verbes = Object.keys(irreguliers).join('|');
  r(`\\b${sujet} (${verbes})\\b`, (m, v) => `je ${irreguliers[v]}`);
  r(`\\b${sujet} ([aeéiou]\\w*e)\\b`, 'j\'$1');
  r(`\\b${sujet} (\\w+e)\\b`, 'je $1');
  r(`\\b(je ne|je n'y|je) (${verbes})\\b`, (m, a, v) => `${a} ${irreguliers[v]}`);
  r('\\bsa\\b', 'ma');
  r('\\bson\\b', 'mon');
  r('\\bses\\b', 'mes');
  r('\\blui\\b', 'me');
  t = t.replace(/§(il|Il)§/g, '$1 y a');
  // Majuscule en début de phrase.
  return t.replace(/(^|[.!?…]\s+)(je|j')/g, (m, a, b) => `${a}${b.charAt(0).toUpperCase()}${b.slice(1)}`);
}

// ---- Consignes : réaction cohérente avec la situation ----------------------

/**
 * Faits sur la victime et le lieu, utiles aux consignes.
 * @param {(q: string) => string} R réponse (cohérente) à une question
 * @param {object} p profil (coherence.profil)
 * @param {object} o { lieuType, traitementEcrit } traitementEcrit : réponse écrite
 *   par le scénario à la consigne « traitement d'urgence » (ou null)
 */
function faits(R, p, { lieuType = 'domicile', traitementEcrit = null } = {}) {
  const t = (q) => sans(R(q));
  const tr = sans(traitementEcrit || '');
  const stylo = /stylo|anapen|epipen|jext|adrenaline/;
  // Traitement d'urgence que la victime a sur elle.
  let traitement = null;
  if (stylo.test(tr) && !/pas de|n'a pas|n'en a pas|aucun/.test(tr)) traitement = 'adrenaline';
  else if (/^(oui|il en a|elle en a|j'en ai)/.test(t('stylo_adrenaline')) || /(a|ai) un (stylo|anapen|epipen)/.test(t('stylo_adrenaline'))) traitement = 'adrenaline';
  else if (/ventoline|bouffee/.test(t('ventoline')) && !estNon(R('ventoline'))) traitement = 'ventoline';
  else if (/^oui|il l'a pris|elle l'a pris|spray/.test(t('trinitrine')) && !estNon(R('trinitrine'))) traitement = 'trinitrine';
  const motsBrulure = /brul|ebouillant|flamme|feu/;
  return {
    traitement,
    diabetique: /^oui/.test(t('diabete')),
    brulure: /^CIRC0[34]|^CIRC09/.test(p.code) || motsBrulure.test(t('quoi')) || motsBrulure.test(t('ou_saigne')),
    fumee: /^TOX02|^CIRC10/.test(p.code) || /gaz|fumee|monoxyde|chaudiere|brasero|groupe electrogene/.test(`${t('odeur')} ${t('quoi')}`),
    dehors: ['rue', 'route', 'nature'].includes(lieuType),
    public: ['public', 'travail', 'sante'].includes(lieuType),
    lieuType,
  };
}

const PROTESTATIONS_GRAVE = {
  urgences_moyens: 'Quoi ?! Mais je ne peux pas l\'emmener, {il} est vraiment très mal ! Vous n\'envoyez personne ?',
  medecin_traitant: 'Le médecin traitant ?! Mais c\'est grave, là, maintenant ! Envoyez quelqu\'un !',
  mmg: 'La maison médicale ?! Mais on ne peut pas bouger, c\'est trop grave ! Envoyez des secours !',
};

/**
 * Réponse de l'appelant à une consigne que le scénario n'a pas prévue :
 * acceptée si elle a du sens, sinon il s'étonne (« il respire, je dois
 * vraiment masser ? »). Retourne null pour garder la réponse standard.
 * @param {string} c identifiant de la consigne
 * @param {object} p profil de la victime
 * @param {object} f faits (voir `faits`)
 */
function reactionConsigne(c, p, f) {
  const { g } = p;
  const a = (t) => accorder(t, g);
  const inconsciente = p.conscience === 'aucune';
  const arret = p.respiration === 'absente' && !p.etouffe;
  const consciente = p.conscience === 'normale';
  const bebe = p.bebe;
  switch (c) {
    case 'rcp':
      if (p.decede) return a('Masser ? Mais… {il} est mort{e} depuis longtemps, {il} est tout{e} froid{e} et raide…');
      if (arret || (p.etouffe && inconsciente)) return bebe ? 'D\'accord… avec deux doigts… j\'appuie… un, deux, trois…' : null;
      if (consciente) return a('Masser ? Mais {il} me parle, {il} respire ! Je dois vraiment faire ça ?');
      if (inconsciente) return a('Mais {il} respire, je vois son ventre bouger… je masse quand même ?');
      return a('{Il} respire et {il} bouge un peu… je ne vais pas lui appuyer sur la poitrine, si ?');
    case 'dae':
      if (f.public) return 'Oui, il y en a un à l\'accueil, quelqu\'un est parti le chercher.';
      if (f.lieuType === 'rue') return 'Je vais demander à la pharmacie, ils en ont peut-être un… quelqu\'un y va !';
      if (f.dehors) return 'Un défibrillateur ? Ici ? Il n\'y a rien autour, on est au milieu de nulle part !';
      if (!arret && consciente) return a('Un défibrillateur ? Mais {il} est réveillé{e}… bon, je demande aux voisins s\'ils en ont un.');
      return 'Je n\'en ai pas à la maison… j\'envoie quelqu\'un demander à la mairie, il y en a peut-être un.';
    case 'desobstruction':
      if (p.etouffe) return null;
      if (consciente) return a('Lui taper dans le dos ? Mais {il} ne s\'étouffe pas, {il} n\'a rien avalé, {il} me parle…');
      return a('{Il} n\'a rien avalé, {il} ne s\'est pas étouffé{e}… je fais quand même ?');
    case 'pls':
      if (arret) return a('Sur le côté ? Mais {il} ne respire pas ! Qu\'est-ce que je fais ?');
      if (inconsciente) return p.trauma
        ? a('D\'accord… doucement… je {le} tourne sur le côté en gardant la tête dans l\'axe. Voilà, {il} est sur le côté.')
        : a('D\'accord… un bras, le genou… voilà, je l\'ai tourné{e} sur le côté. {Il} respire toujours.');
      if (consciente && p.trauma && p.douleur) return a('{Il} est réveillé{e} et {il} a trop mal, {il} ne veut pas qu\'on {le} bouge…');
      if (consciente) return a('Sur le côté ? Mais {il} est réveillé{e}, {il} me parle… {il} préfère rester comme ça.');
      return a('D\'accord, je {le} tourne sur le côté… {il} grogne un peu, mais {il} se laisse faire.');
    case 'compression':
      if (p.hemorragie || p.saigne) return null;
      return a('Comprimer quoi ? {Il} ne saigne pas, il n\'y a pas de plaie.');
    case 'demi_assis':
      if (arret) return a('L\'asseoir ? Mais {il} ne respire plus !');
      if (inconsciente) return a('Je n\'y arrive pas, {il} ne répond pas, {il} retombe tout de suite !');
      if (p.trauma && p.grave) return a('{Il} a trop mal, je n\'ose pas {le} bouger…');
      if (bebe) return 'D\'accord, je le garde contre moi, un peu redressé.';
      return null;
    case 'resucrer':
      if (inconsciente || arret) return a('{Il} ne peut rien avaler, {il} ne répond pas !');
      if (p.conscience === 'alteree') return a('J\'essaie… {il} avale un peu de jus, doucement… pas tout, mais un peu.');
      if (bebe) return 'C\'est un bébé… je lui donne un peu de biberon ?';
      return f.diabetique
        ? a('D\'accord, je {lui} donne un jus d\'orange avec du sucre… voilà, {il} boit.')
        : a('Du sucre ? Bon… d\'accord, je {lui} donne un jus de fruit. Voilà, {il} boit.');
    case 'traitement':
      if (f.traitement === 'adrenaline') return a('Oui, {il} a son stylo ! … Voilà, je l\'ai planté dans la cuisse, comme sur la notice.');
      if (f.traitement === 'ventoline') return a('Oui, {il} a sa Ventoline… voilà, {il} a pris quatre bouffées.');
      if (f.traitement === 'trinitrine') return a('Oui, {il} a son spray… voilà, une bouffée sous la langue.');
      return a('Non, {il} n\'a rien de tout ça, pas de stylo, pas de Ventoline. {Il} n\'a jamais eu besoin de ça.');
    case 'refroidir':
      if (f.brulure) return null;
      return a('Refroidir quoi ? {Il} n\'est pas brûlé{e}…');
    case 'aerer':
      if (f.fumee) return null;
      if (f.dehors) return 'On est déjà dehors, en plein air.';
      return 'D\'accord, j\'ouvre les fenêtres… mais ça ne sent rien de spécial, vous savez.';
    case 'calme':
      if (arret) return a('{Il} ne respire plus ! Ce n\'est pas de l\'angoisse !');
      if (inconsciente) return a('{Il} ne répond pas, {il} ne peut pas respirer avec moi !');
      return null;
    case 'ne_pas_bouger':
      if (arret) return a('Mais {il} ne respire pas, je fais quoi, je ne {le} touche pas ?!');
      return null;
    case 'urgences_moyens':
    case 'medecin_traitant':
    case 'mmg':
      if (inconsciente || arret || p.grave) return a(PROTESTATIONS_GRAVE[c]);
      return null;
    case 'accueil':
      if (f.dehors) return 'On est dehors : je ferai des grands signes quand je les verrai arriver.';
      return null;
    default:
      return null;
  }
}

// ---- Réponses qui débordent : l'appelant ajoute ce qui lui vient -----------
// Après une question, il enchaîne parfois sur une information liée qu'on ne
// lui a pas encore demandée (si elle est propre à la situation).
const ENCHAINEMENTS = {
  conscient: ['respire', 'quoi'],
  respire: ['respire_normal', 'couleur', 'bruit'],
  quoi: ['depuis', 'activite', 'douleur_ou'],
  saigne_abondamment: ['ou_saigne', 'quantite'],
  douleur: ['douleur_ou', 'intensite'],
  douleur_ou: ['douleur_type', 'irradiation'],
  depuis: ['evolution', 'debut'],
  age: ['antecedents'],
  antecedents: ['traitement'],
  traitement: ['anticoagulants'],
  chute: ['tete', 'se_lever'],
  yeux: ['parole'],
  parole: ['oriente'],
  couleur: ['sueurs'],
  respire_normal: ['phrases'],
  position: ['se_lever'],
  vomissements: ['selles'],
  fievre: ['temperature'],
  produit: ['quantite_prise', 'heure_prise'],
};

const LIAISONS = ['Et puis ', 'Et ', 'Ah, et ', 'Aussi, ', 'Et je vous dis aussi : '];

/** « Oui, il saigne beaucoup ! » → « Il saigne beaucoup ! » (dit spontanément). */
function sansOuiNon(texte) {
  const t = String(texte).trim();
  const m = /^(oui|non|si)\b[,.!…]*\s*(oui[,.!…]*\s*)?/i.exec(t);
  if (!m) return t;
  const reste = t.slice(m[0].length).trim();
  if (!reste) return '';
  return reste.charAt(0).toUpperCase() + reste.slice(1);
}

/** Une information est-elle assez parlante pour être dite sans qu'on la demande ? */
function parlante(texte) {
  const t = sans(texte);
  if (!t || t.length < 12) return false;
  if (/^(non|pas |rien|je ne sais|je sais pas|aucun|jamais)/.test(t)) return false;
  return true;
}

/**
 * Complément éventuel à une réponse : une information liée, propre à la
 * situation, pas encore donnée. Retourne { questionId, texte } ou null.
 * @param {string} questionId question posée
 * @param {(q: string) => {texte: string, specifique: boolean}} info
 * @param {Set<string>} dejaDit questions déjà répondues
 */
function enchainement(questionId, info, dejaDit, random) {
  const suites = (ENCHAINEMENTS[questionId] || []).filter((q) => !dejaDit.has(q));
  for (const q of suites) {
    const { texte, specifique } = info(q);
    if (!specifique || !parlante(texte)) continue;
    const corps = sansOuiNon(texte);
    if (!corps) continue;
    const liaison = LIAISONS[Math.floor(random() * LIAISONS.length)];
    const debut = liaison.endsWith(': ') ? corps : corps.charAt(0).toLowerCase() + corps.slice(1);
    return { questionId: q, texte: `${liaison}${debut}` };
  }
  return null;
}

// ---- Ce que l'appelant dit sans qu'on lui demande --------------------------
// Par ordre d'importance : ce qui inquiète le plus l'appelant d'abord.
const SPONTANES = ['respire', 'conscient', 'saigne_abondamment', 'couleur', 'evolution', 'convulsions', 'ou_saigne', 'douleur_ou',
  'respire_normal', 'bruit', 'vomissements', 'deformation', 'tete', 'quoi', 'depuis', 'antecedents', 'traitement', 'produit',
  'incarcere', 'danger', 'contractions', 'pousser', 'taches', 'arme'];

const ENTREES_SPONTANEES = {
  panique: ['Attendez, attendez ! ', 'Oh mon Dieu… ', 'Il faut que je vous dise : ', 'Écoutez ! ', ''],
  agace: ['Bon, je vous le dis : ', 'Et puis ', ''],
  calme: ['Je précise : ', 'Je vous dis aussi : ', 'Autre chose : ', ''],
  defaut: ['Ah, et ', 'Attendez… ', 'Je vous dis aussi : ', 'Et puis ', ''],
};

/**
 * Phrase dite spontanément par l'appelant pendant un appel urgent.
 * @param {(q: string) => {texte: string, specifique: boolean}} info
 * @param {Set<string>} dejaDit
 * @returns {{questionId: string, texte: string}|null}
 */
function spontane(info, dejaDit, humeur, random) {
  for (const q of SPONTANES) {
    if (dejaDit.has(q)) continue;
    const { texte, specifique } = info(q);
    if (!specifique || !parlante(texte)) continue;
    // « Oui, normalement » n'a rien d'alarmant : seules les réponses parlantes comptent.
    const corps = sansOuiNon(texte);
    if (!corps || corps.length < 10) continue;
    const entrees = ENTREES_SPONTANEES[humeur] || ENTREES_SPONTANEES.defaut;
    const entree = entrees[Math.floor(random() * entrees.length)];
    const debut = entree && /[a-z] $/.test(entree) && !/ : $/.test(entree) ? corps.charAt(0).toLowerCase() + corps.slice(1) : corps;
    return { questionId: q, texte: `${entree}${debut}` };
  }
  return null;
}

module.exports = {
  ALTERNATIVES, ALTERNATIVES_SOI, premierePersonne, accorder, varier, faits, reactionConsigne, enchainement, spontane, sansOuiNon, parlante,
};
