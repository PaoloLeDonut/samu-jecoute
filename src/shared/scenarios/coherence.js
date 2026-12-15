// Cohérence des réponses de l'appelant.
//
// Une réponse vient de la couche la plus précise qui la connaît : état
// clinique du moment, puis variante, puis scénario, puis réponses banales
// de la fabrique, puis réponse par défaut du catalogue. Les couches basses
// ignorent la situation : « Oui, il parle normalement » par défaut alors que
// la variante dit « Non, il ne répond pas ».
//
// Ce module dresse le profil de la victime (conscience, respiration,
// saignement, douleur attendue selon le motif…) et remplace toute réponse
// d'une couche plus basse qui contredit ce profil.

/** Couches de réponses, de la plus précise (0) à la plus générale. */
const COUCHE = { ETAT: 0, VARIANTE: 1, SCENARIO: 2, BASE: 3, CATALOGUE: 4, AUCUNE: 5 };

const sans = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ---- Classement des réponses ------------------------------------------------

const MOTS_ALTERE = /gemi|grogn|rale|marmonn|a moitie|vaguement|confus|somnolent|n'importe quoi|pas vraiment|endormi|a peine|bizarre|delire|dans les vapes|groggy|reveille mal|difficile a reveiller|ouvre les yeux quand|du mal a (lui )?repondre|desoriente|hagard|ralenti|pas tres coherent|ensuque|elle est perdue|il est perdu/;
const MOTS_AUCUNE = /decede|inconscient|ne repond (pas|plus|rien)|ne repond pas bien|repond plus|repond pas|ne bouge (pas|plus)|bouge plus|bouge pas|ne reagit (pas|plus)|reagit pas|reagit plus|ne se reveille pas|rien du tout|aucune reaction|mort|tout mou.*ne/;

/** Conscience d'après la réponse à « Est-ce qu'elle est consciente ? ». */
function classerConscience(texte) {
  const t = sans(texte);
  if (!t) return 'normale';
  if (/^oui\b/.test(t)) return MOTS_ALTERE.test(t) ? 'alteree' : 'normale';
  if (/^non\b/.test(t)) {
    return /pas vraiment|a moitie|gemi|grogn|un peu|pas trop|pas completement|pas bien|bizarre|confus|vaguement/.test(t) ? 'alteree' : 'aucune';
  }
  if (MOTS_AUCUNE.test(t)) return /gemi|grogn|a moitie|vaguement|pas vraiment|pas bien|a peine/.test(t) ? 'alteree' : 'aucune';
  if (MOTS_ALTERE.test(t)) return 'alteree';
  return 'normale';
}

/** Respiration d'après la réponse à « Est-ce qu'elle respire ? ». */
function classerRespiration(texte) {
  const t = sans(texte);
  if (/^non\b/.test(t) && !/\b(mal|difficile|du mal|vite|bien|siffle|bruit)/.test(t)) return 'absente';
  if (/hoquet|gasp|ne respire (pas|plus)|respire plus\s*(!|\.|,|$|du tout|rien)|plus rien|je crois pas|je ne crois pas/.test(t)) return 'absente';
  if (/mieux|calme|normalement|tranquille/.test(t) && !/^non/.test(t)) return 'normale';
  if (/bruit|ronfl|siffl|\bmal\b|difficil|vite|souffl|bizarre|rale|gargouill|etouff|a peine|faiblement|lentement|du mal|pas bien|bleu|tirage|creuse|haletant|halete|irreguli|pas normal/.test(t)) return 'anormale';
  return 'normale';
}

const estOui = (t) => /^(oui|ah oui|si\b|enormement|beaucoup|partout|plein)/.test(sans(t));
const estNon = (t) => /^(non|pas\b|rien|aucun|jamais|nan\b)/.test(sans(t));
const neSaitPas = (t) => /je ne sais pas|je sais pas|repond (pas|plus)|ne peut pas|il ne dit|elle ne dit|dit plus rien|bouge plus|ne bouge/.test(sans(t));
const sansSang = (t) => /ne saigne pas|pas de sang|ca ne saigne|il n'y a pas de sang|^non/.test(sans(t));

// ---- Motifs --------------------------------------------------------------------

