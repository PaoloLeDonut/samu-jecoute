// Réponses aux questions ciblées selon le motif réel de la variante : un
// appelant pour un AVC parle de vision trouble, pour une anaphylaxie de
// lèvres qui gonflent, pour un AVP d'airbags… Elles complètent les réponses
// écrites dans les scénarios (qui restent prioritaires) et remplacent les
// réponses par défaut du catalogue, sans rapport avec la situation.
// Jetons : {il} {Il} {e} {le} {lui} (accord au sexe de la victime).

const AVC = {
  cephalee: 'Non, {il} n\'a pas mal à la tête, c\'est ça qui est bizarre.',
  vision: '{Il} dit qu\'{il} voit flou, d\'un côté.',
  vertiges: 'Un peu, {il} a dit que la tête tournait juste avant.',
  malaise_debout: 'Non, c\'est arrivé comme ça, sans raison.',
  vit_seul: 'Non, {il} vit avec moi, et d\'habitude {il} est tout à fait autonome.',
};
const SCA = {
  nausees: 'Oui, {il} a envie de vomir depuis que ça a commencé.',
  vertiges: 'Un peu, {il} se sent partir.',
  malaise_debout: 'Non, c\'est venu alors qu\'{il} était assis{e}.',
  cephalee: 'Non, c\'est la poitrine, pas la tête.',
};
const TRAUMA_ROUTE = {
  circulation: 'Les voitures ralentissent, on a mis les warnings et un gilet jaune.',
  fumee: 'Non, pas de fumée, mais ça sent l\'essence un peu.',
  airbags: 'Oui, les airbags sont sortis, le pare-brise est étoilé.',
  ejecte: 'Non, {il} est resté{e} dans la voiture.',
  plaie: '{Il} saigne un peu au front, une coupure.',
};
const DEUX_ROUES = {
  ...TRAUMA_ROUTE,
  airbags: 'C\'est un scooter, il n\'y a pas d\'airbag.',
  ejecte: 'Oui, {il} a été projeté{e} à plusieurs mètres de son scooter.',
  plaie: 'Le jean est arraché, ça saigne au genou.',
  membre_froid: 'Non, {il} sent ses pieds, {il} bouge les orteils.',
};
const PIETON = {
  ...TRAUMA_ROUTE,
  airbags: 'C\'est un piéton, la voiture a juste le capot enfoncé.',
  ejecte: 'Oui, {il} a été projeté{e} sur le capot puis par terre.',
};
const FRACTURE = {
  plaie: 'Non, pas de plaie, mais ça a une drôle de forme.',
  membre_froid: 'Non, {il} sent ses doigts, c\'est chaud.',
  objet_plante: 'Non, rien de planté.',
};
const PLAIE = {
  plaie: 'Oui, une entaille profonde, assez large.',
  objet_plante: 'Non, l\'objet est par terre, à côté.',
  membre_froid: 'Non, la main est chaude, {il} sent quand je touche.',
};
const ANAPHYLAXIE = {
  gonflement: 'Oui ! Les lèvres gonflent, et {il} a la voix toute rauque !',
  plaques: 'Oui, des grosses plaques rouges partout, ça gratte.',
  piqure: 'On pense que c\'est ce qu\'{il} a mangé… ou une guêpe, je ne sais pas.',
  vertiges: 'Oui, {il} dit que ça tourne.',
  nausees: 'Oui, {il} a envie de vomir.',
};
const ALLERGIE = {
  gonflement: 'Les paupières un peu, mais pas les lèvres ni la langue.',
  plaques: 'Oui, des plaques rouges qui grattent sur les bras.',
  piqure: 'Je ne crois pas, peut-être un nouveau médicament.',
};
const INTOX_VOLONTAIRE = {
  volontaire: 'Oui… {il} a dit qu\'{il} voulait en finir.',
  lettre: 'Il y avait un mot sur la table de la cuisine.',
  alcool_associe: 'Oui, il y a une bouteille de vin vide à côté.',
  drogue: 'Je ne crois pas, juste les médicaments.',
  nausees: '{Il} a envie de vomir, oui.',
};
const INTOX_ACCIDENTELLE = {
  volontaire: 'Non ! C\'est un accident, c\'était à portée de main.',
  lettre: 'Non, c\'est un accident.',
  alcool_associe: 'Non, pas d\'alcool.',
  nausees: 'Un peu, {il} a des haut-le-cœur.',
};
const ETHYLIQUE = {
  alcool_associe: 'Oui, beaucoup, tout l\'après-midi.',
  drogue: 'Peut-être du cannabis aussi, je ne suis pas sûr.',
  volontaire: 'Non, c\'est la fête, {il} a trop bu.',
  nausees: '{Il} a déjà vomi deux fois.',
};
const SUICIDAIRE = {
  volontaire: 'Oui, {il} dit qu\'{il} ne veut plus vivre.',
  lettre: '{Il} m\'a envoyé un SMS d\'adieu, c\'est pour ça que j\'appelle.',
  drogue: 'Non, mais {il} a bu.',
  enfants_presents: 'Non, les enfants sont chez leur père.',
};
const VIOLENCE = {
  agresseur: 'Il est parti en courant, vers la gare.',
  enfants_presents: 'Non, il n\'y a pas d\'enfants.',
  plaie: 'Oui, {il} saigne à l\'arcade.',
  drogue: 'Je ne sais pas, l\'autre avait l\'air drogué.',
};
const CONJUGALES = {
  agresseur: 'Il est encore dans l\'appartement, il s\'est enfermé dans la chambre.',
  enfants_presents: 'Oui, les deux petits sont là, ils ont tout vu…',
  plaie: '{Il} a la lèvre ouverte et un bleu à l\'œil.',
};
const ACCOUCHEMENT = {
  saignement_vaginal: 'Un peu de sang avec le liquide, pas beaucoup.',
  bebe_bouge: 'Oui, il bouge, il pousse fort.',
  nausees: 'Non, juste les contractions.',
  vertiges: 'Non.',
};
const SAIGNEMENT_GROSSESSE = {
  saignement_vaginal: 'Oui, beaucoup, ça a traversé la serviette.',
  bebe_bouge: 'Je ne le sens plus trop bouger depuis ce matin…',
  vertiges: 'Oui, la tête lui tourne.',
};
const ABDO = {
  nausees: 'Oui, et {il} a vomi une fois.',
  ventre_dur: 'Il est dur, {il} ne veut pas qu\'on touche.',
  dernier_repas: 'Hier soir, depuis {il} ne mange plus rien.',
  brulures_urines: 'Non.',
};
const COLIQUE = {
  nausees: 'Oui, {il} a vomi tellement {il} a mal.',
  ventre_dur: 'Non, le ventre est souple, c\'est dans le dos sur le côté.',
  brulures_urines: 'Un peu, et les urines sont un peu rosées.',
};
const DIGESTIF_SANG = {
  nausees: 'Oui, {il} a des nausées.',
  vertiges: 'Oui, {il} a la tête qui tourne quand {il} se lève.',
  malaise_debout: 'Oui, {il} a failli tomber en se levant.',
  ventre_dur: 'Non, souple.',
};
const ENFANT_FIEVRE = {
  geint: 'Un peu, {il} grogne quand {il} respire.',
  consolable: 'Oui, {il} se calme dans les bras, mais {il} est grognon.',
  poids: 'Environ 12 kilos.',
  plaques: 'Non, pas de boutons.',
  nausees: '{Il} a vomi son biberon ce matin.',
};
const BEBE = {
  geint: 'Oui, {il} geint un peu à chaque respiration.',
  consolable: 'Non, {il} pleure sans arrêt, on n\'arrive pas à {le} calmer.',
  poids: '6 kilos à peu près, {il} a été pesé{e} le mois dernier.',
};
const RESPI = {
  crachats: '{Il} crache un peu, c\'est jaunâtre.',
  assis_respirer: 'Oui, {il} est obligé{e} de rester assis{e}, allongé{e} {il} étouffe.',
  vertiges: 'Non.',
};
const ASTHME = {
  crachats: 'Non, {il} ne crache rien, ça siffle juste.',
  assis_respirer: 'Oui, {il} est penché{e} en avant, les mains sur les genoux.',
};
const EMBOLIE = {
  crachats: '{Il} a craché un peu de sang tout à l\'heure.',
  assis_respirer: 'Oui, {il} préfère rester assis{e}.',
  vertiges: 'Oui, {il} a fait un petit malaise.',
};
const MALAISE = {
  vertiges: 'Oui, ça tournait juste avant.',
  malaise_debout: 'Oui, c\'est en se levant de sa chaise.',
  vision: 'Tout est devenu noir devant ses yeux juste avant.',
  nausees: 'Un peu barbouillé{e}.',
  cephalee: 'Non.',
};
const NEURO_CEPHALEE = {
  cephalee: 'Oui ! D\'un coup, {il} a dit que c\'était la pire douleur de sa vie !',
  vision: '{Il} dit que la lumière lui fait mal aux yeux.',
  nausees: 'Oui, {il} a vomi en jet.',
  vertiges: 'Non, c\'est surtout la tête.',
};
const CONVULSION = {
  vision: 'Je ne sais pas, {il} est encore dans les vapes.',
  cephalee: '{Il} dit qu\'{il} a mal à la tête, oui, depuis.',
  drogue: 'Non, je ne crois pas.',
};
const HYPO = {
  vertiges: 'Oui, {il} était tout tremblant{e} avant.',
  dernier_repas: '{Il} n\'a pas mangé ce midi, {il} a sauté le repas.',
  nausees: 'Non.',
};
const CHUTE_AGEE = {
  vit_seul: 'Oui, {il} vit seul{e} depuis le décès de son conjoint, avec la téléassistance.',
  plaie: 'Une petite plaie au coude, rien de grave.',
  membre_froid: 'Non.',
  malaise_debout: 'Peut-être, {il} s\'est levé{e} la nuit pour aller aux toilettes.',
};
const BRULURE = {
  plaie: 'La peau est arrachée, il y a des cloques.',
  fumee: 'C\'est éteint maintenant.',
};
const NOYADE = {
  crachats: '{Il} recrache de l\'eau, {il} tousse beaucoup.',
  assis_respirer: '{Il} est assis{e} au bord, {il} n\'arrive pas à reprendre son souffle.',
};
const CO = {
  fumee: 'Non, pas de fumée, mais le chauffe-eau est dans la salle de bain.',
  cephalee: 'Oui, mal à la tête, tout le monde a mal à la tête.',
  nausees: 'Oui, des nausées.',
  vertiges: 'Oui, ça tourne.',
  enfants_presents: 'Oui, mon fils de 8 ans.',
};
const PSY_AGITATION = {
  drogue: 'Je pense qu\'{il} a fumé, oui, et peut-être autre chose.',
  agresseur: 'C\'est {lui} qui crie et qui casse tout.',
  enfants_presents: 'Oui, ma petite sœur est là, elle a peur.',
};

