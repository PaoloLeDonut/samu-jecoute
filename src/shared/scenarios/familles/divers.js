// Demandes diverses : médecin de garde, EHPAD, matériel, morsures, yeux.
const { scenario, variante: v } = require('../fabrique');

module.exports = [
  scenario({
    id: 'medecin-garde',
    titre: 'Demande de médecin de garde',
    pitch: 'Bonjour, je voudrais savoir quel médecin est de garde.',
    appelant: { nom: 'Fleury, Christine Fleury.', qualite: 'C\'est pour moi.', seul: true },
    patient: { sexe: 'F', age: 'J\'ai 55 ans.', nom: 'Christine Fleury.', naissance: 'Le 20 janvier 1971.', medecin: 'Le docteur Benoit, mais il est fermé.' },
    reponses: { conscient: 'Oui.', aupres: 'C\'est moi.', sexe: 'Une femme.' },
    variantes: [
      v('dents', 'Douleur dentaire', 'DOUL03', 'P3', {
        bilan: 'Femme de 55 ans, douleur dentaire depuis 2 jours, pas de fièvre, pas de tuméfaction. Orientation dentiste de garde.',
        r: { douleur: 'Oui, aux dents.', douleur_ou: 'Une molaire en bas.' },
      }),
      v('pharmacie', 'Pharmacie de garde', 'DIV02', 'P3', {
        bilan: 'Demande de pharmacie de garde pour renouvellement de traitement. Information donnée.',
        r: { quoi: 'J\'ai oublié de renouveler mon traitement, il me faut une pharmacie.' },
      }),
      v('conseil-fievre', 'Conseil pour fièvre', 'DIV01', 'P3', {
        bilan: 'Femme de 55 ans, fièvre 38,3 °C, rhinopharyngite, aucun signe de gravité. Conseil médical.',
        r: { froid: 'J\'ai 38,3.', quoi: 'J\'ai de la fièvre et le nez qui coule.' },
      }),
      v('cystite', 'Cystite', 'DIV02', 'P3', {
        bilan: 'Femme de 55 ans, signes de cystite simple sans fièvre. Médecin de garde, conseils.',
        r: { quoi: 'Ça me brûle quand je fais pipi.' },
      }),
      v('thoracique-banalisee', 'Douleur thoracique banalisée', 'CARD01', 'P1', {
        bilan: 'Femme de 55 ans, « brûlures d\'estomac » depuis 1 h avec irradiation à la mâchoire et sueurs, ECG : sus-décalage inférieur. SMUR.',
        flash: 'SCA ST+. SMUR.',
        r: { quoi: 'J\'ai des brûlures d\'estomac, je voudrais juste un médecin.', douleur: 'Oui, comme une brûlure.', irradiation: 'Ça monte dans la mâchoire.', sueurs: 'Oui, un peu.', douleur_ou: 'Au creux de l\'estomac, et dans la poitrine.' },
      }),
    ],
  }),

  scenario({
    id: 'ehpad',
    titre: 'Appel d\'EHPAD',
    pitch: 'Bonjour, infirmière de l\'EHPAD, j\'appelle pour un résident.',
    appelant: { nom: 'Lacroix, infirmière.', qualite: 'Je suis l\'infirmière de garde.' },
    patient: { sexe: 'F', age: 'Elle a 93 ans.', nom: 'Madame Odette Pons.', naissance: 'Le 15 avril 1933.', medecin: 'Le médecin coordonnateur, docteur Hamon.' },
    lieu: { type: 'travail', etage: 'Au premier étage, chambre 112.', acces: 'L\'EHPAD, entrée principale, sonnez à l\'interphone.' },
    reponses: { antecedents: 'Démence, insuffisance cardiaque, je vous faxe le DLU.', traitement: 'Tout est dans le dossier de liaison.' },
    variantes: [
      v('chute', 'Chute', 'TRAU03', 'P2', {
        bilan: 'Femme de 93 ans, chute nocturne en EHPAD, douleur de hanche droite avec rotation externe. Transport urgences.',
        r: { chute: 'Elle est tombée en allant aux toilettes.', douleur_ou: 'La hanche droite.' },
      }),
      v('detresse', 'Détresse respiratoire', 'RESP01', 'P1', {
        bilan: 'Femme de 93 ans, détresse respiratoire fébrile, SpO2 82 %, encombrement. Discussion de limitation thérapeutique avec la famille, O2. Avis médecin régulateur.',
        r: { respire: 'Elle respire très vite, ça gargouille.', respire_normal: 'Elle est très encombrée, SpO2 à 82.', froid: 'Elle a 39.' },
      }),
      v('deces', 'Constat de décès', 'ACR05', 'P3', {
        bilan: 'Femme de 93 ans, décès attendu en EHPAD (soins palliatifs). Demande de médecin pour certificat de décès.',
        r: { quoi: 'Elle est décédée, c\'était attendu, il me faut un médecin pour le certificat.', conscient: 'Elle est décédée.', respire: 'Non, elle est décédée.' },
      }),
      v('aeg', 'Altération de l\'état général', 'META06', 'P2', {
        bilan: 'Femme de 93 ans, AEG, refus alimentaire depuis 4 jours, déshydratation, fièvre 38 °C. Avis gériatrique, hospitalisation.',
        r: { quoi: 'Elle ne mange plus depuis quatre jours.' },
      }),
      v('hemorragie', 'Hémorragie digestive', 'DIG03', 'P1', {
        bilan: 'Femme de 93 ans sous anticoagulant, méléna abondant, TA 90/50. Transport urgences.',
        r: { vomit_sang: 'Non, mais elle a des selles noires, beaucoup.', anticoagulants: 'Oui, de l\'Eliquis.' },
      }),
    ],
  }),

  scenario({
    id: 'materiel-medical',
    titre: 'Problème de matériel médical',
    pitch: 'L\'appareil d\'oxygène de mon mari ne marche plus !',
    appelant: { nom: 'Picard, Monique Picard.', qualite: 'Je suis sa femme.' },
    patient: { sexe: 'H', age: 'Il a 76 ans.', nom: 'Roger Picard.', naissance: 'Le 9 novembre 1950.', medecin: 'Le docteur Charpentier.' },
    reponses: { antecedents: 'Il a les poumons malades, il est sous oxygène.' },
    variantes: [
      v('panne-o2', 'Panne de concentrateur', 'DIV04', 'P2', {
        bilan: 'Homme de 76 ans sous O2 au long cours, panne de concentrateur, SpO2 89 % à l\'air, sans détresse. Bouteille de secours, prestataire contacté.',
        r: { respire_normal: 'Il s\'essouffle un peu mais ça va.' },
      }),
      v('sonde', 'Sonde urinaire bouchée', 'DIG05', 'P3', {
        pitch: 'La sonde urinaire de mon mari est bouchée.',
        bilan: 'Homme de 76 ans, sonde urinaire bouchée depuis 4 h, globe vésical douloureux. Infirmière à domicile ou urgences.',
        r: { ventre: 'Il a mal au bas-ventre.' },
      }),
      v('transport', 'Demande de transport', 'DIV03', 'P3', {
        pitch: 'J\'ai besoin d\'une ambulance pour emmener mon mari à son rendez-vous.',
        bilan: 'Demande de transport programmé non urgent. Réorientation vers ambulance privée sur prescription.',
        r: { quoi: 'Il a un rendez-vous à l\'hôpital demain.' },
      }),
      v('bpco', 'Décompensation respiratoire', 'RESP04', 'P1', {
        bilan: 'Homme de 76 ans, BPCO, panne d\'O2 depuis 6 h, cyanose, SpO2 78 %, somnolence. SMUR.',
        r: { respire: 'Il respire très mal, il a les lèvres bleues.', respire_normal: 'Non, il respire très mal.', couleur: 'Il est bleu.', conscient: 'Il s\'endort.' },
      }),
      v('pompe', 'Pompe à insuline défaillante', 'DIV04', 'P2', {
        pitch: 'La pompe à insuline de mon mari affiche une alarme.',
        bilan: 'Homme de 76 ans, pompe à insuline en panne, glycémie 2,80 g/L, pas de cétose. Relais stylo, conseil diabétologue de garde.',
        r: { diabete: 'Oui, il a une pompe.' },
      }),
    ],
  }),

  scenario({
    id: 'morsure',
    titre: 'Morsure, piqûre',
    pitch: 'Je me suis fait mordre !',
    appelant: { nom: 'Charles, Laurent Charles.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'H', age: 'J\'ai 44 ans.', nom: 'Laurent Charles.', naissance: 'Le 27 juin 1982.', medecin: 'Le docteur Prevost.' },
    reponses: { conscient: 'Oui.', aupres: 'C\'est moi.', sexe: 'Un homme.' },
    variantes: [
      v('chien-main', 'Morsure de chien', 'TRAU12', 'P3', {
        bilan: 'Homme de 44 ans, morsure de chien à la main, plaies punctiformes, chien vacciné. Consultation pour soins et antibioprophylaxie.',
        r: { quoi: 'Le chien du voisin m\'a mordu la main.', ou_saigne: 'À la main.' },
      }),
      v('enfant-visage', 'Morsure au visage d\'un enfant', 'TRAU12', 'P1', {
        pitch: 'Le chien a mordu ma fille au visage !',
        bilan: 'Enfant de 4 ans, morsure de chien au visage, plaie délabrante de la joue. Transport vers chirurgie pédiatrique / maxillo-faciale.',
        r: { age: 'Elle a 4 ans.', qualite: 'Je suis son père.', aupres: 'Oui, je la tiens contre moi.', ou_saigne: 'À la joue.', saigne_abondamment: 'Oui, beaucoup.', nom_patient: 'Léa Charles.', sexe: 'Une petite fille.', entourage: 'Ma femme est là, elle s\'occupe du chien.' },
      }),
      v('vipere', 'Morsure de vipère', 'TRAU12', 'P1', {
        bilan: 'Homme de 44 ans, morsure de vipère au mollet en débroussaillant, œdème extensif, malaise. Avis antivenin, transport urgences.',
        r: { quoi: 'Un serpent m\'a mordu au mollet.', jambes: 'Ma jambe gonfle.' },
      }),
      v('frelons', 'Piqûres multiples de frelons', 'META05', 'P1', {
        bilan: 'Homme de 44 ans, une vingtaine de piqûres de frelons, urticaire généralisée, malaise, TA 90/50. Adrénaline, SMUR.',
        r: { quoi: 'Je me suis fait attaquer par des frelons, au moins vingt piqûres !', couleur: 'Je suis tout rouge.' },
      }),
      v('meduse', 'Piqûre de méduse', 'TRAU12', 'P3', {
        bilan: 'Homme de 44 ans, piqûre de méduse à la jambe, douleur locale, pas de signe général. Conseils, rinçage à l\'eau de mer.',
        r: { quoi: 'Une méduse m\'a piqué à la plage.', lieu: 'Sur la plage.' },
      }),
    ],
  }),

  scenario({
    id: 'oeil',
    titre: 'Problème à l\'œil',
    pitch: 'J\'ai reçu quelque chose dans l\'œil, j\'ai très mal !',
    appelant: { nom: 'Lemaire, Damien Lemaire.', qualite: 'C\'est moi.', seul: true },
    patient: { sexe: 'H', age: 'J\'ai 37 ans.', nom: 'Damien Lemaire.', naissance: 'Le 4 décembre 1989.', medecin: 'Le docteur Cousin.' },
    reponses: { conscient: 'Oui.', aupres: 'C\'est moi.', douleur: 'Oui, à l\'œil.', douleur_ou: 'L\'œil droit.', sexe: 'Un homme.' },
    variantes: [
      v('chimique', 'Projection chimique oculaire', 'DOUL04', 'P2', {
        bilan: 'Homme de 37 ans, projection de déboucheur (soude) dans l\'œil droit, lavage 15 min en cours. Urgences ophtalmologiques.',
        r: { quoi: 'J\'ai reçu du déboucheur dans l\'œil.' },
      }),
      v('corps-etranger', 'Corps étranger', 'DOUL04', 'P3', {
        bilan: 'Homme de 37 ans, corps étranger superficiel après meulage, sans baisse d\'acuité. Ophtalmologiste de garde.',
        r: { quoi: 'Je meulais et j\'ai reçu une poussière.' },
      }),
      v('baisse-vision', 'Baisse brutale de la vision', 'DOUL04', 'P1', {
        pitch: 'Je ne vois plus rien d\'un œil, d\'un coup !',
        bilan: 'Homme de 37 ans, cécité monoculaire brutale indolore. Suspicion d\'occlusion de l\'artère centrale de la rétine : urgences ophtalmologiques immédiates.',
        r: { douleur: 'Non, je n\'ai pas mal.', debut: 'D\'un coup, il y a une demi-heure.' },
      }),
      v('glaucome', 'Glaucome aigu', 'DOUL04', 'P2', {
        bilan: 'Homme de 37 ans, œil rouge très douloureux, vision floue, halos, vomissements. Suspicion de glaucome aigu : urgences ophtalmologiques.',
        r: { evolution: 'J\'ai vomi, et je vois des halos autour des lumières.' },
      }),
      v('coup', 'Traumatisme de l\'œil', 'TRAU07', 'P2', {
        bilan: 'Homme de 37 ans, coup de poing sur l\'œil, hématome palpébral, vision conservée, diplopie. Urgences ophtalmologiques.',
        r: { quoi: 'J\'ai pris un coup de coude au foot.', tete: 'Oui, sur l\'œil.' },
      }),
    ],
  }),
];

// Appels d'EHPAD : établissements remarquables (fiche dans le logiciel).
const { lieu } = require('../../etablissements');
for (const v of module.exports.find((s) => s.id === 'ehpad').variantes) v.lieux = v.lieux || [lieu('EHPAD_TILLEULS'), lieu('EHPAD_OLIVIERS')];
