'use strict';

// Conseils du médecin régulateur adaptés au motif : ce qu'il dit à
// l'appelant quand il ne déclenche pas de moyen (conseil, médecin traitant,
// pharmacie…). Un texte par motif (ou par famille de motifs), plutôt que le
// même « paracétamol et repos » pour tout le monde.

const PAR_MOTIF = {
  CARD04: 'Allongez-vous, jambes surélevées, et mangez quelque chose de sucré si vous n\'avez rien mangé. Levez-vous doucement, en deux temps. Pas de voiture aujourd\'hui. Si ça recommence, ou si vous avez mal dans la poitrine, le cœur qui s\'emballe ou du mal à parler, rappelez le 15 tout de suite.',
  CARD05: 'Reposez-vous au calme vingt minutes et reprenez la tension assis, aux deux bras. Prenez votre traitement habituel, sans en rajouter. Si vous avez mal à la poitrine, mal à la tête très fort, un trouble de la vue ou de la parole, rappelez le 15 immédiatement.',
  CARD06: 'Gardez la jambe surélevée et évitez de marcher beaucoup en attendant d\'être vu. Si vous êtes essoufflé ou avez mal dans la poitrine, c\'est le 15 tout de suite.',
  RESP02: 'Installez-vous assis, bien droit, la fenêtre entrouverte, et respirez lentement. Pas d\'effort. Si vous n\'arrivez plus à parler, si les lèvres bleuissent, rappelez le 15 immédiatement.',
  RESP03: 'Prenez votre Ventoline : deux bouffées, avec la chambre d\'inhalation si vous en avez une, et recommencez toutes les vingt minutes si besoin, jusqu\'à trois fois. Restez assis, au calme. Si ça ne passe pas ou si vous n\'arrivez plus à finir vos phrases, rappelez-nous tout de suite.',
  RESP06: 'Lavez-lui le nez au sérum physiologique avant chaque biberon, fractionnez les biberons — plus petits et plus souvent —, et couchez-{le} sur le dos, tête légèrement surélevée. S\'{il} boit moins de la moitié de ses biberons, s\'{il} se creuse en respirant ou devient pâle ou bleuté{e}, rappelez le 15.',
  RESP07: 'Paracétamol pour la fièvre, boire beaucoup, et repos. Surveillez sa respiration : si elle s\'accélère, si les lèvres bleuissent ou s\'{il} devient confus{e}, rappelez le 15.',
  NEUR04: 'Ne {le} laissez pas seul{e}, vérifiez qu\'{il} a bu et mangé, et regardez si {il} a de la fièvre. Si {il} devient somnolent{e}, si {il} a du mal à parler ou à bouger un côté du corps, c\'est le 15 immédiatement.',
  TRAU01: 'Mettez de la glace dans un linge sur la zone douloureuse, vingt minutes, et du paracétamol pour la douleur. Si {il} ne peut plus s\'appuyer dessus, si ça gonfle beaucoup ou devient bleu, il faudra une radio.',
  TRAU03: 'Une fois relevé{e}, vérifiez qu\'{il} marche comme d\'habitude et qu\'{il} n\'a mal nulle part. Restez avec {lui} cette nuit si possible. Si {il} a mal à la hanche, si {il} est confus{e} ou si {il} a pris un coup sur la tête sous anticoagulant, rappelez-nous.',
  TRAU04: 'Surveillez-{le} pendant 24 heures : réveillez-{le} toutes les trois heures cette nuit. S\'{il} vomit, s\'{il} a mal à la tête de plus en plus, s\'{il} devient somnolent{e}, confus{e}, ou si une pupille change, rappelez le 15 immédiatement. Paracétamol seulement, pas d\'aspirine ni d\'ibuprofène.',
  TRAU05: 'Immobilisez le membre dans la position où il est le moins douloureux, de la glace dans un linge, et rien à manger ni à boire au cas où il faudrait opérer. Si les doigts deviennent froids, bleus ou insensibles, rappelez le 15.',
  TRAU07: 'Lavez la plaie à l\'eau et au savon, rincez bien, puis un pansement propre. Vérifiez que son vaccin antitétanique est à jour. Si ça saigne encore après dix minutes de compression, ou si la plaie est profonde, il faudra des points.',
  TRAU12: 'Lavez à l\'eau et au savon pendant cinq minutes, désinfectez, et vérifiez le vaccin antitétanique. Une morsure doit être vue par un médecin dans la journée, à cause du risque d\'infection. Si ça gonfle beaucoup ou si {il} a du mal à respirer, c\'est le 15.',
  CIRC02: 'Refroidissez la brûlure sous l\'eau tiède, quinze minutes, enlevez bagues et bracelets, puis couvrez d\'un linge propre ou de film alimentaire. Pas de beurre, pas de dentifrice. Ne percez pas les cloques. Si c\'est plus grand que la paume de sa main, sur le visage ou les mains, il faut la faire voir.',
  CIRC05: 'Mettez-{le} au chaud, retirez les vêtements mouillés, couvrez-la et donnez-lui une boisson chaude et sucrée si {il} est bien réveillé{e}. Pas d\'alcool. Si {il} devient somnolent{e} ou tremble sans s\'arrêter, rappelez le 15.',
  CIRC06: 'Mettez-{le} au frais, à l\'ombre, déshabillez-{le} en partie, mouillez-lui la peau et faites de l\'air. Faites-{le} boire de l\'eau par petites gorgées si {il} est bien conscient{e}. Si {il} devient confus{e} ou ne transpire plus, rappelez le 15 immédiatement.',
  TOX03: 'Ne le faites pas vomir et ne lui donnez pas de lait. Gardez l\'emballage du produit, et appelez le centre antipoison si vous avez une question. S\'{il} tousse, s\'{il} a du mal à respirer, s\'{il} vomit ou s\'{il} devient somnolent{e}, rappelez le 15.',
  TOX05: 'Mettez-{le} sur le côté s\'{il} s\'endort, et ne {le} laissez pas seul{e} cette nuit. Pas de douche froide ni de café. S\'{il} ne répond plus quand vous {le} secouez, s\'{il} vomit en dormant ou respire mal, rappelez le 15.',
  META01: 'S\'{il} est bien réveillé{e} et avale correctement, donnez-lui du sucre : trois morceaux, un verre de jus de fruit, puis un morceau de pain. Contrôlez la glycémie dans un quart d\'heure. S\'{il} ne peut plus avaler ou devient somnolent{e}, rappelez le 15.',
  META02: 'Faites-{le} boire de l\'eau, contrôlez la glycémie toutes les deux heures, et ne sautez pas l\'insuline. S\'{il} vomit, s\'{il} respire vite ou devient somnolent{e}, rappelez le 15.',
  META03: 'Paracétamol, un gramme toutes les six heures maximum, découvrez-vous, et buvez beaucoup. Si la fièvre dure plus de trois jours, ou s\'il y a des taches sur la peau qui ne s\'effacent pas, une raideur de la nuque ou une confusion, rappelez le 15 tout de suite.',
  META04: 'Évitez ce qui a déclenché la réaction, et prenez un antihistaminique si vous en avez. Surveillez : si les lèvres, la langue ou la gorge gonflent, si la voix change ou si la respiration siffle, c\'est le 15 immédiatement.',
  DIG01: 'Ne mangez rien pour l\'instant, buvez un peu d\'eau, et du paracétamol si besoin — pas d\'anti-inflammatoire. Si la douleur augmente, devient très forte, avec de la fièvre ou des vomissements, ou si le ventre devient dur, rappelez le 15.',
  DIG02: 'Buvez souvent, par petites quantités : de l\'eau, du bouillon salé, ou un soluté de réhydratation à la pharmacie. Pas de lait pour l\'instant. S\'il y a du sang, s\'il ne peut plus rien garder ou s\'il urine très peu, rappelez le 15.',
  DIG04: 'Du paracétamol, et un anti-inflammatoire si vous n\'avez pas de contre-indication. Limitez les boissons pendant la crise. Si vous avez de la fièvre, si vous n\'urinez plus ou si la douleur ne cède pas, rappelez le 15.',
  OBS02: 'Notez l\'heure des contractions. Pour un premier bébé, partez à la maternité quand elles sont toutes les cinq minutes depuis une heure. Si vous perdez les eaux, si vous saignez ou si le bébé bouge moins, partez tout de suite ou rappelez le 15.',
  OBS03: 'Allongez-vous, mettez une protection propre et regardez la couleur du liquide. Partez à la maternité sans tarder, allongée à l\'arrière. S\'il est vert ou s\'il y a du sang, ou si vous sentez quelque chose dans le vagin, rappelez le 15 immédiatement.',
  OBS05: 'Allongez-vous, notez combien de protections vous changez par heure. Si vous en remplissez plus d\'une par heure, si vous avez des vertiges ou une douleur forte au ventre, rappelez le 15.',
  PED01: 'Découvrez-{le}, donnez-lui du paracétamol à la dose de son poids, et proposez-lui à boire souvent. {Il} doit être vu{e} par un médecin aujourd\'hui, à son âge. S\'{il} devient {mou}, gris{e}, s\'{il} geint, s\'{il} a des taches sur la peau ou s\'{il} refuse de boire, rappelez le 15 immédiatement.',
  PED02: 'C\'est une convulsion liée à la fièvre : elle est impressionnante mais le plus souvent sans gravité. Mettez-{le} sur le côté s\'{il} recommence, ne mettez rien dans sa bouche, donnez du paracétamol à la dose de son poids. Si ça dure plus de cinq minutes ou recommence, rappelez le 15 tout de suite.',
  PED03: 'Vérifiez qu\'{il} n\'a pas de fièvre, qu\'{il} boit, que sa couche est mouillée, et regardez s\'{il} n\'a pas un cheveu serré autour d\'un doigt ou d\'un orteil. Bercez-{le} au calme. S\'{il} devient pâle, {mou}, s\'{il} vomit ou refuse de boire, rappelez le 15.',
  PED04: 'Proposez-lui à boire souvent, paracétamol à la dose de son poids si besoin, et repos. S\'{il} devient {mou}, s\'{il} ne boit plus, s\'{il} a du mal à respirer ou des taches sur la peau, rappelez le 15 immédiatement.',
  PSY04: 'Asseyez-vous, et respirez avec moi : on inspire doucement par le nez sur quatre temps… on souffle lentement par la bouche sur six temps. Encore. Les fourmillements vont passer. Si ça ne passe pas, ou si vous avez mal dans la poitrine, rappelez-nous.',
  PSY05: 'Je vous propose de contacter le centre médico-psychologique de votre secteur dès demain, ou votre psychiatre si vous en avez un. Si les idées noires reviennent, n\'attendez pas : appelez le 3114, ou le 15.',
  DOUL01: 'Restez actif autant que possible, sans porter de charge. Du paracétamol, et du chaud sur le bas du dos. Si vous avez des fourmis dans les jambes, une perte de force, ou des troubles pour uriner, rappelez le 15 immédiatement.',
  DOUL03: 'Du paracétamol pour la douleur, pas d\'aspirine, et du froid sur la joue. Appelez le dentiste de garde. Si le visage gonfle, si vous avez de la fièvre ou du mal à avaler, rappelez le 15.',
  DOUL04: 'Ne frottez pas l\'œil. S\'il y a eu un produit, rincez abondamment à l\'eau claire pendant quinze minutes. Il faut voir un ophtalmologue de garde rapidement, surtout si la vue baisse.',
  DOUL05: 'Asseyez-vous, la tête penchée en avant — pas en arrière —, mouchez-vous une fois, puis pincez le nez juste sous l\'os pendant dix minutes sans relâcher. Si ça saigne encore après vingt minutes, ou si vous êtes sous anticoagulant, rappelez le 15.',
};

