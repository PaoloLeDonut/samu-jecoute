// Afflux de victimes (plan NOVI) : accident de car, incendie d'immeuble,
// intoxication collective, carambolage. Ces appels sont rares et tirés à
// part (jamais au hasard parmi les autres).
//
// Chaque variante décrit ses victimes, avec la catégorie attendue au tri,
// et `foule` : le nombre d'impliqués indemnes en plus (tirés au hasard).
// Catégories :
//   UA  urgence absolue   UR  urgence relative
//   IMP impliqué (indemne, choqué)   DCD décédé
const { scenario, variante: v } = require('../fabrique');

const victime = (desc, categorie) => ({ desc, categorie });

const REPONSES_NOVI = {
  conscient: 'Il y en a qui crient, d\'autres qui bougent plus…',
  respire: 'Je sais pas pour tout le monde, il y a trop de blessés !',
  saigne_abondamment: 'Oui, il y en a qui saignent beaucoup !',
  sexe: 'Il y a des hommes, des femmes, des enfants…',
  age: 'De tous les âges !',
  danger: 'Oui, c\'est dangereux, il y a de la fumée !',
  autres_secours: 'Je sais pas, j\'ai appelé le 15 direct !',
  entourage: 'Il y a plein de monde, c\'est la panique !',
  douleur: 'Tout le monde a mal, il y a des blessés partout.',
};

