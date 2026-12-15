// Traumatologie : accidents de la route, chutes, travail, sport, agressions.
const { scenario, variante: v, evolution } = require('../fabrique');

const TEMOIN = { antecedents: 'Je ne sais pas, je ne le connais pas.', traitement: 'Je ne sais pas.' };

module.exports = [
  scenario({
    id: 'avp-voiture',
    titre: 'Accident de voiture',
    pitch: 'Il y a un accident de voiture, venez vite !',
    appelant: { nom: 'Blanchard, Yannick Blanchard.', qualite: 'Je passais en voiture, je me suis arrêté.' },
    patient: { sexe: 'H', age: 'Une quarantaine d\'années.', inconnu: true },
    lieu: { type: 'route', acces: 'Je suis garé sur le bas-côté avec les warnings.' },
    reponses: { ...TEMOIN, quoi: 'Une voiture a percuté un arbre.', danger: 'Il y a de la fumée qui sort du moteur.', autres_secours: 'Je ne sais pas si quelqu\'un a appelé les pompiers.', chute: 'Non, c\'est un accident de voiture.' },
    variantes: [
      v('accrochage', 'Accrochage sans gravité', 'AVP03', 'P3', {
        bilan: 'AVP VL contre VL à faible vitesse, premier conducteur ceinturé, airbag non déclenché, cervicalgies modérées, examen normal. Laissé sur place, consultation si besoin.',
        r: { quoi: 'Deux voitures se sont touchées à un carrefour.', conscient: 'Oui, ils sont sortis, ils se disputent.', danger: 'Non.', nb_victimes: 'Les deux conducteurs, mais ils ont l\'air d\'aller bien.' },
        victimes: [
          { label: 'premier conducteur', grave: false },
          {
            label: 'second conducteur, 60 ans', grave: false,
            bilan: 'Second conducteur, 60 ans, ceinturé, choc à faible vitesse, conscient, aucune douleur, examen normal, constantes normales. Refuse le transport. Laissé sur place.',
          },
        ],
      }),
      v('incarcere', 'Victime incarcérée', 'AVP03', 'P0', {
        bilan: 'AVP VL seul contre arbre à 90 km/h, conducteur incarcéré, Glasgow 10, détresse respiratoire, déformation du bassin, TA 80/45. Désincarcération en cours. SMUR, trauma center.',
        flash: 'VL contre arbre, victime incarcérée, Glasgow 10, instable. SMUR.',
        r: {
          respire: 'Il respire mal, vite, ça fait du bruit.',
          conscient: 'Il gémit, il ne répond pas vraiment.', se_lever: 'Il est coincé, la portière est écrasée.', ou_saigne: 'Il saigne de la tête.',
          nb_victimes: 'Deux : le conducteur coincé, et sa passagère qui est sortie toute seule.',
          entourage: 'Il y a sa passagère, elle est assise sur le talus, elle se tient la poitrine.',
        },
        victimes: [
          { label: 'conducteur incarcéré', grave: true },
          {
            label: 'passagère, 35 ans', grave: false,
            bilan: 'Passagère avant ceinturée, 35 ans, sortie seule du véhicule, consciente, Glasgow 15, douleur thoracique sur le trajet de la ceinture, pas de détresse respiratoire, TA 125/80, FC 95, SpO2 98 %. Hématome thoracique, pas de douleur abdominale. Transport aux urgences pour bilan.',
          },
        ],
      }),
      v('tonneau', 'Tonneau, éjection', 'AVP03', 'P0', {
        bilan: 'AVP VL tonneaux sur autoroute, passager éjecté non ceinturé, Glasgow 6, anisocorie, SpO2 85 %. Demande hélicoptère et SMUR.',
        flash: 'Éjection lors de tonneaux, Glasgow 6. SMUR + hélico.',
        r: {
          quoi: 'La voiture a fait des tonneaux et quelqu\'un a été éjecté dans le champ !', conscient: 'Non, il ne bouge pas.', respire: 'Il fait des bruits bizarres.',
          nb_victimes: 'Deux : celui qui a été éjecté, et le conducteur qui est encore dans la voiture, il parle.',
          entourage: 'Le conducteur est resté dans la voiture, il saigne de la tête mais il parle.',
        },
        victimes: [
          { label: 'passager éjecté', grave: true },
          {
            label: 'conducteur, 25 ans', grave: true,
            flash: 'Conducteur ceinturé, tonneaux à haute cinétique, plaie du scalp, douleur cervicale, TA 95/60, FC 120 : instable. Demande SMUR.',
            bilan: 'Conducteur ceinturé, 25 ans, tonneaux à haute cinétique, conscient, Glasgow 14, plaie du scalp hémorragique, douleur cervicale (collier posé), douleur abdominale, TA 95/60, FC 120. Suspicion de lésion hémorragique : trauma center.',
          },
        ],
      }),
      v('enceinte', 'Femme enceinte ceinturée', 'AVP03', 'P1', {
        bilan: 'AVP VL, conductrice enceinte de 30 SA ceinturée, choc frontal à 50 km/h, douleur abdominale, contractions. Constantes stables. Transport vers maternité niveau 3 avec monitoring.',
        r: { sexe: 'C\'est une femme enceinte.', conscient: 'Oui, elle me parle, elle a mal au ventre.', enceinte: 'Oui, elle dit 7 mois.' },
      }),
      v('nombreuses-victimes', 'Carambolage, nombreuses victimes', 'AVP06', 'P0', {
        bilan: 'Carambolage de 6 véhicules dans le brouillard sur l\'A9 : 2 urgences absolues, 5 urgences relatives, 12 impliqués. Déclenchement plan NOVI à envisager. Demande renforts SMUR.',
        flash: 'Carambolage, nombreuses victimes. Demande renforts.',
        r: { quoi: 'Il y a plein de voitures encastrées, au moins cinq ou six !', entourage: 'Il y a des blessés partout.', danger: 'Les voitures continuent d\'arriver !' },
      }),
    ],
  }),

  scenario({
    id: 'avp-deux-roues',
    titre: 'Accident de deux-roues',
    pitch: 'Un motard est tombé, il est par terre !',
    appelant: { nom: 'Roy, Laetitia Roy.', qualite: 'J\'ai vu l\'accident.' },
    patient: { sexe: 'H', age: 'Il est jeune, 25 ans peut-être.', inconnu: true },
    lieu: { type: 'route' },
    reponses: { ...TEMOIN, chute: 'Oui, de sa moto.', tete: 'Il a son casque.', danger: 'Les voitures passent à côté.' },
    variantes: [
      v('fracture-jambe', 'Fracture ouverte de jambe', 'AVP02', 'P1', {
        bilan: 'Homme de 25 ans, chute de moto à 60 km/h, fracture ouverte de jambe droite, pouls pédieux présent, Glasgow 15, constantes stables. Antalgie, orientation trauma.',
        r: { deformation: 'Sa jambe est tordue, il y a un os qui sort !', conscient: 'Oui, il hurle de douleur.', ou_saigne: 'À la jambe.' },
      }),
      v('tc-grave', 'Traumatisme crânien grave', 'AVP02', 'P0', {
        bilan: 'Homme de 25 ans, choc moto contre VL à haute cinétique, casque fendu, Glasgow 7, anisocorie, vomissements. SMUR, neurochirurgie.',
        flash: 'Motard, TC grave Glasgow 7. SMUR.',
        r: { conscient: 'Non, il ne répond pas !', tete: 'Son casque est cassé.', respire: 'Il ronfle.' },
      }),
      v('scooter', 'Chute de scooter', 'AVP02', 'P2', {
        bilan: 'Homme de 17 ans, chute de scooter à faible vitesse, dermabrasions, douleur du poignet, Glasgow 15. Orientation urgences.',
        r: { age: 'C\'est un ado, 16 ou 17 ans.', conscient: 'Oui, il est debout.', douleur_ou: 'Au poignet.' },
      }),
      v('cycliste', 'Chute de vélo', 'AVP02', 'P2', {
        pitch: 'Un cycliste est tombé sur la route.',
        bilan: 'Homme de 55 ans, chute de vélo de route, casqué, douleur de la clavicule droite avec déformation, Glasgow 15. Orientation urgences.',
        r: { age: 'La cinquantaine.', deformation: 'Il a une bosse à l\'épaule.', conscient: 'Oui, il parle.' },
      }),
      v('glissiere', 'Section de membre', 'TRAU09', 'P0', {
        bilan: 'Homme de 25 ans, moto contre glissière, amputation traumatique de jambe sous le genou, garrot posé, TA 85/50, FC 130. SMUR, conditionnement du segment amputé.',
        flash: 'Amputation traumatique de jambe, garrot posé. SMUR.',
        consignes: { compression: 'J\'appuie de toutes mes forces avec ma veste !' },
        r: { saigne_abondamment: 'Oui ! Énormément !', ou_saigne: 'Sa jambe… elle est coupée !', quantite: 'Il y a une mare de sang.' },
      }),
    ],
  }),

  scenario({
    id: 'pieton-renverse',
    titre: 'Piéton renversé',
    pitch: 'Une voiture vient de renverser quelqu\'un !',
    appelant: { nom: 'Collet, Jérôme Collet.', qualite: 'Je suis le conducteur…' },
    patient: { sexe: 'F', age: 'Je ne sais pas.', inconnu: true },
    lieu: { type: 'rue' },
    reponses: { ...TEMOIN, quoi: 'Elle a traversé, je ne l\'ai pas vue…' },
    variantes: [
      v('enfant', 'Enfant renversé', 'AVP01', 'P1', {
        bilan: 'Enfant de 8 ans renversée par VL à 30 km/h, projetée à 3 m, perte de connaissance brève, Glasgow 14, douleur du fémur. SMUR pédiatrique, trauma center pédiatrique.',
        r: { age: 'C\'est une petite fille, 8 ans peut-être.', pc: 'Oui, quelques secondes.', conscient: 'Elle pleure.' },
      }),
      v('agee', 'Personne âgée renversée', 'AVP01', 'P1', {
        bilan: 'Femme de 80 ans renversée par VL en marche arrière, fracture probable du bassin, TA 100/60, FC 105, Glasgow 15. Transport vers trauma center.',
        r: { age: 'Une dame âgée.', conscient: 'Oui, elle a très mal.', douleur_ou: 'À la hanche.' },
      }),
      v('acr', 'Arrêt cardiaque', 'ACR01', 'P0', {
        bilan: 'Femme de 40 ans renversée à 70 km/h, arrêt cardio-respiratoire traumatique, RCP par les témoins puis les pompiers. SMUR sur place.',
        flash: 'ACR traumatique. SMUR.',
        consignes: { rcp: 'J\'appuie… un, deux, trois…' },
        r: { conscient: 'Non !', respire: 'Non, je crois pas !', couleur: 'Elle est toute grise.' },
      }),
      v('benin', 'Choc à faible vitesse', 'AVP01', 'P2', {
        bilan: 'Femme de 35 ans heurtée à 10 km/h sur un parking, contusion du genou, marche possible, Glasgow 15. Orientation urgences pour radio.',
        r: { age: 'La trentaine.', conscient: 'Oui, elle est assise.', se_lever: 'Oui, elle boite.' },
      }),
      v('bus', 'Piéton renversé par un bus', 'AVP04', 'P0', {
        pitch: 'Un bus a renversé une femme, elle est sous le bus !',
        bilan: 'Femme de 50 ans renversée par un bus, écrasement du bassin et des membres inférieurs, TA 70/40. Désincarcération, SMUR, trauma center.',
        flash: 'Piétonne écrasée par un bus, choc. SMUR.',
        r: { qualite: 'Je suis un passant.', conscient: 'Elle gémit.', se_lever: 'Elle est coincée sous la roue.' },
      }),
    ],
  }),

  scenario({
    id: 'chute-hauteur',
    titre: 'Chute de hauteur',
    pitch: 'Un ouvrier est tombé de l\'échafaudage !',
    appelant: { nom: 'Fernandez, Manuel Fernandez.', qualite: 'Je suis le chef de chantier.' },
    patient: { sexe: 'H', age: 'Il a 42 ans.', nom: 'Rachid Benali.' },
    lieu: { type: 'travail', etage: 'C\'est un chantier, au rez-de-chaussée.', acces: 'Entrée du chantier par le portail bleu.' },
    reponses: { chute: 'Oui, de l\'échafaudage.', danger: 'Non, on a sécurisé.' },
    variantes: [
      v('polytrauma', 'Chute de 6 mètres', 'TRAU02', 'P0', {
        bilan: 'Homme de 42 ans, chute de 6 m sur le dos, Glasgow 13, douleur thoracique, TA 90/55, FC 120, SpO2 90 %. Polytraumatisé : SMUR, trauma center.',
        flash: 'Chute de 6 m, instable. SMUR.',
        r: { hauteur: 'Du deuxième niveau, 6 mètres à peu près.', conscient: 'Il gémit.', respire_normal: 'Il respire vite.' },
      }),
      v('echelle', 'Chute d\'échelle, poignet', 'TRAU05', 'P2', {
        bilan: 'Homme de 42 ans, chute d\'échelle de 2 m, réception sur la main, déformation du poignet, Glasgow 15. Accident du travail, orientation urgences.',
        r: { hauteur: 'De l\'échelle, 2 mètres.', deformation: 'Son poignet est tordu.', conscient: 'Oui, il parle.' },
      }),
      v('rachis', 'Traumatisme du rachis', 'TRAU06', 'P0', {
        bilan: 'Homme de 42 ans, chute d\'un toit de 4 m, paraplégie, anesthésie sous l\'ombilic. Immobilisation, SMUR, centre de traumatologie rachidienne.',
        flash: 'Chute avec paraplégie. SMUR.',
        consignes: { ne_pas_bouger: 'D\'accord, personne ne le touche.' },
        r: { hauteur: 'Du toit, 4 mètres.', bouge: 'Il dit qu\'il ne sent plus ses jambes !', nuque: 'Il a mal au dos.' },
      }),
      v('escalier', 'Chute dans un escalier', 'TRAU04', 'P1', {
        bilan: 'Homme de 42 ans, chute dans un escalier de chantier, TC avec perte de connaissance, Glasgow 13, plaie occipitale. Scanner : orientation urgences.',
        r: { hauteur: 'Dans l\'escalier, une dizaine de marches.', pc: 'Oui, une minute.', tete: 'Oui, derrière la tête.' },
      }),
      v('elagueur', 'Chute d\'un élagueur', 'TRAU02', 'P0', {
        pitch: 'L\'élagueur est tombé de l\'arbre !',
        bilan: 'Homme de 42 ans, chute de 8 m d\'un platane, Glasgow 8, fracture de fémur. SMUR et hélicoptère.',
        flash: 'Chute de 8 m, Glasgow 8. SMUR + hélico.',
        r: { hauteur: 'Il était tout en haut du platane, 8 mètres.', conscient: 'Non, il ne répond pas.', qualite: 'Je suis son collègue.' },
      }),
    ],
  }),

  scenario({
    id: 'accident-travail',
    titre: 'Accident du travail',
    pitch: 'Un collègue s\'est blessé avec une machine !',
    appelant: { nom: 'Thomas, Kévin Thomas.', qualite: 'Je suis son collègue.' },
    patient: { sexe: 'H', age: 'Il a 36 ans.', nom: 'Loïc Guillot.' },
    lieu: { type: 'travail', acces: 'C\'est l\'usine, entrée par le quai de chargement.' },
    reponses: { danger: 'On a coupé la machine.' },
    variantes: [
      v('doigt', 'Amputation de doigt', 'TRAU09', 'P1', {
        bilan: 'Homme de 36 ans, amputation de la 2e phalange de l\'index droit par une scie. Saignement contrôlé, segment conservé dans la glace. Orientation SOS mains.',
        r: { ou_saigne: 'À la main, il s\'est coupé le doigt !', quantite: 'Ça saigne mais on a mis un torchon.' },
      }),
      v('ecrasement', 'Écrasement de membre', 'TRAU09', 'P0', {
        bilan: 'Homme de 36 ans, bras droit écrasé sous une presse pendant 20 min, membre froid, TA 90/50. Désincarcération, SMUR.',
        flash: 'Écrasement prolongé de membre. SMUR.',
        r: { quoi: 'Son bras est coincé dans la presse !', se_lever: 'Il est coincé.' },
      }),
      v('hemorragie', 'Plaie hémorragique', 'TRAU08', 'P0', {
        bilan: 'Homme de 36 ans, plaie du bras par une meuleuse, hémorragie artérielle, garrot posé par les secouristes du travail, TA 95/60, FC 120. SMUR.',
        flash: 'Hémorragie artérielle du bras. SMUR.',
        clinique: evolution('compression', 90, {
          reponse: 'J\'appuie fort avec un chiffon… ça saigne moins.',
          mieux: { reponses: { quantite: 'Ça saigne moins quand j\'appuie.' } },
          pire: { annonce: 'Il est tout blanc, il tombe dans les pommes !', reponses: { conscient: 'Il répond à peine.' } },
        }),
        r: { saigne_abondamment: 'Oui, ça gicle !', ou_saigne: 'Au bras, la meuleuse a dérapé.', quantite: 'Ça gicle partout !' },
      }),
      v('chimique', 'Projection chimique', 'CIRC01', 'P1', {
        bilan: 'Homme de 36 ans, projection d\'acide sur le visage et l\'avant-bras, lavage à l\'eau en cours, brûlure 5 %, atteinte oculaire. Orientation centre des brûlés et ophtalmologie.',
        r: { quoi: 'Il a reçu de l\'acide sur le visage !', douleur_ou: 'Au visage, aux yeux.' },
      }),
      v('electrisation', 'Électrisation', 'CIRC03', 'P1', {
        bilan: 'Homme de 36 ans, électrisation 400 V, perte de connaissance brève, brûlures points d\'entrée et de sortie, ECG : ESV. Surveillance scopée, transport médicalisé.',
        r: { quoi: 'Il a pris le courant dans l\'armoire électrique !', pc: 'Oui, il est tombé.', danger: 'On a coupé le disjoncteur.' },
      }),
    ],
  }),

  scenario({
    id: 'plaie-saigne',
    titre: 'Coupure qui saigne',
    pitch: 'Je me suis coupé, ça saigne beaucoup !',
    appelant: { nom: 'André, Olivier André.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'H', age: 'J\'ai 41 ans.', nom: 'Olivier André.', naissance: 'Le 2 juillet 1985.', medecin: 'Le docteur Laurent.' },
    reponses: { conscient: 'Oui.', aupres: 'C\'est moi.', sexe: 'Un homme.' },
    variantes: [
      v('main', 'Plaie simple de la main', 'TRAU07', 'P3', {
        bilan: 'Homme de 41 ans, plaie de la paume de 2 cm au couteau de cuisine, saignement contrôlé, mobilité et sensibilité normales. Maison médicale pour suture.',
        r: { ou_saigne: 'À la main, avec un couteau.', quantite: 'Ça saigne mais ça va.' },
      }),
      v('poignet', 'Plaie artérielle du poignet', 'TRAU08', 'P0', {
        bilan: 'Homme de 41 ans, plaie du poignet par bris de vitre, saignement artériel, compression manuelle, TA 105/65, FC 115. Orientation SOS mains.',
        flash: 'Plaie artérielle du poignet. Demande renfort.',
        clinique: evolution('compression', 90, {
          reponse: 'J\'appuie avec une serviette… ça saigne moins.',
          mieux: { reponses: { quantite: 'Ça saigne moins.' } },
          pire: { annonce: 'Je… je me sens partir…', reponses: { conscient: 'J\'ai la tête qui tourne…' } },
        }),
        r: { saigne_abondamment: 'Oui ! Ça gicle !', ou_saigne: 'Au poignet, j\'ai cassé une vitre.' },
      }),
      v('anticoagule', 'Plaie sous anticoagulant', 'TRAU07', 'P2', {
        bilan: 'Homme de 41 ans sous rivaroxaban, plaie de l\'avant-bras de 4 cm, saignement persistant malgré compression. Orientation urgences.',
        r: { anticoagulants: 'Oui, du Xarelto.', quantite: 'Ça n\'arrête pas de saigner.' },
      }),
      v('tronconneuse', 'Plaie de cuisse à la tronçonneuse', 'TRAU08', 'P0', {
        bilan: 'Homme de 41 ans, plaie profonde de cuisse à la tronçonneuse, hémorragie massive, garrot, TA 80/40. SMUR.',
        flash: 'Hémorragie massive de cuisse. SMUR.',
        r: { saigne_abondamment: 'Oui, énormément !', ou_saigne: 'À la cuisse, avec la tronçonneuse.', lieu: 'Dans mon jardin.' },
      }),
      v('pied', 'Plaie du pied', 'TRAU07', 'P3', {
        bilan: 'Homme de 41 ans, plaie plantaire par tesson de bouteille, 2 cm, pas de corps étranger visible. Vaccination antitétanique à vérifier. Maison médicale.',
        r: { ou_saigne: 'Sous le pied, j\'ai marché sur du verre.' },
      }),
    ],
  }),

  scenario({
    id: 'accident-sport',
    titre: 'Accident de sport',
    pitch: 'Un joueur s\'est effondré sur le terrain !',
    appelant: { nom: 'Masson, Romain Masson.', qualite: 'Je suis l\'entraîneur.' },
    patient: { sexe: 'H', age: 'Il a 45 ans.', nom: 'Patrick Carré.' },
    lieu: { type: 'public', acces: 'Le stade, entrée par le parking.' },
    reponses: { activite: 'Il jouait au foot.', dae: 'Oui, il y en a un au club-house.' },
    variantes: [
      v('mort-subite', 'Mort subite du sportif', 'ACR01', 'P0', {
        bilan: 'Homme de 45 ans, arrêt cardiaque sur le terrain, RCP par les témoins, DAE : 1 choc délivré, reprise d\'activité cardiaque. SMUR, coronarographie.',
        flash: 'ACR récupéré après choc. SMUR.',
        consignes: { rcp: 'D\'accord… on masse… un, deux, trois…', dae: 'Quelqu\'un court au club-house !' },
        r: { conscient: 'Non ! Il ne répond pas !', respire: 'Non… il fait des hoquets.', couleur: 'Il est tout gris.' },
      }),
      v('genou', 'Entorse du genou', 'CIRC09', 'P2', {
        pitch: 'Un joueur s\'est blessé au genou.',
        bilan: 'Homme de 45 ans, torsion du genou, craquement, épanchement, impotence. Immobilisation, orientation urgences.',
        r: { conscient: 'Oui, il hurle.', douleur_ou: 'Au genou.', se_lever: 'Non, il ne peut pas poser le pied.' },
      }),
      v('tc-rugby', 'Traumatisme crânien au rugby', 'TRAU04', 'P1', {
        pitch: 'Un joueur ne se relève pas après un placage.',
        bilan: 'Homme de 22 ans, KO après un placage, perte de connaissance 2 min, amnésie, cervicalgies. Immobilisation, scanner.',
        r: { age: 'Il a 22 ans.', activite: 'Match de rugby.', pc: 'Oui, deux minutes.', nuque: 'Il a mal à la nuque.' },
      }),
      v('epaule', 'Luxation de l\'épaule', 'TRAU05', 'P2', {
        bilan: 'Homme de 45 ans, chute sur le bras tendu, déformation de l\'épaule en épaulette, pouls présent. Antalgie, orientation urgences.',
        r: { deformation: 'Son épaule est déboîtée.', conscient: 'Oui.' },
      }),
      v('chaleur', 'Coup de chaleur d\'exercice', 'CIRC06', 'P1', {
        pitch: 'Un coureur s\'est effondré à l\'arrivée, il dit n\'importe quoi.',
        bilan: 'Homme de 30 ans, semi-marathon par forte chaleur, confusion, température 41 °C. Refroidissement immédiat, SMUR.',
        r: { activite: 'Il courait le semi-marathon.', age: 'La trentaine.', oriente: 'Non, il dit n\'importe quoi.', froid: 'Il est brûlant !' },
      }),
    ],
  }),

  scenario({
    id: 'randonnee',
    titre: 'Accident en randonnée',
    pitch: 'Mon ami s\'est blessé pendant la randonnée.',
    appelant: { nom: 'Bailly, Pierre Bailly.', qualite: 'Je suis son ami.' },
    patient: { sexe: 'H', age: 'Il a 50 ans.', nom: 'Christophe Hubert.' },
    lieu: { type: 'nature', acces: 'Sur le sentier, à une heure de marche du parking.' },
    reponses: { activite: 'On randonnait.', danger: 'Non, on est sur le chemin.', lieu: 'En pleine nature, sur un sentier de randonnée.', adresse: 'Il n\'y a pas d\'adresse, on est sur un sentier au-dessus de {commune}.' },
    variantes: [
      v('cheville', 'Entorse de cheville', 'TRAU05', 'P2', {
        bilan: 'Homme de 50 ans, entorse de cheville sur sentier, impossibilité de marcher, à 1 h du parking. Évacuation par les pompiers, urgences.',
        r: { douleur_ou: 'À la cheville.', se_lever: 'Il ne peut pas marcher.' },
      }),
      v('ravin', 'Chute dans un ravin', 'TRAU02', 'P0', {
        bilan: 'Homme de 50 ans, chute de 15 m dans un ravin, Glasgow 12, inaccessible à pied. Hélicoptère et GRIMP.',
        flash: 'Chute dans un ravin, inaccessible. Hélicoptère.',
        r: { chute: 'Il est tombé dans le ravin !', hauteur: 'Une quinzaine de mètres.', conscient: 'Je l\'entends gémir.' },
      }),
      v('vipere', 'Morsure de vipère', 'TRAU12', 'P1', {
        bilan: 'Homme de 50 ans, morsure de vipère à la cheville il y a 45 min, œdème remontant au genou, vomissements. Évacuation, avis antivenin.',
        r: { quoi: 'Un serpent l\'a mordu à la cheville !', jambes: 'Sa jambe gonfle.' },
      }),
      v('chaleur', 'Malaise à la chaleur', 'CIRC06', 'P2', {
        bilan: 'Homme de 50 ans, malaise par forte chaleur sans eau, nausées, crampes, température 38,5 °C. Réhydratation, évacuation.',
        r: { quoi: 'Il ne se sent pas bien, il a chaud, il a des crampes.', froid: 'Il est brûlant.' },
      }),
      v('canyoning', 'Accident de canyoning', 'CIRC09', 'P1', {
        pitch: 'Mon ami a sauté dans la rivière et il ne peut plus bouger !',
        bilan: 'Homme de 50 ans, saut en canyoning, réception sur rocher, traumatisme du bassin, dans l\'eau froide. Hélicoptère.',
        r: { quoi: 'Il a sauté et il s\'est écrasé sur un rocher !', froid: 'Il est dans l\'eau, il a froid.' },
      }),
    ],
  }),

  scenario({
    id: 'agression',
    titre: 'Agression',
    pitch: 'Quelqu\'un vient de se faire agresser !',
    appelant: { nom: 'Nicolas, Hugo Nicolas.', qualite: 'Je suis un passant.' },
    patient: { sexe: 'H', age: 'Une vingtaine d\'années.', inconnu: true },
    lieu: { type: 'rue' },
    reponses: { ...TEMOIN, danger: 'L\'agresseur est parti.', autres_secours: 'Quelqu\'un appelle la police.' },
    variantes: [
      v('coups', 'Coups au visage', 'VIOL01', 'P2', {
        bilan: 'Homme de 22 ans, coups de poing au visage, plaie de lèvre, suspicion de fracture des os propres du nez, Glasgow 15. Orientation urgences, police prévenue.',
        r: { ou_saigne: 'Du nez et de la bouche.', conscient: 'Oui, il est assis.' },
      }),
      v('couteau', 'Plaie par arme blanche', 'TRAU10', 'P0', {
        bilan: 'Homme de 22 ans, plaie abdominale par arme blanche, TA 85/50, FC 130, pâleur. SMUR, bloc opératoire alerté.',
        flash: 'Plaie abdominale par arme blanche, choc. SMUR.',
        consignes: { compression: 'J\'appuie avec mon pull…' },
        r: { ou_saigne: 'Au ventre, il a pris un coup de couteau !', saigne_abondamment: 'Oui !', couleur: 'Il est tout blanc.' },
      }),
      v('arme-feu', 'Plaie par arme à feu', 'TRAU11', 'P0', {
        pitch: 'Il y a eu des coups de feu, quelqu\'un est blessé !',
        bilan: 'Homme de 22 ans, plaie thoracique par balle, détresse respiratoire, SpO2 85 %. SMUR, zone sécurisée par la police.',
        flash: 'Plaie par balle du thorax. SMUR, sécurisation police.',
        r: { respire: 'Il respire mal, il a du mal à reprendre son souffle !', danger: 'Je ne sais pas si le tireur est parti !', ou_saigne: 'À la poitrine.', respire_normal: 'Il respire mal.' },
      }),
      v('rixe-tc', 'Rixe avec traumatisme crânien', 'TRAU04', 'P1', {
        bilan: 'Homme de 22 ans, coup de bouteille à la tête lors d\'une rixe, perte de connaissance, Glasgow 12, alcoolisé. Scanner urgent.',
        r: { tete: 'Il a pris une bouteille sur la tête.', pc: 'Oui, il est tombé.', alcool: 'Ça sent l\'alcool.' },
      }),
      v('conjugale', 'Violences conjugales', 'VIOL02', 'P2', {
        pitch: 'Ma voisine se fait frapper par son mari, elle est blessée…',
        bilan: 'Femme de 35 ans, violences conjugales, ecchymoses multiples, plaie de l\'arcade, enfants présents. Police sur place, orientation urgences et UMJ.',
        r: { sexe: 'C\'est une femme.', qualite: 'Je suis sa voisine.', danger: 'Le mari est encore là, il crie.' },
      }),
    ],
  }),
];