const prefixe = (code, ...p) => p.some((x) => code.startsWith(x));
const MOTIFS_TRAUMA = (code) => prefixe(code, 'TRAU', 'AVP', 'CIRC07', 'CIRC08', 'CIRC09', 'CIRC01', 'CIRC02', 'VIOL01', 'VIOL02', 'DOUL02') && code !== 'TRAU03' && code !== 'TRAU12';
const LIEU_DOULEUR = [
  [['CARD01'], 'Au milieu de la poitrine.'],
  [['CARD06'], 'Au mollet.'],
  [['DIG01', 'DIG02', 'DIG03'], 'Au ventre.'],
  [['DIG04'], 'Dans le bas du dos, sur le côté, ça descend vers le bas du ventre.'],
  [['DIG05'], 'Au bas du ventre, il n\'arrive pas à uriner.'],
  [['DIG06'], 'Aux testicules.'],
  [['DOUL01'], 'Dans le bas du dos.'],
  [['DOUL03'], 'Aux dents, toute la mâchoire.'],
  [['DOUL04'], 'À l\'œil.'],
  [['NEUR05', 'TOX02'], 'À la tête.'],
  [['TRAU04'], 'À la tête.'],
  [['TRAU06'], 'Au dos et au cou.'],
  [['OBS01', 'OBS02'], 'Au ventre, ce sont des contractions.'],
  [['OBS04', 'OBS05', 'OBS06'], 'Au bas du ventre.'],
];
const MOTIFS_DOULOUREUX = (code) => MOTIFS_TRAUMA(code)
  || LIEU_DOULEUR.some(([codes]) => codes.includes(code)) || code === 'TRAU12';

// Parties du corps reconnues dans le texte (bilan, description…).
const PARTIES = [
  [/cheville/, 'À la cheville.', 'bas'],
  [/genou/, 'Au genou.', 'bas'],
  [/hanche|col du femur/, 'À la hanche.', 'bas'],
  [/femur|cuisse/, 'À la cuisse.', 'bas'],
  [/bassin/, 'Au bassin.', 'bas'],
  [/jambe|tibia|mollet/, 'À la jambe.', 'bas'],
  [/\bpied/, 'Au pied.', 'bas'],
  [/poignet/, 'Au poignet.', 'haut'],
  [/epaule|clavicule/, 'À l\'épaule.', 'haut'],
  [/\bbras\b|coude|humerus/, 'Au bras.', 'haut'],
  [/\bmain|doigt/, 'À la main.', 'haut'],
  [/rachis|lombaire|\bdos\b|vertebr/, 'Au dos.', 'bas'],
  [/cervical|nuque|\bcou\b/, 'Au cou.', 'haut'],
  [/thora|cote|poitrine/, 'À la poitrine, sur le côté.', 'haut'],
  [/abdom|ventre|rate|foie/, 'Au ventre.', 'haut'],
  [/crane|cranien|\btete\b|cuir chevelu|front|arcade/, 'À la tête.', 'haut'],
  [/visage|\bnez\b|machoire|levre|dent/, 'Au visage.', 'haut'],
  [/brul/, 'Là où c\'est brûlé, ça le brûle énormément.', 'haut'],
];

/** Première partie du corps citée dans les textes (dans l'ordre donné). */
function partieCitee(...textes) {
  for (const texte of textes) {
    const t = sans(texte);
    if (!t) continue;
    let meilleure = null;
    for (const [re, lieu, zone] of PARTIES) {
      const m = re.exec(t);
      if (m && (!meilleure || m.index < meilleure.index)) meilleure = { index: m.index, lieu, zone };
    }
    if (meilleure) return meilleure;
  }
  return null;
}

// ---- Profil de la victime ----------------------------------------------------

/**
 * @param {(q: string) => {texte: string, couche: number}} brut réponse brute et sa couche
 * @param {object} v variante ({ attendu, bilan, titre })
 */
