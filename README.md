<p align="center"><img src="src/renderer/img/logo.svg" alt="SAMU, j'écoute" width="460"></p>

<p align="center"><a href="https://discord.gg/kYG9qDbXPB"><b>💬 Rejoindre le Discord</b></a></p>

# 🚨 SAMU, j'écoute

Hello à toi ! *(je dis toi mais il faut __sacher__ que j'écris ce message alors que le serveur est vide)*

Il y a peu, j'ai remarqué qu'aucun site ou logiciel de simulation de gestion d'un centre d'appels d'urgence ne correspondait à mes critères. C'est pour cela que j'ai décidé d'en faire un axé sur un CRRA 15, un **Centre de Régulation et de Réception des Appels du 15**, du SAMU donc.

# Le jeu
Le **principe** du jeu : deux rôles, deux façons de jouer
- L'Assistant de Régulation Médicale (ARM)
> Des appels arrivent avec de nombreux scénarios possible. Le but : poser des questions avec pleins de boutons, prioriser l'appel, remplir la fiche d'appel, donner des consignes ou renseigner l'appelant et engager les moyens adéquats si nécessaire (VSAV ou ASSU - voire VLSM, VLM, AR ou encore moyen héliporté).
- Le Médecin Régulateur (MR)
> Les ARM ont la possibilité de transférer un appel au MR pour des appels nécessitant une expertise médicale. Le MR gère aussi les bilans transmis par les moyens engagés et oriente les victimes vers les structures hospitalières à la fin des interventions.

# Un gameplay immersif
Le jeu est tellement immersif qu'il a la gueule d'un logiciel développé en 2002, car on le sait, nos services publics sont **__sous financés__** 🥰😌 et surtout très en **__retard__**. Y a même des bugs simulés exprès :
- logiciel qui ne répond plus (on est sous windows XP ???) ;
- erreur de "clé d'identification" (souvent accompagné d'un "PUTAIN ENCORE") ;
- une session qui a expirée avec un mot de passe à retaper (génial ça pendant un appel d'urgence pour ACR... merci le service info).

Concrètement, le jeu c'est :
- Plus de 800 situations différentes, de la simple demande de conseil à l'arrêt cardiaque, en passant par les appels pièges
- L'ensemble des moyens du département de l'Hérault (unique département pour l'instant)
- Un suivi de A à Z de chaque appel : prise des informations, engagement des moyens, bilans des personnels sur place, orientation vers la structure
- Possibilité de jouer en solo ou en réseau (peer to peer, avec Hamachi par exemple), entre ARM et médecins régulateurs, avec possibilité de communiquer entre les postes directement en jeu via un merveilleux téléphone. ⚠️ *Le jeu est pensé pour le jeu à plusieurs. Notamment ARM + MR. Il est tout à fait jouable seul cependant.*

# TRANSPARENCEEEEEEEEEEEE

Je ne vais pas passer par 4 chemins, *`[Erreur clé d'identification] [Réessayer]`*
Je rigole pardon, **LE JEU EST ENTIEREMENT DEV PAR IAAAAAA** 🤖 (désolé pour l'eau...)
Je m'occupe uniquement du game design, (des idées, des fonctionnalités à ajouter, des mécanismes de jeu et des tests) et surtout de prendre plaisir avec mes amis dessus (groupe un peu niche niveau jeux MDR).
C'est la raison pour laquelle le jeu sera **EN LIBRE ACCÈS, GRATUIT, FREE, OPEN FOR EVERYONE**. Alors oui, ça m'a pris du temps, ça m'a demandé d'utiliser mon abonnement IA mais honnêtement je le payais déjà et je l'utilisais rarement. Et puis en plus je suis un gros chômeur, j'écris ce message à 4 jours de mes partiels du S5 de ma licence de droit, et je me retrouve à faire ça plutôt que réviser, donc mon temps a pas grande valeur lol (ni mes notes je le sens..)

# Ptn tu parles, et du coup ?

Actuellement il est pas dispo. ça fait quelques jours que je carbure à ajouter, retirer, modifier, refaire tout un truc. Donc je vous donnerai des nouvelles. Des poutous 💋

---

# Infos techniques

Dans le jeu, on travaille sur **PARS 15** (*Paolo's Advanced Regulation
Solution 15*), le logiciel de régulation fictif de l'éditeur fictif
*Paolo's Solutions*. Application de bureau Electron, en solo ou en réseau.

## Télécharger le jeu (Windows 10/11)
Onglet **Releases** du dépôt → télécharger `SAMU-jecoute-x.y.z.exe` → double-clic.
(Windows SmartScreen : « Informations complémentaires » → « Exécuter quand même ».)

## Développer
```bash
npm install
npm start          # lance l'application
npm run build:win  # fabrique l'exe dans dist/
```

## Publier une nouvelle version
Changer `version` dans `package.json`, puis créer un tag `vX.Y.Z` :
GitHub Actions compile l'exe sous Windows et le joint à la Release.

## Jouer
Le jeu se déroule dans l'**Hérault (34)**.

Au lancement, l'écran de connexion demande votre **nom**, votre **prénom** et
votre **fonction** :
- **ARM** : vous décrochez les appels, remplissez le dossier, engagez les
  moyens et transférez au médecin régulateur ;
- **MR (médecin régulateur)** : vous ne recevez pas d'appels « normaux », seulement
  ceux transférés en régulation (« Transférer RM »). Ils s'affichent dans la
  **file de régulation** (fenêtre 1, classés par priorité puis attente, avec le
  motif, la commune et le résumé de l'ARM) et dans l'onglet *En attente RM* de
  la fenêtre 2. Vous choisissez celui à **Prendre** / **Réguler**. Seul MR, un ARM
  automatique décroche les appels et vous les transfère.

- **Fenêtre 1 — Module ARM** : dialogue, dossier à remplir, interrogatoire,
  consignes, carte, moyens engageables.
- **Fenêtre 2 — Tableau de suivi** : dossiers, carte des moyens, bilans à
  traiter, état des moyens, fil des appels. Avec deux écrans, chaque fenêtre
  s'ouvre sur son écran.
- Un appel arrive quelques secondes après le lancement, puis toutes les 40 à
  90 s (plus souvent à plusieurs joueurs). Le lieu est une **vraie adresse**
  tirée au sort parmi ~1 700 adresses réelles réparties dans 340 communes du
  département (les communes peuplées sortent plus souvent).
- **152 scénarios** (malaises, douleurs, pédiatrie, obstétrique, accidents,
  intoxications, psychiatrie, demandes diverses…) de **5 variantes** chacun :
  vraies urgences (pendaison, électrisation, plaie par arme, ensevelissement,
  hémorragie digestive…), urgences relatives (syncope, tension, vertiges,
  corps étranger, fièvre au retour de voyage…) et beaucoup d'appels sans
  urgence (canulars, erreurs, renseignements, autre service, démarches
  administratives, détresse sociale, appel pour annuler, appel silencieux
  qui cache une vraie urgence…),
  dont des appels de professionnels : téléassistance, pompiers ou police sur
  place, accidents agricoles, appels erronés, et **transferts secondaires**
  (un service de soins demande un transfert : cardio, neuro, réa, pédiatrie,
  transfert simple). Pour un transfert, l'ARM transmet au MR qui choisit une
  AR, une ASSU + VLM ou une ASSU seule ; l'adresse se localise en tapant le
  nom de l'établissement. L'humeur de l'appelant varie (calme, paniqué,
  agacé, dur d'oreille) et un même scénario ne revient pas tout de suite.
- **Cohérence** : les réponses suivent l'état réel de la victime (une victime
  inconsciente ne « parle » pas, un randonneur blessé a mal là où il est
  blessé…) et ne se contredisent pas entre elles : si la consigne « traitement
  d'urgence » fait utiliser un stylo d'adrénaline, l'appelant dit aussi qu'il
  en a un quand on demande les allergies ; même chose pour la Ventoline, le
  diabète, les anticoagulants, l'âge et la date de naissance, le « je » quand
  c'est la victime qui appelle, les gestes quand l'appelant n'est pas à côté…
  Un audit automatique vérifie chaque scénario, variante et état.
  `npm run fiches` écrit dans `fiches/` une fiche par scénario avec la
  réponse de l'appelant à **chaque question et chaque consigne**.
- **Paroles de l'appelant** : plusieurs formulations pour une même réponse,
  des réponses plus longues ; parfois l'appelant enchaîne de lui-même sur un
  détail lié, et pendant une urgence il ajoute des informations **sans qu'on
  les lui demande** (« Attendez… il devient tout bleu ! »).
- **Lieu** : la commune propose les 341 communes du département ; l'adresse
  propose les adresses de tout l'Hérault (géocodage IGN, **Internet
  nécessaire**) — une même rue apparaît dans chaque commune où elle existe.
  Si la commune est déjà saisie, ses adresses sortent en premier. Choisir la
  commune après l'adresse garde la position précise (ou recherche l'adresse
  dans la nouvelle commune).
- **Motif** : liste unique codifiée (ACR01, CARD01, RESP05…), recherche par
  code, libellé ou mots du langage courant.
- **Questions** : 117 questions, dont des questions ciblées par pathologie
  (cœur/AVC, grossesse, enfant, intoxication, accident, psy, diabète/fièvre/
  allergie). Quand la situation le demande, un onglet **★ SITUATION PRÉCISE**
  clignote avec des questions propres à l'appel (ex. ingestion de liquide
  vaisselle : quelle quantité ? produit ? vomissements ?).
- **Partenaires** : « Prévenir PN/GN » (police nationale ou gendarmerie selon
  la commune), « Prévenir SP » (CTA-CODIS) : ils accusent réception au bout
  de quelques dizaines de secondes. Sur une agression, un AVP, un incendie…
  les équipes sur place le réclament s'ils n'ont pas été prévenus.
- **SAUV Life** : « Alerter SAUV Life » prévient les citoyens sauveteurs
  proches (application type SAUV Life / Staying Alive). En ville, quelqu'un
  accepte souvent ; il arrive avant les secours et prend le massage cardiaque,
  puis pose un DAE.
- **Consignes** (RCP, DAE, désobstruction, PLS, compression, urgences par ses
  propres moyens, médecin traitant, maison médicale de garde…) : elles ont un
  effet sur le patient. Sans la bonne consigne à temps, l'état s'aggrave
  (ex. fausse route sans désobstruction pendant 45 s → arrêt respiratoire).
  Si l'appelant n'est plus en ligne, il rappelle. L'aggravation s'arrête quand
  un moyen arrive sur place.
- **Moyens** : VSAV et VLSM (SDIS 34), VLM et AR (SMUR), hélicoptère, Dragon,
  ASSU (seules certaines sociétés sont de garde). Dans chaque caserne, une
  partie des VSAV est indisponible (au moins un reste disponible). Toutes les
  2 à 4 minutes, des moyens changent : une ASSU prend la garde, une autre la
  quitte ; un VSAV redevient disponible, un autre part en indisponibilité
  (dernier changement en bas de la fenêtre 2, la main courante en info-bulle). Une fois le lieu localisé,
  ils sont classés par délai d'arrivée. Cycle : déclenché → en route → sur
  place → bilan → transport → hôpital → retour base. Les délais de
  déclenchement et de trajet sont accélérés ×2.
- **Bilans** : un moyen non médicalisé (VSAV, ASSU, VLSM) auprès d'un patient
  grave sans SMUR envoie un **bilan flash** (demande de renfort) : on engage
  un SMUR (le bilan disparaît et l'orientation est bloquée jusqu'au bilan du
  VLM / AR) ou on répond « Pas de renfort SMUR » ; un VLM ou
  une AR ne demande jamais de SMUR. Puis un **seul bilan complet** par
  patient : celui du VLM / VLSM / AR s'il y en a un d'engagé, sinon celui du
  premier moyen sur place. Le niveau de détail dépend de l'équipe :
  *secouriste* (VSAV, ASSU : victime, conscience, constantes), *infirmier*
  (VLSM : antécédents, examen, paramètres, soins, peut demander un SMUR) ou
  *médical* (VLM, AR, hélico : antécédents, examen, paramètres, hypothèse
  diagnostique, thérapeutique, décision).
- **Orientation** : une seule décision pour le patient. « Transporter » envoie
  tous les moyens sur place au même hôpital. Une case « SMUR / infirmier dans
  le transport » permet de faire rentrer l'équipe médicale à sa base et de
  laisser le VSAV ou l'ASSU transporter seul. Le dossier se **clôt tout
  seul** quand tous ses moyens sont en retour base ou disponibles et que plus
  personne n'est en ligne.
- **Saisie** : tout ce qui est tapé passe en majuscules, avec les accents
  « cassés » d'un vieux logiciel (BÃ‰ZIERS) ; chaque touche fait un vrai bruit
  de clavier enregistré (quatre sons de touche, un pour la barre d'espace).
  La recherche des communes et adresses comprend quand même.
- **Réglages** (bouton en haut à droite, pour tous les joueurs) : volume des
  touches et volume des notifications, de 0 à 200 %.
- **Barre du haut** : nombre d'ARM et de MR connectés (détail au survol) ;
  barre d'état : votre poste (ARM-01, ARM-02, MR-01…).
- **Transférer RM** : l'appel part en file d'attente du médecin régulateur.
- **Fiche dossier** : clic sur un dossier → fenêtre dédiée (modifier,
  contre-appeler, engager un renfort, orienter, clôturer, réouvrir).
- **Notifications** : arrivées SMUR, bilans, appels à réguler (MR),
  arrivées à l'hôpital, réponses des partenaires… s'affichent en bas à droite
  avec un son (clic : ouvre le dossier).
- **Horloge de jeu, nuit et jour** : l'heure affichée est celle de la partie.
  L'hôte la règle à tout moment (date et heure précises, raccourcis 8 h, 12 h,
  20 h, 23 h, 3 h, ou heure réelle) : elle change chez tous les joueurs. La
  nuit (21 h – 7 h), les appels changent : sorties de boîte (alcool, rixe,
  GHB), personnes âgées seules, crises psychiatriques. Le bandeau en haut
  indique ☾ NUIT / ☀ JOUR et la météo.
- **Saturation** : un appel qui sonne trop longtemps (ou un appelant laissé
  trop longtemps en attente) est **perdu** — environ 5 min pour une urgence,
  15 à 25 min pour un appel moins urgent, jamais en attente du médecin
  régulateur : l'appelant raccroche (sans notification)… et rappelle énervé
  un peu plus tard.
- **« Je vous laisse raccrocher »** : si la situation le permet, l'appelant
  dit au revoir et l'appel se termine ; sinon il insiste pour rester en ligne
  (arrêt cardiaque, personne n'a encore été envoyé, enfant seul, appelant
  paniqué…). Des SMUR deviennent parfois indisponibles (AR en
  désinfection, équipage en pause…). Les **hélicoptères restent au sol la
  nuit** et par mauvais temps (orage, brouillard, vent violent : météo
  aléatoire ou réglée par l'hôte).
- **Décision médicale sans moyen** (MR) : sous l'interrogatoire, le médecin
  régulateur peut conclure par un **conseil médical**, la pharmacie, le
  **médecin traitant**, la **maison médicale de garde**, les urgences par ses
  propres moyens, le **dentiste de garde**, un **infirmier à domicile**, une
  **consultation spécialisée**, **SOS Médecins** ou le **médecin de garde
  (PDSA)**. Chaque option dépend de l'heure (médecin traitant en journée,
  garde le soir et le week-end) et du lieu (SOS Médecins seulement dans les
  villes couvertes). SOS Médecins et le médecin de garde sont d'abord
  **contactés** : ils acceptent (visite dans les 5 à 20 min, avec leur bilan),
  **refusent** (déjà en visite, injoignable, patient trop grave pour eux) ou
  ne peuvent passer **que dans 1 h 30 à 2 h 30** : le médecin régulateur
  accepte le délai ou cherche une autre solution. Un patient laissé avec un
  conseil ou une visite tardive **rappelle** si ça s'aggrave.
- **Renseigner / réorienter** (ARM, onglet à côté des consignes) : pharmacie
  de garde (3237), médecin de garde (116 117), dentiste de garde, 17, 115,
  ligne d'écoute (3114), « pas du ressort des secours », démarche
  administrative, transport non urgent, rappel du cadre du 15 (canulars).
  L'appelant remercie si c'est la bonne réponse, sinon il redit ce qu'il
  cherche ; s'il s'agit en fait d'une urgence, il proteste.
- **Appel silencieux** : une femme victime de violences ne peut pas parler.
  Donnez la consigne **Code oui / non** : elle tape une fois pour oui, deux
  fois pour non, et ne répond qu'aux questions fermées (danger ? arme ?
  enfants ?). L'adresse se trouve avec la géolocalisation ; prévenez la
  police et donnez la consigne **Rester caché, ne pas raccrocher**.
- **Aggravation en direct** : parfois, en plein appel, l'appelant coupe
  la conversation (« Attendez… il ne respire plus ! ») : la question en
  cours reste sans réponse, il faut basculer tout de suite vers la RCP.
- **Appelants particuliers** : quelqu'un qui ne sait pas où il est (à guider
  avec les questions *Repères*, *Panneau*, *Position GPS*), un **enfant seul**
  auprès de son parent, un appelant qui **parle mal français**.
