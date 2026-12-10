// Appels du domicile : malaises, chutes de personnes âgées, douleurs.
const { scenario, variante: v, evolution } = require('../fabrique');

module.exports = [
  scenario({
    id: 'malaise-domicile',
    titre: 'Malaise au domicile',
    pitch: 'Mon mari vient de faire un malaise !',
    appelant: { nom: 'Durand, Catherine Durand.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 67 ans.', nom: 'Gérard Durand.', naissance: 'Le 3 mars 1959.', medecin: 'Le docteur Fabre.' },
    lieu: { type: 'domicile' },
    reponses: { quoi: 'Il s\'est levé de table et il est tombé d\'un coup, il était tout blanc.', antecedents: 'De la tension, c\'est tout.', traitement: 'Un médicament pour la tension, je ne sais plus le nom.' },
    variantes: [
      v('vagal', 'Malaise vagal', 'CARD03', 'P2', {
        bilan: 'Homme de 67 ans, malaise post-prandial avec brève perte de connaissance, prodromes (sueurs, nausées). Conscient, orienté, Glasgow 15, TA 110/70, FC 58, SpO2 98 %, glycémie 1,20 g/L, ECG sans anomalie. Avis régulation.',
        r: { conscient: 'Oui, il se réveille, il me parle.', pc: 'Oui, quelques secondes.', sueurs: 'Oui, il transpire un peu.', evolution: 'Ça va mieux, il reprend des couleurs.', position: 'Je l\'ai allongé, les jambes en l\'air.' },
      }),
      v('trouble-rythme', 'Bradycardie, bloc auriculo-ventriculaire', 'CARD03', 'P1', {
        bilan: 'Homme de 67 ans, syncopes à répétition, FC 32 bpm, ECG : BAV complet. TA 90/50, Glasgow 15 entre les épisodes. Demande SMUR.',
        flash: 'Homme de 67 ans, syncopes répétées, bradycardie à 32. Demande SMUR.',
        r: { pc: 'Oui, et il l\'avait déjà fait ce matin !', deja_arrive: 'Oui, deux fois depuis hier.', palpitations: 'Il dit que son cœur bat tout doucement.', couleur: 'Il est tout gris.', evolution: 'Il est retombé dans les pommes, là, encore !' },
      }),
      v('hypoglycemie', 'Hypoglycémie', 'META01', 'P1', {
        bilan: 'Homme de 67 ans diabétique sous insuline, hypoglycémie à 0,40 g/L, confus, sueurs. Resucré par le conjoint, glycémie de contrôle 1,05 g/L, Glasgow 15. Reste à domicile avec consignes.',
        clinique: evolution('resucrer', 200, {
          reponse: 'Je lui ai donné un verre de jus d\'orange… il le boit… il me reconnaît !',
          mieux: { grave: false, reponses: { conscient: 'Oui, il va beaucoup mieux.', parole: 'Oui, il parle normalement.', evolution: 'Il va mieux depuis le jus d\'orange.' } },
          pire: { annonce: 'Il ne me répond plus du tout, il est trempé !', reponses: { conscient: 'Non, il ne répond plus !', parole: 'Il ne dit plus rien.' }, bilan: 'Homme de 67 ans diabétique, coma hypoglycémique, Glasgow 8, glycémie 0,25 g/L. Demande SMUR.', flash: 'Coma hypoglycémique, Glasgow 8. Demande SMUR.' },
        }),
        r: { conscient: 'Il a les yeux ouverts mais il est bizarre.', parole: 'Il dit n\'importe quoi.', sueurs: 'Oui, il est trempé.', diabete: 'Oui, il fait de l\'insuline.', traitement: 'De l\'insuline, matin et soir.', pc: 'Non, il s\'est assis par terre.' },
      }),
      v('avc', 'Accident vasculaire cérébral', 'NEUR01', 'P1', {
        bilan: 'Homme de 67 ans, hémiplégie gauche et dysarthrie brutales à 12 h 15, heure de début certaine. Glasgow 14, TA 190/105, glycémie 1,15 g/L. Alerte filière AVC, demande UNV.',
        flash: 'Suspicion d\'AVC de moins d\'une heure. Alerte filière AVC.',
        r: { conscient: 'Oui, mais il parle bizarrement.', parole: 'Il bafouille, on ne comprend rien.', bouge: 'Son bras gauche tombe, il ne le lève plus.', visage: 'Oui ! Sa bouche est tordue.', pc: 'Non.', quoi: 'Il était à table et d\'un coup il a lâché sa fourchette.' },
      }),
      v('deshydratation', 'Hypotension orthostatique', 'CARD04', 'P2', {
        bilan: 'Homme de 67 ans, malaise au lever, gastro-entérite depuis 3 jours, hypotension orthostatique, TA couché 115/70, debout 85/50. Conscient, Glasgow 15. Muqueuses sèches. Demande transport pour bilan.',
        r: { quoi: 'Il s\'est levé du canapé et ses jambes ont lâché.', pc: 'Non, il a senti que ça tournait.', depuis: 'Il a la diarrhée depuis trois jours.', activite: 'Il se levait du canapé.', conscient: 'Oui, il me parle.' },
      }),
    ],
  }),

  scenario({
    id: 'chute-personne-agee',
    titre: 'Chute de personne âgée',
    pitch: 'Ma mère est tombée chez elle, elle n\'arrive pas à se relever.',
    appelant: { nom: 'Lopez, Nathalie Lopez.', qualite: 'Je suis sa fille.' },
    patient: { sexe: 'F', age: 'Elle a 86 ans.', nom: 'Josette Lopez.', naissance: 'Le 12 août 1940.', medecin: 'Le docteur Martinez.' },
    lieu: { type: 'domicile', acces: 'La clé est sous le pot de fleurs.' },
    reponses: { chute: 'Oui, elle est tombée dans le couloir.', hauteur: 'De sa hauteur.', position: 'Elle est par terre, sur le côté.', antecedents: 'Elle a de l\'arthrose, de la tension.', traitement: 'Plein de médicaments, je ne sais pas tout.', se_lever: 'Non, elle n\'y arrive pas.' },
    variantes: [
      v('relevage', 'Chute sans lésion, relevage', 'TRAU03', 'P3', {
        bilan: 'Femme de 86 ans, chute mécanique de sa hauteur, pas de perte de connaissance, pas de lésion, temps au sol 20 min. Relevée, marche sans difficulté. Glasgow 15, constantes normales. Laissée sur place avec sa fille.',
        r: { douleur: 'Non, elle dit que ça va, elle ne peut juste pas se relever.', tete: 'Non.', depuis: 'Vingt minutes à peu près.' },
      }),
      v('col-femur', 'Fracture du col du fémur', 'TRAU05', 'P2', {
        bilan: 'Femme de 86 ans, chute mécanique, impotence totale membre inférieur droit, raccourcissement et rotation externe, EVA 7. Pas de perte de connaissance. Glasgow 15, constantes stables. Demande d\'orientation orthopédie.',
        r: { douleur: 'Oui, elle a très mal à la hanche droite.', douleur_ou: 'La hanche, à droite.', deformation: 'Sa jambe droite est tournée vers l\'extérieur, et plus courte.', intensite: 'Elle crie dès qu\'on la touche.' },
      }),
      v('tc-anticoag', 'Traumatisme crânien sous anticoagulant', 'TRAU04', 'P1', {
        bilan: 'Femme de 86 ans sous anticoagulant (apixaban), chute avec traumatisme crânien, hématome frontal, vomissement, somnolente, Glasgow 13. Demande scanner en urgence, avis SMUR.',
        flash: 'Femme de 86 ans sous anticoagulant, TC avec somnolence. Avis régulateur.',
        r: { tete: 'Oui, elle a une grosse bosse sur le front.', anticoagulants: 'Oui, de l\'Eliquis, pour le cœur.', evolution: 'Elle a vomi et elle s\'endort.', oriente: 'Elle me demande trois fois la même chose.' },
      }),
      v('nuit-au-sol', 'Chute prolongée au sol', 'TRAU03', 'P2', {
        bilan: 'Femme de 86 ans retrouvée au sol, chute probablement la veille au soir (12 h au sol). Déshydratée, hypothermie à 35,2 °C, urines foncées, escarre débutante du flanc. Glasgow 14. Demande transport aux urgences.',
        r: { depuis: 'Je ne sais pas, je l\'ai trouvée ce matin en arrivant, elle était encore en chemise de nuit.', froid: 'Oui, elle est gelée.', oriente: 'Elle est un peu perdue.', quoi: 'Je l\'ai trouvée par terre en arrivant ce matin.' },
      }),
      v('malaise-chute', 'Malaise avec chute', 'CARD03', 'P2', {
        bilan: 'Femme de 86 ans, malaise avec perte de connaissance brève puis chute, plaie du cuir chevelu suturable. ECG : fibrillation atriale rapide à 140. TA 105/60, Glasgow 15. Demande orientation.',
        r: { pc: 'Oui, elle dit qu\'elle ne se souvient pas être tombée.', palpitations: 'Elle dit que son cœur bat vite.', tete: 'Oui, elle saigne un peu à l\'arrière de la tête.', ou_saigne: 'À l\'arrière de la tête.', quantite: 'Un peu, ça a taché le carrelage.' },
      }),
    ],
  }),

  scenario({
    id: 'voisin-ne-repond-pas',
    titre: 'Voisin qui ne répond pas',
    pitch: 'Mon voisin ne répond plus, ses volets sont fermés depuis deux jours.',
    appelant: { nom: 'Garcia, Antoine Garcia.', qualite: 'Je suis son voisin.', aupres: false },
    patient: { sexe: 'H', age: 'Il doit avoir 80 ans.', nom: 'Monsieur Roux.', inconnu: true },
    lieu: { type: 'appartement', etage: 'Au troisième, porte de gauche.' },
    reponses: { conscient: 'Je ne sais pas, je ne peux pas rentrer !', respire: 'Je ne sais pas, je ne le vois pas.', quoi: 'Il ne répond pas quand je frappe, et son courrier s\'entasse.', depuis: 'Je ne l\'ai pas vu depuis deux jours.', ouvrir: 'Non, je n\'ai pas la clé, c\'est fermé.', entourage: 'Il vit seul.', danger: 'Je ne sais pas.' },
    variantes: [
      v('au-sol', 'Retrouvé au sol, conscient', 'TRAU03', 'P2', {
        bilan: 'Homme de 80 ans retrouvé au sol après ouverture de porte par les pompiers, chute il y a environ 36 h, rhabdomyolyse probable, déshydratation sévère. Glasgow 14. Demande transport urgences.',
        r: { conscient: 'Je l\'entends ! Il crie « à l\'aide » derrière la porte !', respire: 'Il parle, donc oui.' },
      }),
      v('decede', 'Décès', 'ACR05', 'P2', {
        bilan: 'Homme de 80 ans retrouvé décédé à domicile, rigidité et lividités, décès estimé à plus de 24 h. Pas de geste de réanimation. Demande de médecin pour certificat, police prévenue.',
        r: { quoi: 'Il y a une odeur bizarre qui vient de chez lui.', conscient: 'Je ne sais pas, ça sent mauvais…' },
      }),
      v('coma', 'Coma', 'NEUR03', 'P1', {
        bilan: 'Homme de 80 ans retrouvé inconscient dans son lit, Glasgow 7, ronflement, déficit droit, hyperthermie 38,9 °C. Demande SMUR.',
        flash: 'Homme de 80 ans, coma, Glasgow 7. Demande SMUR.',
        r: { conscient: 'Je l\'entends ronfler très fort derrière la porte, mais il ne répond pas.' },
      }),
      v('absent', 'Personne absente', 'CIRC12', 'P3', {
        bilan: 'Ouverture de porte réalisée, logement vide. La fille du monsieur jointe : il est hospitalisé depuis 3 jours. Pas de victime.',
        r: { quoi: 'Il ne répond pas, mais je ne sais pas s\'il est là.' },
      }),
      v('co', 'Intoxication au monoxyde de carbone', 'TOX02', 'P1', {
        bilan: 'Homme de 80 ans retrouvé somnolent, chauffage d\'appoint au pétrole en marche, CO ambiant 250 ppm, HbCO 28 %. Céphalées, vomissements, Glasgow 13. Demande caisson hyperbare.',
        flash: 'Intoxication au CO, une victime, Glasgow 13. Demande avis caisson hyperbare.',
        r: { quoi: 'Il ne répond pas, et ça sent le pétrole dans le couloir.', danger: 'Ça sent le pétrole, il a un poêle.' },
      }),
    ],
  }),

  scenario({
    id: 'mal-au-ventre',
    titre: 'Douleur abdominale',
    pitch: 'J\'ai très mal au ventre, je n\'en peux plus.',
    appelant: { nom: 'Moreau, Julien Moreau.', qualite: 'C\'est moi le patient.', seul: true },
    patient: { sexe: 'H', age: 'J\'ai 34 ans.', nom: 'Julien Moreau.', naissance: 'Le 9 juin 1992.', medecin: 'Le docteur Rey.' },
    lieu: { type: 'appartement' },
    reponses: { conscient: 'Oui, c\'est moi qui vous parle.', douleur: 'Oui, très mal.', ventre: 'Oui, très mal au ventre.', aupres: 'C\'est moi le patient.', sexe: 'Je suis un homme.' },
    variantes: [
      v('appendicite', 'Suspicion d\'appendicite', 'DIG01', 'P2', {
        bilan: 'Homme de 34 ans, douleur fosse iliaque droite depuis 12 h, fièvre 38,4 °C, nausées, défense localisée. Constantes stables. Demande orientation urgences chirurgicales.',
        r: { douleur_ou: 'En bas à droite.', depuis: 'Depuis hier soir.', intensite: '7 sur 10.', debut: 'Progressivement, autour du nombril d\'abord.' },
      }),
      v('colique-nephretique', 'Colique néphrétique', 'DIG04', 'P2', {
        pitch: 'J\'ai une douleur horrible dans le dos et le ventre, je ne tiens pas en place !',
        bilan: 'Homme de 34 ans, douleur lombaire gauche irradiant vers les organes génitaux, agitation, hématurie à la bandelette, apyrétique. EVA 9. Demande antalgie et orientation.',
        r: { douleur_ou: 'Dans le dos à gauche, ça descend vers le bas-ventre.', irradiation: 'Oui, vers les… parties.', intensite: '10 sur 10 !', position: 'Je ne tiens pas en place, je marche partout.', debut: 'D\'un coup.' },
      }),
      v('hemorragie-digestive', 'Hémorragie digestive', 'DIG03', 'P1', {
        bilan: 'Homme de 34 ans, hématémèse abondante et méléna, épigastralgies sous AINS. TA 90/55, FC 120, pâleur, sueurs. Demande SMUR et orientation endoscopie.',
        flash: 'Hémorragie digestive haute, choc débutant. Demande SMUR.',
        r: { vomit_sang: 'Oui ! J\'ai vomi du sang, beaucoup !', douleur_ou: 'En haut, au creux de l\'estomac.', traitement: 'Je prends de l\'ibuprofène pour mon dos, beaucoup.', couleur: 'Je suis tout blanc dans le miroir.', sueurs: 'Oui, je transpire.' },
      }),
      v('occlusion', 'Syndrome occlusif', 'DIG01', 'P2', {
        bilan: 'Homme de 34 ans, antécédent d\'appendicectomie, douleurs abdominales diffuses, vomissements, arrêt des gaz et des matières depuis 24 h, ventre distendu. Constantes stables. Orientation urgences chirurgicales.',
        r: { douleur_ou: 'Partout dans le ventre.', operation: 'L\'appendicite, il y a 10 ans.', evolution: 'Je vomis tout, et je ne vais plus aux toilettes.', depuis: 'Depuis hier.' },
      }),
      v('gastro', 'Gastro-entérite', 'DIG02', 'P3', {
        bilan: 'Homme de 34 ans, gastro-entérite depuis 24 h, vomissements et diarrhée, crampes abdominales, s\'hydrate. Constantes normales. Conseil médical, médecin traitant.',
        r: { douleur_ou: 'Partout, des crampes.', intensite: '5 sur 10.', evolution: 'J\'ai la diarrhée et j\'ai vomi deux fois.', depuis: 'Depuis hier, mes enfants l\'avaient aussi.' },
      }),
    ],
  }),

  scenario({
    id: 'cephalee',
    titre: 'Mal de tête brutal',
    pitch: 'Ma femme a un mal de tête terrible, elle hurle de douleur.',
    appelant: { nom: 'Bonnet, David Bonnet.', qualite: 'Je suis son mari.' },
    patient: { sexe: 'F', age: 'Elle a 45 ans.', nom: 'Claire Bonnet.', naissance: 'Le 21 janvier 1981.', medecin: 'Le docteur Gaillard.' },
    reponses: { douleur: 'Oui, à la tête.', douleur_ou: 'Partout dans la tête.', intensite: 'Elle dit que c\'est la pire de sa vie.' },
    variantes: [
      v('hemorragie-meningee', 'Hémorragie méningée', 'NEUR05', 'P1', {
        bilan: 'Femme de 45 ans, céphalée brutale « en coup de tonnerre » à l\'effort, vomissements, raideur de nuque, Glasgow 14, TA 175/95. Suspicion d\'hémorragie méningée. Demande SMUR et neurochirurgie.',
        flash: 'Céphalée brutale avec raideur de nuque. Demande SMUR.',
        r: { debut: 'D\'un coup, comme un coup de massue.', activite: 'Elle faisait du vélo d\'appartement.', nuque: 'Oui, elle ne peut pas baisser la tête.', evolution: 'Elle vomit.', deja_arrive: 'Jamais comme ça.' },
      }),
      v('migraine', 'Crise migraineuse', 'NEUR05', 'P3', {
        bilan: 'Femme de 45 ans migraineuse connue, crise typique depuis ce matin, photophobie, nausées, pas de signe de gravité, examen neurologique normal. Conseil médical, traitement habituel.',
        r: { deja_arrive: 'Oui, elle fait des migraines depuis toujours, mais là c\'est fort.', debut: 'Ça a commencé ce matin, petit à petit.', nuque: 'Non.', evolution: 'Elle ne supporte pas la lumière.' },
      }),
      v('meningite', 'Suspicion de méningite', 'META03', 'P1', {
        bilan: 'Femme de 45 ans, céphalées fébriles à 39,8 °C, raideur de nuque, photophobie, quelques taches purpuriques sur les jambes. Glasgow 14. Demande SMUR, antibiothérapie.',
        flash: 'Céphalées fébriles avec purpura. Demande SMUR.',
        r: { debut: 'Depuis hier, et elle a beaucoup de fièvre.', nuque: 'Oui, ça lui fait mal de baisser la tête.', jambes: 'Il y a des petites taches rouges, qui ne partent pas quand on appuie.', froid: 'Elle a des frissons.' },
      }),
      v('hta', 'Poussée hypertensive', 'CARD05', 'P2', {
        bilan: 'Femme de 45 ans hypertendue, arrêt de son traitement, céphalées et acouphènes, TA 210/115 aux deux bras, examen neurologique normal. Avis médecin régulateur.',
        r: { antecedents: 'Elle a de la tension.', traitement: 'Elle a arrêté ses cachets pour la tension.', debut: 'Depuis cet après-midi.', nuque: 'Non.' },
      }),
      v('co', 'Intoxication au monoxyde de carbone', 'TOX02', 'P1', {
        bilan: 'Femme de 45 ans, céphalées, nausées et vertiges, comme son fils, chaudière ancienne, CO ambiant 180 ppm. HbCO 22 %. Évacuation faite, demande avis caisson.',
        consignes: { aerer: 'D\'accord, j\'ouvre et on sort tous !' },
        r: { debut: 'Depuis ce matin, et mon fils aussi a mal à la tête.', entourage: 'Mon fils aussi a mal à la tête et il vomit.', evolution: 'Ça va mieux quand on sort.' },
      }),
    ],
  }),

  scenario({
    id: 'crise-epilepsie',
    titre: 'Crise convulsive adulte',
    pitch: 'Mon fils fait une crise, il tremble de partout !',
    appelant: { nom: 'Fontaine, Sylvie Fontaine.', qualite: 'Je suis sa mère.' },
    patient: { sexe: 'H', age: 'Il a 24 ans.', nom: 'Kevin Fontaine.', naissance: 'Le 5 octobre 2002.', medecin: 'Le docteur Chevalier.' },
    reponses: { convulsions: 'Oui, il tremble de partout, les bras, les jambes.', conscient: 'Non, il ne répond pas pendant la crise.', respire: 'Oui, il bave, il respire fort.', parole: 'Non.' },
    variantes: [
      v('crise-simple', 'Crise épileptique chez un épileptique connu', 'NEUR02', 'P2', {
        bilan: 'Homme de 24 ans épileptique connu, crise tonico-clonique généralisée de 2 min, oubli de traitement, phase post-critique, morsure de langue. Glasgow 14 en amélioration. Laissé au domicile avec conseils.',
        clinique: evolution('pls', 180, {
          reponse: 'Il est sur le côté, il a arrêté de trembler… il respire mieux.',
          mieux: { grave: false, reponses: { convulsions: 'Non, c\'est fini.', conscient: 'Il se réveille doucement, il est dans le coaltar.' } },
          pire: { annonce: 'Ça recommence !', reponses: { convulsions: 'Ça recommence, il re-tremble !' }, bilan: 'Homme de 24 ans, deuxième crise sans reprise de conscience. Demande SMUR.', flash: 'Crises subintrantes. Demande SMUR.' },
        }),
        r: { antecedents: 'Il est épileptique.', traitement: 'De la Dépakine, mais il oublie souvent.', deja_arrive: 'Oui, il en fait de temps en temps.' },
      }),
      v('etat-de-mal', 'État de mal épileptique', 'NEUR02', 'P0', {
        bilan: 'Homme de 24 ans, crises tonico-cloniques subintrantes depuis 15 min sans reprise de conscience, SpO2 88 %. Demande SMUR en urgence.',
        flash: 'État de mal épileptique. SMUR en route.',
        r: { depuis: 'Ça fait 10 minutes, ça ne s\'arrête pas !', evolution: 'Ça s\'arrête et ça recommence, il ne se réveille pas entre.', couleur: 'Ses lèvres sont bleues.', antecedents: 'Il est épileptique.' },
      }),
      v('sevrage', 'Crise de sevrage alcoolique', 'TOX06', 'P2', {
        bilan: 'Homme de 24 ans, éthylisme chronique, arrêt brutal depuis 48 h, crise convulsive généralisée, tremblements, sueurs. Glasgow 14. Orientation urgences, prévention du delirium tremens.',
        r: { alcool: 'Il buvait beaucoup, il a tout arrêté avant-hier.', antecedents: 'Il boit, beaucoup.', deja_arrive: 'Non, jamais.', sueurs: 'Oui, il transpire depuis hier.' },
      }),
      v('hypoglycemie', 'Convulsion sur hypoglycémie', 'META01', 'P1', {
        bilan: 'Homme de 24 ans diabétique de type 1, convulsion sur hypoglycémie à 0,28 g/L après le sport. Resucrage IV par l\'équipe, réveil complet. Glasgow 15.',
        r: { diabete: 'Oui, il est diabétique, il a une pompe.', activite: 'Il revenait du foot.', deja_arrive: 'Jamais de crise.' },
      }),
      v('post-tc', 'Crise convulsive après traumatisme crânien', 'NEUR02', 'P1', {
        bilan: 'Homme de 24 ans, chute de trottinette hier avec TC sans consultation, céphalées, crise convulsive ce jour, Glasgow 12, anisocorie débutante. Demande SMUR, scanner, neurochirurgie.',
        flash: 'Convulsion post-traumatique avec anisocorie. Demande SMUR.',
        r: { tete: 'Il est tombé de trottinette hier, il s\'est cogné la tête.', deja_arrive: 'Jamais.', evolution: 'Il ne se réveille pas bien.' },
      }),
    ],
  }),

  scenario({
    id: 'confusion-agee',
    titre: 'Personne âgée confuse',
    pitch: 'Mon père dit n\'importe quoi depuis ce matin.',
    appelant: { nom: 'Lambert, Isabelle Lambert.', qualite: 'Je suis sa fille.' },
    patient: { sexe: 'H', age: 'Il a 82 ans.', nom: 'André Lambert.', naissance: 'Le 14 juillet 1944.', medecin: 'Le docteur Vidal.' },
    reponses: { oriente: 'Non, il ne sait pas où il est.', parole: 'Il parle, mais ce qu\'il dit n\'a pas de sens.', antecedents: 'De la tension, la prostate.', traitement: 'Beaucoup de médicaments.' },
    variantes: [
      v('infection-urinaire', 'Confusion fébrile', 'NEUR04', 'P2', {
        bilan: 'Homme de 82 ans, confusion d\'installation progressive, fièvre 38,9 °C, brûlures mictionnelles. TA 120/70, FC 98, SpO2 95 %. Suspicion d\'infection urinaire. Orientation urgences.',
        r: { froid: 'Il a des frissons.', depuis: 'Depuis hier soir, ça empire.' },
      }),
      v('avc', 'AVC', 'NEUR01', 'P1', {
        bilan: 'Homme de 82 ans, aphasie et faiblesse du membre supérieur droit découvertes au réveil, dernière fois vu normal hier à 22 h. Glasgow 14. Alerte filière AVC (heure de début inconnue).',
        flash: 'Suspicion d\'AVC au réveil. Avis neurovasculaire.',
        r: { bouge: 'Son bras droit est tout mou.', visage: 'Sa bouche tombe un peu à droite.', parole: 'Il cherche ses mots, il dit des mots qui n\'existent pas.' },
      }),
      v('hypoglycemie', 'Hypoglycémie sous sulfamide', 'META01', 'P1', {
        bilan: 'Homme de 82 ans diabétique sous sulfamide, n\'a pas mangé hier soir, glycémie 0,38 g/L. Resucré, amélioration partielle. Risque de récidive : hospitalisation.',
        r: { diabete: 'Oui, il prend des cachets pour le diabète.', sueurs: 'Oui, il est moite.', activite: 'Il n\'a pas mangé hier soir.' },
      }),
      v('canicule', 'Déshydratation, coup de chaleur', 'CIRC06', 'P2', {
        bilan: 'Homme de 82 ans, appartement surchauffé (34 °C), température 39,6 °C, peau sèche, déshydratation. Refroidissement débuté. Orientation urgences.',
        r: { froid: 'Non, il est brûlant !', activite: 'Il fait une chaleur pas possible chez lui, il ne boit rien.' },
      }),
      v('surdosage', 'Surdosage médicamenteux', 'TOX03', 'P2', {
        bilan: 'Homme de 82 ans, double prise de ses traitements (pilulier mal fait) dont morphinique et benzodiazépine, somnolence, myosis, FR 12. Glasgow 13. Surveillance hospitalière.',
        r: { traitement: 'Je crois qu\'il a pris deux fois ses médicaments, le pilulier est vide.', parole: 'Il est tout endormi, il parle lentement.' },
      }),
    ],
  }),
];