const MOTS_FEMME = /femme|fille|dame|\belle\b|mere|maman|grand-mere|mamie|soeur|epouse|copine|patiente|\bamie\b|compagne|tante|cousine|niece|mariee|madame|cliente|residente/;
const MOTS_HOMME = /homme|garcon|\bmari\b|pere|papa|papi|\bfils\b|frere|monsieur|\bil\b|oncle|neveu|\bami\b|copain|compagnon|epoux|\blui\b|bebe|patient\b|client\b|resident\b|marie\b/;

/** Sexe de la victime d'après la réponse « sexe » (sinon celui du scénario). */
function estFemme(texte, defaut = 'H') {
  const t = sans(texte);
  if (MOTS_FEMME.test(t)) return true;
  if (MOTS_HOMME.test(t)) return false;
  return defaut === 'F';
}

function profil(brut, v, sexeDefaut = 'H') {
  const code = String((v && v.attendu && v.attendu.motif) || '').split(' ')[0];
  const priorite = (v && v.attendu && v.attendu.priorite) || 'P2';
  const sexe = brut('sexe');
  const age = brut('age');
  const f = estFemme(sexe.texte, sexeDefaut);
  const bebe = /bebe|nourrisson|\bmois\b|semaines|nouveau-ne/.test(sans(`${age.texte} ${sexe.texte}`));
  const nAge = Number((/(\d+)\s*ans/.exec(sans(age.texte)) || [])[1]);
  const enfant = bebe || /enfant|petit garcon|petite fille|gamin|\bado\b|adolescent/.test(sans(age.texte)) || (nAge > 0 && nAge < 15);
  const conscient = brut('conscient');
  const respire = brut('respire');
  const saigne = brut('saigne_abondamment');
  const ouSaigne = brut('ou_saigne');
  let conscience = classerConscience(conscient.texte);
  let respiration = classerRespiration(respire.texte);
  // Arrêt cardiaque : ni conscience ni respiration, même si la variante ne le dit pas.
  const acr = /^ACR0[1-4]$/.test(code);
  if (acr && conscient.couche > COUCHE.VARIANTE) conscience = 'aucune';
  if (acr && respire.couche > COUCHE.VARIANTE) respiration = 'absente';
  // Sans respiration, pas de conscience (sauf l'étouffement : conscient, il ne peut plus respirer).
  const etouffe = code === 'RESP05';
  if (respiration === 'absente' && !etouffe && conscience !== 'aucune' && conscient.couche >= respire.couche) conscience = 'aucune';
  const partie = partieCitee(brut('douleur_ou').couche <= COUCHE.SCENARIO ? brut('douleur_ou').texte : '',
    brut('deformation').couche <= COUCHE.SCENARIO ? brut('deformation').texte : '',
    v && v.bilan, brut('quoi').texte);
  const g = {
    il: f ? 'elle' : 'il',
    Il: f ? 'Elle' : 'Il',
    e: f ? 'e' : '',
    le: f ? 'la' : 'le',
    lui: 'lui',
  };
  return {
    code,
    etouffe,
    respireBruyant: /bruit|ronfl|siffl|rale|gargouill/.test(sans(respire.texte)),
    priorite,
    grave: ['P0', 'P1'].includes(priorite),
    conscience,
    respiration,
    hemorragie: estOui(saigne.texte) && !estNon(saigne.texte),
    saigne: !sansSang(ouSaigne.texte) && ouSaigne.couche <= COUCHE.SCENARIO,
    trauma: MOTIFS_TRAUMA(code),
    douleur: MOTIFS_DOULOUREUX(code) && conscience !== 'aucune',
    lieuDouleur: (LIEU_DOULEUR.find(([codes]) => codes.includes(code)) || [])[1] || (partie && partie.lieu) || null,
    membreInferieur: !!partie && partie.zone === 'bas',
    bebe,
    enfant,
    decede: /decede|est mort|est morte/.test(sans(conscient.texte)),
    g,
    couches: {
      conscient: Math.min(conscient.couche, acr ? COUCHE.VARIANTE : 9),
      respire: Math.min(respire.couche, acr ? COUCHE.VARIANTE : 9),
      saigne: saigne.couche,
      ou_saigne: ouSaigne.couche,
      age: age.couche,
      motif: COUCHE.VARIANTE,
    },
  };
}