- **Lignes partenaires** : le **CODIS** appelle (« on a un VSAV sur un AVP,
  vous envoyez un SMUR ? ») — l'adresse est transmise et le VSAV est déjà sur
  place ; la **police** demande un médecin (garde à vue, décès à domicile,
  blessé lors d'une interpellation…). La sonnerie est différente. Quand une
  VLSM et un VSAV sont sur place, c'est la VLSM seule qui demande le SMUR.
- **Trajets** : les véhicules terrestres suivent le tracé des routes
  (itinéraire IGN, **Internet nécessaire** ; à défaut, ligne droite) ; les
  hélicoptères volent en ligne droite.
- **Plan NOVI** (rare, ou déclenché par l'hôte) : accident de car, incendie
  d'immeuble, intoxication au CO, carambolage, intoxication alimentaire
  collective. Plusieurs témoins appellent. Le bouton **Plan NOVI** prévient
  pompiers et police ; le premier moyen sur place annonce le nombre
  d'impliqués (« une quinzaine » s'ils sont nombreux, sinon le chiffre
  exact) et le nombre d'UA, d'UR et d'impliqués, puis les **bilans
  individuels** arrivent un par un, du plus grave au moins grave, et
  remplissent le tableau ; un PMA se monte. Pour chaque victime : **tri** (UA, UR, impliqué, décédé),
  puis **évacuation** (véhicule, SMUR accompagnant, hôpital — attention à la
  capacité des hôpitaux). Une UA laissée trop longtemps sans évacuation
  décède. Bilan final : tri correct, décès évitables, délai de déclenchement.
- **Session hôte** (menu en haut à droite, en solo ou pour l'hôte) : vitesse
  d'arrivée des appels (très calme → afflux massif), pause des appels,
  « faire sonner un appel maintenant », heure de jeu, météo, déclencher un
  afflux de victimes (NOVI), lancer un **cas piège**.
- **Liste « Autres »** (fenêtre 2) : un appel raccroché sans secours engagé
  ni transfert au MR y est classé (motif **DIV08** si rien n'a été saisi). On
  peut **contre-appeler** depuis la liste ; si la situation s'aggrave,
  l'appelant rappelle sur le même dossier (trace de l'appel précédent).
- **Prendre un appel précis** : bouton **Prendre** (ou clic droit → *Prendre
  appel*) sur un appel qui sonne dans le fil des appels, pour passer une
  ligne police ou un appel prioritaire avant les autres.
- **Trafic** : trajets plus longs qu'avant, plus lents aux heures de pointe
  autour de Montpellier (et Béziers, Sète), plus rapides la nuit, appliqués
  sur le tracé routier.
- **Lits et avis du spécialiste** : les services spécialisés (USIC, UNV,
  déchocage, réanimation, réa pédiatrique, maternité) ont un nombre de lits
  qui varie. Avant d'orienter un patient d'une filière, le MR **appelle le
  service** (bouton ☎ sous le bilan) : présentation du patient puis question
  clé du spécialiste (cardiologue, neurologue pour une thrombolyse,
  réanimateur pédiatrique…). Sans accord, l'orientation est **refusée** ; un
  service plein renvoie vers un autre établissement.
- **Transmission ARM → MR** : « Transférer RM » ouvre une fenêtre où l'ARM
  rédige son résumé ; il est évalué (âge, sexe, plainte, conscience,
  respiration, lieu, terrain, actions) et affiché au MR.
- **Massage cardiaque guidé** : l'appelant s'épuise (« je n'en peux plus ») ;
  il faut **relancer le massage** ou lui faire **passer le relais**, sinon il
  arrête.
- **Appels vivants** : un proche ou un témoin reprend le téléphone (« je vous
  passe sa femme »), un enfant prend le relais ; un appelant **minimise** (« il
  a juste bu deux verres ») et ne dit la vérité que si l'on repose la
  question ; **bruits de fond** (sirène, chien, cris, TV, alarme) ; **mauvaise
  ligne** (grésillements, mots manquants), portable en **zone blanche** qui
  coupe puis rappelle, appel depuis l'autoroute.
- **Canal radio** (fenêtre 2, onglet *Radio*) : les équipes annoncent départ,
  délai, arrivée, transport, disponibilité. Bouton 📻 : « Où en êtes-vous ? ».
  Imprévus : **adresse introuvable** (recontactez le requérant et demandez
  repères, accès, étage…), **porte fermée** (prévenez ou engagez les
  sapeurs-pompiers), **décès sur place** (prévenez la police / gendarmerie
  avant de libérer l'équipe).
- **Géolocalisation de l'appel** : dès le décroché, un cercle orange de
  ± 500 m (plus large en zone blanche) apparaît sur la carte ; au bout de 30 à
  90 s la position s'affine à quelques mètres (cercle vert). Le bouton
  « 📍 Utiliser » (au-dessus des moyens) localise le dossier sur la zone puis
  sur la position précise, sans écraser une adresse déjà saisie.
- **Plusieurs victimes** (certains AVP : accrochage, conducteur incarcéré,
  tonneaux) : les moyens engagés se **répartissent les victimes** (par ex.
  2 victimes, 2 VSAV + VLM + VLSM → un VSAV et la VLM sur la plus grave, un
  VSAV et la VLSM sur l'autre). Chaque équipe fait le bilan de **sa**
  victime ; vous orientez chaque victime séparément (Transporter / Laisser
  sur place). S'il n'y a pas assez de moyens, l'équipe sur place **demande
  du renfort** par radio (VSAV supplémentaire, SMUR pour une 2ᵉ victime
  grave).
- **Cas pièges** : 10 appels où le danger est caché (« gastro » qui est un
  infarctus, « migraine » qui est une méningite, « lumbago » qui est une
  dissection, « ivresse » qui est une hypoglycémie…), lancés par l'hôte.
  Pas de débriefing ni de score.
- **Raccourcis** (fenêtre 1) : **F1 à F4** = priorité P0 à P3 ; **F5** =
  engager le VSAV le plus proche (ou l'ASSU si elle arrive plus vite et que
  le lieu est une maison particulière, ou que le dossier est en P0) ; **F8** : simule un appel (test).
- **Dictée vocale** : bouton « 🎤 Dicter » dans le bandeau *Interrogatoire*.
  Un clic allume le micro, qui reste **à l'écoute pendant tout l'appel** :
  posez vos questions à voix haute, l'une après l'autre, le jeu pose à
  chaque fois la question la plus proche. Le micro se coupe à la fin de
  l'appel (raccroché, mis en attente, transféré) ou d'un nouveau clic.
  Reconnaissance vocale de Windows, hors ligne : il faut un micro et la
  reconnaissance vocale française (présente sur une Windows en français ;
  sinon : Paramètres › Heure et langue › Langue › Français › Options ›
  Reconnaissance vocale). Un **casque** est conseillé : sans lui, le micro
  entend aussi la voix de l'appelant.
- **Voix et ambiance** (menu *Réglages*) : voix de synthèse des appelants
  (voix de Windows, hors ligne ; différente selon l'âge et le sexe, plus
  rapide en cas de panique, chuchotée pour les appels silencieux ; plus il
  y a de voix françaises installées sur Windows, plus les appelants sont
  variés : Paramètres › Heure et langue › Voix › Ajouter des voix), fond
  sonore de la salle (téléphones, radio), et petits **bugs** du vieux
  logiciel (bouton qui reste enfoncé, « Erreur clé d'identification ») — tout
  se coupe dans les Réglages.
- **Changer de fonction** en cours de partie : menu *Réglages*, bouton
  « Passer médecin régulateur » / « Passer ARM » (après avoir terminé ou mis
  en attente l'appel en cours). Le poste change (ARM-01 → MR-01).

### Nouveautés de la version 1.6.0

- **Clic droit sur un dossier** (liste générale, fenêtre 2) : menu de raccourcis — ouvrir, imprimer, priorité (sous-menu P0 à P3), engager le SMUR / VSAV / ASSU / VLSM / hélicoptère le plus proche (dossier localisé et non clos), prévenir PN/GN ou SP, contre-appeler, clôturer ou réouvrir.
- **Aperçu avant impression** : dossier, ticket de départ et récapitulatif de partie s'affichent d'abord sur une feuille (A4 ou ticket), avec zoom, avant la boîte d'impression.
- **Dossier complet** : le récapitulatif (n°, statut, régulation, décision, orientation) passe en tête, puis lieu d'intervention, patient, appelant.
- **Ticket de départ** : renseignements patient (sexe, âge, conscience, respiration, antécédents, traitements, allergies…) et tous les moyens engagés avec leur état.
- **Partenaires avisés** sur toutes les impressions : PN/GN, sapeurs-pompiers (heure, unité, accusé de réception) et conférences à trois.
- Le bouton « Rattacher à un dossier » propose aussi les plans NOVI.
- Correctif : l'impression depuis la fenêtre 2 ne faisait rien.

### Nouveautés de la version 1.5.0

- **Collègues simulés plus réalistes** :
  - Les ARM simulés font venir autant d'appels que des joueurs en
    réseau : une salle de 4 ARM reçoit environ 4 fois plus d'appels.
  - Ils laissent toujours au moins un appel qui sonne à chaque ARM joueur
    qui n'est pas en ligne.
  - Ils prennent un vrai temps de communication : environ 1 minute pour un
    P0, 2 à 3 minutes pour un conseil. Le dialogue s'écrit au fil de
    l'appel, puis ils finissent leur saisie avant de reprendre un appel.
  - Le médecin simulé discute avec l'appelant avant de décider. Il met
    1 à 4 minutes à traiter un bilan, un bilan à la fois.
- **Numéros uniques et historique** : deux appelants différents n'ont
  jamais le même numéro au cours d'une partie (un même numéro, c'est la
  même personne). Un bandeau sous le dialogue indique les appels
  précédents de ce numéro : heure, dossier, motif, ou « appel non
  décroché ». Un clic ouvre le dossier.
- **Même événement, plusieurs appelants** : sur la voie publique,
  d'autres témoins appellent dans les minutes qui suivent, chacun avec son
  numéro (« je ne sais pas si on vous a déjà appelés »). Ils ne connaissent
  pas la victime. Le bouton **🔗 Rattacher à un dossier…** liste les
  dossiers en cours, du plus proche au plus éloigné : l'appel et ses notes
  passent sur le dossier choisi, et le dossier vide disparaît. Les ARM
  simulés rattachent eux-mêmes ces appels.
- **Impression** (bouton 🖨 du dossier, fenêtre principale ou fiche
  dossier) : au choix, le **dossier complet** (identification, lieu,
  appelant, patient, régulation, moyens avec horaires, bilans, main
  courante, transcription des appels) ou le **ticket de départ** des
  équipes (format ticket). La mise en page est celle d'un logiciel des
  années 2000.
- **Récapitulatif de la partie** à imprimer depuis *Réglages ›
  Impression* : appels reçus et perdus, dossiers par priorité, moyens
  engagés, destinations, liste des dossiers. Il n'y a ni note ni score.
- Correction : une partie sauvegardée avec des appels à venir se
  recharge sans erreur.

### Nouveautés de la version 1.4.0

- **Collègues simulés** (partie seule) : dans *Session hôte › Collègues
  simulés*, on peut ajouter jusqu'à 3 ARM et 2 médecins régulateurs
  « bots ». Les ARM bots décrochent les appels quand personne ne le fait
  (plus vite si vous êtes déjà occupé), remplissent le dossier puis le
  passent au médecin. Les MR bots régulent les appels qui attendent et
  engagent le moyen le plus proche. Une case (décochée par défaut) leur
  confie aussi les **bilans et contre-appels des secours** ; sinon ces
  appels restent pour vous.
- **Résumé ARM en style télégraphique** : quand l'ARM bot prend l'appel, le
  résumé ressemble à ce qu'écrit un vrai ARM :
  `H 58 ANS // DOULEUR THORACIQUE EN ETAU // EVA 7/10 // ATCD STENT //`.
- **Abréviations** (Réglages › Affichage) : DLR, THO, TTT, ATCD, INCS,
  AVP… Le bouton « Glossaire » ouvre une petite fenêtre qu'on peut déplacer,
  laisser ouverte ou caler sur le bord droit (📌).
- **ASSU toujours visibles** dans « Engageables seulement », même
  occupées, puisqu'on peut les mettre en file d'attente (aussi depuis la
  liste du dossier, rubrique « ASSU occupées : file d'attente »).
- **Le micro choisi dans les Réglages sert aussi aux appels** entre
  joueurs (interphone).
- **Nouveaux menus Réglages et Session hôte**, au même style que l'écran
  d'accueil : grande fenêtre centrée, rubriques claires, interrupteurs ;
  fermeture par ✕, clic à côté ou Échap.
- **Départs réflexes** (d'après le Guide de régulation médicale) : pour
  un arrêt cardiaque, une pendaison, une défenestration, une noyade, une
  plaie par arme… classés P0, l'ARM engage le SMUR **avant** de passer le
  médecin. Le libellé P0 le rappelle en rouge. Le MR reçoit une « info
  prioritaire ». Si aucun SMUR n'est parti 3 minutes après le décroché,
  une alerte apparaît et le retard reste noté dans la main courante du
  dossier.
- **Admission directe au bloc opératoire** : la plaie du cœur, la
  dissection aortique et l'anévrisme rompu vont au bloc, après accord du
  chirurgien de garde (nouveau service « Bloc opératoire »).
- **Fiches d'établissement** : les EHPAD et les écoles connus du logiciel
  ont une fiche (🏠/🏫) : personnel de jour et de nuit, infirmière
  d'astreinte, médecin coordonnateur, chariot d'urgence, défibrillateur,
  PAI des élèves. Elle s'ouvre depuis la ligne du lieu et apparaît dans le
  dossier.
- **Le dossier reste à l'écran après le raccroché**, que ce soit vous ou
  l'appelant qui raccroche. On peut encore engager des moyens, prévenir
  les partenaires, compléter le dossier. Le bouton **Fermer dossier**, à
  côté de « Raccrocher », remet la prise d'appel à blanc. Tant qu'il n'est
  pas fermé, « Appel suivant » est bloqué (« Fermez le dossier actuel
  avant de prendre un autre appel. »). Si l'appel est classé P0 ou P1 et
  qu'aucun moyen n'a été engagé, une confirmation est demandée avant la
  fermeture.
- **Navire en mer** : au-delà de la bande des 300 m, nouvelle consigne
  « Transférer au CROSS (196) ». Attention aux pièges : un bateau à quai
  ou un kitesurfeur sur la plage se gèrent comme des appels normaux.
- **50 nouveaux appels** inspirés du guide :
  - EHPAD la nuit sans infirmière ;
  - navires ;
  - écoles et PAI ;
  - mort inattendue du nourrisson, décès ancien et deuil ;
  - violences faites aux femmes, maltraitance d'enfant ;
  - soins psychiatriques sans consentement ;
  - défibrillateur implanté qui choque en série, assistance ventriculaire
    (pas de pouls, et c'est normal) ;
  - surdosage d'anticoagulant, laboratoire qui signale un résultat grave ;
  - piqûre d'aiguille d'une infirmière ;
  - accidents de plongée (caisson hyperbare) ;
  - drépanocytose, hémophilie, angio-œdème héréditaire ;
  - appelants en grande souffrance qui n'arrivent presque plus à parler.

### Nouveautés de la version 1.3.3

- **Dictée au micro en continu** : le bouton « 🎤 Dicter » s'allume et
  s'éteint d'un clic. Une fois allumé, il écoute toutes les questions de
  l'appel, sans avoir à recliquer à chaque phrase, et se coupe tout seul à
  la fin de l'appel.
- **Reconnaissance vocale améliorée** : le jeu connaît plus de 1 000
  façons de poser les questions à l'oral (« il respire ? », « vous êtes
  où ? », « il a quel âge ? », « c'est quoi votre numéro ? »…), précédées ou
  non de « alors », « madame », « est-ce que »… Il compare aussi les autres
  phrases que Windows a cru entendre. Le bruit et l'écho de la voix de
  l'appelant ne posent plus de question au hasard.
- **Plan NOVI : onglet « Triage »** : dans un afflux de victimes, l'onglet
  *Patient* du dossier devient *Triage*, en rouge, qui clignote tant que des
  victimes attendent. Il s'ouvre tout seul et contient le tableau de tri
  (UA, UR, impliqué, DCD) et d'évacuation (moyen, accompagnant, hôpital).
  Le bouton « Évacuer » du tableau NOVI marche de nouveau : il ne faisait
  plus rien.
- **Répondre oui ou non à l'appelant** : boutons « Oui » et « Non » dans
  le bandeau *Dialogue* (ou « oui » / « non » à la dictée). Quand
  l'appelant demande « Vous envoyez quelqu'un ou pas ? », « Je continue à
  appuyer ? », « C'est grave ? » ou « Vous pouvez rester avec moi ? », les
  boutons clignotent. L'ARM répond avec une phrase adaptée (« Oui, on
  s'occupe de vous, des secours vont venir. ») et l'appelant réagit : il se
  rassure, s'énerve si on lui refuse des secours alors que c'est grave, ou
  continue le massage.
- **Nouvelles questions de situation** (onglet *Situation précise*) :
  - intoxication au monoxyde de carbone : appareil de chauffage, autres
    malades, mieux dehors, détecteur, durée d'exposition, aération,
    enfants ou femme enceinte, animaux malades ;
  - électrisation, pendaison, piqûres, hypothermie, grossesse qui saigne,
    convulsion de l'enfant, mal au ventre, fièvre de l'adulte, plaie par
    couteau, chute de la personne âgée.
- **Bilans complets et cohérents** : chaque bilan (secouriste, infirmier,
  médical, flash) a une ligne *Plaintes / signes* et une ligne *Lésions*
  (« aucune plainte exprimée », « non évaluables » chez un inconscient). Les
  constantes vont ensemble : un coma a un Glasgow de 3 à 8 et une
  ventilation lente avec ronflement, une bradycardie a une FC sous 50, une
  hypothermie une T° basse et une peau froide, une hypoglycémie une glycémie
  basse. Il n'y a pas d'EVA chez un inconscient, ni de resucrage par la
  bouche (PLS à la place), ni de morphine. Les traitements cités (« sous
  anticoagulant ») sont repris dans la ligne *Traitement*.
- **Demandes de SMUR justifiées** : le renfort ne se tire plus au sort. Le
  VSAV demande un SMUR sur une détresse vitale (Glasgow ≤ 8, SpO2 ≤ 90 %,
  choc, ACR récupéré, purpura, brûlure étendue…) et donne la raison :
  « Victime en détresse (Glasgow 7, SpO2 86 %) : demande de renfort
  médical. » Sur un signe de gravité modéré, il demande un infirmier (VLSM).
  Sans signe de gravité, il ne demande rien et passe un bilan pour
  l'orientation.
- **Réponses de l'appelant cohérentes avec le bilan** : la victime est
  « tombée » si les secours décrivent une chute, et ses antécédents
  disent qu'elle est diabétique si elle l'est.
- **Voix des appelants plus naturelles** : les meilleures voix françaises
  de Windows passent en premier, et une voix du bon sexe garde sa hauteur
  naturelle (moins de voix « métalliques »). Chaque appelant a son propre
  timbre et son propre débit. Le texte est dit phrase par phrase, avec de
  vraies pauses, et le ton monte quand l'appelant crie ou s'affole.
- **Casernes réelles** : chaque VSAV et chaque VLSM part de la position
  exacte de son centre d'incendie et de secours (données IGN BD TOPO, 67
  casernes de l'Hérault), et non plus du centre de la commune.
- **Interventions en pleine nature crédibles** : une randonnée, un ravin, un
  canyoning, un accident de chasse ou dans les vignes ne tombent plus à une
  adresse de village. Le lieu est sur un sentier, une piste ou une berge, à
  un ou plusieurs kilomètres du village, et la géolocalisation tombe là.
  L'appelant décrit l'endroit par rapport au village.
- **Questions adressées à la victime** : quand c'est la victime qui appelle,
  l'ARM lui dit « Avez-vous mal ? », « Êtes-vous tombée ? » (accordé au
  féminin), et non plus « Est-ce qu'elle a mal ? ».
- **Transport accompagné** : la VLM ou la VLSM qui accompagne le transport
  roule derrière le VSAV ou l'ASSU, à sa vitesse, et arrive en même temps à
  l'hôpital. C'est aussi le cas après un refus d'admission.
- **Rappel « Ils arrivent quand ? »** : si les secours arrivent pendant ce
  rappel, l'appelant raccroche (« Ah, ils sont là, je vous laisse ! »). Si
  l'appel n'est pas encore décroché, il disparaît de la file.
- **Orientations revues** : la réanimation est réservée aux vraies
  défaillances vitales. Une hypoglycémie resucrée, une overdose réveillée
  par la naloxone, un coma éthylique, un OAP, un patient très âgé ou une
  limitation thérapeutique vont aux urgences. Un ACR récupéré sur une FV va
  en coronarographie. Morsures, piqûres et traumatisés stables ne passent
  plus par le déchocage. Le pédiatre de garde ne prend en réanimation que
  les enfants en détresse vitale.
- **Bilans corrigés** :
  - un défunt depuis des heures n'est plus « en RCP avec DAE » ;
  - le rythme suit le DAE (« 1 choc » = FV) ;
  - les antécédents cités par l'équipe (insuffisance cardiaque, diabète…)
    figurent dans la ligne ATCD ;
  - la thérapeutique suit l'hypothèse : OAP, embolie, pneumothorax,
    épiglottite, purpura, MDMA, cocaïne, tricycliques…
- **Scénarios relus** :
  - le sexe de la victime est mieux reconnu (la future mariée de l'EVJF
    n'est plus un homme) ;
  - les appelants ne disent plus « il respire normalement » face à une
    détresse respiratoire ;
  - la rixe devant le bar a lieu dans la rue ;
  - la pêche, le kayak, la piscine et la ferme ont des lieux cohérents ;
  - âges et bilans sont accordés.

- **Mettre un appel en attente pour en prendre un autre** : « Appel
  suivant », « Reprendre » et « Réguler » marchent pendant un appel. L'appel
  en cours passe en attente, on le reprend plus tard.
- **Lieux publics dans les adresses** : stades, gares, centres
  commerciaux, plages, salles de concert… cités par les appelants sont
  proposés dans la saisie d'adresse (« stade mosson », « gare sète »), même
  hors connexion. Plus besoin d'attendre la géolocalisation.
- **File d'attente des ASSU** : une intervention peut être mise en file sur
  une ASSU occupée (« ⏳ File »). Dès sa mission finie, elle part sur
  l'appel le plus prioritaire de sa file (P0, puis P1…), à priorité égale le
  plus ancien. Si elle roule vers un appel et qu'un P0 ou P1 plus urgent
  attend dans sa file, elle se détourne. Dans l'état des moyens, un clic sur
  l'ASSU affiche sa file ; la liste d'engagement donne le nombre d'appels en
  attente.
- **Bilans flash plus clairs** : la première ligne résume le motif en une
  phrase (« Homme de 58 ans : douleur thoracique, sueurs, depuis 30 min »).
- **SMUR environ 1 appel sur 10** : les P0 et P1 sont moins fréquents
  (SMUR ≈ 10 % des appels, contre beaucoup plus avant).
- **Orientation libre** : l'orientation proposée n'est plus qu'une aide.
  L'appel du service joint bien le service choisi. Une orientation
  discutable passe avec une remarque ; une orientation absurde (un arrêt
  cardiaque vers SOS Mains) fait engueuler le régulateur au téléphone, et
  si le patient arrive quand même, il est refusé et doit être réorienté.
  Les filières proposées ont été revues.
- **Réglages** : choix du micro pour la dictée vocale (sinon le micro par
  défaut de Windows) et case pour masquer l'adresse IP dans la barre du
  haut.

### Nouveautés de la version 1.3.2

- **Ce qui se dit à l'oral n'a jamais de bug** : questions d'interrogatoire,
  réflexes, consignes, renseigner / réorienter ne restent jamais coincés et
  restent cliquables même pendant une fenêtre d'erreur ou un gel.
- **Bugs synchronisés entre les deux fenêtres** : l'« Erreur clé
  d'identification » s'ouvre sur les deux écrans ; « Réessayer » dans l'une
  la règle aussi dans l'autre.
- **Nouveaux petits bugs** (désactivables dans les Réglages) : session
  expirée (ressaisir le mot de passe), erreur d'imprimante (bac vide,
  bourrage…), mémoire virtuelle insuffisante, logiciel figé quelques
  secondes (sablier, « Pas de réponse »), zone d'écran qui ne se redessine
  pas. Pendant une fenêtre d'erreur, le reste du logiciel ne répond plus et
  la fenêtre clignote si l'on clique à côté.
- **ECG** : l'ARM peut le lire quand aucun médecin régulateur n'est
  connecté ; sinon, il est indiqué « à interpréter par le médecin
  régulateur ». Le bilan infirmier ne donne plus le résultat de l'ECG.
- **Renfort depuis la DÉCISION MÉDICALE** : sur un bilan flash d'un VSAV /
  ASSU, engager une VLSM ou un SMUR (les VLSM d'abord si un infirmier est
  demandé) ; sur un bilan d'une VLSM, engager un SMUR.
- **Fiche BILAN / DÉCISION MÉDICALE dans une vraie fenêtre**, comme un
  dossier : barre de titre pour la déplacer (sur l'autre écran aussi),
  réduire, agrandir, fermer.
- **Bilans en suspens** : quand un moyen supérieur (VLSM, SMUR) est engagé
  après un bilan, celui-ci est marqué « ⏸ en suspens (… engagé, son bilan
  suivra) », bien distinct des bilans **NON LUS**. Le bilan d'une VLSM est
  aussi mis en suspens quand un médecin est engagé.
- **Le jeu s'appelle « SAMU, j'écoute »** : page d'accueil moderne (hors
  jeu) avec le logo, pour lancer une partie ou reprendre une sauvegarde ;
  icône des fenêtres, de la barre des tâches et du fichier
  `SAMU-jecoute-x.y.z.exe`. Les sauvegardes existantes sont conservées.
- **PARS 15** : dans le jeu, le logiciel de régulation s'appelle désormais
  PARS 15 (Paolo's Advanced Regulation Solution 15, © Paolo's Solutions).
- **Interphone : mettre en attente** un collègue qui appelle. La sonnerie
  s'arrête ; il voit « APPEL MIS EN ATTENTE » et entend le prédécroché en
  boucle. Liste d'attente avec « Reprendre » ou ✕ pour chacun. Un appel
  qui arrive pendant une communication part directement en attente.

### Nouveautés de la version 1.3.1

- **Fiche BILAN détaillée** : Glasgow détaillé (Y / V / M) avec score total
  calculé, cases OUI / NON (perte de connaissance, orientation
  temps / espace, pupilles symétriques, réactivité pupille droite / gauche,
  déficit moteur, signes de lutte, cyanose, pouls régulier, pâleur,
  marbrures), cases séparées FR, SpO2, O2, FC, TA, TRC, glycémie, T°, EVA.
- **Niveau de détail selon le moyen** : VSAV (secouristes) < ASSU < VLSM
  (infirmier) < VLM / AR (médecin : examen, hypothèse, thérapeutique).
  Un **ECG 12 dérivations** est toujours joint par une VLSM (à interpréter
  par le régulateur) ou un SMUR (lu par le médecin sur place). **HemoCue**
  quand c'est utile (saignement, choc…) pour ASSU / VLSM / VLM.
- **VLSM / VLM seule sur place** : l'orientation peut être décidée, mais
  l'équipe reste sur place jusqu'à l'arrivée d'un VSAV / ASSU / AR /
  hélicoptère, qui part alors automatiquement vers l'hôpital choisi.
- **Évacuer par autre moyen** (décision médicale) : choisir une AR, le
  Dragon ou l'Hélismur (les plus proches disponibles, ou celui déjà engagé)
  avec l'hôpital et le service. Le moyen est engagé ; l'équipe sur place
  reste avec le patient, puis est désengagée dès que le nouveau moyen l'a
  pris en charge et part vers l'hôpital.
- **Rythme des appels** : le réglage s'applique tout de suite (l'appel déjà
  programmé est avancé ou retardé).
- **Ambiance** : bruits de claviers au loin.

### Nouveautés de la version 1.3.0

- **Écran d'accueil** : « Nouvelle partie » ou « Sauvegardes ». Trois
  emplacements de sauvegarde (partie seule ou hébergée) : menu *Session
  hôte* › *Sauvegarder la partie* › Emplacement 1, 2 ou 3. La partie est
  ensuite sauvegardée automatiquement dans cet emplacement toutes les
  2 minutes et en quittant. À la reprise, l'heure de jeu repart d'où elle
  s'était arrêtée ; les appels qui étaient en ligne sont remis en attente.
- **Fiche BILAN** :
  - plus de bilan complet dans la notification bleue ni dans la partie
    droite de la fiche : l'ARM remplit la fiche d'après le dialogue avec le
    chef d'agrès ;
  - bouton **TERMINER** (la fiche est figée, champs grisés) et **CORRIGER**
    (de nouveau modifiable) ;
  - un bilan **télétransmis** remplit directement la fiche du médecin
    régulateur.
- **Décision médicale** :
  - plus de bilan dans la fenêtre : « Demande du moyen », renfort VLM / VLSM
    possible pour un bilan complémentaire, et « Orientation plausible » ;
  - choix de l'**hôpital puis du service**, sans blocage même si le service
    n'a pas été appelé ;
  - service spécialisé non prévenu : on se fait **remonter les bretelles**,
    et parfois **refuser** le patient (surtout sans lit, ou s'il ne relève
    pas du service) : il faut alors le réorienter vers un autre hôpital ;
  - pas d'appel nécessaire pour les urgences, les urgences pédiatriques ou
    un patient sans urgence vitale ;
  - critères REA et USIC vérifiés (défaillance vitale, sus-décalage ST ou
    trouble du rythme grave), et une grossesse adressée à la maternité y va.
- **Prédécroché** : la tonalité d'attente tourne en boucle tant que la
  personne appelée (contre-appel, conférence, service hospitalier) n'a pas
  décroché.
- **Recherche de dossier** (fenêtre 2) : par numéro (les derniers chiffres
  suffisent, ex. 0024), par adresse ou commune, ou par moyen engagé.
- **Fenêtre de dossier** plus compacte (tout tient sans plein écran), avec
  une barre de titre façon ancien Windows (réduire, agrandir, fermer ;
  double-clic pour agrandir).
- **Fiche BILAN / DÉCISION transférable** : glissez-la par sa barre de titre
  hors de sa fenêtre et lâchez-la au-dessus de l'autre fenêtre de jeu, elle
  s'y ouvre.
- **Notifications lues** synchronisées entre les deux fenêtres.
- **Scénarios** : 50 nouvelles variantes d'appels (jardinage, grossesse,
  demandes pratiques, aidants, sport amateur, jeunes parents, intempéries,
  détresse psychique, trottinettes et piétons, soins à domicile) ; audit de
  tous les appels (point de vue de l'appelant, accords, réponse possible par
  une question, une consigne ou un bouton Renseigner / réorienter) et
  quelques corrections.

### Nouveautés de la version 1.2.7

- **Choix de l'affichage** sur l'écran de connexion (rubrique Affichage) :
  - *Carte graphique* (par défaut) ;
  - *Graphiques intégrés* : demande la carte graphique basse consommation
    sur les portables à deux cartes ;
  - *Affichage logiciel* : sans accélération graphique, si des morceaux
    d'anciennes images restent superposés dans les fenêtres (certains
    pilotes graphiques).
  Le choix est retenu, et le jeu redémarre pour l'appliquer. L'option de
  lancement `--sans-gpu` force l'affichage logiciel.

### Nouveautés de la version 1.2.6

- **Correctif** : l'adresse et la commune choisies dans les propositions
  (Entrée ou clic) remplissent de nouveau le dossier. Depuis la 1.2.3, les
  champs du dossier avaient perdu leur lien avec le moteur.
- **Bilans des moyens sur place** (fenêtre 2) : une ligne par bilan
  (« VSAV_272 transmet son bilan ») avec un lien vers le dossier ; le
  détail du bilan se lit dans le dossier.

### Nouveautés de la version 1.2.5

- **Boutons plus hauts** : questions réflexes et boutons de réorientation
  plus hauts, plus faciles à cliquer (y compris sur petit écran).
- Fenêtre dossier : les blocs consignes / réorienter / réflexes gardent leur
  hauteur, c'est la zone entière qui défile.

### Nouveautés de la version 1.2.4

- **Renseigner / réorienter mieux cadré** : côté MR, le bloc ne se retrouve
  plus coincé dans une petite zone à défiler (le conteneur des questions
  réflexes, vide pour le médecin, ne prend plus de place). Les boutons
  restent sur 4 colonnes sans déborder, et les blocs se resserrent sur les
  écrans peu hauts (1280×720).

### Nouveautés de la version 1.2.3

- **Un onglet par patient** : dès qu'il y a plusieurs victimes (saisies dans
  « Nombre de victimes » ou décrites par l'appel), le dossier affiche des
  onglets « Patient 1 », « Patient 2 »… à côté de Récapitulatif, Lieu et
  Appelant. Chaque onglet a sa propre identité (nom, âge, antécédents…),
  ses moyens, ses bilans et ses boutons BILAN / DÉCISION MÉDICALE. Une
  pastille ● signale un patient dont le bilan est à traiter.
- **Moyens affiliés à un patient** : chaque moyen engagé est rattaché à
  l'un des patients ; la liste « Affecter à ce patient » permet de le
  changer (sur un accident à plusieurs victimes, un moyen en route est
  alors redirigé vers ce patient).

### Nouveautés de la version 1.2.2

- **Fiche du dossier** : la synthèse indique quel ARM a pris l'appel
  (« ARM automatique » pour les dossiers créés par le système) et quel
  médecin régulateur l'a traité (dès qu'il prend la régulation, oriente ou
  rend une décision médicale).
- **Fenêtres déplaçables** : toutes les fenêtres (BILAN / DÉCISION MÉDICALE
  comprises) se déplacent par leur barre de titre et restent entièrement à
  l'écran. La fiche patient est aussi redimensionnable et ne bloque plus
  l'écran derrière elle (elle se ferme par ✕, « Fermer » ou Échap).
- **Bilan CTA** : l'opérateur du CTA se présente avant de passer le chef
  d'agrès.

### Nouveautés de la version 1.2.1

- **Questions réflexes** : elles demandent maintenant aussi l'**adresse** et la **commune**.
  - **ARM** : elles sont en gros boutons rouges sous « Renseigner / Réorienter », dans la fenêtre d'appel comme dans la fenêtre dossier.
  - **MR** : elles restent la première catégorie (en rouge) de l'interrogatoire, car les décisions médicales occupent le bloc sous « Renseigner / Réorienter ».
- Fenêtre dossier : les consignes ne chevauchent plus le bloc « Renseigner / Réorienter ».

### Nouveautés de la version 1.2.0

- **Bilans transmis par le CTA-CODIS** : le CTA met en relation avec le **chef d'agrès**, qui **dicte son bilan rubrique par rubrique** (circonstances, conscience, ventilation, circulation, constantes, antécédents, gestes, demande). L'ARM le reporte dans la **fiche BILAN** puis transfère au médecin régulateur. Le bilan n'apparaît plus avec ses boutons d'orientation chez l'ARM ; il est transmis au MR au transfert, et **la fiche du patient s'ouvre d'elle-même** quand le MR prend l'appel. Le VSAV attend la décision du médecin.
- **Onglet Patient** : un sous-onglet par victime (**Patient 1, Patient 2…**, selon le nombre de victimes), avec les moyens auprès de chacune, et deux boutons :
  - **BILAN** : la fiche (Glasgow, FR, SpO2, FC, TA, TRC, glycémie, T°, EVA, plaintes, lésions, antécédents, traitements, gestes, demande) et les bilans reçus, dictés ou télétransmis ;
  - **DÉCISION MÉDICALE** : transporter (hôpital, avec ou sans SMUR / infirmier), engager un renfort médical, laisser sur place ou appeler le service. Chaque victime est orientée séparément.
- **L'orientation est réservée au médecin régulateur** quand il y en a un de connecté (sans MR, l'ARM décide).
- **Demandes de sapeurs-pompiers ou de PN/GN** faites par une équipe sur place : **encadré orange** dans « Bilans des moyens sur place », avec « Prévenir SP / PN-GN » ou « Pas de suite ».
- **Bilans flash plus détaillés** : motif, conscience, ventilation, circulation (avec les mêmes constantes que le bilan complet qui suivra), lésions, gestes en cours et demande de renfort.
- **Bouton « Notifications »** (barre de menu) : l'historique de toutes les notifications reçues, avec un filtre par type. Un clic ouvre le dossier.
- **Dispositions revues** :
  - fenêtre 2 : à droite la carte, puis le fil des appels, puis le **fil radio** (plus d'onglet avec « État des moyens ») ;
  - fenêtre d'appel : **Renseigner / Réorienter** dans son propre bloc sous le dossier, la carte sous les moyens ; pour le MR, **Décision médicale** en tête de ce bloc ; dialogue plus grand, les **questions réflexes** devenant la première catégorie (en rouge) ;
  - fenêtre dossier : interrogatoire à gauche, consignes et réorientation au milieu, moyens / bilans / journal à droite.
- **Lieux cohérents** : les appels de plage tombent sur le littoral, les randonnées dans l'arrière-pays, les accidents agricoles à la campagne.
- **F5 en P0** : engage l'ASSU si elle arrive avant le VSAV, quel que soit le lieu.
- Corrections : un clic à côté des boutons de priorité ne coche plus P0 ; la sonnerie de l'interphone est beaucoup moins forte ; le débriefing des cas pièges (et leurs scores) est retiré.

### Nouveautés de la version 1.1.13

- **Bilans beaucoup plus détaillés**, rédigés comme sur le terrain, pour jouer le médecin régulateur (ou l'infirmier régulateur) :
  - **VSAV / ASSU (bilan secouriste)** : circonstances, conscience (Glasgow détaillé Y/V/M, orientation, perte de connaissance initiale, pupilles), ventilation (FR, SpO2 en air ambiant, signes de lutte), circulation (FC, qualité du pouls, TA, TRC, coloration de la peau), température, glycémie capillaire, EVA, lésions, antécédents, traitement, allergies et gestes effectués. Toujours sans diagnostic.
  - **VLSM (bilan infirmier)** : le même bilan vital, plus le scope, une réévaluation à 10 minutes et les soins sur protocole (VVP, remplissage, O2 titré, antalgie).
  - **SMUR, AR, hélico, Dragon (bilan médical)** : histoire, examen par appareil (neurologique, cardio-vasculaire avec auscultation, respiratoire, abdomen), ECG, paramètres, hypothèse, thérapeutique et décision. En cas d'arrêt cardiaque : rythme initial, no-flow et low-flow.
- Les constantes écrites dans le scénario sont reprises telles quelles. Celles qui manquent sont complétées selon l'âge (nourrisson, enfant, personne âgée) et les signes décrits (détresse respiratoire, choc, fièvre, hypothermie, douleur…). Elles restent identiques d'un bilan à l'autre sur la même intervention.
- Les antécédents et traitements sont traduits en termes médicaux : « de la tension et du cholestérol » devient « HTA, dyslipidémie », « du Kardégic » devient « Kardégic — sous antithrombotique ». L'observance médiocre est signalée.
- Dans les fenêtres, les intitulés des rubriques du bilan sont en gras.

### Nouveautés de la version 1.1.12

- **Fenêtre 2** : l'onglet **Radio** est maintenant à côté de « État des moyens », et non plus à côté de « Fil des appels ». On passe ainsi d'un clic du statut des moyens à leurs messages radio. Le compteur de nouveaux messages reste affiché sur l'onglet.

### Nouveautés de la version 1.1.11

- **Hélico (SMUH) et Dragon traités comme une AR** : les deux ont une équipe médicale à bord et transportent. Engagés, ils répondent à une demande de SMUR, passent le bilan médical et emmènent le patient. Les autres moyens sur place (VSAV, VLM, VLSM) rentrent alors à la base. Il en va de même quand c'est une AR qui transporte.

### Nouveautés de la version 1.1.10

- **Appelants moins stressés** : nettement moins de « dépêchez-vous » (au plus deux fois par appel) et moins d'appelants paniqués.
- **Reposer une question** : un appelant qui a répondu « je ne sais pas » sous le coup du stress répond souvent quand on lui repose la question (heure de début, date de naissance, poids, défibrillateur, type de douleur, antécédents, traitement…). Un témoin qui ne connaît pas la victime continue de ne pas savoir.
- **100 nouveaux scénarios insolites et peu graves**, où un VSAV, une ambulance ou un simple conseil suffit. Ils sont répartis en 20 familles :
  - animaux : morsure de chien, vipère, méduse, chute de cheval, griffure de chat ;
  - bricolage et jardinage : cloueuse, tronçonneuse, colle forte dans l'œil ;
  - objets coincés ou avalés : bague, aimants, pile bouton, petit pois dans le nez, tête dans les barreaux ;
  - loisirs : trampoline, trottinette, paddle, karting, parapentiste dans un arbre ;
  - soirées : EVJF, mascotte en plein soleil, fontaine, bougies d'anniversaire ;
  - personnes âgées : coincée dans la baignoire, fauteuil releveur, champignons de cueillette (avec le centre antipoison) ;
  - touristes, métiers, enfants, accidents domestiques, personnes coincées (ascenseur, toilettes, menottes), cuisine, transports, campagne, fêtes de famille, adolescents, école et bureau, pêche et mer, nuit, petits pépins du quotidien (hoquet, fermeture éclair, cire chaude…).
- **Fenêtre 2** : la case « Bilans des moyens sur place » est plus grande, et « État des moyens » plus petite.

### Nouveautés des versions 1.1.6 à 1.1.9

- **Services hospitaliers** : beaucoup plus de lits. Le nombre dépend de l'établissement (CHU jusqu'à 8 par service, CH 5, clinique 4) et les lits se libèrent un peu plus vite qu'ils ne se remplissent.
- **Nouveaux services, avec leur spécialiste de garde à appeler avant d'orienter** :
  - **psychiatrie** (CHU Lapeyronie, CHU La Colombière, CH Béziers, CH Sète) : soins libres ou sans consentement ;
  - **urgences ophtalmologiques** (CHU Gui de Chauliac, CH Béziers) ;
  - **SOS Mains** (Clinique Saint-Jean, Polyclinique Champeau) : amputations et plaies de la main ;
  - **neurochirurgie** (CHU Gui de Chauliac) : traumatismes crâniens graves.
- **Moins de SMUR** : un patient grave (P1) n'a pas toujours besoin d'un médecin. Selon les cas, le VSAV demande un **renfort infirmier (VLSM)** plutôt qu'un SMUR, ou passe directement son bilan si le patient est stable. La VLSM engagée passe alors son bilan infirmier et demande l'orientation. P0, arrêt cardiaque, aggravation et infarctus avec sus-décalage ST : toujours un SMUR.
- **Arrêts cardiaques** : 5 % des appels le jour et 4,5 % la nuit par défaut, réglables par l'hôte dans « Session hôte ».
- Le défibrillateur ne fait plus repartir le cœur à tous les coups.
- Le médecin régulateur qui prend l'appel entend la situation actuelle (massage en cours, choc, reprise).
- Barre d'outils : le bouton Interphone ne décale plus le compteur ni « Raccrocher ».

### Nouveautés de la version 1.1.5

- **Ambiance sonore** : plus de souffle continu, seulement des téléphones au loin, des pas et des voix basses.
- **Interphone (multi)** : le bouton « ☎ Interphone » liste les postes connectés ; « Appeler » fait sonner le poste du collègue, qui décroche dans une bannière. La conversation est vocale, avec un filtre « téléphone fixe ».
- **Flux adapté** au nombre d'ARM (et de MR), et la file d'attente ne déborde plus. Départs réflexes des pompiers beaucoup plus rares.
- **Procédure mort apparente** : nouvelle décision du MR (pas de massage, prévenir le médecin traitant et les pompes funèbres). La police est à prévenir si la mort est suspecte.
- **Décision médicale** visible dans la fenêtre du dossier, sous « Consignes à l'appelant ».
- **Plus d'ACR**.
- Les appels **raccrochés ou perdus** sont affichés « Raccroché », en gris, dans le fil.
- **100 nouveaux scénarios** dans des lieux publics : gare, centre commercial, piscine, école, autoroute, concert, restaurant, plage, salle de spectacle, bureau, chantier, tram/bus, aéroport, fête, club de sport, camping/hôtel, rue, salle des fêtes, université, parking/station-service.
- **34 nouvelles questions ciblées**, avec des réponses propres à chaque motif et des formulations variées.
- **Conseils du médecin** adaptés au motif et au sexe du patient.
- Moins d'appelants qui comprennent mal ou qui captent mal.
- Suppression de l'évaluation des transmissions ARM → MR.
- Les **bilans reçus en appel** (SP, ambulance) peuvent être orientés directement depuis la fenêtre d'appel.
- Les appels urgents raccrochent vers **10 minutes** d'attente, et pas systématiquement.

### Nouveautés de la version 1.1

- **Conférence à trois** (fenêtre 1, à côté des boutons *Prévenir*) : *Conf. à
  3 : CAP / SP / PN/GN* met l'appelant en relation avec le centre antipoison,
  le CTA-CODIS ou la police, sans raccrocher. Le partenaire pose ses questions
  à l'appelant et donne ses consignes ; l'avis du centre antipoison est noté
  au dossier, pompiers et police engagent leurs moyens. Une situation qui
  demandait une conférence (champignons, produit avalé, fumée dans
  l'escalier, agresseur présent…) est relevée si on l'a oubliée.
- **Départ réflexe des pompiers** : le CTA-CODIS engage parfois un VSAV sans
  appeler le 15 (dossier créé sans appel, provenance *CTA-CODIS*). Le
  régulateur reçoit le bilan d'une intervention qu'il n'a pas régulée.
- **eCall** : appel automatique d'une voiture accidentée. Le flux de données
  donne le véhicule, la position GPS (le lieu est localisé tout de suite), le
  sens de circulation et le nombre d'occupants ; souvent personne ne parle.
- **ECG télétransmis** : sans SMUR sur place, le VSAV, l'ASSU ou le VLSM
  envoie l'ECG d'un patient cardiaque. Le médecin régulateur lit le tracé
  (normal, sus-décalage ST, trouble du rythme ou de la conduction). Un ST+
  bien lu déclenche l'alerte cathétérisme : avec l'accord du cardiologue, le
  patient va directement en salle de cathétérisme, sans passer par les
  urgences. Une mauvaise lecture est relevée au journal.
- **Filières** : alerte cathétérisme (USIC), alerte thrombolyse (UNV), centre
  de traumatologie (déchocage), centre des brûlés (CHU Lapeyronie) et caisson
  hyperbare pour le monoxyde de carbone (hors département : Avignon,
  Perpignan). Chacune a ses critères et le spécialiste à appeler.
- **Rappels de relance** : quand les secours tardent, l'appelant rappelle,
  énervé (« Ils arrivent quand ? Ça fait 20 minutes ! »). Parfois l'état
  s'est aggravé et la priorité change. Consigne *Donner le délai d'arrivée
  des secours* : l'ARM annonce le temps restant.
- **Professionnels** : infirmière d'EHPAD seule la nuit (sans médecin sur
  place), infirmière libérale, médecin généraliste au cabinet ou en visite,
  avec un bilan technique déjà fait.
- **Plus d'arrêts cardiaques** : supermarché, salle de sport, piscine, gare,
  terrasse ; à domicile : sujet jeune, arrêt pendant l'appel, surdosage,
  décès ancien.
- **Grands événements** : Feria de Béziers, matchs au stade de la Mosson,
  festival à Sète, concerts à la Sud de France Arena. Le poste de secours
  (DPS) passe des bilans, parfois un bilan flash pour demander un médecin ;
  le public appelle aussi, souvent pour l'alcool.
- **Urgences saturées** : à l'arrivée aux urgences, un VSAV ou une ASSU attend
  parfois 10 à 20 minutes qu'un brancard se libère (*BLOQUÉ — BRANCARD*).
  Jamais quand une équipe médicale arrive avec lui (le patient passe en
  priorité), ni pour une admission directe en filière.
- **Carence ambulancière** : la nuit, une ambulance de garde par secteur au
  plus, et certains secteurs n'en ont aucune. Faute d'ASSU, on demande un VSAV
  « en carence » : champ *Carence ambulancière* du récapitulatif et motif
  DIV09. Un VSAV engagé pour un patient non grave à domicile sans carence
  notée est relevé à la clôture.

Fond de carte : IGN Plan (Géoplateforme, données ouvertes), via Leaflet.

## Jouer à plusieurs (réseau)
Une partie en réseau = **un seul moteur de jeu** (sur le PC qui héberge) et
des joueurs qui s'y connectent : tous voient les mêmes appels, dossiers et
moyens. Chacun a sa propre fonction (ARM ou MR) : les ARM décrochent et
transfèrent, les MR régulent.

**Sur un même réseau (maison, salle de formation)**
1. Sur le PC hôte : lancez le jeu, choisissez **Héberger une partie en
   réseau** (port 8015 par défaut, mot de passe facultatif). L'adresse à
   donner aux autres s'affiche sous le choix, et dans la barre de titre
   (ex. `192.168.1.20:8015`).
2. Au premier lancement, Windows demande d'autoriser le jeu sur le
   pare-feu : acceptez pour les **réseaux privés**.
3. Sur les autres PC : **Rejoindre une partie**, saisissez cette adresse (et le
   mot de passe s'il y en a un).

**Par Internet**
- **Hamachi** fonctionne : l'hôte et les joueurs rejoignent le même réseau
  Hamachi, et les joueurs saisissent l'adresse Hamachi de l'hôte
  (`25.x.y.z:8015`, affichée aussi sur l'écran de l'hôte). Windows classe
  souvent le réseau Hamachi en « public » : autorisez le jeu aussi sur les
  réseaux publics quand le pare-feu le demande (ou passez le réseau Hamachi en
  privé).
- Le plus simple : un réseau privé virtuel gratuit comme
  [Tailscale](https://tailscale.com) ou [ZeroTier](https://www.zerotier.com).
  Chaque joueur l'installe et rejoint le même réseau ; on utilise alors
  l'adresse Tailscale/ZeroTier de l'hôte (`100.x.y.z:8015`). Pas de réglage
  de box.
- Sinon : ouvrir (rediriger) le port TCP 8015 de la box de l'hôte vers son
  PC, et donner l'adresse IP publique. Mettez alors un mot de passe.
- Ou faire tourner un **serveur dédié** sans fenêtre, sur un PC allumé en
  permanence ou un petit serveur loué (Node.js 20+) :
  ```
  git clone https://github.com/PaoloLeDonut/samu-centre15-sim.git
  cd samu-centre15-sim
  npm install --omit=dev
  npm run serveur -- --port 8015 --mot-de-passe monsecret
  ```
  Tous les joueurs choisissent alors **Rejoindre une partie**.

**Coupure réseau** : un joueur qui perd la connexion est reconnecté
automatiquement (bandeau « Connexion à l'hôte perdue — reconnexion en cours… »). Pendant
90 s, l'hôte lui garde son poste, son appel en cours et ses dossiers ; il
revient au même poste. Au-delà, il est déconnecté et ses appels repassent
dans la file. « Quitter » libère le poste tout de suite.

**Un joueur n'arrive pas à se connecter ?**
- Sur son PC, ouvrir `http://ADRESSE-DE-L-HOTE:8015` dans un navigateur. Si
  la page « Serveur SAMU, j'écoute joignable » ne s'affiche pas, le problème
  vient du réseau, pas du jeu :
  - adresse : avec Hamachi, celle de l'hôte commence par `25.` ;
  - Hamachi : l'hôte doit être en vert chez le joueur (jaune = tunnel
    relayé ou en cours, rouge = pas de liaison : redémarrer Hamachi des deux
    côtés) ;
  - pare-feu Windows de l'hôte : « SAMU, j'écoute » autorisé sur les réseaux
    **publics et privés** (Pare-feu Windows Defender → Autoriser une
    application) ;
  - antivirus tiers (Avast, Norton, McAfee…) chez l'hôte ou le joueur.
- Tout le monde doit avoir la **même version** du jeu (le jeu le signale).

⚠️ Les échanges ne sont pas chiffrés et le mot de passe est la seule
protection : ne laissez pas un port ouvert sur Internet en dehors des
parties.

## Structure
- `src/shared/engine.js` : moteur de jeu — détient tout l'état, modifié
  uniquement par des actions (`APPEL_SUIVANT`, `PRENDRE_REGULATION`,
  `ORIENTER`…) envoyées au nom d'un opérateur. Sans dépendance à Electron.
- `src/shared/catalog.js` / `motifs.js` : listes RDR, motifs codifiés,
  consignes, questions.
- `src/shared/formulaire.js` : onglets et champs du dossier.
- `src/shared/scenarios/` : scénarios d'appel, leurs variantes, bilans et
  évolution du patient (`clinique`). `familles/` regroupe les scénarios écrits
  avec `fabrique.js`, qui complète les réponses banales de l'appelant.
- `src/shared/horaires.js` : nuit/jour, effecteurs libéraux (médecin
  traitant, MMG, SOS Médecins, médecin de garde) et leurs horaires.
- `src/shared/scenarios/appelants.js` (appelant perdu, enfant, étranger) et
  `degradation.js` (aggravation brutale en direct).
- `src/shared/scenarios/parole.js` (formulations, « je », réactions aux
  consignes, détails spontanés) et `audit.js` (contradictions entre faits).
- `src/shared/itineraire.js` : tracé routier des trajets (IGN).
- `src/shared/lits.js` (lits et filières, avis du spécialiste),
  `transmission.js` (évaluation de la transmission ARM → MR) et
  `realisme.js` (qualité de ligne, bruits de fond, minimisation, changement
  d'interlocuteur).
- `src/shared/geo/` : communes et adresses réelles de l'Hérault, distances.
- `src/shared/moyens.js` / `hopitaux.js` : flotte et établissements.
- `src/server/` : serveur multijoueur (WebSocket) et serveur dédié
  (`npm run serveur`).
- `src/main/` : processus Electron — connexion, fenêtres, session locale ou
  réseau (`session.js`), géocodage d'adresses.
- `src/renderer/` : interfaces (HTML/CSS/JS) ; `poste.js` (raccourcis,
  transmission, voix, ambiance, question libre), `bugs.js` (bugs simulés) ;
  `vendor/leaflet` : carte.
- `test/` : tests du moteur et du réseau (`npm test`).