const PAR_FAMILLE = {
  CARD: 'Restez au repos, ne faites pas d\'effort et ne conduisez pas. Si vous avez mal dans la poitrine, si le cœur s\'emballe ou si vous êtes essoufflé, rappelez le 15 tout de suite.',
  RESP: 'Restez assis, bien droit, au calme, la fenêtre entrouverte. Si la respiration devient plus difficile, rappelez le 15 immédiatement.',
  NEUR: 'Ne restez pas seul, et surveillez la parole, la force des bras et des jambes. Au moindre trouble de la parole ou de la force, c\'est le 15 tout de suite.',
  TRAU: 'De la glace dans un linge sur la zone douloureuse, et du paracétamol pour la douleur. Si ça gonfle beaucoup, si vous ne pouvez plus vous en servir, il faudra une radio.',
  AVP: 'Même si vous vous sentez bien, la douleur peut apparaître dans quelques heures : si vous avez mal au cou, au ventre ou à la tête, faites-vous examiner, et rappelez le 15 si ça s\'aggrave.',
  CIRC: 'Mettez-vous au calme et au repos, et rappelez le 15 si ça s\'aggrave.',
  TOX: 'Gardez les boîtes ou les emballages, ne {le} laissez pas seul, et ne {le} faites pas vomir. S\'{il} devient somnolent{e} ou respire mal, rappelez le 15 immédiatement.',
  META: 'Buvez régulièrement, du paracétamol si vous avez de la fièvre, et du repos. Rappelez le 15 si ça s\'aggrave.',
  DIG: 'Buvez par petites gorgées, mangez léger, et du paracétamol si besoin — pas d\'anti-inflammatoire. Si la douleur augmente, avec de la fièvre ou des vomissements, rappelez le 15.',
  OBS: 'Allongez-vous sur le côté gauche, au repos. Si vous saignez, si vous avez des contractions rapprochées ou si le bébé bouge moins, rappelez le 15.',
  PED: 'Proposez-lui à boire souvent, et du paracétamol à la dose de son poids si besoin. S\'{il} devient {mou}, s\'{il} refuse de boire ou respire mal, rappelez le 15 immédiatement.',
  PSY: 'Restez auprès d\'{lui}, au calme, et retirez ce qui pourrait être dangereux. Si {il} parle de mourir ou se met en danger, rappelez le 15 immédiatement. Vous pouvez aussi appeler le 3114.',
  VIOL: 'Mettez-vous en sécurité. Gardez vos vêtements, ne vous lavez pas si vous voulez porter plainte, et faites constater les blessures par un médecin. Le 17 si vous êtes en danger, le 3919 pour être écoutée.',
  DOUL: 'Du paracétamol, un gramme jusqu\'à trois fois par jour, et du repos. Si la douleur augmente ou ne cède pas, rappelez le 15.',
};

