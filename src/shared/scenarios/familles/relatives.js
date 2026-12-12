// Urgences « relatives » : des plaintes fréquentes où la gravité se joue sur
// quelques questions (syncope, tension, jambe douloureuse, vertiges, corps
// étranger, urticaire, fièvre au retour de voyage, sevrage, accident
// domestique, personne âgée qui décline). La même plainte peut cacher une
// urgence vitale ou relever d'un simple conseil.
const { scenario, variante: v, evolution } = require('../fabrique');

module.exports = [
  scenario({
    id: 'syncope',
    titre: 'Perte de connaissance brève',
    pitch: "Ma fille est tombée dans les pommes, elle s'est réveillée mais elle est toute blanche.",
    appelant: { nom: 'Masson, Catherine Masson.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'F', age: 'Elle a 17 ans.', nom: 'Chloé Masson.' },
    reponses: {
      pc: 'Oui, quelques secondes, elle est tombée d\'un coup.',
      conscient: 'Oui, elle est réveillée, elle me parle.',
      convulsions: "Non, elle n'a pas tremblé.",
      evolution: 'Elle reprend des couleurs.',
    },
    variantes: [
      v('vagal', 'Malaise vagal', 'CARD03', 'P3', {
        bilan: "Adolescente de 17 ans, malaise vagal à la vue du sang (prise de sang de son frère), prodromes (chaleur, nausées), PC de 10 s, récupération complète. Conseils, allongée jambes surélevées.",
        r: {
          activite: "Elle accompagnait son frère à la prise de sang, elle a vu l'aiguille.",
          quoi: "Elle a vu la prise de sang de son frère, elle a dit qu'elle avait chaud, elle était toute blanche et elle est tombée.",
          douleur: 'Non.', palpitations: 'Non.', sueurs: 'Elle était en sueur juste avant, plus maintenant.',
          tete: "Non, je l'ai rattrapée.", deja_arrive: "Oui, ça lui fait ça à chaque prise de sang.",
        },
      }),
      v('effort', 'Syncope à l\'effort', 'CARD03', 'P1', {
        pitch: "Ma fille s'est effondrée en plein match de handball, d'un coup, sans prévenir !",
        bilan: "Adolescente de 17 ans, syncope en plein effort sans prodrome, palpitations avant, antécédent familial de mort subite (oncle à 35 ans). Suspicion de trouble du rythme : SMUR / transport médicalisé, ECG.",
        flash: 'Syncope à l\'effort sans prodrome, ATCD familial de mort subite. Demande avis.',
        r: {
          activite: 'Elle jouait au handball, en plein match.', debut: "D'un coup, elle courait et elle est tombée.",
          palpitations: "Elle dit que son cœur s'est emballé juste avant.", antecedents: "Rien, mais son oncle est mort subitement à 35 ans.",
          deja_arrive: 'Non, jamais.', lieu: 'Au gymnase.', douleur: 'Un peu dans la poitrine.', douleur_ou: 'À la poitrine.',
        },
      }),
      v('orthostatique', 'Personne âgée en se levant', 'CARD03', 'P2', {
        pitch: "Ma mère a fait un malaise en se levant de table, elle est tombée, elle s'est réveillée tout de suite.",
        bilan: "Femme de 84 ans sous trois antihypertenseurs, malaise orthostatique avec PC brève, chute sans traumatisme grave, constantes stables. Bilan de chute, adaptation du traitement par le médecin traitant.",
        r: {
          qualite: 'Je suis sa fille.', age: 'Elle a 84 ans.', nom_patient: 'Yvette Masson.',
          activite: "Elle se levait de table après le déjeuner.", traitement: 'Trois médicaments pour la tension, un diurétique.',
          antecedents: 'De la tension.', tete: "Elle s'est un peu cognée le front, une petite bosse.", chute: 'Oui, en se levant.',
          anticoagulants: 'Non.', se_lever: 'Oui, on l\'a aidée, elle est assise.',
        },
      }),
      v('bradycardie', 'Pouls très lent', 'CARD03', 'P1', {
        pitch: "Mon père a fait deux malaises ce matin, il est tombé, et il a le pouls très lent, 35 !",
        bilan: "Homme de 79 ans, syncopes répétées, bradycardie à 35/min (BAV complet probable). SMUR, entraînement électrosystolique possible, USIC.",
        flash: 'Syncopes répétées, FC 35. SMUR.',
        r: {
          qualite: 'Je suis sa fille.', sexe: 'Un homme.', age: 'Il a 79 ans.', nom_patient: 'Roger Masson.', conscient: 'Oui, il est réveillé, il me parle, mais il est très fatigué.', pc: 'Oui, deux fois, il est tombé d\'un coup, sans prévenir.', convulsions: "Non, il n'a pas tremblé.", evolution: 'Il est toujours tout gris.',
          frequence: "J'ai compté 35, c'est très lent.", deja_arrive: "Il en a fait un autre il y a une heure.",
          antecedents: "De la tension, et le cœur un peu fatigué.", traitement: 'Du bisoprolol et de l\'amlodipine.',
          cardiaque: 'Il a un cœur un peu fatigué, il voit le cardiologue.', couleur: 'Il est gris.',
        },
      }),
      v('grossesse', 'Malaise en début de grossesse', 'OBS02', 'P2', {
        pitch: "Ma fille a fait un malaise, elle est enceinte de deux mois, et elle a mal au ventre d'un côté.",
        bilan: "Femme de 24 ans, aménorrhée de 8 semaines, malaise avec PC brève, douleur pelvienne droite, pâleur. Suspicion de grossesse extra-utérine : urgences gynécologiques, VSAV, voire SMUR si choc.",
        r: {
          age: 'Elle a 24 ans.', enceinte: 'Oui, deux mois, elle n\'a pas encore eu d\'échographie.', terme: 'Deux mois environ.',
          ventre: "Elle a mal en bas du ventre, à droite.", douleur_ou: 'En bas du ventre, à droite.', couleur: 'Toute blanche.',
          suivi_grossesse: "Pas encore, elle avait rendez-vous la semaine prochaine.", saigne_abondamment: 'Un peu de saignement, pas beaucoup.',
        },
      }),
    ],
  }),

  scenario({
    id: 'tension',
    titre: 'Tension élevée',
    pitch: "Bonjour, j'ai pris ma tension, j'ai 19, je m'inquiète.",
    appelant: { nom: 'Rolland, Danielle Rolland.', qualite: "C'est pour moi." },
    patient: { sexe: 'F', age: "J'ai 68 ans.", nom: 'Danielle Rolland.' },
    reponses: {
      antecedents: "J'ai de la tension depuis des années.",
      traitement: "De l'amlodipine le matin.",
      cardiaque: 'Non, juste la tension.',
    },
    variantes: [
      v('isolee', 'Chiffre élevé sans symptôme', 'CARD05', 'P3', {
        bilan: "Femme de 68 ans hypertendue traitée, PA 19/10 à l'autotensiomètre, asymptomatique, oubli du traitement ce matin. Prise du traitement, recontrôle au calme, médecin traitant.",
        r: {
          quoi: "J'ai pris ma tension parce que ma voisine l'a fait, j'ai 19 sur 10. Je n'ai rien, mais ça m'a fait peur.",
          douleur: 'Non, rien du tout.', parole: 'Non, je parle normalement.', visage: 'Non.',
          traitement: "De l'amlodipine… ah, je ne l'ai pas prise ce matin, j'ai oublié.",
        },
      }),
      v('cephalees', 'Tension et mal de tête', 'CARD05', 'P2', {
        pitch: "J'ai 21 de tension et un mal de tête qui ne passe pas, je vois des petits points.",
        bilan: "Femme de 68 ans, PA 21/12, céphalées, phosphènes, pas de déficit. Poussée hypertensive avec signes fonctionnels : consultation médicale rapide / urgences.",
        r: {
          douleur: 'Oui, mal à la tête.', douleur_ou: "À la nuque et derrière la tête.", yeux: "Je vois des petits points lumineux.",
          parole: 'Non, je parle normalement.', bouge: 'Oui, je bouge tout.', vomissements: 'Un peu nauséeuse.',
          depuis: 'Depuis ce matin.',
        },
      }),
      v('avc', 'Tension et paralysie', 'NEUR01', 'P0', {
        pitch: "Ma femme a 22 de tension et elle n'arrive plus à bouger le bras, elle parle bizarrement !",
        bilan: "Femme de 68 ans, hémiparésie droite et dysarthrie d'apparition brutale il y a 40 min, PA 22/12. Alerte thrombolyse, UNV, SMUR selon délai.",
        flash: 'Déficit brutal depuis 40 min, PA 22/12. Filière AVC.',
        r: {
          nom_appelant: 'Rolland, Jean Rolland.', qualite: 'Je suis son mari.', age: 'Elle a 68 ans.',
          antecedents: 'Elle a de la tension depuis des années.', traitement: "De l'amlodipine le matin.",
          parole: 'Elle parle mal, les mots sont mâchés.', bras_leves: 'Le bras droit retombe.', sourire: 'La bouche part de travers.',
          heure_debut: "Il y a quarante minutes, à table.", vu_normal: "Elle allait bien au début du repas.",
          conscient: 'Oui, elle me regarde.',
        },
      }),
      v('basse', 'Tension basse', 'CARD05', 'P3', {
        pitch: "Bonjour, j'ai 9 de tension, je suis un peu fatiguée, c'est normal ?",
        bilan: "Femme de 68 ans sous antihypertenseur, PA 9/6 en période de chaleur, asthénie, pas de malaise. Hydratation, avis du médecin traitant pour adapter le traitement.",
        r: {
          quoi: "Avec la chaleur je me sens fatiguée, j'ai pris ma tension, j'ai 9 sur 6.", pc: 'Non.',
          mange_boit: "Je ne bois pas beaucoup, c'est vrai.", douleur: 'Non.',
        },
      }),
      v('preeclampsie', 'Femme enceinte avec tension élevée', 'OBS02', 'P1', {
        pitch: "Je suis enceinte de 8 mois, j'ai 17 de tension, mal à la tête et les pieds tout gonflés.",
        bilan: "Femme de 32 ans enceinte de 34 SA, PA 17/11, céphalées, œdèmes, barre épigastrique. Pré-éclampsie sévère suspectée : maternité de niveau adapté, transport médicalisé.",
        r: {
          nom_appelant: 'Rolland, Manon Rolland.', nom_patient: 'Manon Rolland.', age: "J'ai 32 ans.", antecedents: 'Rien.', traitement: 'Rien, juste du fer.',
          enceinte: 'Oui, de 8 mois.', terme: '34 semaines.', douleur_ou: "À la tête, et au creux de l'estomac.",
          jambes: 'Oui, les pieds et les mains très gonflés.', yeux: "Je vois des mouches devant les yeux.",
          suivi_grossesse: 'Oui, à la maternité.', contractions: 'Non.',
        },
      }),
    ],
  }),

  scenario({
    id: 'douleur-jambe',
    titre: 'Jambe douloureuse',
    pitch: "Bonjour, j'ai très mal à la jambe depuis ce matin.",
    appelant: { nom: 'Guérin, Michel Guérin.', qualite: "C'est pour moi." },
    patient: { sexe: 'H', age: "J'ai 71 ans.", nom: 'Michel Guérin.' },
    reponses: {
      douleur: 'Oui, à la jambe.',
      douleur_ou: 'À la jambe gauche.',
      chute: "Non, je ne suis pas tombé.",
    },
    variantes: [
      v('ischemie', 'Ischémie aiguë de jambe', 'DOUL02', 'P1', {
        pitch: "J'ai une douleur terrible dans la jambe gauche, d'un coup, elle est toute blanche et froide !",
        bilan: "Homme de 71 ans, artériopathe, douleur brutale du membre inférieur gauche, pâleur, froideur, pas de pouls pédieux. Ischémie aiguë : urgence vasculaire, transport rapide.",
        r: {
          debut: "D'un coup, il y a deux heures.", froid: 'Oui, la jambe gauche est glacée, l\'autre est normale.',
          couleur: 'La jambe est toute blanche, marbrée.', bouge: "J'ai du mal à bouger les orteils.",
          antecedents: "J'ai des artères bouchées, on m'a mis un stent dans la jambe il y a deux ans.", tabac: 'Oui, un paquet par jour.',
          intensite: '9 sur 10.', cardiaque: "Mon cœur bat de travers parfois, on m'a dit.",
        },
      }),
      v('phlebite', 'Mollet gonflé', 'CARD06', 'P2', {
        pitch: "J'ai le mollet gonflé et rouge depuis deux jours, ça me fait mal quand je marche.",
        bilan: "Homme de 71 ans, retour d'un long trajet en bus, mollet gauche douloureux et augmenté de volume, pas de dyspnée. Suspicion de thrombose veineuse : écho-doppler dans la journée, médecin.",
        r: {
          jambes: 'Oui, le mollet gauche est gonflé, rouge et chaud.', respire: "Oui, je respire bien.", douleur_ou: 'Au mollet gauche.',
          activite: "Je suis rentré d'un voyage en car de douze heures avant-hier.", depuis: 'Deux jours.',
          respiration_douleur: 'Non.',
        },
      }),
      v('sciatique', 'Sciatique', 'DOUL01', 'P3', {
        pitch: "J'ai une douleur qui part du bas du dos et descend dans toute la jambe, je ne peux plus m'asseoir.",
        bilan: "Homme de 71 ans, lombosciatique gauche après un effort de soulèvement, pas de déficit moteur ni de troubles urinaires. Antalgiques, médecin traitant.",
        r: {
          douleur_ou: "Du bas du dos jusqu'au pied, à l'arrière de la jambe gauche.", activite: "J'ai soulevé un sac de terreau hier.",
          urines: "Normales, pas de problème.", bouge: 'Oui, je bouge tout, mais ça fait mal.', intensite: '7 sur 10.',
        },
      }),
      v('goutte', 'Crise de goutte', 'DOUL02', 'P3', {
        pitch: "J'ai le gros orteil tout rouge, gonflé, je ne supporte même pas le drap dessus !",
        bilan: "Homme de 71 ans, arthrite du gros orteil (crise de goutte probable, antécédents), apyrétique. Antalgiques, médecin traitant.",
        r: {
          douleur_ou: 'Au gros orteil gauche.', fievre: 'Non.', deja_arrive: "Oui, j'en ai fait une il y a deux ans, c'était la goutte.",
          antecedents: 'De la goutte, et un peu de tension.', activite: "Hier on a fêté l'anniversaire de ma femme, fruits de mer et vin blanc.",
          intensite: '8 sur 10.',
        },
      }),
      v('crampe', 'Crampe nocturne', 'DOUL02', 'P3', {
        pitch: "Je me suis réveillé avec une crampe horrible dans le mollet, c'est passé mais j'ai encore mal.",
        bilan: "Homme de 71 ans, crampe nocturne du mollet résolutive, pas de signe de thrombose ni d'ischémie. Conseils, hydratation.",
        r: {
          douleur_ou: 'Au mollet droit.', jambes: 'Non, pas gonflé.', froid: 'Non, la jambe est normale.',
          evolution: "C'est passé, il reste une petite douleur.", deja_arrive: 'Oui, de temps en temps.',
        },
      }),
    ],
  }),

  scenario({
    id: 'vertiges',
    titre: 'Vertiges',
    pitch: "Bonjour, j'ai la tête qui tourne, tout tourne autour de moi.",
    appelant: { nom: 'Chevalier, Annie Chevalier.', qualite: "C'est pour moi." },
    patient: { sexe: 'F', age: "J'ai 59 ans.", nom: 'Annie Chevalier.' },
    reponses: {
      vomissements: "J'ai envie de vomir.",
      conscient: 'Oui, je vous parle.',
    },
    variantes: [
      v('positionnel', 'Vertige positionnel', 'NEUR06', 'P3', {
        bilan: "Femme de 59 ans, vertiges rotatoires brefs déclenchés par les mouvements de tête au lever, pas de signe neurologique. Vertige positionnel paroxystique bénin probable : médecin traitant / ORL.",
        r: {
          quoi: "Quand je me suis tournée dans le lit ce matin, tout s'est mis à tourner, ça dure quelques secondes et ça recommence quand je bouge la tête.",
          parole: 'Non, je parle normalement.', bouge: 'Oui, je bouge tout.', douleur: 'Non.', debut: 'Ce matin au réveil.',
          deja_arrive: "Oui, il y a deux ans, le médecin m'avait fait une manœuvre.",
        },
      }),
      v('cerebelleux', 'AVC cérébelleux', 'NEUR01', 'P0', {
        pitch: "J'ai un vertige terrible d'un coup, je n'arrive plus à tenir debout, je vois double.",
        bilan: "Femme de 59 ans, vertige brutal avec diplopie, ataxie, dysarthrie discrète, céphalée occipitale. AVC de la fosse postérieure suspecté : filière AVC, SMUR.",
        flash: 'Vertige brutal + diplopie + ataxie depuis 30 min. Filière AVC.',
        r: {
          debut: "D'un coup, il y a une demi-heure.", yeux: 'Je vois double.', parole: "Ma voix est un peu bizarre, je crois.",
          se_lever: "Je ne tiens pas debout, je tombe sur le côté.", douleur_ou: "Derrière la tête.", antecedents: "De la tension, du cholestérol.",
          heure_debut: 'Il y a une demi-heure.', tabac: 'Oui.',
        },
      }),
      v('hypotension', 'Vertige et tension basse', 'CARD04', 'P3', {
        pitch: "J'ai la tête qui tourne quand je me lève, mais assise ça va.",
        bilan: "Femme de 59 ans, sensations vertigineuses orthostatiques, gastro-entérite depuis 48 h, déshydratation modérée. Hydratation, conseils, médecin si persistance.",
        r: {
          quoi: "J'ai une gastro depuis deux jours, et quand je me lève j'ai la tête qui tourne, je vois tout blanc.",
          selles: 'Oui, la diarrhée depuis deux jours.', mange_boit: 'Je ne bois pas beaucoup, je n\'ai pas faim.',
          vomissements: 'Une fois hier.', pc: 'Non.',
        },
      }),
      v('hypoglycemie', 'Vertige chez une diabétique', 'META01', 'P2', {
        pitch: "J'ai la tête qui tourne, je transpire, je tremble, je suis diabétique…",
        bilan: "Femme de 59 ans diabétique sous sulfamide, hypoglycémie (0,48 g/L) avec sueurs et tremblements, consciente. Resucrage oral, surveillance, rappel si récidive (risque prolongé sous sulfamide).",
        clinique: evolution('resucrer', 300, {
          reponse: "Je bois un jus d'orange… et je mange un morceau de sucre…",
          mieux: { reponses: { sueurs: 'Ça passe, je transpire moins.', glycemie_mesuree: "Je viens de refaire, j'ai 1,10." } },
          pire: { annonce: "Je… je ne sais plus… où je suis…", reponses: { oriente: 'Je… je ne sais plus…', conscient: 'Je… mmh…' } },
        }),
        r: {
          diabete: 'Oui, sous comprimés.', traitement: 'Du Diamicron et de la metformine.', sueurs: 'Oui, je suis trempée.',
          glycemie_mesuree: "J'ai 0,48.", mange_boit: "J'ai sauté le déjeuner.",
        },
      }),
      v('angoisse', 'Vertige anxieux', 'PSY04', 'P3', {
        pitch: "J'ai la tête qui tourne, j'ai des fourmis dans les mains, j'ai l'impression que je vais m'évanouir…",
        bilan: "Femme de 59 ans, crise d'angoisse avec hyperventilation, paresthésies des mains, après une dispute familiale. Calme, respiration lente, amélioration pendant l'appel.",
        r: {
          quoi: "Je me suis disputée avec mon fils, et depuis j'ai la tête qui tourne, je respire vite, j'ai des fourmis dans les doigts.",
          respire: "Je respire vite, j'ai l'impression de manquer d'air.", douleur: "Un peu serré dans la poitrine.", douleur_ou: 'Dans la poitrine, ça serre un peu.',
          deja_arrive: "Oui, j'ai déjà fait des crises d'angoisse.", palpitations: 'Oui, mon cœur bat vite.',
        },
      }),
    ],
  }),

  scenario({
    id: 'corps-etranger',
    titre: 'Corps étranger',
    pitch: "Mon fils s'est mis quelque chose dans le nez, je n'arrive pas à l'enlever.",
    appelant: { nom: 'Lemoine, Julie Lemoine.', qualite: 'Je suis sa maman.' },
    patient: { sexe: 'H', age: 'Il a 3 ans.', nom: 'Sacha Lemoine.' },
    reponses: {
      respire: 'Oui, il respire bien.',
      conscient: 'Oui, il joue.',
      aupres: 'Oui, il est à côté de moi.',
    },
    variantes: [
      v('nez', 'Perle dans le nez', 'PED04', 'P3', {
        bilan: "Enfant de 3 ans, perle dans la narine droite, respire bien, pas de saignement. Consultation (médecin / urgences pédiatriques non vitales) pour extraction. Ne pas essayer avec une pince.",
        r: { quoi: "Il s'est mis une perle de son collier dans le nez, je la vois au fond, je n'arrive pas à l'enlever.", saigne_abondamment: 'Non.' },
      }),
      v('pile', 'Pile bouton avalée', 'TOX03', 'P1', {
        pitch: "Mon fils a avalé une pile plate, une pile de télécommande !",
        bilan: "Enfant de 3 ans, ingestion d'une pile bouton lithium il y a 20 min, asymptomatique. Urgence : radiographie et extraction endoscopique rapide si œsophagienne (lésions en 2 h). Transport rapide, avis centre antipoison.",
        r: {
          quoi: "Il jouait avec la télécommande, la pile ronde a disparu, il m'a dit qu'il l'a mangée !",
          produit: 'Une pile ronde plate, comme une pièce.', heure_prise: 'Il y a vingt minutes.', vomissements: 'Non.',
          respire: 'Oui, normalement.', douleur: "Il ne se plaint pas.",
        },
      }),
      v('arete', 'Arête de poisson dans la gorge', 'RESP05', 'P3', {
        pitch: "J'ai une arête de poisson coincée dans la gorge, ça pique quand j'avale.",
        bilan: "Femme de 45 ans, arête de poisson ressentie dans l'oropharynx, respire et parle normalement, déglutit avec gêne. Consultation ORL / urgences si persistance.",
        r: {
          nom_appelant: 'Lemoine, Julie Lemoine.', qualite: "C'est pour moi.", sexe: 'Une femme.', age: "J'ai 45 ans.",
          nom_patient: 'Julie Lemoine.', quoi: "J'ai mangé du poisson, j'ai senti une arête se coincer, ça pique quand j'avale.",
          respire: 'Oui, je respire bien.', phrases: 'Oui, je parle normalement.', conscient: 'Oui, ça va.',
          aupres: "C'est moi.", vomit_sang: 'Non.',
        },
      }),
      v('oreille', 'Insecte dans l\'oreille', 'DOUL06', 'P3', {
        pitch: "Mon fils a un insecte dans l'oreille, il l'entend bouger, il hurle !",
        bilan: "Enfant de 7 ans, insecte vivant dans le conduit auditif, douleur, pas de saignement. Conseils (quelques gouttes d'huile tiède si tympan sain), consultation.",
        r: {
          age: 'Il a 7 ans.', quoi: "Il jouait dans le jardin, une bestiole est rentrée dans son oreille, il dit qu'il l'entend gratter.",
          douleur_ou: "À l'oreille droite.", conscient: 'Oui, il pleure.',
        },
      }),
      v('aimants', 'Plusieurs aimants avalés', 'TOX03', 'P2', {
        pitch: "Mon fils a avalé des petites billes aimantées, au moins trois !",
        bilan: "Enfant de 3 ans, ingestion de plusieurs aimants (billes magnétiques), risque de perforation digestive. Radiographie et avis chirurgical pédiatrique rapides.",
        r: {
          quoi: "Il a joué avec le jeu de billes aimantées de son grand frère, il en manque trois, il dit qu'il les a avalées.",
          produit: 'Des petites billes aimantées.', quantite_prise: 'Trois, peut-être plus.', heure_prise: 'Il y a une heure.',
          ventre: "Il dit qu'il a un peu mal au ventre.", vomissements: 'Non.',
        },
      }),
    ],
  }),

  scenario({
    id: 'urticaire',
    titre: 'Boutons, urticaire',
    pitch: "Bonjour, j'ai des plaques rouges partout qui grattent.",
    appelant: { nom: 'Gauthier, Sophie Gauthier.', qualite: "C'est pour moi." },
    patient: { sexe: 'F', age: "J'ai 33 ans.", nom: 'Sophie Gauthier.' },
    reponses: {
      respire: 'Oui, je respire bien.',
      couleur: 'Des plaques rouges en relief, comme des piqûres d\'ortie.',
      stylo_adrenaline: "Non, je n'ai pas de stylo, je n'ai jamais fait d'allergie grave.",
    },
    variantes: [
      v('simple', 'Urticaire simple', 'META04', 'P3', {
        bilan: "Femme de 33 ans, urticaire aiguë généralisée sans atteinte muqueuse ni respiratoire ni digestive. Antihistaminique, médecin traitant, rappel si gonflement du visage ou gêne respiratoire.",
        r: {
          quoi: "Depuis ce matin j'ai des plaques rouges qui apparaissent et disparaissent, ça gratte énormément.",
          visage: 'Non, le visage va bien.', phrases: 'Oui.', vomissements: 'Non.', allergies: 'Pas que je sache.',
        },
      }),
      v('medicament', 'Réaction à un antibiotique', 'META04', 'P2', {
        pitch: "J'ai commencé un antibiotique hier et j'ai des boutons partout, les lèvres qui picotent.",
        bilan: "Femme de 33 ans, urticaire après amoxicilline avec picotements labiaux, sans dyspnée. Arrêt de l'antibiotique, antihistaminique, consultation, surveillance rapprochée (risque d'évolution).",
        r: {
          traitement: "De l'amoxicilline depuis hier, pour une angine.", visage: "Mes lèvres picotent, un tout petit peu gonflées.",
          allergies: 'Je ne savais pas, je ne crois pas.', respire: "Oui, pour l'instant ça va.",
        },
      }),
      v('anaphylaxie', 'Urticaire avec malaise', 'META05', 'P0', {
        pitch: "J'ai des plaques partout, la gorge qui serre et j'ai la tête qui tourne…",
        bilan: "Femme de 33 ans, anaphylaxie (urticaire, oppression laryngée, malaise) 20 min après un repas avec des noix de cajou. SMUR, adrénaline IM.",
        flash: 'Anaphylaxie grade 2-3. SMUR.',
        r: {
          activite: "J'ai mangé une salade avec des noix de cajou.", respire: 'Ça serre dans la gorge…', phrases: 'Je… parle… avec du mal…',
          visage: 'Mes lèvres gonflent.', couleur: 'Rouge partout.', conscient: 'Oui… mais la tête tourne…',
          allergies: "Je ne sais pas, j'avais eu des boutons une fois avec des noix.",
        },
      }),
      v('enfant', 'Enfant couvert de boutons', 'PED04', 'P3', {
        pitch: "Ma fille est couverte de boutons depuis ce matin, elle se gratte partout.",
        bilan: "Enfant de 5 ans, éruption vésiculeuse fébrile à 38,2 (varicelle probable), bon état général. Conseils, médecin traitant, pas d'ibuprofène.",
        r: {
          qualite: 'Je suis sa maman.', sexe: 'Une petite fille.', age: 'Elle a 5 ans.', nom_patient: 'Lola Gauthier.',
          respire: 'Oui, elle respire bien.',
          quoi: "Elle a des petits boutons avec de l'eau dedans, partout, même dans les cheveux, et un peu de fièvre.",
          temperature: '38,2.', fievre: 'Un peu, 38,2.', taches: "Ce sont des boutons avec de l'eau, ils ne restent pas rouges quand j'appuie.",
          conscient: 'Oui, elle joue.', tonus: 'Oui, elle est en forme.', aupres: 'Oui, elle est à côté de moi.',
        },
      }),
      v('chenilles', 'Chenilles processionnaires', 'META04', 'P3', {
        pitch: "J'ai touché des chenilles dans le jardin, j'ai les bras couverts de plaques qui brûlent.",
        bilan: "Femme de 33 ans, dermite urticante après contact avec des chenilles processionnaires, pas d'atteinte oculaire ni respiratoire. Douche, change de vêtements, antihistaminique.",
        r: {
          activite: "Je jardinais sous les pins.", douleur_ou: 'Aux avant-bras et au cou.', yeux: 'Non, rien dans les yeux.',
          visage: 'Non.',
        },
      }),
    ],
  }),

  scenario({
    id: 'fievre-voyage',
    titre: 'Fièvre au retour de voyage',
    pitch: "Bonjour, mon mari a beaucoup de fièvre, on rentre d'Afrique.",
    appelant: { nom: 'Diallo, Aïssatou Diallo.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 44 ans.', nom: 'Moussa Diallo.' },
    reponses: {
      fievre: 'Oui, beaucoup, avec des frissons.',
      voyage: 'On est rentrés du Mali il y a dix jours.',
      temperature: '39,8.',
    },
    variantes: [
      v('palu-grave', 'Paludisme grave', 'META03', 'P0', {
        bilan: "Homme de 44 ans, retour du Mali (J10) sans chimioprophylaxie, fièvre 40, confusion, ictère. Paludisme grave suspecté : SMUR, réanimation.",
        flash: 'Fièvre au retour du Mali, confusion. Paludisme grave suspecté. SMUR.',
        r: {
          oriente: "Non, il dit des choses bizarres, il ne me reconnaît pas bien.", conscient: 'Il répond, mais il est confus.',
          couleur: 'Il a les yeux un peu jaunes.', traitement: "Il n'a pas pris de traitement contre le palu, il est né là-bas, il pensait ne pas en avoir besoin.",
          temperature: '40.',
        },
      }),
      v('palu-simple', 'Accès palustre simple', 'META03', 'P2', {
        pitch: "Bonjour, j'ai de la fièvre et des frissons, je rentre du Cameroun, j'ai peur d'avoir le palu.",
        bilan: "Homme de 44 ans, fièvre 39,5 au retour du Cameroun (J12), bon état général, pas de signe de gravité. Urgences pour frottis/goutte épaisse dans les heures qui viennent.",
        r: {
          nom_appelant: 'Diallo, Moussa Diallo.', qualite: "C'est pour moi.", age: "J'ai 44 ans.", conscient: 'Oui, ça va, je suis fatigué.',
          voyage: 'Je rentre du Cameroun, il y a douze jours.', temperature: '39,5.', oriente: 'Oui.',
          traitement: "J'ai pris la Malarone, mais j'ai arrêté au retour.",
        },
      }),
      v('dengue', 'Fièvre et éruption (dengue)', 'META03', 'P2', {
        pitch: "Mon mari a de la fièvre, des courbatures, et des petites taches rouges partout, on rentre des Antilles.",
        bilan: "Homme de 44 ans, fièvre, myalgies et éruption au retour des Antilles, saignement des gencives. Dengue suspectée : consultation aux urgences (bilan plaquettaire), pas d'AINS.",
        r: {
          voyage: 'De la Guadeloupe, il y a cinq jours.', taches: 'Des petites taches rouges sur le ventre et les bras.',
          douleur: 'Il a mal partout, aux muscles, derrière les yeux.', ou_saigne: 'Un peu aux gencives quand il se brosse les dents.',
          saigne_abondamment: 'Non, juste un peu aux gencives.',
        },
      }),
      v('grippe', 'Simple grippe', 'META03', 'P3', {
        pitch: "Bonjour, mon mari a de la fièvre et il tousse, on rentre de Lisbonne.",
        bilan: "Homme de 44 ans, syndrome grippal au retour du Portugal, bon état général. Conseils, médecin traitant.",
        r: {
          voyage: 'De Lisbonne, la semaine dernière.', toux: 'Oui, il tousse.', temperature: '38,9.',
          douleur: 'Il a mal partout, des courbatures.', conscient: 'Oui, il est au lit, il me parle.',
          entourage: "Nos enfants ont eu la même chose la semaine dernière.",
        },
      }),
      v('purpura', 'Fièvre et taches qui ne s\'effacent pas', 'META03', 'P0', {
        pitch: "Mon fils a de la fièvre et des taches violettes qui apparaissent sur les jambes !",
        bilan: "Adolescent de 16 ans, fièvre 40, purpura extensif des membres inférieurs, altération de l'état général. Purpura fulminans : antibiotique immédiat, SMUR.",
        flash: 'Purpura fébrile extensif. SMUR, antibiothérapie immédiate.',
        r: {
          qualite: 'Je suis sa mère.', age: 'Il a 16 ans.', nom_patient: 'Ibrahim Diallo.', voyage: 'Non, on n\'a pas voyagé, lui.',
          taches: "Des taches violettes qui ne partent pas quand j'appuie, il y en a de plus en plus.", temperature: '40.',
          conscient: 'Il est très fatigué, il répond lentement.', froid: 'Ses mains et ses pieds sont froids.',
        },
      }),
    ],
  }),

  scenario({
    id: 'sevrage',
    titre: 'Alcool : sevrage, dépendance',
    pitch: "Bonjour, mon mari a arrêté de boire d'un coup, et il ne va pas bien du tout.",
    appelant: { nom: 'Lefèvre, Nathalie Lefèvre.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 52 ans.', nom: 'Didier Lefèvre.' },
    reponses: {
      alcool: "Il buvait beaucoup, deux litres de vin par jour, et il a tout arrêté avant-hier.",
      antecedents: "L'alcool, depuis des années.",
    },
    variantes: [
      v('delirium', 'Delirium tremens', 'TOX04', 'P1', {
        bilan: "Homme de 52 ans, sevrage alcoolique brutal depuis 48 h, agitation, hallucinations, tremblements, sueurs, fièvre. Delirium tremens : SMUR, réanimation.",
        flash: 'Delirium tremens. SMUR.',
        r: {
          quoi: "Il tremble de partout, il transpire, il voit des bêtes sur les murs, il crie, il ne me reconnaît plus !",
          oriente: "Non, il ne sait pas où il est.", sueurs: 'Il est trempé.', conscient: "Il est réveillé, mais il délire.",
          temperature: '38,5.', danger: "Il est agité, il tape dans les murs.",
        },
      }),
      v('convulsion', 'Convulsion de sevrage', 'NEUR02', 'P1', {
        pitch: "Mon mari a fait une crise, il a convulsé, il a arrêté de boire hier !",
        bilan: "Homme de 52 ans, crise convulsive généralisée de sevrage alcoolique (36 h), phase post-critique, respire. VSAV, SMUR selon évolution, urgences.",
        r: {
          convulsions: 'Oui, il a tremblé de partout, une minute, il a bavé.', conscient: "Il est dans le coaltar, il grogne.",
          respire: 'Oui, il ronfle.', depuis: 'Il y a cinq minutes.', deja_arrive: 'Non, c\'est la première fois.',
        },
      }),
      v('tremblements', 'Tremblements du matin', 'TOX04', 'P3', {
        pitch: "Bonjour, mon mari veut arrêter de boire, mais ce matin il tremble et il a des sueurs.",
        bilan: "Homme de 52 ans, syndrome de sevrage léger (tremblements, sueurs), conscient, orienté, demande de sevrage. Conseils : ne pas arrêter brutalement seul, médecin traitant ou addictologie rapidement.",
        r: {
          quoi: "Il a décidé d'arrêter hier soir, ce matin il tremble des mains, il transpire, il est angoissé.",
          oriente: 'Oui, il est bien là.', sueurs: 'Un peu.', conscient: 'Oui, il me parle, il veut de l\'aide.',
        },
      }),
      v('cure', 'Demande de cure', 'DIV01', 'P3', {
        pitch: "Bonjour, je voudrais savoir comment faire pour faire une cure de désintoxication.",
        bilan: "Homme de 52 ans demandant un sevrage alcoolique programmé. Orienté vers médecin traitant / CSAPA / service d'addictologie.",
        r: {
          nom_appelant: 'Lefèvre, Didier Lefèvre.', qualite: "C'est pour moi.", age: "J'ai 52 ans.",
          quoi: "Je bois trop depuis des années, je veux arrêter, mais je ne sais pas à qui m'adresser.",
          alcool: "Une bouteille de vin par jour, plus l'apéro.", conscient: 'Oui, je vais bien.', idees_noires: 'Non.',
        },
      }),
      v('ivresse-chute', 'Ivre, tombé dans l\'escalier', 'TRAU04', 'P2', {
        pitch: "Mon mari a trop bu, il est tombé dans l'escalier, il saigne de la tête.",
        bilan: "Homme de 52 ans, alcoolisation aiguë, chute dans l'escalier, plaie du cuir chevelu, vigilance altérée difficile à attribuer. Scanner cérébral, VSAV, urgences.",
        r: {
          alcool: "Il a bu tout l'après-midi.", chute: "Oui, dans l'escalier, plusieurs marches.", tete: 'Oui, il saigne de la tête.',
          ou_saigne: 'Au crâne, derrière.', saigne_abondamment: 'Ça saigne bien, comme toujours à la tête.',
          conscient: "Il répond, mais il est saoul, il marmonne.", pc: "Je ne sais pas, je n'ai pas vu.",
        },
      }),
    ],
  }),

  scenario({
    id: 'accident-domestique',
    titre: 'Accident domestique',
    pitch: "Bonjour, je suis tombée chez moi, j'ai mal.",
    appelant: { nom: 'Bonnet, Françoise Bonnet.', qualite: "C'est pour moi." },
    patient: { sexe: 'F', age: "J'ai 64 ans.", nom: 'Françoise Bonnet.' },
    reponses: {
      conscient: 'Oui, je vous parle.',
      pc: "Non, je ne me suis pas évanouie.",
    },
    variantes: [
      v('chaise', 'Chute d\'une chaise', 'TRAU05', 'P3', {
        pitch: "Je suis montée sur une chaise pour changer une ampoule et je suis tombée, j'ai mal au poignet.",
        bilan: "Femme de 64 ans, chute d'une chaise, traumatisme du poignet avec déformation modérée, pas de traumatisme crânien. Immobilisation, urgences par ses propres moyens ou VSAV selon accompagnement.",
        r: {
          chute: "Oui, d'une chaise.", hauteur: "D'une chaise, un mètre à peu près.", tete: "Non, je suis tombée sur la main.",
          douleur_ou: 'Au poignet droit.', deformation: "Le poignet est un peu tordu, gonflé.", anticoagulants: 'Non.',
        },
      }),
      v('baignoire', 'Chute dans la baignoire', 'TRAU03', 'P2', {
        pitch: "J'ai glissé dans la baignoire, je n'arrive pas à me relever, j'ai mal à la hanche.",
        bilan: "Femme de 64 ans, chute dans la baignoire, impossibilité de se relever, douleur de hanche, raccourcissement du membre. Fracture du col du fémur suspectée. VSAV.",
        r: {
          chute: 'Oui, dans la baignoire.', se_lever: "Non, je n'arrive pas à me relever.", douleur_ou: 'À la hanche gauche.',
          deformation: 'Ma jambe gauche est tournée vers l\'extérieur.', ouvrir: "La porte est fermée à clé, ma voisine a un double.",
          entourage: "Je suis seule, ma voisine a les clés.",
        },
      }),
      v('fer', 'Brûlure par fer à repasser', 'CIRC02', 'P3', {
        pitch: "Je me suis brûlée avec le fer à repasser, sur l'avant-bras.",
        bilan: "Femme de 64 ans, brûlure du 2e degré superficiel de l'avant-bras (5 cm), refroidie. Pansement, médecin traitant / pharmacien.",
        r: {
          douleur_ou: "À l'avant-bras gauche.", quoi: "Le fer a glissé, il m'a brûlé l'avant-bras, il y a une cloque.",
          chute: 'Non.', ou_saigne: 'Non, ça ne saigne pas.',
        },
      }),
      v('verre', 'Coupure avec un verre cassé', 'TRAU07', 'P3', {
        pitch: "J'ai cassé un verre en faisant la vaisselle, je me suis coupé le doigt, ça saigne.",
        bilan: "Femme de 64 ans, plaie du doigt par verre, saignement contrôlé par compression, mobilité normale. Pansement, suture éventuelle chez le médecin.",
        r: {
          ou_saigne: "À l'index gauche.", saigne_abondamment: "Ça saigne, mais quand j'appuie ça s'arrête.", chute: 'Non.',
          bouge: 'Oui, je bouge le doigt.', quantite: 'Pas beaucoup.',
        },
      }),
      v('escabeau', 'Chute d\'escabeau, tête', 'TRAU04', 'P1', {
        pitch: "Ma femme est tombée de l'escabeau, elle s'est cogné la tête, elle vomit et elle est bizarre.",
        bilan: "Femme de 64 ans sous anticoagulant, chute d'escabeau avec traumatisme crânien, vomissements, somnolence. Hématome intracrânien suspecté : SMUR selon vigilance, scanner en urgence.",
        flash: 'TC sous anticoagulant, vomissements, somnolence. Demande avis.',
        r: {
          nom_appelant: 'Bonnet, Gérard Bonnet.', qualite: 'Je suis son mari.', aupres: 'Oui, je suis avec elle.', age: 'Elle a 64 ans.',
          chute: "Oui, de l'escabeau, en faisant les rideaux.", tete: 'Oui, elle s\'est cogné la tête sur le carrelage.',
          vomissements: 'Oui, deux fois.', conscient: 'Elle est somnolente, elle répond lentement.', oriente: "Elle répète les mêmes questions.",
          anticoagulants: 'Oui, du Xarelto.', traitement: 'Du Xarelto pour une phlébite.',
          antecedents: "Une phlébite l'année dernière.",
        },
      }),
    ],
  }),

  scenario({
    id: 'personne-agee-decline',
    titre: 'Personne âgée qui décline',
    pitch: "Bonjour, ma mère ne va pas bien depuis quelques jours, elle ne mange plus.",
    appelant: { nom: 'Picard, Dominique Picard.', qualite: 'Je suis sa fille.' },
    patient: { sexe: 'F', age: 'Elle a 91 ans.', nom: 'Germaine Picard.' },
    reponses: {
      mange_boit: "Elle ne mange presque plus, elle boit un peu.",
      antecedents: "De la tension, une insuffisance cardiaque.",
      traitement: 'Du Lasilix et du ramipril.',
      cardiaque: 'Oui, une insuffisance cardiaque.',
    },
    variantes: [
      v('deshydratation', 'Déshydratation', 'META06', 'P2', {
        bilan: "Femme de 91 ans, anorexie et adipsie depuis 5 jours, somnolence, langue sèche, sous diurétique. Déshydratation probable : médecin à domicile / urgences.",
        r: {
          quoi: "Depuis cinq jours elle ne mange plus, elle boit à peine, elle dort tout le temps.",
          conscient: "Elle dort beaucoup, mais elle se réveille quand je lui parle.", urines: "Elle urine très peu.", fievre: 'Non.',
          depuis: 'Cinq jours.', evolution: "C'est de pire en pire.",
        },
      }),
      v('infection', 'Infection chez la personne âgée', 'META03', 'P2', {
        pitch: "Ma mère est toute bizarre depuis hier, elle ne me reconnaît plus bien, et elle est chaude.",
        bilan: "Femme de 91 ans, confusion aiguë fébrile (38,9), toux, polypnée modérée. Pneumopathie suspectée. Évaluation médicale, VSAV, urgences.",
        r: {
          oriente: "Elle ne sait plus où elle est, ça ne lui arrive jamais.", temperature: '38,9.', fievre: 'Oui, 38,9.',
          toux: 'Elle tousse un peu, gras.', respire: 'Elle respire un peu vite.',
        },
      }),
      v('fin-de-vie', 'Fin de vie à domicile', 'DIV01', 'P3', {
        pitch: "Bonjour, ma mère est en soins palliatifs à la maison, elle respire bizarrement, je crois qu'elle s'en va.",
        bilan: "Femme de 91 ans en soins palliatifs à domicile (HAD), respiration agonique, décision de non-réanimation connue. Accompagnement de la famille, appel de l'HAD / médecin, pas de moyen de réanimation.",
        r: {
          quoi: "Elle est suivie par l'hospitalisation à domicile, elle ne se réveille plus depuis ce matin, sa respiration fait des pauses.",
          conscient: 'Non, elle ne se réveille plus depuis ce matin.', respire: 'Oui, mais avec des pauses, et ça fait du bruit.',
          antecedents: 'Un cancer, elle est en soins palliatifs.', traitement: 'Des patchs de morphine, l\'HAD passe tous les jours.',
          entourage: 'Mes frères sont là.',
        },
      }),
      v('chute-repetee', 'Chutes à répétition', 'TRAU03', 'P3', {
        pitch: "Bonjour, ma mère est encore tombée, c'est la troisième fois cette semaine, elle n'a rien mais je ne sais plus quoi faire.",
        bilan: "Femme de 91 ans, chutes répétées sans traumatisme, relevée, marche avec déambulateur. Évaluation médicale à domicile, bilan de chute, aides à domicile.",
        r: {
          chute: 'Oui, encore, de sa hauteur.', se_lever: "Oui, on l'a relevée, elle marche avec son déambulateur.",
          tete: 'Non.', douleur: "Non, elle dit qu'elle n'a mal nulle part.", deja_arrive: 'Trois fois cette semaine.',
          conscient: 'Oui, elle me parle normalement.',
        },
      }),
      v('oap', 'Essoufflement et jambes gonflées', 'RESP02', 'P1', {
        pitch: "Ma mère est très essoufflée, elle ne peut pas rester couchée, et elle a les jambes très gonflées.",
        bilan: "Femme de 91 ans insuffisante cardiaque, orthopnée, crépitants, œdèmes des membres inférieurs, SpO2 86 %. OAP : position demi-assise, SMUR / VSAV selon gravité.",
        clinique: evolution('demi_assis', 180, {
          reponse: "Je la redresse avec des coussins, les jambes pendantes…",
          mieux: { grave: true, reponses: { respire: 'Elle respire un peu mieux assise.' } },
          pire: { annonce: "Elle étouffe, elle crache de la mousse rose !", reponses: { respire: "Elle étouffe, ça gargouille !", levres_bleues: 'Oui, bleues.' } },
        }),
        r: {
          respire: "Très mal, elle est essoufflée, ça fait du bruit.", position: "Elle ne supporte pas d'être couchée.",
          bruit: 'Oui, ça gargouille un peu.', jambes: 'Oui, très gonflées.', phrases: 'Elle parle par petits bouts.',
          levres_bleues: 'Un peu violettes.',
        },
      }),
    ],
  }),
];