/** Réponses ciblées par code de motif (ou famille). */
const PAR_MOTIF = {
  NEUR01: AVC, NEUR02: CONVULSION, NEUR03: { vision: 'Je ne sais pas, {il} ne répond pas.', cephalee: '{Il} se plaignait de la tête ce matin.' },
  NEUR04: { vertiges: 'Non.', cephalee: 'Non.', vit_seul: 'Oui, {il} vit seul{e}, je passe tous les jours.' },
  CARD01: SCA, CARD02: { vertiges: 'Un peu, oui.', malaise_debout: 'Non.' }, CARD03: MALAISE, CARD04: MALAISE,
  CARD05: { cephalee: 'Oui, mal à la tête derrière le crâne.', vision: 'Des mouches devant les yeux, {il} dit.' },
  CARD06: { assis_respirer: 'Non, {il} respire bien.', plaie: 'Non.' },
  RESP01: RESPI, RESP02: RESPI, RESP03: ASTHME, RESP04: RESPI, RESP05: { crachats: '{Il} a recraché un morceau de viande, je crois.', assis_respirer: '{Il} est penché{e} en avant.' },
  RESP06: { ...BEBE, crachats: 'Il a plein de glaires.' }, RESP07: { ...RESPI, crachats: 'Oui, des crachats verts.' },
  AVP01: PIETON, AVP02: DEUX_ROUES, AVP03: TRAUMA_ROUTE, AVP04: TRAUMA_ROUTE,
  TRAU01: FRACTURE, TRAU02: { ...FRACTURE, plaie: 'Ça saigne à la tête.' }, TRAU03: CHUTE_AGEE, TRAU04: { cephalee: 'Oui, {il} a mal à la tête.', vision: '{Il} dit que c\'est un peu flou.', nausees: '{Il} a vomi une fois.' },
  TRAU05: FRACTURE, TRAU06: { membre_froid: '{Il} dit qu\'{il} sent des fourmis dans les jambes.', plaie: 'Non.' },
  TRAU07: PLAIE, TRAU08: { ...PLAIE, plaie: 'Une grosse plaie, ça gicle !' }, TRAU09: { ...PLAIE, membre_froid: 'La main est toute blanche, {il} ne la sent plus.' },
  TRAU10: { ...VIOLENCE, plaie: 'Oui, un coup de couteau dans le ventre.', objet_plante: 'Non, le couteau est par terre.' },
  TRAU11: { ...VIOLENCE, plaie: 'Un trou dans la jambe, ça saigne beaucoup.' },
  TRAU12: { piqure: 'Oui, mordu{e} par un chien.', plaie: 'Oui, des traces de crocs, ça saigne.' },
  CIRC01: BRULURE, CIRC02: BRULURE, CIRC04: NOYADE, CIRC10: { fumee: 'Oui, plein de fumée noire, on est sortis.', crachats: '{Il} crache noir.' },
  TOX01: INTOX_VOLONTAIRE, TOX02: CO, TOX03: INTOX_ACCIDENTELLE, TOX04: ETHYLIQUE, TOX05: ETHYLIQUE,
  TOX06: { drogue: 'Oui, de l\'héroïne, je crois.', volontaire: 'Je ne sais pas…', alcool_associe: 'Un peu, oui.' },
  META01: HYPO, META04: ALLERGIE, META05: ANAPHYLAXIE,
  META03: { cephalee: 'Oui, mal à la tête.', plaques: 'Non, je ne crois pas.', nausees: 'Un peu.' },
  DIG01: ABDO, DIG02: { nausees: 'Oui, ça ne s\'arrête pas.', dernier_repas: 'Des fruits de mer hier soir…', ventre_dur: 'Non, souple.' },
  DIG03: DIGESTIF_SANG, DIG04: COLIQUE, DIG05: { brulures_urines: '{Il} n\'arrive plus à uriner du tout depuis ce matin.', ventre_dur: 'Le bas du ventre est gonflé, tendu.' },
  OBS01: ACCOUCHEMENT, OBS02: { ...ACCOUCHEMENT, bebe_bouge: 'Oui, normalement.' }, OBS03: { ...ACCOUCHEMENT, saignement_vaginal: 'Non, juste le liquide.' },
  OBS04: SAIGNEMENT_GROSSESSE, OBS05: { saignement_vaginal: 'Oui, beaucoup, depuis ce matin.', vertiges: 'Un peu.' },
  PED01: ENFANT_FIEVRE, PED02: { ...ENFANT_FIEVRE, consolable: '{Il} est tout endormi{e} maintenant.' }, PED03: BEBE, PED04: ENFANT_FIEVRE,
  PSY01: SUICIDAIRE, PSY02: SUICIDAIRE, PSY03: PSY_AGITATION,
  VIOL01: VIOLENCE, VIOL02: CONJUGALES, VIOL03: { agresseur: 'Il est parti, je ne sais pas où.', enfants_presents: 'Non.' },
  DOUL05: { vertiges: 'Un peu, oui, avec tout ce sang.', plaie: 'Non, ça vient du nez.' },
};

/** Réponses ciblées pour un motif (« CARD01 - … » ou « CARD01 »), ou {}. */
function reponsesMotif(motif) {
  const code = String(motif || '').split(' ')[0];
  return PAR_MOTIF[code] || {};
}

module.exports = { reponsesMotif, PAR_MOTIF };