const DEFAUT = 'Voici ce que je vous conseille : du paracétamol, un gramme, jusqu\'à trois fois par jour, du repos et boire de l\'eau. Surveillez, et rappelez le 15 immédiatement si ça s\'aggrave.';

/** Accord au sexe du patient : jetons {il} {Il} {le} {lui} {e} {mou}. */
function accorder(texte, femme) {
  const t = {
    il: femme ? 'elle' : 'il', Il: femme ? 'Elle' : 'Il', le: femme ? 'la' : 'le', lui: femme ? 'elle' : 'lui',
    e: femme ? 'e' : '', mou: femme ? 'molle' : 'mou',
  };
  return texte.replace(/\{(il|Il|le|lui|e|mou)\}/g, (_, k) => t[k])
    .replace(/\b([sS])i il\b/g, "$1'il").replace(/\b([sS])'elle\b/g, (_, x) => `${x === 'S' ? 'Si' : 'si'} elle`)
    .replace(/\bd'lui\b/g, 'de lui');
}

/** « CARD04 - Malaise… » ou « CARD04 » → « CARD04 ». */
function codeMotif(motif) {
  const m = /^([A-Z]+\d{2})/.exec(String(motif || '').trim());
  return m ? m[1] : null;
}

/** Conseil adapté au motif (code ou libellé complet). */
function conseil(motif, femme = false) {
  const code = codeMotif(motif);
  if (!code) return DEFAUT;
  const famille = code.replace(/\d+$/, '');
  return accorder(PAR_MOTIF[code] || PAR_FAMILLE[famille] || DEFAUT, femme);
}

/** Courte surveillance à ajouter aux orientations (médecin traitant, MMG…). */
function enAttendant(motif, femme = false) {
  const code = codeMotif(motif);
  if (!code || !(PAR_MOTIF[code] || PAR_FAMILLE[code.replace(/\d+$/, '')])) return '';
  const texte = conseil(motif, femme);
  // Première phrase seulement : le geste à faire en attendant.
  const premiere = texte.split(/(?<=\.)\s/)[0];
  return ` En attendant : ${premiere.charAt(0).toLowerCase()}${premiere.slice(1)}`;
}

/**
 * Procédure « mort apparente » : pas de réanimation, le décès sera constaté
 * par un médecin. Variante si la mort est suspecte ou la personne vivait seule.
 */
function mortApparente({ suspect = false, seul = false } = {}) {
  const base = 'Écoutez-moi : d\'après ce que vous me décrivez, il n\'y a malheureusement plus rien à faire, il ne faut pas masser. Je suis désolé. Ne touchez à rien autour de la personne.';
  const medecin = ' Il faut un médecin pour constater le décès et faire le certificat : appelez son médecin traitant, et si vous ne le joignez pas, rappelez-nous, on vous trouvera un médecin.';
  const pf = ' Ensuite, vous pourrez contacter les pompes funèbres de votre choix : ils ne peuvent intervenir qu\'une fois le certificat de décès signé.';
  const fdo = suspect || seul
    ? ' Je préviens aussi la police — c\'est la règle quand quelqu\'un décède seul chez lui ou dans des circonstances inhabituelles : attendez-les sur place.'
    : '';
  return `${base}${medecin}${pf}${fdo}`;
}

module.exports = { conseil, accorder, enAttendant, mortApparente, codeMotif, PAR_MOTIF, PAR_FAMILLE };
