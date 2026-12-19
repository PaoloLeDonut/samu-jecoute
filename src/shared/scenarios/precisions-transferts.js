// Transferts inter-hospitaliers : réponses du service demandeur, variante
// par variante, aux questions de « situation précise » (precisions.js) :
// motif du transfert, état actuel et constantes, raison de l'hospitalisation,
// examens réalisés. Même format que precisions.js (clé 'scenario/variante').

module.exports = {
  // ---- Cardiologie ----
  'transfert-cardio/stemi': {
    motif_transfert: 'Un SCA ST+ inférieur, pour une coronarographie en urgence.',
    etat_actuel: 'Tension 125/80, pouls 72, saturation 97 % en air. Il a encore mal, 4 sur 10. Pas de trouble du rythme au scope.',
    motif_hospit: 'Il est arrivé il y a une heure, adressé par son médecin pour une douleur thoracique qui a commencé il y a deux heures en bêchant son jardin.',
    examens: 'ECG : sus-décalage en D2, D3, aVF avec miroir en antérieur. La troponine est partie, pas encore le résultat. Pas d\'imagerie, on n\'a pas voulu perdre de temps.',
  },
  'transfert-cardio/stemi-choc': {
    motif_transfert: 'Un SCA ST+ antérieur en choc cardiogénique, pour coronarographie et peut-être une assistance circulatoire.',
    etat_actuel: 'Tension 80/50 sous noradrénaline à 1 mg/h, pouls 115, saturation 90 % sous 9 litres au masque. Il est marbré jusqu\'aux genoux, il urine très peu.',
    motif_hospit: 'Il a été amené par les pompiers il y a une heure et demie pour une douleur thoracique, il s\'est dégradé ici en vingt minutes.',
    examens: 'ECG : sus-décalage de V1 à V6. Échographie au lit : la fonction du ventricule gauche est très altérée, pas d\'épanchement. Lactates à 4,5. Troponine très élevée.',
    traitement_cours: 'Deux voies veineuses, noradrénaline à 1 mg/h à la seringue, aspirine et héparine faites, oxygène au masque.',
  },
  'transfert-cardio/nstemi': {
    motif_transfert: 'Un SCA sans sus-décalage, troponine positive, pour une coronarographie dans les 24 heures. L\'USIC du CHU a une place.',
    etat_actuel: 'Il va bien, il n\'a plus mal depuis ce matin. Tension 135/80, pouls 68, saturation 98 %.',
    motif_hospit: 'Il a consulté hier soir pour des douleurs thoraciques à l\'effort depuis trois jours. On l\'a gardé en observation.',
    examens: 'ECG : sous-décalage en latéral, sans sus-décalage. Troponine à 120 puis 480 à trois heures. Radio de thorax normale.',
  },
  'transfert-cardio/bav': {
    motif_transfert: 'Un BAV complet, pour la pose d\'une sonde de stimulation puis d\'un pacemaker en rythmologie.',
    etat_actuel: 'Pouls à 35 sans traitement, 50 sous Isuprel. Tension 100/60. Il est conscient, un peu fatigué. Pas de nouvelle syncope depuis l\'Isuprel.',
    motif_hospit: 'Il est arrivé ce matin après trois malaises avec perte de connaissance chez lui, dont un avec une plaie de l\'arcade.',
    examens: 'ECG : BAV complet, échappement à QRS larges à 35 par minute. Kaliémie normale à 4,2. Pas de surdosage, il ne prend pas de bêtabloquant.',
    traitement_cours: 'Isuprel à la seringue, palettes de stimulation externe posées sur le thorax, prêtes à servir.',
  },
  'transfert-cardio/dissection': {
    motif_transfert: 'Une dissection aortique de type A, pour la chirurgie cardiaque du CHU. Le chirurgien est prévenu.',
    etat_actuel: 'Tension 160/90 aux deux bras sous nicardipine, on vise 120. Pouls 88. Il a toujours très mal dans le dos, 8 sur 10 malgré la morphine.',
    motif_hospit: 'Il est arrivé il y a une heure pour une douleur brutale entre les omoplates, comme un coup de couteau.',
    examens: 'Angioscanner thoracique : dissection de type A qui part de l\'aorte ascendante, pas d\'épanchement péricardique. ECG sans sus-décalage. Les images sont transférées au CHU.',
    traitement_cours: 'Nicardipine à la seringue, morphine titrée, deux voies veineuses. Pas d\'anticoagulant, bien sûr.',
  },

  // ---- Neurologie ----
  'transfert-neuro/avc-thrombectomie': {
    motif_transfert: 'Un AVC sylvien gauche avec occlusion de l\'artère cérébrale moyenne, pour une thrombectomie au CHU.',
    etat_actuel: 'Elle est consciente, aphasique, hémiplégique droite. NIHSS à 16. Tension 165/90, pouls irrégulier à 90, saturation 96 %, glycémie 1,10.',
    motif_hospit: 'Elle a été amenée par les pompiers, alerte thrombolyse. Son mari l\'a trouvée à 14 h, elle ne parlait plus.',
    examens: 'Scanner et angioscanner : pas de saignement, occlusion de la sylvienne gauche. Bio sans anomalie. Thrombolyse débutée à 15 h 10, malgré l\'apixaban pris hier soir, avis du neurologue.',
    scanner: 'Oui, scanner et angioscanner faits, les images sont sur le serveur régional, le neuroradiologue les a vues.',
  },
  'transfert-neuro/hematome': {
    motif_transfert: 'Un hématome sous-dural aigu avec effet de masse, la neurochirurgie veut l\'opérer.',
    etat_actuel: 'Glasgow 13, elle est somnolente mais répond aux ordres. Pupilles égales. Tension 150/85, pouls 80.',
    motif_hospit: 'Elle est tombée chez elle hier soir, on l\'a amenée ce matin parce qu\'elle était plus endormie que d\'habitude.',
    examens: 'Scanner cérébral : hématome sous-dural gauche de 15 mm avec déviation de la ligne médiane. Bio normale. On a antagonisé l\'apixaban à 10 h.',
    scanner: 'Oui, fait à 9 h 30, les images sont parties au CHU.',
  },
  'transfert-neuro/hsa': {
    motif_transfert: 'Une hémorragie méningée, pour l\'artériographie et l\'embolisation en neuroradiologie au CHU.',
    etat_actuel: 'Glasgow 14, céphalées intenses, elle vomit. Tension 170/95, on la descend sous nicardipine. Pas de déficit.',
    motif_hospit: 'Elle est arrivée il y a deux heures pour un mal de tête brutal, le pire de sa vie, en sortant de la douche.',
    examens: 'Scanner cérébral : hémorragie sous-arachnoïdienne, pas d\'hydrocéphalie pour l\'instant. L\'angioscanner suggère un anévrisme de la communicante antérieure. Bio normale.',
    scanner: 'Oui, scanner et angioscanner faits, les images sont transmises.',
  },
  'transfert-neuro/avc-stable': {
    motif_transfert: 'Un AVC ischémique mineur hors délai, pour l\'UNV du CHU.',
    etat_actuel: 'Le déficit du bras gauche est stable depuis l\'arrivée, NIHSS à 3. Tension 150/80, pouls 76, glycémie normale.',
    motif_hospit: 'Elle est arrivée ce matin, elle s\'est réveillée avec le bras gauche lourd. Elle s\'était couchée à 22 h, donc on est hors délai.',
    examens: 'Scanner cérébral sans saignement, pas d\'occlusion à l\'angioscanner. ECG : fibrillation atriale connue. Bio normale.',
    scanner: 'Oui, fait ce matin, les images sont parties.',
  },
  'transfert-neuro/coma': {
    motif_transfert: 'Un hématome intracérébral avec coma, pour la neurochirurgie et la réanimation du CHU.',
    etat_actuel: 'Intubée, ventilée, sédatée. Avant l\'intubation elle était à Glasgow 7. Pupilles égales pour l\'instant. Tension 160/90, pouls 70.',
    motif_hospit: 'Sa fille l\'a trouvée par terre chez elle ce matin, elle ne se réveillait pas.',
    examens: 'Scanner cérébral : gros hématome capsulo-lenticulaire droit avec inondation ventriculaire. Gaz du sang corrects sous ventilation. Antagonisation de l\'apixaban faite.',
    scanner: 'Oui, fait avant l\'intubation, les images sont transmises.',
    intube: 'Oui, intubée, ventilée, sédatée au propofol et sufentanil.',
  },

  // ---- Réanimation ----
  'transfert-rea/sepsis': {
    motif_transfert: 'Un choc septique d\'origine urinaire qui ne répond pas au remplissage, pour la réanimation du CHU.',
    etat_actuel: 'Tension 75/40 malgré trois litres de remplissage, noradrénaline à 1 mg/h. Pouls 125, 39,5 °C, saturation 94 % sous 3 litres. Il est encore conscient, Glasgow 14. Il n\'urine plus.',
    motif_hospit: 'Il est hospitalisé chez nous depuis hier pour une pyélonéphrite, il s\'est dégradé cette nuit.',
    examens: 'Lactates à 5, créatinine qui monte, globules blancs à 22 000. L\'échographie rénale montre un rein droit dilaté. Hémocultures prélevées, antibiotiques débutés à 4 h.',
  },
  'transfert-rea/detresse-respi': {
    motif_transfert: 'Une décompensation de BPCO en échec de VNI, pour la réanimation, intubation à discuter.',
    etat_actuel: 'Sous VNI, saturation 86 %, il respire à 32. Il s\'endort, Glasgow 12. Tension 145/85, pouls 110.',
    motif_hospit: 'Il est hospitalisé depuis trois jours pour une exacerbation de sa BPCO sur une bronchite.',
    examens: 'Gaz du sang sous VNI : pH 7,22, PaCO2 75. Radio de thorax : distension, pas de pneumothorax. Bio sans particularité.',
    intube: 'Non, pas encore, il est sous VNI. On préfère que l\'équipe qui le transporte décide.',
  },
  'transfert-rea/hemorragie': {
    motif_transfert: 'Une hémorragie digestive haute chez un cirrhotique, pour une endoscopie en urgence et la réanimation du CHU.',
    etat_actuel: 'Tension 95/55, pouls 110, il a encore vomi du sang il y a une demi-heure. Conscient, un peu pâle.',
    motif_hospit: 'Il est arrivé cette nuit pour des vomissements de sang, il est connu pour une cirrhose alcoolique.',
    examens: 'Hémoglobine à 6, plaquettes à 70 000, TP à 45 %. Pas d\'endoscopie possible ici la nuit.',
    traitement_cours: 'Deux voies veineuses, deux culots passés, un troisième en cours. Octréotide à la seringue, IPP, antibiotiques.',
  },
  'transfert-rea/post-op': {
    motif_transfert: 'Une péritonite post-opératoire à J2 d\'une colectomie, pour la réanimation chirurgicale. On n\'a pas de réanimation à la clinique.',
    etat_actuel: 'Tension 90/50, pouls 120, 39 °C. Le ventre est dur, très douloureux. Il est conscient.',
    motif_hospit: 'Il a été opéré il y a deux jours d\'une colectomie pour un cancer du côlon. Ça allait jusqu\'à hier soir.',
    examens: 'Scanner abdominal : pneumopéritoine et épanchement, suspicion de lâchage de suture. Lactates à 3, globules blancs à 19 000. Le chirurgien demande la reprise au CHU.',
  },
  'transfert-rea/stable-usc': {
    motif_transfert: 'Une insuffisance rénale aiguë, pour la dialyse en néphrologie au CHU.',
    etat_actuel: 'Il va bien. Tension 140/80, pouls 78, saturation 96 %. Le potassium est contrôlé.',
    motif_hospit: 'Il est hospitalisé depuis avant-hier pour une gastro avec déshydratation, les reins ont lâché.',
    examens: 'Créatinine à 650, potassium à 6,8 à l\'arrivée, 5,2 après traitement. ECG normal maintenant. Échographie rénale sans obstacle.',
  },

  // ---- Pédiatrie, néonatologie ----
  'transfert-pedia/premature': {
    motif_transfert: 'Un prématuré de 32 semaines en détresse respiratoire, pour la réanimation néonatale de niveau 3.',
    etat_actuel: 'Sous CPAP, FiO2 à 40 %, saturation 92 %. Il tire un peu, fréquence à 70. Fréquence cardiaque 160, température 36,8 en couveuse.',
    motif_hospit: 'Né ici il y a trois heures, par voie basse, accouchement prématuré qu\'on n\'a pas pu arrêter.',
    examens: 'Radio de thorax : maladie des membranes hyalines. Glycémie à 0,45, on a mis un glucosé. Pas de gaz du sang fiable.',
    poids_naissance: '1,7 kilo, né à 32 semaines.',
  },
  'transfert-pedia/cardiopathie': {
    motif_transfert: 'Une cyanose réfractaire avec suspicion de cardiopathie ducto-dépendante, pour la cardiopédiatrie.',
    etat_actuel: 'Saturation à 75 % malgré l\'oxygène, fréquence cardiaque 170, il respire vite mais sans tirage. Prostaglandines en cours.',
    motif_hospit: 'Né à terme ce matin, on a vu qu\'il était bleu au bout d\'une heure de vie.',
    examens: 'Souffle à l\'auscultation, saturation pré et post-ductale différente. Radio de thorax : silhouette cardiaque anormale. Pas d\'échographie cardiaque possible ici.',
    poids_naissance: '3,2 kilos, né à terme.',
  },
  'transfert-pedia/enfant-bronchiolite': {
    motif_transfert: 'Une bronchiolite grave avec apnées, pour la réanimation pédiatrique.',
    etat_actuel: 'Saturation à 90 % sous 2 litres, il fait des apnées avec ralentissement du cœur, il s\'épuise. Il ne boit plus.',
    motif_hospit: 'Il est hospitalisé aux urgences pédiatriques depuis hier soir pour une bronchiolite, il s\'aggrave depuis ce matin.',
    examens: 'Gaz du sang capillaire : PCO2 à 65. Test VRS positif. Radio sans pneumopathie.',
    poids_naissance: 'Il pèse 4,2 kilos, né à terme.',
    couveuse: 'Non, il est dans son lit, sous oxygène aux lunettes.',
  },
  'transfert-pedia/enfant-fracture': {
    motif_transfert: 'Une fracture supracondylienne du coude à opérer en chirurgie pédiatrique au CHU.',
    etat_actuel: 'Il est calme, il a moins mal depuis la morphine. Le pouls radial est bien perçu, la main est chaude et il bouge les doigts.',
    motif_hospit: 'Il est tombé de la balançoire à l\'école cet après-midi, ses parents l\'ont amené directement.',
    examens: 'Radio du coude : fracture supracondylienne déplacée. Il est à jeun depuis midi.',
    poids_naissance: 'Il pèse 30 kilos.',
    couveuse: 'Non, c\'est un grand, il a une attelle.',
  },
  'transfert-pedia/hypoglycemie-nne': {
    motif_transfert: 'Des hypoglycémies répétées chez un nouveau-né, pour une perfusion et une surveillance en néonatologie.',
    etat_actuel: 'Glycémie à 0,50 sous perfusion, il est tonique, il tète un peu. Température normale.',
    motif_hospit: 'Né ici cette nuit, la maman est diabétique sous insuline pendant la grossesse.',
    examens: 'Glycémies à 0,25 puis 0,30 malgré les biberons. Le reste du bilan est normal, pas de signe d\'infection.',
    poids_naissance: '2,4 kilos, né à 38 semaines.',
    couveuse: 'Oui, en couveuse, sans oxygène.',
  },

  // ---- Transferts simples ----
  'transfert-simple/ortho': {
    motif_transfert: 'Une fracture du col du fémur, pour l\'orthopédie de la clinique qui l\'opère demain.',
    etat_actuel: 'Elle va bien, constantes normales, elle est calmée par les antalgiques.',
    motif_hospit: 'Elle est tombée chez elle hier, elle est hospitalisée chez nous depuis, on n\'a pas de chirurgien orthopédiste.',
    examens: 'Radio du bassin : fracture du col du fémur droit. Bio et ECG pré-opératoires faits, normaux.',
  },
  'transfert-simple/retour': {
    motif_transfert: 'Un retour dans son service d\'origine après un examen.',
    etat_actuel: 'Elle va bien, rien n\'a changé.',
    motif_hospit: 'Elle est hospitalisée dans son hôpital d\'origine pour une pneumopathie, elle est venue ici seulement pour le scanner.',
    examens: 'Le scanner thoracique qu\'on vient de faire, le compte rendu part avec elle.',
  },
  'transfert-simple/psychiatrie': {
    motif_transfert: 'Une hospitalisation en psychiatrie à la demande d\'un tiers, pour une mélancolie délirante.',
    etat_actuel: 'Elle est calme, prostrée, elle ne mange plus. Constantes normales.',
    motif_hospit: 'Sa fille l\'a amenée hier, elle ne s\'alimente plus depuis une semaine et dit qu\'elle veut mourir.',
    examens: 'Bilan somatique complet normal : bio, ECG, scanner cérébral. Le certificat du tiers et les deux certificats médicaux sont faits.',
  },
  'transfert-simple/degradation': {
    motif_transfert: 'Au départ, juste un transfert vers la cardiologie pour un bilan de malaise… mais maintenant elle s\'est mise en tachycardie.',
    etat_actuel: 'Pouls à 160, tension 90/55, elle a mal à la poitrine et elle est pâle. Ça a commencé il y a dix minutes.',
    motif_hospit: 'Elle est hospitalisée depuis trois jours pour des malaises à répétition.',
    examens: 'ECG fait à l\'instant : tachycardie régulière à QRS fins, à 160. Bio d\'hier normale. Le médecin de garde arrive.',
    surveillance: 'Ben… maintenant, oui, je crois qu\'il faudrait un médecin.',
  },
  'transfert-simple/dialyse': {
    motif_transfert: 'Sa séance de dialyse au centre, elle est stable.',
    etat_actuel: 'Elle va bien, constantes habituelles. Le potassium de ce matin est correct.',
    motif_hospit: 'Elle est hospitalisée chez nous depuis lundi pour une infection urinaire, elle est dialysée trois fois par semaine.',
    examens: 'La bio de ce matin : potassium 5,1, rien d\'urgent.',
  },
};