module.exports = [
  scenario({
    id: 'novi',
    titre: 'Afflux de victimes',
    pitch: 'Venez vite, c\'est une catastrophe, il y a plein de blessés !',
    appelant: { nom: 'Stéphane Garcia.', qualite: 'Je suis témoin, je passais.' },
    patient: { sexe: 'H', age: 'De tous les âges !', inconnu: true },
    lieu: { type: 'route', acces: 'Vous verrez, il y a de la fumée et des gens partout.' },
    rare: true,
    reponses: REPONSES_NOVI,
    variantes: [
      v('car', 'Accident de car sur l\'autoroute', 'AVP06', 'P0', {
        pitch: 'Un car vient de se renverser sur l\'autoroute ! Il y a des gens coincés, plein de blessés !',
        bilan: 'Car de tourisme couché sur le flanc, 9 victimes. Plan NOVI.',
        prevenir: ['SP', 'FDO'],
        r: { quoi: 'Un car s\'est couché sur le côté, sur l\'A9 ! Il y a des gens éjectés, d\'autres coincés dedans !', lieu: 'Sur l\'autoroute A9, sur la voie de droite.' },
        novi: {
          titre: 'Accident de car',
          foule: 7, // impliqués (indemnes, choqués) en plus des victimes décrites
          victimes: [
            victime('Homme ~50 ans, chauffeur incarcéré, inconscient, respiration ronflante, plaie crânienne', 'UA'),
            victime('Femme ~30 ans, consciente, dyspnée, douleur thoracique, SpO2 86 %', 'UA'),
            victime('Homme ~70 ans, conscient, pâle, ventre dur et douloureux, pouls rapide', 'UA'),
            victime('Enfant ~10 ans, conscient, pleure, déformation de l\'avant-bras', 'UR'),
            victime('Femme ~45 ans, consciente, plaie du cuir chevelu, marche', 'UR'),
            victime('Homme ~25 ans, conscient, douleur de cheville, ne peut pas marcher', 'UR'),
            victime('Femme ~60 ans, indemne, très choquée, pleure', 'IMP'),
            victime('Homme ~35 ans, indemne, aide les blessés', 'IMP'),
            victime('Homme ~65 ans, éjecté, ne respire pas après libération des voies aériennes, lésions majeures', 'DCD'),
          ],
        },
      }),
      v('incendie', 'Incendie d\'immeuble', 'CIRC10', 'P0', {
        pitch: 'L\'immeuble est en feu ! Il y a des gens aux fenêtres, il y a de la fumée partout dans l\'escalier !',
        bilan: 'Incendie d\'immeuble d\'habitation, 7 victimes intoxiquées ou brûlées. Plan NOVI.',
        prevenir: ['SP', 'FDO'],
        r: { quoi: 'Un immeuble brûle ! Les gens sortent en toussant, il y en a qui sont restés en haut !', lieu: 'C\'est un immeuble de quatre étages.', danger: 'Oui ! Le feu est au deuxième, la fumée monte !' },
        novi: {
          titre: 'Incendie d\'immeuble',
          foule: 5, // impliqués (indemnes, choqués) en plus des victimes décrites
          victimes: [
            victime('Femme ~40 ans, sortie par les pompiers, inconsciente, suie dans la bouche, respire mal', 'UA'),
            victime('Homme ~55 ans, brûlures du visage et des mains, voix rauque, dyspnée', 'UA'),
            victime('Enfant ~5 ans, conscient, tousse beaucoup, suie au nez', 'UR'),
            victime('Homme ~30 ans, a sauté du 1er étage, douleur de hanche, conscient', 'UR'),
            victime('Femme ~80 ans, consciente, essoufflée, angoissée, tousse', 'UR'),
            victime('Homme ~45 ans, indemne, a inhalé un peu de fumée, ne tousse plus', 'IMP'),
            victime('Femme ~20 ans, indemne, choquée', 'IMP'),
          ],
        },
      }),
      v('co', 'Intoxication collective au monoxyde de carbone', 'TOX02', 'P1', {
        pitch: 'Dans la salle paroissiale, tout le monde se sent mal, il y en a qui tombent dans les pommes !',
        bilan: 'Intoxication collective au CO dans une salle chauffée par un brasero, 8 victimes. Plan NOVI.',
        prevenir: ['SP'],
        r: { quoi: 'On faisait un repas, et d\'un coup tout le monde a mal à la tête, il y en a qui vomissent, une dame s\'est évanouie !', lieu: 'Dans la salle des fêtes, il y a un chauffage au gaz.', danger: 'Je sais pas… ça sent rien, mais tout le monde est malade.' },
        novi: {
          titre: 'Intoxication au CO',
          foule: 6, // impliqués (indemnes, choqués) en plus des victimes décrites
          victimes: [
            victime('Femme ~70 ans, inconsciente, respire, convulsions', 'UA'),
            victime('Femme enceinte ~30 ans, céphalées, vomissements, confuse', 'UA'),
            victime('Homme ~60 ans, douleur thoracique, sueurs, antécédent d\'infarctus', 'UA'),
            victime('Enfant ~8 ans, céphalées, nausées, conscient', 'UR'),
            victime('Homme ~40 ans, céphalées, vertiges, conscient', 'UR'),
            victime('Femme ~50 ans, céphalées, conscient', 'UR'),
            victime('Homme ~25 ans, arrivé à l\'instant, sans symptôme', 'IMP'),
            victime('Femme ~35 ans, sans symptôme, inquiète', 'IMP'),
          ],
        },
      }),
      v('carambolage', 'Carambolage dans le brouillard', 'AVP06', 'P0', {
        pitch: 'Il y a un carambolage, on voit rien avec le brouillard, il y a des voitures partout et des blessés !',
        bilan: 'Carambolage de 6 véhicules sur la RN113 dans le brouillard, 8 victimes. Plan NOVI.',
        prevenir: ['SP', 'FDO'],
        r: { quoi: 'Six ou sept voitures se sont rentrées dedans, il y a des gens coincés et d\'autres qui marchent sur la route !', lieu: 'Sur la nationale, dans le brouillard.', danger: 'Oui, les voitures continuent d\'arriver, on voit rien !' },
        novi: {
          titre: 'Carambolage',
          foule: 5, // impliqués (indemnes, choqués) en plus des victimes décrites
          victimes: [
            victime('Homme ~35 ans, incarcéré, conscient, ne sent plus ses jambes', 'UA'),
            victime('Femme ~50 ans, consciente, très pâle, fracture ouverte de jambe qui saigne beaucoup', 'UA'),
            victime('Homme ~20 ans, motard, Glasgow 9, casque fendu', 'UA'),
            victime('Femme ~25 ans, douleur cervicale, marche', 'UR'),
            victime('Homme ~45 ans, douleur thoracique à la ceinture, respire bien', 'UR'),
            victime('Enfant ~12 ans, plaie du front, conscient', 'UR'),
            victime('Femme ~70 ans, indemne, choquée', 'IMP'),
            victime('Homme ~40 ans, indemne, a sécurisé la zone', 'IMP'),
          ],
        },
      }),
      v('tiac', 'Intoxication alimentaire collective à la cantine', 'SSE04', 'P1', {
        pitch: 'Bonjour, je suis la directrice de l\'école, il y a plein d\'enfants qui vomissent depuis le repas de la cantine !',
        bilan: 'Toxi-infection alimentaire collective dans une école après le repas de midi, 7 victimes dont un enfant déshydraté. Plan NOVI.',
        r: {
          quoi: 'Depuis la cantine, une dizaine d\'enfants vomissent et ont mal au ventre, une cantinière aussi, un petit est tout mou !',
          lieu: 'Dans l\'école primaire, au réfectoire.', danger: 'Non, pas de danger, c\'est le repas.',
          vomissements: 'Oui, ils vomissent presque tous.', ventre: 'Oui, ils ont tous mal au ventre.',
        },
        novi: {
          titre: 'Intoxication alimentaire collective',
          foule: 10, // impliqués (indemnes, choqués) en plus des victimes décrites
          victimes: [
            victime('Enfant ~6 ans, très somnolent, pâle, vomissements incessants, temps de recoloration allongé', 'UA'),
            victime('Femme ~55 ans, cantinière diabétique, vomissements, malaise, glycémie 0,5 g/L', 'UA'),
            victime('Enfant ~8 ans, vomissements, douleurs abdominales, conscient', 'UR'),
            victime('Enfant ~7 ans, vomissements, fièvre 38,5 °C, conscient', 'UR'),
            victime('Enfant ~9 ans, nausées, une diarrhée, joue', 'IMP'),
            victime('Enfant ~10 ans, mal au ventre léger, sans vomissement', 'IMP'),
            victime('Homme ~40 ans, animateur, sans symptôme, a mangé le même plat', 'IMP'),
          ],
        },
      }),
    ],
  }),
];
