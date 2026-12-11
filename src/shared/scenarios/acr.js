// Bloc « arrêt cardio-respiratoire » réutilisable par les variantes où la
// victime (un homme) peut faire un arrêt cardiaque.
//
// États : acr (pas de massage) → acr_rcp (massage par un témoin)
//         → défibrillateur : acr_dae (choc et reprise), acr_rcp_choc (choc
//           sans reprise) ou acr_rcp_sans_choc (rythme non choquable)
//         acr sans massage trop longtemps → acr_prolonge.

const REPONSES_ACR = {
  conscient: "Non ! Il répond plus, il bouge plus du tout !",
  respire: "Non… il fait des espèces de hoquets, de temps en temps…",
  respire_normal: "Non, il fait juste des gros soupirs bizarres.",
  yeux: "Ils sont ouverts, il regarde dans le vide !",
  parole: "Il dit plus rien !",
  oriente: "Il répond plus !",
  bouge: "Non, rien du tout.",
  couleur: "Il devient tout gris, les lèvres sont bleues !",
  evolution: "Il bouge toujours pas, faites quelque chose !",
  douleur: "Il répond plus, je sais pas !",
  se_lever: "Il bouge plus du tout !",
};

const CONSIGNES_INUTILES_ACR = {
  pls: "Sur le côté ? Mais… il respire pas vraiment, vous êtes sûr ?",
  resucrer: "Il peut rien avaler, il bouge plus !",
  traitement: "Il bouge plus, je peux rien lui donner !",
  calme: "Mais il répond plus du tout, comment je le calme ?!",
  desobstruction: "Il est par terre, il bouge plus…",
};

/**
 * @param {object} o
 * @param {string} o.de           état d'où part l'arrêt cardiaque
 * @param {number} o.apresS        délai (s) avant l'arrêt, sans secours sur place
 * @param {string} o.annonce       ce que crie l'appelant quand ça arrive
 * @param {string} o.patient       description courte pour les bilans
 */