// ---- Règles ----------------------------------------------------------------------
// r(question, driver, quand(p), incompatible(texte, p), réponse(p))
// La règle remplace la réponse si elle vient d'une couche plus générale que
// celle qui fixe le profil (driver) et qu'elle le contredit.

const REGLES = [];
const r = (q, driver, quand, incompatible, derive) => REGLES.push({ q, driver, quand, incompatible, derive });

// -- Victime inconsciente --
const inconsciente = (p) => p.conscience === 'aucune';
const nInconscience = () => REGLES.length;
r('yeux', 'conscient', inconsciente, (t) => estOui(t), ({ g }) => `Non, ils sont fermés, ${g.il} ne réagit pas.`);
r('parole', 'conscient', inconsciente, (t) => !neSaitPas(t) && !estNon(t), ({ g }) => `Non, ${g.il} ne dit rien du tout.`);
r('oriente', 'conscient', inconsciente, (t) => !neSaitPas(t), ({ g }) => `${g.Il} ne répond pas du tout !`);
r('bouge', 'conscient', inconsciente, (t) => estOui(t), ({ g }) => `Non, ${g.il} ne bouge pas.`);
r('pc', 'conscient', inconsciente, (t) => estNon(t), ({ g }) => `Oui, ${g.il} est toujours inconscient${g.e} !`);
r('phrases', 'conscient', inconsciente, (t) => estOui(t), ({ g }) => `${g.Il} ne parle pas du tout.`);
r('position', 'conscient', inconsciente, (t) => /assis|debout|marche/.test(sans(t)), ({ g }) => `${g.Il} est allongé${g.e} par terre.`);
r('se_lever', 'conscient', inconsciente, (t) => !estNon(t) && !neSaitPas(t), ({ g }) => `Non, ${g.il} ne bouge pas du tout !`);
for (const q of ['douleur', 'douleur_ou', 'douleur_type', 'irradiation', 'intensite', 'respiration_douleur', 'ventre', 'nuque', 'palpitations', 'douleur_effort', 'douleur_position']) {
  r(q, 'conscient', inconsciente, (t) => !neSaitPas(t), ({ g }) => `Je ne sais pas, ${g.il} ne répond pas !`);
}
for (const q of ['sourire', 'bras_leves', 'phrase_test']) {
  r(q, 'conscient', inconsciente, (t) => !neSaitPas(t), ({ g }) => `${g.Il} ne peut pas, ${g.il} ne répond pas !`);
}
r('tonus', 'conscient', inconsciente, (t) => /normal|tonique|pas mou/.test(sans(t)), ({ g }) => `${g.Il} est ${g.e ? 'toute molle' : 'tout mou'}, ${g.il} ne réagit pas !`);
r('mange_boit', 'conscient', inconsciente, (t) => estOui(t), ({ g }) => `Non, ${g.il} ne réagit pas, ${g.il} ne peut rien avaler !`);
r('idees_noires', 'conscient', inconsciente, (t) => estNon(t) && !/jamais/.test(sans(t)), () => 'Je ne sais pas…');

const FIN_INCONSCIENCE = nInconscience();

// -- Conscience altérée (gémit, confus, somnolent) --
const alteree = (p) => p.conscience === 'alteree';
r('oriente', 'conscient', alteree, (t) => estOui(t), ({ g }) => `Non, ${g.il} est confus${g.e === 'e' ? 'e' : ''}, ${g.il} ne sait pas où ${g.il} est.`);
r('parole', 'conscient', alteree, (t) => /^oui,? normalement|^oui\.?$/.test(sans(t)), ({ g }) => `Pas vraiment, ${g.il} marmonne, ce n'est pas clair.`);
r('phrase_test', 'conscient', alteree, (t) => estOui(t), ({ g }) => `Non, ${g.il} n'y arrive pas vraiment.`);
r('phrases', 'conscient', alteree, (t) => /^oui\.?$/.test(sans(t)), ({ g }) => `Pas vraiment, ${g.il} ne fait pas de phrases.`);
r('yeux', 'conscient', alteree, (t) => /^oui\.?$/.test(sans(t)), () => 'Par moments, à peine.');
r('douleur', 'conscient', (p) => alteree(p) && !p.douleur, (t) => estNon(t), ({ g }) => `Je ne sais pas, ${g.il} ne répond pas vraiment.`);
r('douleur', 'motif', (p) => alteree(p) && p.douleur, (t) => estNon(t), ({ g }) => `Je crois, ${g.il} gémit quand on ${g.le} touche.`);
r('intensite', 'conscient', alteree, (t) => !neSaitPas(t), ({ g }) => `Je ne peux pas savoir, ${g.il} ne répond pas vraiment.`);
r('se_lever', 'conscient', (p) => alteree(p) && p.grave, (t) => estOui(t), ({ g }) => `Non, ${g.il} ne tient pas debout.`);

