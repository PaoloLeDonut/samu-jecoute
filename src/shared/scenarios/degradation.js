// Aggravation brutale pendant l'appel (« Attendez… il ne respire plus ! »),
// possible pour toute victime grave dont le scénario ne prévoit pas
// d'évolution : arrêt cardio-respiratoire générique, accordé au sexe.
//
// États (préfixe « gen_ ») : gen_acr → gen_acr_rcp (massage) → gen_acr_dae
// (choc, reprise) ; sans massage : gen_acr_prolonge → gen_acr_rcp_tardive.

function genre(sexe) {
  const h = sexe !== 'F';
  return { il: h ? 'il' : 'elle', Il: h ? 'Il' : 'Elle', e: h ? '' : 'e', le: h ? 'le' : 'la' };
}

/** Ce que crie l'appelant au moment de l'arrêt (au choix). */
function annonces(sexe) {
  const { il, Il, e } = genre(sexe);
  return [
    `Attendez… attendez ! ${Il} ne répond plus ! ${Il} ne respire plus !`,
    `Oh mon Dieu, ${il} s'effondre ! ${Il} ne bouge plus du tout !`,
    `Allô ?! ${Il} vient de tomber, ${il} est ${sexe === 'F' ? 'toute molle' : 'tout mou'}, ${il} respire plus !`,
    `Attendez… ${il} fait un bruit bizarre… ${il} répond plus ! ${Il} est tout${e} gris${e} !`,
  ];
}

const CACHE = new Map();

/** Bloc clinique générique pour une victime ('H' ou 'F'). */
function blocGenerique(sexe) {
  const cle = sexe === 'F' ? 'F' : 'H';
  if (CACHE.has(cle)) return CACHE.get(cle);
  const { il, Il, e } = genre(cle);
  const victime = cle === 'F' ? 'Femme' : 'Homme';
  const base = {
    conscient: `Non ! ${Il} répond plus, ${il} bouge plus du tout !`,
    respire: `Non… ${il} fait des espèces de hoquets, de temps en temps…`,
    respire_normal: `Non, ${il} fait juste des gros soupirs bizarres.`,
    yeux: `Ils sont ouverts, ${il} regarde dans le vide !`,
    parole: `${Il} dit plus rien !`,
    oriente: `${Il} répond plus !`,
    bouge: 'Non, rien du tout.',
    couleur: `${Il} devient tout${e} gris${e}, les lèvres sont bleues !`,
    evolution: `${Il} bouge toujours pas, faites quelque chose !`,
    douleur: `${Il} répond plus, je sais pas !`,
    se_lever: `${Il} bouge plus du tout !`,
    phrases: `${Il} parle plus du tout !`,
    position: `${Il} est par terre, ${il} bouge plus.`,
  };
  const inutiles = {
    pls: `Sur le côté ? Mais… ${il} respire pas vraiment, vous êtes sûr ?`,
    resucrer: `${Il} peut rien avaler, ${il} bouge plus !`,
    traitement: `${Il} bouge plus, je peux rien lui donner !`,
    calme: `Mais ${il} répond plus du tout, comment je ${cle === 'F' ? 'la' : 'le'} calme ?!`,
    demi_assis: `${Il} tient plus du tout, ${il} retombe !`,
  };
  const bloc = {
    etats: {
      gen_acr: {
        grave: true,
        reponses: base,
        consignes: inutiles,
        reponseContreAppel: `Allô ?! ${Il} bouge toujours pas, on fait quoi ?!`,
        bilanFlash: `${victime} en arrêt cardio-respiratoire survenu devant témoin pendant l'appel, RCP par l'équipe. Demande SMUR.`,
        bilan: `${victime}, arrêt cardio-respiratoire devant témoin pendant l'appel au 15, sans massage avant notre arrivée. Asystolie au DSA, RCP en cours. Demande SMUR.`,
      },
      gen_acr_prolonge: {
        grave: true,
        annonce: `${Il} est tout${e} gris${e}… ${il} fait plus du tout de bruit, plus rien !`,
        reponses: { ...base, respire: 'Non ! Plus rien du tout !' },
        consignes: inutiles,
        reponseContreAppel: `Allô… ${il} bouge plus du tout… je crois qu'${il} est mort${e}…`,
        bilanFlash: `${victime}, ACR avec no-flow prolongé, RCP en cours. Demande SMUR.`,
        bilan: `${victime}, ACR non massé pendant plusieurs minutes (no-flow prolongé). Asystolie, mydriase bilatérale. RCP en cours, pronostic très sombre. Demande SMUR.`,
      },
      gen_acr_rcp_tardive: {
        grave: true,
        reponses: { ...base, evolution: `On masse, mais ${il} bouge toujours pas…` },
        consignes: inutiles,
        reponseContreAppel: `Allô ? On masse toujours, ${il} bouge pas…`,
        bilanFlash: `${victime}, ACR, massage débuté tardivement. Demande SMUR.`,
        bilan: `${victime}, ACR, massage débuté tardivement par un témoin. Rythme non choquable, RCP en cours. Demande SMUR.`,
      },
      gen_acr_rcp: {
        grave: true,
        reponses: { ...base, evolution: `Toujours rien, ${il} bouge pas, on continue de masser !` },
        consignes: inutiles,
        reponseContreAppel: 'Allô ?! Oui, on appuie sur la poitrine, comme vous avez dit !',
        bilanFlash: `${victime}, ACR devant témoin, massage dès la première minute sur consigne du 15. Demande SMUR.`,
        bilan: `${victime}, ACR devant témoin, massage cardiaque débuté immédiatement sur consigne du 15. FV au DSA, 2 chocs, RCP en cours. Demande SMUR.`,
      },
      gen_acr_dae: {
        grave: true,
        reponses: {
          ...base,
          respire: `${Il}… ${il} a pris une grande respiration ! ${Il} respire tout${e} seul${e}, je crois !`,
          evolution: `${Il} respire ! ${Il} bouge un peu la main !`,
          couleur: `${Il} reprend un peu de couleur.`,
          dae: 'Oui, il est collé, il a mis un choc !',
        },
        reponseContreAppel: `Allô ! Le défibrillateur a mis un choc, et ${il} respire maintenant !`,
        bilanFlash: `${victime}, ACR choqué par DAE avec reprise d'activité cardiaque. Demande SMUR.`,
        bilan: `${victime}, ACR devant témoin, RCP et DAE par les témoins sur consigne du 15 : 1 choc, reprise d'activité circulatoire. Inconscient${e}, respire, pouls perçu. Demande SMUR.`,
      },
    },
    regles: [
      { de: 'gen_acr', consigne: 'rcp', vers: 'gen_acr_rcp', reponse: 'D\'accord… j\'appuie… un, deux, trois, quatre… c\'est dur !' },
      { de: 'gen_acr', consigne: 'dae', reponse: 'Quelqu\'un est parti le chercher… mais on fait quoi en attendant ?!' },
      { de: 'gen_acr', apresS: 120, vers: 'gen_acr_prolonge' },
      { de: 'gen_acr_prolonge', consigne: 'rcp', vers: 'gen_acr_rcp_tardive', reponse: 'D\'accord… j\'appuie… un, deux, trois…' },
      { de: 'gen_acr_rcp', consigne: 'dae', vers: 'gen_acr_dae', reponse: 'On l\'a ! Je colle les trucs… il dit « choc recommandé »… Il a choqué ! … Ça respire !' },
    ],
  };
  CACHE.set(cle, bloc);
  return bloc;
}

const estGenerique = (etat) => typeof etat === 'string' && etat.startsWith('gen_');

module.exports = { blocGenerique, annonces, estGenerique };