function blocAcr({ de, apresS, annonce, patient }) {
  return {
    etats: {
      acr: {
        grave: true,
        annonce,
        reponses: REPONSES_ACR,
        consignes: CONSIGNES_INUTILES_ACR,
        reponseContreAppel: "Allô ?! Il bouge toujours pas, on fait quoi ?!",
        bilanFlash: `${patient}, arrêt cardio-respiratoire, RCP débutée par l'équipe. Demande SMUR en renfort.`,
        bilan: `${patient} en arrêt cardio-respiratoire. Aucun massage avant notre arrivée. Asystolie au DSA, RCP en cours, pas de reprise. Demande SMUR.`,
      },
      acr_prolonge: {
        grave: true,
        annonce: "Il est tout gris… il fait plus du tout de bruit, plus rien !",
        reponses: { ...REPONSES_ACR, respire: "Non ! Plus rien du tout !", couleur: "Il est tout violet, tout gris…" },
        consignes: CONSIGNES_INUTILES_ACR,
        reponseContreAppel: "Allô… il bouge plus du tout, je crois qu'il est mort…",
        bilanFlash: `${patient}, ACR avec no-flow prolongé, RCP en cours. Demande SMUR.`,
        bilan: `${patient}, ACR non massé pendant plusieurs minutes (no-flow prolongé). Asystolie, mydriase bilatérale. RCP en cours, pronostic très sombre. Demande SMUR.`,
      },
      acr_rcp_tardive: {
        grave: true,
        reponses: { ...REPONSES_ACR, evolution: "On masse, mais il bouge toujours pas…" },
        consignes: CONSIGNES_INUTILES_ACR,
        reponseContreAppel: "Allô ? On masse toujours, il bouge pas…",
        situation: "Il respire plus ! On a commencé à masser un peu tard… il bouge toujours pas…",
        bilanFlash: `${patient}, ACR, massage débuté tardivement par un témoin. Demande SMUR.`,
        bilan: `${patient}, ACR, massage débuté tardivement par un témoin (no-flow de plusieurs minutes). Rythme non choquable au DSA, RCP en cours. Demande SMUR.`,
      },
      acr_rcp: {
        grave: true,
        reponses: { ...REPONSES_ACR, evolution: "Toujours rien, il bouge pas, on continue de masser !" },
        consignes: CONSIGNES_INUTILES_ACR,
        reponseContreAppel: "Allô ?! Oui, on lui appuie sur la poitrine, comme vous avez dit !",
        situation: "Il respire plus, il bouge plus ! On lui appuie sur la poitrine depuis tout à l'heure, comme on nous a dit !",
        bilanFlash: `${patient}, ACR devant témoin, massage par témoin dès les premières minutes. Demande SMUR.`,
        bilan: `${patient}, ACR devant témoin, massage par témoin dès les premières minutes. FV au DSA, 2 chocs délivrés, RCP en cours. Demande SMUR.`,
      },
      acr_rcp_choc: {
        grave: true,
        reponses: {
          ...REPONSES_ACR,
          evolution: "Le défibrillateur a choqué, mais il bouge toujours pas… on continue de masser !",
          dae: "Oui, il est collé, il a mis un choc, il refait une analyse toutes les deux minutes.",
        },
        consignes: { ...CONSIGNES_INUTILES_ACR, dae: "Il est déjà posé ! Il refait une analyse toutes les deux minutes, on masse entre deux." },
        reponseContreAppel: "Allô ?! Le défibrillateur a mis un choc, mais il respire toujours pas ! On masse !",
        situation: "Le défibrillateur a mis un choc, mais il respire toujours pas ! On continue de masser !",
        bilanFlash: `${patient}, ACR devant témoin, RCP et 1 choc par DAE avant notre arrivée, pas de reprise. Demande SMUR.`,
        bilan: `${patient}, ACR devant témoin, RCP par témoin et 1 choc délivré par le DAE avant notre arrivée. FV persistante, 2 chocs supplémentaires, RCP en cours. Demande SMUR.`,
      },
      acr_rcp_sans_choc: {
        grave: true,
        reponses: {
          ...REPONSES_ACR,
          evolution: "Le défibrillateur dit « pas de choc », on continue de masser, il bouge toujours pas…",
          dae: "Oui, il est collé, mais il dit « choc non recommandé ».",
        },
        consignes: { ...CONSIGNES_INUTILES_ACR, dae: "Il est déjà posé, il dit toujours « choc non recommandé, reprenez le massage »." },
        reponseContreAppel: "Allô ?! Le défibrillateur dit qu'il faut pas choquer, on continue de masser !",
        situation: "On a mis le défibrillateur, il dit « pas de choc », on continue de masser ! Il respire toujours pas !",
        bilanFlash: `${patient}, ACR devant témoin, RCP et DAE posé par les témoins, rythme non choquable. Demande SMUR.`,
        bilan: `${patient}, ACR devant témoin, RCP par témoin, DAE sans choc (rythme non choquable). Asystolie, RCP en cours, adrénaline à prévoir. Demande SMUR.`,
      },
      acr_dae: {
        grave: true,
        reponses: {
          ...REPONSES_ACR,
          respire: "Il… il a pris une grande respiration ! Il respire tout seul, je crois !",
          evolution: "Il respire ! Il bouge un peu la main !",
          couleur: "Il reprend un peu de couleur.",
          dae: "Oui, il est collé sur lui, il a mis un choc !",
        },
        reponseContreAppel: "Allô ! Le défibrillateur a mis un choc, et il respire maintenant !",
        situation: "On a massé, le défibrillateur a mis un choc… et il respire maintenant ! Il est toujours inconscient.",
        bilanFlash: `${patient}, ACR choqué par DAE avec reprise d'activité cardiaque. Demande SMUR.`,
        bilan: `${patient}, ACR devant témoin, RCP et DAE par les témoins : 1 choc avant notre arrivée, reprise d'activité circulatoire. Inconscient, respire, pouls perçu, TA 95/60. Demande SMUR.`,
      },
    },
    regles: [
      // (pas de règle d'entrée si la victime est déjà en arrêt au début)
      ...(de === 'acr' ? [] : [{ de, apresS, vers: 'acr' }]),
      { de: 'acr', consigne: 'rcp', vers: 'acr_rcp', reponse: "D'accord… j'appuie… un, deux, trois, quatre… c'est dur !" },
      { de: 'acr', consigne: 'dae', reponse: "Quelqu'un est parti le chercher… mais on fait quoi en attendant ?!" },
      { de: 'acr', apresS: 120, vers: 'acr_prolonge' },
      { de: 'acr_prolonge', consigne: 'rcp', vers: 'acr_rcp_tardive', reponse: "D'accord… j'appuie… un, deux, trois…" },
      // Défibrillateur : rythme choquable ou non, reprise ou non après le choc.
      {
        de: 'acr_rcp',
        consigne: 'dae',
        issues: [
          { proba: 0.4, vers: 'acr_dae', choc: true, reponse: "On l'a ! Je colle les trucs… il dit « choc recommandé, écartez-vous »… Il a choqué ! Il… il respire !" },
          { proba: 0.3, vers: 'acr_rcp_choc', choc: true, reponse: "On l'a ! Je colle les trucs… « choc recommandé »… Il a choqué… mais il respire toujours pas ! Il dit de reprendre le massage, on continue !" },
          { proba: 0.3, vers: 'acr_rcp_sans_choc', reponse: "On l'a, je colle les électrodes… il dit « choc non recommandé, reprenez la réanimation »… On continue de masser !" },
        ],
      },
      { de: 'acr_rcp_tardive', consigne: 'dae', vers: 'acr_rcp_sans_choc', reponse: "Je colle les électrodes… il dit « choc non recommandé »… On continue de masser…" },
    ],
  };
}

module.exports = { blocAcr };