// -- Victime consciente (réponses générales qui disent le contraire) --
const consciente = (p) => p.conscience === 'normale';
r('yeux', 'conscient', consciente, (t) => estNon(t), () => 'Oui.');
r('parole', 'conscient', consciente, (t) => /^non|ne dit rien|ne parle pas|ne repond/.test(sans(t)), ({ g }) => `Oui, ${g.il} me parle.`);

// -- Respiration --
const absente = (p) => p.respiration === 'absente';
r('respire_normal', 'respire', absente, (t) => !estNon(t), ({ g }) => `Non ! ${g.Il} ne respire pas, ou presque pas !`);
r('frequence', 'respire', absente, (t) => !/ne respire|presque pas|plus/.test(sans(t)), ({ g }) => `${g.Il} ne respire presque pas !`);
r('phrases', 'respire', absente, (t) => !/ne parle|ne dit|plus rien/.test(sans(t)), ({ g }) => `${g.Il} ne dit plus rien du tout.`);
r('couleur', 'respire', absente, (t) => /normal|pale|rose|rouge/.test(sans(t)) && !/gris|bleu|violet/.test(sans(t)), ({ g }) => `${g.Il} est tout${g.e} gris${g.e}, les lèvres sont bleues !`);
r('levres_bleues', 'respire', absente, (t) => estNon(t), () => 'Oui, elles sont toutes bleues !');
r('toux', 'respire', absente, (t) => estOui(t), () => 'Non.');
const anormale = (p) => p.respiration === 'anormale';
r('respire_normal', 'respire', anormale, (t) => estOui(t), ({ g }) => `Non, ${g.il} respire mal, ce n'est pas normal.`);
r('frequence', 'respire', anormale, (t) => /normalement/.test(sans(t)), ({ g, conscience }) => (conscience === 'aucune' ? 'C\'est irrégulier, avec des bruits.' : `Oui, ${g.il} respire vite.`));
r('phrases', 'respire', (p) => anormale(p) && p.conscience === 'normale', (t) => /^oui\.?$/.test(sans(t)), ({ g }) => `Non, ${g.il} doit reprendre son souffle tous les deux ou trois mots.`);
r('bruit', 'respire', (p) => anormale(p) && p.respireBruyant, (t) => /^non\.?$/.test(sans(t)), () => 'Oui, ça fait du bruit quand ça respire.');

// -- Saignement --
r('ou_saigne', 'saigne', (p) => p.hemorragie, (t) => sansSang(t), () => 'Je ne vois pas bien d\'où, il y a du sang partout !');
r('quantite', 'saigne', (p) => p.hemorragie, (t) => sansSang(t) || estNon(t), () => 'Oui, ça coule beaucoup !');
r('quantite', 'ou_saigne', (p) => p.saigne && !p.hemorragie, (t) => sansSang(t), () => 'Un peu, ça ne coule pas beaucoup.');
r('couleur', 'saigne', (p) => p.hemorragie && p.respiration !== 'absente', (t) => /^normale/.test(sans(t)), ({ g }) => `${g.Il} est très pâle.`);

