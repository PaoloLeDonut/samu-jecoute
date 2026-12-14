// Appels de professionnels et appels particuliers : téléassistance,
// sapeurs-pompiers en conférence, forces de l'ordre, monde agricole, et
// appels sans objet (erreur, poche, canular).
const { scenario, variante: v, evolution } = require('../fabrique');

module.exports = [
  scenario({
    id: 'teleassistance',
    titre: 'Appel d\'un centre de téléassistance',
    pitch: 'Bonjour, ici le centre de téléassistance, une de nos abonnées a déclenché son bracelet.',
    appelant: { nom: 'Kévin, opérateur de téléassistance.', qualite: 'Je suis opérateur au centre de téléassistance.', aupres: false },
    patient: { sexe: 'F', age: 'Elle a 84 ans d\'après la fiche.', nom: 'Madame Germaine Rouquette.', naissance: 'Le 2 février 1942.', medecin: 'Le docteur Combes, d\'après la fiche.' },
    lieu: { type: 'domicile', acces: 'Une boîte à clé à droite de la porte, code 1945.' },
    reponses: {
      aupres: 'Non, je suis au centre d\'appel, je l\'ai en interphonie dans son salon.',
      entourage: 'Elle vit seule.',
      antecedents: 'Insuffisance cardiaque, arthrose, d\'après la fiche.',
      traitement: 'Furosémide, apixaban, d\'après la fiche.',
      anticoagulants: 'Oui, apixaban.',
      ouvrir: 'Il y a une boîte à clé, et sa fille peut venir dans une demi-heure.',
      rappel: 'Vous pouvez me rappeler au centre, ou appeler directement chez elle.',
      autres_secours: 'Non, nous appelons le 15 directement.',
    },
    variantes: [
      v('chute', 'Chute, ne peut pas se relever', 'TRAU03', 'P3', {
        bilan: 'Femme de 84 ans, chute de sa hauteur dans le salon, pas de perte de connaissance, pas de douleur, temps au sol 40 min. Relevée, marche normalement. Laissée sur place, fille prévenue.',
        r: { quoi: 'Elle dit qu\'elle est tombée dans le salon et qu\'elle n\'arrive pas à se relever. Elle n\'a pas mal.', chute: 'Oui, de sa hauteur.', douleur: 'Elle dit qu\'elle n\'a mal nulle part.', se_lever: 'Non, elle n\'y arrive pas seule.', depuis: 'Elle est au sol depuis quarante minutes environ.' },
      }),
      v('chute-col', 'Chute avec douleur de hanche', 'TRAU05', 'P2', {
        bilan: 'Femme de 84 ans, chute, douleur de hanche gauche, raccourcissement et rotation externe, EVA 7. Suspicion de fracture du col du fémur. Transport urgences.',
        r: { quoi: 'Elle est tombée, elle crie qu\'elle a mal à la hanche.', douleur_ou: 'À la hanche gauche.', se_lever: 'Non, elle ne peut pas bouger la jambe.' },
      }),
      v('pas-de-reponse', 'Bracelet déclenché, ne répond plus', 'CIRC12', 'P1', {
        pitch: 'Bonjour, téléassistance : le bracelet d\'une abonnée s\'est déclenché, et elle ne répond plus à l\'interphone.',
        bilan: 'Femme de 84 ans retrouvée au sol, inconsciente, Glasgow 8, hémiplégie droite, ronflement. Suspicion d\'AVC hémorragique sous anticoagulant. Demande SMUR.',
        flash: 'Femme de 84 ans, Glasgow 8, déficit droit, sous anticoagulant. SMUR.',
        r: { quoi: 'Le bracelet s\'est déclenché, j\'entends du bruit mais elle ne répond pas.', conscient: 'Je ne sais pas, elle ne répond pas à l\'interphone.', respire: 'J\'entends comme un ronflement.' },
      }),
      v('douleur-thoracique', 'Douleur thoracique', 'CARD01', 'P1', {
        bilan: 'Femme de 84 ans, douleur thoracique constrictive depuis 30 min, sueurs, TA 160/95. ECG : sus-décalage antérieur. Demande SMUR.',
        flash: 'Douleur thoracique, ECG ST+. SMUR.',
        r: { quoi: 'Elle dit qu\'elle a une douleur qui serre dans la poitrine.', douleur: 'Oui, elle dit que ça serre fort.', sueurs: 'Elle dit qu\'elle transpire.' },
      }),
      v('fausse-alerte', 'Déclenchement accidentel', 'DIV07', 'P3', {
        bilan: 'Déclenchement accidentel du bracelet, abonnée jointe, va bien. Pas d\'intervention.',
        r: { quoi: 'Le bracelet s\'est déclenché… attendez, elle me dit qu\'elle a appuyé sans faire exprès.', douleur: 'Non, elle dit que tout va bien.' },
      }),
    ],
  }),

  scenario({
    id: 'appel-pompiers',
    titre: 'Bilan des sapeurs-pompiers en conférence',
    pitch: 'CTA-CODIS en conférence, je vous passe le chef d\'agrès du VSAV pour un bilan.',
    appelant: { nom: 'Sergent Martinez, chef d\'agrès.', qualite: 'Chef d\'agrès du VSAV, on est sur place.' },
    patient: { sexe: 'H', age: 'Il a 55 ans.', nom: 'Monsieur Didier Bousquet.' },
    lieu: { type: 'domicile', acces: 'Le VSAV est garé devant.' },
    soignant: true,
    ligne: 'CODIS',
    surPlace: 'VSAV',
    deja: ['SP'],
    reponses: {
      aupres: 'Oui, je suis à côté de la victime.',
      entourage: 'Oui, mon équipage et la famille.',
      danger: 'Non, la zone est sécurisée.',
      autres_secours: 'Le CODIS vous a mis en conférence, c\'est nous qui sommes sur place.',
      ouvrir: 'On est déjà à l\'intérieur.',
      dae: 'Oui, on a le DSA.',
    },
    variantes: [
      v('malaise-hypo', 'Malaise hypoglycémique resucré', 'META01', 'P3', {
        bilan: 'Homme de 55 ans diabétique insulinotraité, hypoglycémie à 0,45 g/L, resucré per os par le VSAV, glycémie de contrôle 1,20 g/L, Glasgow 15. Laissé sur place avec sa femme.',
        r: { quoi: 'Malaise chez un diabétique, glycémie à 0,45, on l\'a resucré, il va mieux.', conscient: 'Oui, Glasgow 15 maintenant.', glycemie_mesuree: '1,20 au contrôle.', antecedents: 'Il est diabétique, sous insuline.', diabete: 'Oui, insulinotraité.' },
      }),
      v('douleur-thoracique', 'Douleur thoracique', 'CARD01', 'P1', {
        bilan: 'Homme de 55 ans, douleur thoracique rétrosternale constrictive depuis 1 h, sueurs, TA 150/90, FC 95, SpO2 96 %. Demande SMUR.',
        flash: 'Douleur thoracique typique, sueurs. Demande SMUR.',
        r: { quoi: 'Douleur thoracique depuis une heure, ça serre, il transpire. On demande un SMUR.', douleur: 'Oui, rétrosternale, 7 sur 10.', sueurs: 'Oui, il est trempé.', irradiation: 'Dans le bras gauche.' },
      }),
      v('trauma-cheville', 'Traumatisme de cheville', 'TRAU05', 'P2', {
        bilan: 'Homme de 55 ans, chute dans l\'escalier, traumatisme fermé de cheville droite avec déformation, pouls pédieux présent, EVA 7. Immobilisé. Demande d\'orientation.',
        r: { quoi: 'Chute dans l\'escalier, déformation de la cheville droite, on l\'a immobilisée. On vous demande une orientation.', douleur_ou: 'À la cheville droite.' },
      }),
      v('refus', 'Refus de transport', 'DIV08', 'P3', {
        bilan: 'Homme de 55 ans, malaise vagal résolu, constantes normales, refuse le transport. Décharge à signer, conseils.',
        r: { quoi: 'Malaise vagal, tout est normal maintenant, mais il refuse qu\'on l\'emmène. On voudrait que le médecin lui parle.' },
      }),
      v('ivresse-plaie', 'Ivresse avec plaie du cuir chevelu', 'TOX04', 'P2', {
        bilan: 'Homme de 55 ans alcoolisé, chute, plaie du cuir chevelu de 4 cm, Glasgow 14, pas de perte de connaissance connue. Demande d\'orientation pour suture et surveillance.',
        r: { quoi: 'Un monsieur alcoolisé qui est tombé, plaie du cuir chevelu, il est agité. Où est-ce qu\'on l\'emmène ?', ou_saigne: 'Le cuir chevelu, c\'est pansé.', alcool: 'Oui, très alcoolisé.' },
      }),
    ],
  }),

  scenario({
    id: 'appel-police',
    titre: 'Appel des forces de l\'ordre',
    pitch: 'Bonjour, ici la police, nous avons besoin d\'un avis médical pour une personne interpellée.',
    appelant: { nom: 'Brigadier Lefèvre.', qualite: 'Je suis policier, on est en intervention.' },
    patient: { sexe: 'H', age: 'Il a 30 ans environ.', inconnu: true },
    lieu: { type: 'rue', acces: 'Le véhicule de police est garé devant.' },
    soignant: true,
    ligne: 'POLICE',
    deja: ['FDO'],
    reponses: { danger: 'Non, on maîtrise la situation.', autres_secours: 'Non, on vous appelle d\'abord.', entourage: 'Mes collègues sont là.' },
    variantes: [
      v('gav-malaise', 'Malaise en garde à vue', 'CARD04', 'P2', {
        pitch: 'Bonjour, commissariat central, un gardé à vue a fait un malaise en cellule.',
        bilan: 'Homme de 30 ans en garde à vue, malaise sans perte de connaissance, anxiété, constantes normales, glycémie normale. Avis : examen par le médecin de garde, maintien compatible.',
        r: { quoi: 'Il a fait un malaise dans la cellule, il dit qu\'il ne se sent pas bien.', lieu: 'Au commissariat, en cellule.' },
      }),
      v('ipm', 'Ivresse publique manifeste', 'TOX04', 'P3', {
        bilan: 'Homme de 30 ans en état d\'ivresse, Glasgow 14, sans lésion, glycémie normale. Certificat de non-admission pour la cellule de dégrisement après examen.',
        r: { quoi: 'Une ivresse publique, il faut un certificat de non-hospitalisation pour le mettre en cellule de dégrisement.', alcool: 'Oui, il sent fort l\'alcool.', conscient: 'Oui, il nous insulte.' },
      }),
      v('taser', 'Interpellation avec pistolet à impulsion', 'TRAU07', 'P2', {
        bilan: 'Homme de 30 ans, interpellation avec utilisation d\'un pistolet à impulsion électrique, deux impacts thoraciques, ECG normal, pas de douleur thoracique. Examen aux urgences.',
        r: { quoi: 'On a dû utiliser le taser pour l\'interpeller, il a deux impacts dans le torse.', douleur: 'Il dit qu\'il a un peu mal là où ça a piqué.', douleur_ou: 'Au thorax, là où le taser l\'a touché.' },
      }),
      v('agite', 'Personne très agitée', 'PSY03', 'P1', {
        bilan: 'Homme de 30 ans, agitation extrême, hyperthermie 39,5 °C, sueurs, FC 140, suspicion de prise de cocaïne. Contention, sédation par le SMUR, transport urgences.',
        flash: 'Agitation extrême, hyperthermie, suspicion de cocaïne. SMUR.',
        r: { quoi: 'Il est complètement agité, il hurle, il a fallu être à quatre pour le maîtriser. Il est brûlant.', conscient: 'Oui, mais il délire complètement.', sueurs: 'Il est trempé.' },
      }),
      v('constat-deces', 'Découverte de corps', 'ACR05', 'P2', {
        pitch: 'Bonjour, gendarmerie, nous avons découvert une personne décédée, il nous faut un médecin pour le constat.',
        bilan: 'Homme de 30 ans retrouvé décédé, rigidité et lividités installées, circonstances indéterminées. Obstacle médico-légal, gendarmerie sur place.',
        r: { quoi: 'Un randonneur a trouvé un corps au bord du chemin, il est mort depuis un moment.', conscient: 'Il est décédé.', respire: 'Non, il est décédé depuis plusieurs heures.', lieu: 'Au bord d\'un chemin.' },
      }),
    ],
  }),

  scenario({
    id: 'agricole',
    titre: 'Accident agricole',
    pitch: 'Venez vite, il y a eu un accident dans les vignes !',
    appelant: { nom: 'Albert Cabrol.', qualite: 'Je suis son voisin de parcelle.' },
    patient: { sexe: 'H', age: 'Il a 58 ans.', nom: 'Jean-Pierre Sabatier.' },
    lieu: { type: 'nature', acces: 'Par le chemin de terre, après la cave coopérative.' },
    reponses: { activite: 'Il travaillait dans ses vignes.', danger: 'Non, le moteur est coupé.' },
    variantes: [
      v('tracteur', 'Tracteur renversé', 'CIRC08', 'P0', {
        bilan: 'Homme de 58 ans, écrasement thoracique sous un tracteur enjambeur renversé, dégagé par les pompiers, détresse respiratoire, SpO2 84 %, TA 85/50. SMUR, hélicoptère.',
        flash: 'Écrasement sous tracteur, détresse respiratoire et choc. SMUR.',
        r: { quoi: 'Son tracteur s\'est renversé dans le talus, il est coincé dessous !', conscient: 'Il gémit, il ne répond pas vraiment.', respire: 'Il respire mal, il fait du bruit.', se_lever: 'Il est coincé sous le tracteur.' },
      }),
      v('phyto', 'Intoxication par produit phytosanitaire', 'TOX07', 'P1', {
        bilan: 'Homme de 58 ans, exposition à un produit phytosanitaire sans protection, nausées, céphalées, myosis, sueurs, FC 50. Décontamination, centre antipoison, transport médicalisé.',
        r: { quoi: 'Il traitait la vigne sans masque, maintenant il vomit et il a mal à la tête.', vomissements: 'Oui, plusieurs fois.', sueurs: 'Il transpire énormément.', odeur: 'Ça sent fort le produit sur ses vêtements.' },
      }),
      v('vendanges', 'Chute de la remorque aux vendanges', 'TRAU02', 'P1', {
        bilan: 'Homme de 58 ans, chute de 2 m d\'une remorque à vendanges, réception sur le dos, douleur lombaire, pas de déficit, Glasgow 15. Immobilisation, transport urgences.',
        r: { quoi: 'Il est tombé de la remorque, pendant les vendanges.', chute: 'Oui, de la remorque, deux mètres.', hauteur: 'Deux mètres.', nuque: 'Oui, il a mal au bas du dos.' },
      }),
      v('secateur', 'Plaie par sécateur électrique', 'TRAU07', 'P3', {
        bilan: 'Homme de 58 ans, plaie de la pulpe de l\'index gauche par sécateur électrique, saignement contrôlé, mobilité conservée. Maison médicale pour suture.',
        r: { quoi: 'Il s\'est coupé le doigt avec le sécateur électrique.', ou_saigne: 'Au bout de l\'index.', quantite: 'Ça saigne un peu, on a mis un torchon.' },
      }),
      v('coup-chaleur', 'Coup de chaleur aux vendanges', 'CIRC06', 'P1', {
        bilan: 'Homme de 58 ans, coup de chaleur pendant les vendanges, température 40,5 °C, confusion, peau sèche. Refroidissement, transport urgences.',
        clinique: evolution('refroidir', 240, {
          reponse: 'On le met à l\'ombre, on l\'arrose avec la bouteille d\'eau…',
          mieux: { reponses: { conscient: 'Oui, ça va un peu mieux, il nous répond.', evolution: 'Il reprend ses esprits.' } },
          pire: { annonce: 'Il ne nous répond plus du tout, il tremble de partout !', reponses: { conscient: 'Non, il ne répond plus !', convulsions: 'Oui, il tremble de partout !' }, flash: 'Coup de chaleur avec convulsions. SMUR.' },
        }),
        r: { quoi: 'Il travaillait en plein soleil depuis ce matin, il est tout bizarre, il dit n\'importe quoi.', conscient: 'Oui, mais il est bizarre, il dit n\'importe quoi.', froid: 'Non, il est brûlant.' },
      }),
    ],
  }),

  scenario({
    id: 'appel-errone',
    titre: 'Appel sans objet',
    pitch: 'Allô ?',
    appelant: { nom: 'Je… euh…', qualite: 'Euh…' },
    patient: { sexe: 'H', age: 'Il n\'y a pas de malade.', nom: 'Il n\'y a personne de malade.' },
    reponseParDefaut: 'Euh… je ne sais pas…',
    reponses: {
      conscient: 'Il n\'y a personne de malade.',
      respire: 'Personne n\'est malade, je vous dis.',
      quoi: 'Il ne s\'est rien passé.',
      sexe: 'Il n\'y a pas de malade.',
      douleur: 'Non, personne n\'a mal.',
    },
    variantes: [
      v('erreur', 'Erreur de numéro', 'DIV07', 'P3', {
        pitch: 'Bonjour, c\'est bien la pharmacie ? Je voulais savoir si mon ordonnance est prête.',
        bilan: 'Erreur de numéro : cherchait la pharmacie. Appel clos.',
        r: { quoi: 'Je voulais la pharmacie… j\'ai dû me tromper de numéro.', qualite: 'Je voulais la pharmacie.' },
      }),
      v('poche', 'Appel de poche', 'DIV07', 'P3', {
        pitch: '… (bruits de frottement, de la musique au loin) …',
        bilan: 'Appel de poche, aucun interlocuteur. Contre-appel : la personne s\'excuse.',
        contreAppel: 'Allô ? Ah pardon, mon téléphone a dû appeler tout seul dans ma poche, désolé !',
        r: { quoi: '… (bruits de frottement) …', conscient: '… (de la musique au loin) …', respire: '… (bruits de pas) …', nom_appelant: '… (personne ne répond) …' },
      }),
      v('enfant-joue', 'Enfant qui joue avec le téléphone', 'DIV07', 'P3', {
        pitch: 'Allô ? C\'est les pompiers ? Hihi !',
        bilan: 'Enfant jouant avec le téléphone, parent joint, aucune urgence.',
        contreAppel: 'Allô ? Oh mon Dieu, c\'est mon fils qui a pris le téléphone, je suis vraiment désolée !',
        r: { quoi: 'Hihi ! C\'est moi Lucas ! J\'ai cinq ans !', qualite: 'Je suis Lucas !', nom_appelant: 'Lucas !' },
      }),
      v('canular', 'Canular', 'DIV07', 'P3', {
        pitch: 'Ouais allô, y a mon pote il est mort de rire, venez vite ! (rires)',
        bilan: 'Appel malveillant (canular), rires en fond. Appel clos, numéro noté.',
        r: { quoi: 'Mon pote il est trop mort de rire ! (rires)', conscient: 'Ouais il est conscient, il rigole ! (rires)', respire: 'Il respire, il rigole trop ! (rires)' },
      }),
      v('cherche-fils', 'Personne âgée isolée qui veut parler', 'DIV05', 'P3', {
        pitch: 'Allô ? C\'est toi Bernard ? Ah non… Excusez-moi, je voulais parler à quelqu\'un.',
        bilan: 'Femme âgée isolée, appel pour parler, pas de plainte somatique. Conseils, signalement au CCAS à proposer.',
        r: { quoi: 'Je suis toute seule, mon fils ne m\'appelle plus… je voulais juste parler à quelqu\'un.', qualite: 'C\'est pour moi.', sexe: 'Je suis une femme.', conscient: 'Oui, je vais bien, je suis juste seule.', douleur: 'Non, je n\'ai mal nulle part.', age: 'J\'ai 88 ans.' },
      }),
    ],
  }),
];
