// Appels de nuit : sorties de discothèque, personnes âgées seules et
// angoissées, crises psychiatriques à la maison. Tirés surtout la nuit.
const { scenario, variante: v } = require('../fabrique');

module.exports = [
  scenario({
    id: 'sortie-boite',
    titre: 'Sortie de discothèque',
    pitch: 'Allô ? On est devant la boîte, mon pote va pas bien du tout !',
    appelant: { nom: 'Yanis Ferrand.', qualite: 'C\'est mon pote, on était en soirée ensemble.' },
    patient: { sexe: 'H', age: 'Il a 22 ans.', nom: 'Hugo Martel.' },
    lieu: { type: 'rue', acces: 'Devant l\'entrée de la discothèque, il y a les videurs.' },
    moment: 'nuit',
    reponses: {
      activite: 'On sortait de boîte.', alcool: 'Oui, on a bu pas mal.', entourage: 'Oui, il y a plein de monde, les videurs aussi.',
      antecedents: 'Rien, il est en bonne santé.', traitement: 'Rien.',
    },
    variantes: [
      v('coma-ethylique', 'Coma éthylique', 'TOX05', 'P1', {
        bilan: 'Homme de 22 ans, alcoolisation massive, Glasgow 8, vomissements, hypothermie 35,2 °C, glycémie 0,9 g/L. PLS, demande SMUR.',
        flash: 'Homme de 22 ans, Glasgow 8, alcoolisation massive, vomissements. Demande SMUR.',
        r: {
          quoi: 'Il a trop bu, il s\'est écroulé sur le trottoir, il répond plus du tout, il a vomi.',
          conscient: 'Non, il répond pas, même quand on le secoue.', respire: 'Oui, il ronfle fort.', vomissements: 'Oui, il a vomi partout.',
          parole: 'Non, il dit rien.', yeux: 'Non, il les ouvre pas.',
        },
      }),
      v('rixe-plaie', 'Rixe, plaie du cuir chevelu', 'VIOL01', 'P2', {
        prevenir: ['FDO'],
        bilan: 'Homme de 22 ans, coup de bouteille sur la tête lors d\'une rixe, plaie du cuir chevelu 5 cm, Glasgow 15, pas de perte de connaissance. Alcoolisé. Transport urgences pour suture, police sur place.',
        r: {
          quoi: 'Il s\'est battu, un mec lui a cassé une bouteille sur la tête, ça saigne beaucoup !',
          saigne_abondamment: 'Ça saigne pas mal de la tête, mais on appuie.', ou_saigne: 'De la tête, en haut.',
          douleur: 'Oui, il a mal à la tête.', douleur_ou: 'À la tête.', pc: 'Non, il est resté debout.', tete: 'Oui, il a pris la bouteille sur la tête.',
          danger: 'Les mecs sont partis, mais ça peut revenir.',
        },
      }),
      v('ghb', 'Malaise après soumission chimique suspectée', 'TOX06', 'P1', {
        pitch: 'Allô ? Mon amie, elle est toute molle, elle tient plus debout, on pense qu\'on a mis un truc dans son verre !',
        bilan: 'Femme de 22 ans, somnolence brutale après un verre, Glasgow 10, bradypnée 10/min, myosis. Suspicion de GHB. Demande SMUR, prélèvements toxicologiques.',
        flash: 'Femme de 22 ans, Glasgow 10, bradypnée, suspicion GHB. Demande SMUR.',
        r: {
          quoi: 'Elle a bu un verre et d\'un coup elle s\'est effondrée, elle répond à peine.', sexe: 'Une femme.',
          nom_patient: 'Léa Fournier.', qualite: 'C\'est mon amie.', conscient: 'Elle répond à peine, elle ouvre les yeux quand on crie.',
          respire: 'Elle respire tout doucement, lentement.', alcool: 'Un seul verre, pas plus.',
        },
      }),
      v('ivre-va-bien', 'Ivresse simple, ami qui s\'inquiète', 'TOX05', 'P3', {
        bilan: 'Homme de 22 ans, ivresse simple, Glasgow 15, debout, cohérent, accompagné. Laissé sur place avec ses amis, conseils.',
        r: {
          quoi: 'Il a beaucoup bu, il est un peu malade, il a vomi une fois, je sais pas si c\'est grave.',
          conscient: 'Oui, il parle, il rigole même.', respire: 'Oui, normalement.', vomissements: 'Oui, une fois.',
          se_lever: 'Oui, il tient debout, on le soutient.', douleur: 'Non.',
        },
      }),
      v('machoire', 'Coup de poing au visage', 'VIOL01', 'P2', {
        prevenir: ['FDO'],
        bilan: 'Homme de 22 ans, coup de poing au visage, douleur et déformation de la mâchoire, malocclusion, Glasgow 15. Transport urgences, avis maxillo-facial. Police prévenue.',
        r: {
          quoi: 'Un mec lui a mis un coup de poing, il a la mâchoire toute de travers, il arrive plus à fermer la bouche.',
          douleur: 'Oui, très mal à la mâchoire.', douleur_ou: 'À la mâchoire.', deformation: 'Oui, la mâchoire est de travers.',
          saigne_abondamment: 'Un peu de la bouche, pas beaucoup.', ou_saigne: 'De la bouche.', pc: 'Non.',
        },
      }),
    ],
  }),

  scenario({
    id: 'seule-la-nuit',
    titre: 'Personne âgée seule la nuit',
    pitch: 'Allô… excusez-moi de vous déranger à cette heure-ci… je suis toute seule et je ne me sens pas bien…',
    appelant: { nom: 'Madame Simone Arnaud.', qualite: 'C\'est moi, je suis toute seule.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 86 ans.', nom: 'Simone Arnaud.', naissance: 'Le 3 mars 1940.', medecin: 'Le docteur Pujol.' },
    lieu: { type: 'appartement', etage: 'Au troisième, il y a l\'ascenseur. Le code c\'est 1940.' },
    moment: 'nuit',
    reponses: {
      entourage: 'Non, je vis seule depuis que mon mari est mort.', aupres: 'C\'est moi qui vous appelle.',
      antecedents: 'J\'ai de la tension, et le cœur un peu fatigué.', traitement: 'Des médicaments pour la tension, et pour dormir.',
      ouvrir: 'Oui, je peux ouvrir, doucement.', activite: 'J\'étais couchée, je n\'arrivais pas à dormir.',
    },
    variantes: [
      v('angoisse', 'Angoisse et solitude', 'PSY04', 'P3', {
        bilan: 'Femme de 86 ans, angoisse nocturne, isolement, constantes normales, pas de plainte somatique. Rassurée. Laissée sur place, signalement au médecin traitant.',
        r: {
          quoi: 'J\'ai peur, je n\'arrive pas à dormir, j\'ai le cœur qui bat… je suis toute seule, vous comprenez…',
          douleur: 'Non, pas vraiment mal… j\'ai surtout peur.', palpitations: 'Un peu, quand j\'ai peur.', evolution: 'Ça va un peu mieux de vous parler.',
        },
      }),
      v('douleur-thoracique', 'Douleur thoracique nocturne', 'CARD01', 'P1', {
        bilan: 'Femme de 86 ans, douleur thoracique constrictive depuis 1 h, irradiant dans la mâchoire, sueurs, TA 170/95. ECG : sus-décalage inférieur. Demande SMUR.',
        flash: 'Femme de 86 ans, douleur thoracique typique, sueurs. Demande SMUR.',
        r: {
          quoi: 'J\'ai une douleur dans la poitrine, ça serre, ça m\'a réveillée…', douleur: 'Oui, ça serre fort dans la poitrine.',
          douleur_ou: 'Dans la poitrine, ça monte dans la mâchoire.', sueurs: 'Oui, je transpire.', irradiation: 'Dans la mâchoire.',
          intensite: 'Très fort, je n\'ai jamais eu aussi mal.', depuis: 'Depuis une heure à peu près.',
        },
      }),
      v('chute', 'Chute la nuit, au sol', 'TRAU03', 'P2', {
        pitch: 'Allô… je suis tombée en allant aux toilettes… je n\'arrive pas à me relever… j\'ai pu attraper le téléphone…',
        bilan: 'Femme de 86 ans, chute nocturne, au sol depuis 2 h, douleur de hanche droite, raccourcissement et rotation externe. Suspicion de fracture du col. Transport urgences.',
        r: {
          quoi: 'Je suis tombée dans le couloir, j\'ai mal à la hanche, je ne peux pas me relever.', chute: 'Oui, je suis tombée de ma hauteur.',
          douleur: 'Oui, à la hanche.', douleur_ou: 'À la hanche droite.', se_lever: 'Non, je n\'y arrive pas, j\'ai trop mal.',
          depuis: 'Ça fait deux heures que je suis par terre.', ouvrir: 'Non, je ne peux pas me lever. Ma voisine a une clé, Madame Roux, au deuxième.',
        },
      }),
      v('confusion-fievre', 'Confusion fébrile', 'NEUR04', 'P2', {
        pitch: 'Allô ? Qui est à l\'appareil ? … Je ne sais plus… il fait chaud… où est Henri ?',
        bilan: 'Femme de 86 ans, confusion fébrile à 39,2 °C, brûlures mictionnelles, déshydratation. Suspicion de pyélonéphrite. Transport urgences.',
        r: {
          quoi: 'Je ne sais pas… j\'ai chaud… je cherche mon mari…', oriente: 'Je… je ne sais plus quel jour on est…',
          conscient: 'Oui… je vous entends…', parole: 'Je parle… mais je ne sais plus…', depuis: 'Je ne sais pas… depuis hier ?',
          qualite: 'C\'est moi… Simone.',
        },
      }),
      v('somnifere', 'Question sur un somnifère', 'DIV01', 'P3', {
        bilan: 'Femme de 86 ans, a pris un comprimé de zopiclone en plus par erreur, consciente, aucun signe. Conseils : surveillance, ne pas se lever seule.',
        r: {
          quoi: 'J\'ai pris mon somnifère deux fois, je crois… je me suis trompée… est-ce que c\'est grave ?',
          traitement: 'Zopiclone, un comprimé le soir… j\'en ai pris deux.', douleur: 'Non, je n\'ai mal nulle part.',
          conscient: 'Oui, ça va, je suis un peu endormie.',
        },
      }),
    ],
  }),

  scenario({
    id: 'crise-psy-nuit',
    titre: 'Crise psychiatrique à domicile',
    pitch: 'Allô ? C\'est pour mon fils, il est en pleine crise, on ne sait plus quoi faire !',
    appelant: { nom: 'Martine Delmas.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'H', age: 'Il a 27 ans.', nom: 'Julien Delmas.', medecin: 'Il est suivi au CMP.' },
    lieu: { type: 'domicile' },
    moment: 'nuit',
    reponses: {
      antecedents: 'Il est schizophrène, il est suivi au CMP.', traitement: 'Il a un traitement, mais je crois qu\'il ne le prend plus.',
      entourage: 'Oui, mon mari est là aussi.', alcool: 'Je ne crois pas.', douleur: 'Non, il ne se plaint pas d\'avoir mal.',
    },
    variantes: [
      v('delire', 'Décompensation délirante', 'PSY03', 'P2', {
        bilan: 'Homme de 27 ans, schizophrène en rupture de traitement, délire de persécution, non agressif, accepte les soins. Transport aux urgences psychiatriques.',
        r: {
          ssc_accepte: 'Oui, je crois qu\'il veut bien. Il a peur, il veut qu\'on l\'aide.', ssc_danger: 'Non, il a peur, il n\'est pas méchant.',
          ssc_tiers: 'Mon mari et moi, oui, s\'il le faut. Mais il veut bien venir.', ssc_mesure: 'Oui, une fois, il y a deux ans.',
          ssc_suivi: 'Le CMP, le docteur Roche.', ssc_voie_publique: 'Non, il est à la maison.',
          quoi: 'Il dit qu\'on veut l\'empoisonner, qu\'il y a des caméras partout, il a débranché tous les appareils.',
          conscient: 'Oui, il parle, mais il dit n\'importe quoi.', danger: 'Non, il n\'est pas violent, il a peur.',
        },
      }),
      v('menace-couteau', 'Menace avec un couteau', 'PSY03', 'P1', {
        prevenir: ['FDO'],
        bilan: 'Homme de 27 ans, agitation délirante avec menace au couteau, maîtrisé par la police. Sédation par le SMUR, transport aux urgences psychiatriques sous contrainte.',
        flash: 'Agitation délirante avec arme blanche, police sur place. Demande SMUR pour sédation.',
        r: {
          ssc_accepte: 'Il ne veut rien entendre !', ssc_danger: 'Oui ! Pour nous ! Il a un couteau !',
          ssc_tiers: 'Oui, je signerai, je suis sa mère ! Mais venez vite !', ssc_mesure: 'Oui, une fois, il y a deux ans.',
          ssc_securite: 'On est enfermés dans la chambre, on ne bouge pas.',
          quoi: 'Il a pris un couteau dans la cuisine, il crie qu\'il va tuer tout le monde ! On s\'est enfermés dans la chambre !',
          danger: 'Oui ! Il a un couteau, il tape dans la porte !', conscient: 'Oui, il hurle.', aupres: 'Non, on est enfermés dans la chambre.',
        },
      }),
      v('idees-suicidaires', 'Idées suicidaires', 'PSY01', 'P1', {
        bilan: 'Homme de 27 ans, idées suicidaires avec scénario précis, pas de passage à l\'acte, accepte l\'hospitalisation. Transport aux urgences psychiatriques.',
        r: {
          ssc_accepte: 'Il dit qu\'il veut bien aller à l\'hôpital, mais j\'ai peur qu\'il change d\'avis.', ssc_danger: 'Pour lui, oui.',
          ssc_tiers: 'Oui, moi, je suis sa mère.', ssc_mesure: 'Une fois, il y a deux ans.', ssc_suivi: 'Le CMP, le docteur Roche.',
          quoi: 'Il dit qu\'il veut mourir, qu\'il a tout préparé, il a écrit une lettre…', conscient: 'Oui, il est calme, trop calme.',
          danger: 'Il a parlé de se jeter du pont.', evolution: 'Il ne veut plus parler.',
        },
      }),
      v('angoisse', 'Crise d\'angoisse', 'PSY04', 'P3', {
        bilan: 'Homme de 27 ans, attaque de panique, hyperventilation, paresthésies, constantes normales. Calmé, laissé sur place, consultation CMP demain.',
        r: {
          quoi: 'Il fait une crise d\'angoisse, il respire très vite, il dit qu\'il va mourir, il a des fourmis dans les mains.',
          respire: 'Il respire très vite, il souffle fort.', conscient: 'Oui, il me parle.', douleur: 'Il dit qu\'il a mal à la poitrine, mais c\'est l\'angoisse je crois.',
          douleur_ou: 'À la poitrine, il dit.', palpitations: 'Oui, il dit que son cœur bat vite.',
        },
      }),
      v('sevrage', 'Sevrage alcoolique, tremblements', 'TOX05', 'P1', {
        pitch: 'Allô ? Mon fils a arrêté de boire d\'un coup, il tremble de partout et il voit des bêtes sur les murs !',
        bilan: 'Homme de 27 ans, sevrage alcoolique brutal depuis 48 h, tremblements, hallucinations, sueurs, FC 130, T 38,5 °C. Pré-délirium tremens. Transport médicalisé.',
        flash: 'Pré-délirium tremens, FC 130, hallucinations. Demande SMUR.',
        r: {
          quoi: 'Il a arrêté de boire il y a deux jours, il tremble, il transpire, il voit des araignées partout.', alcool: 'Il buvait beaucoup, il a arrêté avant-hier.',
          sueurs: 'Oui, il est trempé.', conscient: 'Oui, mais il voit des choses.', antecedents: 'Il buvait beaucoup, c\'est tout.',
        },
      }),
    ],
  }),
];