// -- Douleur attendue (traumatisme, douleur thoracique, abdominale…) --
const douloureux = (p) => p.douleur && p.conscience !== 'aucune';
r('douleur', 'motif', (p) => douloureux(p) && p.conscience === 'normale', (t) => estNon(t), ({ g, grave }) => (grave ? `Oui, ${g.il} a très mal !` : `Oui, ${g.il} a mal.`));
r('douleur_ou', 'motif', (p) => douloureux(p) && p.lieuDouleur, (t) => /pas mal|pas d'endroit|endroit precis|n'a mal nulle part|ne sais pas/.test(sans(t)), (p) => p.lieuDouleur);
r('intensite', 'motif', (p) => douloureux(p) && p.conscience === 'normale', (t) => /pas beaucoup|^non|pas mal|^0/.test(sans(t)), ({ priorite }) => ({
  P0: 'Il dit 9 sur 10, c\'est insupportable.',
  P1: '8 sur 10, au moins.',
  P2: '6 ou 7 sur 10.',
  P3: '3 ou 4 sur 10, ça va.',
}[priorite] || '5 sur 10.'));
r('douleur_type', 'motif', (p) => douloureux(p) && p.trauma, (t) => /je ne sais pas/.test(sans(t)), ({ g }) => `Ça ${g.lui} fait très mal quand ${g.il} bouge.`);
r('se_lever', 'motif', (p) => p.trauma && p.conscience !== 'aucune' && (p.grave || p.membreInferieur), (t) => /^oui/.test(sans(t)), ({ g, grave }) => (grave
  ? `Non, surtout pas, ${g.il} a trop mal pour bouger.`
  : `Non, ${g.il} n'arrive pas à poser le pied par terre.`));
r('respiration_douleur', 'motif', (p) => douloureux(p) && p.trauma && /poitrine|cote/.test(sans(p.lieuDouleur)), (t) => estNon(t), () => 'Oui, ça fait mal quand il inspire.');
r('ventre', 'motif', (p) => douloureux(p) && /^DIG0[1-4]|^OBS/.test(p.code), (t) => estNon(t), ({ g }) => `Oui, ${g.il} a très mal au ventre.`);
r('nuque', 'motif', (p) => douloureux(p) && /^TRAU06$|^TRAU02$/.test(p.code), (t) => estNon(t), () => 'Oui, au dos.');

// -- Chute --
r('chute', 'motif', (p) => /^TRAU0[1-3]$/.test(p.code), (t) => estNon(t), ({ g }) => `Oui, ${g.il} est tombé${g.e}.`);
r('hauteur', 'motif', (p) => /^TRAU0[13]$/.test(p.code), (t) => /pas tombe/.test(sans(t)), () => 'De sa hauteur.');
r('hauteur', 'motif', (p) => p.code === 'TRAU02', (t) => /pas tombe/.test(sans(t)), () => 'De plusieurs mètres !');

// -- Âge : un enfant n'est pas « un homme » --
r('sexe', 'age', (p) => p.enfant, (t) => /^un homme\.$|^une femme\.$/.test(sans(t)), ({ g, bebe }) => {
  if (bebe) return g.il === 'elle' ? 'Une petite fille, c\'est un bébé.' : 'Un petit garçon, c\'est un bébé.';
  return g.il === 'elle' ? 'Une fille.' : 'Un garçon.';
});

REGLES.forEach((regle, i) => { regle.inconscience = i < FIN_INCONSCIENCE; });

const PAR_QUESTION = new Map();
for (const regle of REGLES) {
  if (!PAR_QUESTION.has(regle.q)) PAR_QUESTION.set(regle.q, []);
  PAR_QUESTION.get(regle.q).push(regle);
}

/**
 * Réponse cohérente avec le profil de la victime.
 * @param {string} q question
 * @param {{texte: string, couche: number}} brute réponse trouvée et sa couche
 * @param {object} p profil (voir `profil`)
 */
function corriger(q, brute, p) {
  for (const regle of PAR_QUESTION.get(q) || []) {
    if (!regle.quand(p)) continue;
    if (p.couches[regle.driver] >= brute.couche) continue;
    if (!regle.incompatible(brute.texte, p)) continue;
    // Victime décédée : pas de « il ne répond pas », mais le constat.
    if (regle.inconscience && p.decede) return `${p.g.Il} est décédé${p.g.e}…`;
    const texte = regle.derive(p);
    if (texte) return texte;
  }
  return brute.texte;
}

module.exports = {
  estFemme,
  COUCHE, profil, corriger, classerConscience, classerRespiration, estOui, estNon, neSaitPas, sansSang, sans,
};
