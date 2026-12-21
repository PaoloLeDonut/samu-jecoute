<p align="center"><img src="docs/logo.webp" alt="SAMU, j'écoute" width="360"></p>

<p align="center"><a href="https://discord.gg/kYG9qDbXPB"><b>💬 Rejoindre le Discord</b></a></p>

# 🚨 SAMU, j'écoute

Hello à toi ! *(je dis toi mais il faut __sacher__ que j'écris ce message alors que le serveur est vide)*

Il y a peu, j'ai remarqué qu'aucun site ou logiciel de simulation de gestion d'un centre d'appels d'urgence ne correspondait à mes critères. C'est pour cela que j'ai décidé d'en faire un axé sur un CRRA 15, un **Centre de Régulation et de Réception des Appels du 15**, du SAMU donc.

<p align="center"><img src="docs/presentation.webp" alt="Simulateur de régulation médicale — Centre de Régulation et de Réception des Appels 15"></p>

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

---

# Jouer à plusieurs (réseau)
Une partie en réseau = **un seul moteur de jeu** (sur le PC qui héberge) et
des joueurs qui s'y connectent : tous voient les mêmes appels, dossiers et
moyens. Chacun a sa propre fonction (ARM ou MR) : les ARM décrochent et
transfèrent, les MR régulent. On peut changer de fonction en cours de partie par
**Édition → Fonction** (une fois l'appel en cours terminé ou mis en attente).

L'**interphone** relie les postes au micro. On peut appeler un médecin
régulateur en **urgent**, faire entrer un troisième poste dans la
communication (**conférence à trois**), ou laisser une **demande de rappel**
avec un motif quand le collègue ne répond pas. Le médecin régulateur et l'hôte
peuvent aussi faire une **annonce à toute la salle** : elle s'affiche sur tous
les postes, avec un accusé de lecture.

La **localisation de l'appelant** arrive d'elle-même, sans rien demander :
l'opérateur doit la transmettre sans délai (article D98-8 du Code des postes et
des communications électroniques). D'abord la localisation du réseau, à
quelques centaines de mètres près, et l'adresse de l'abonné, qui n'est pas
forcément le lieu de l'appel (rien avec une carte prépayée). Puis, quelques
secondes plus tard, la **géolocalisation AML** envoyée par le téléphone, précise
à 5 à 50 m. C'est la position du téléphone de l'appelant, qui n'est pas
toujours auprès du patient. Sans AML (vieux téléphone, pas de données), il ne
reste que le réseau et l'adresse de l'abonné.

Sur le terrain, tout ne se passe pas comme prévu. L'équipe peut trouver un
**accès bloqué** (chien dangereux, portail fermé, digicode) ou **personne sur
place** : recontacter l'appelant débloque souvent la situation. Elle peut
manquer de bras pour **relever ou brancarder** le patient et demander des
personnels en plus (ASSU 2, VSAV 3, VLSM 1, SMUR 3, ou un VTU des pompiers
via « Prévenir SP ») : le transport attend le renfort. Un VSAV qui ne trouve
rien de grave demande si le **SMUR en route** est toujours nécessaire. Un
appelant peut **rappeler pour annuler** parce que « ça va mieux », et rappeler
plus tard si le patient retombe. Plus rarement, un **soignant de passage**
prend le téléphone et donne un bilan, pas toujours juste.

Deux nouvelles lignes partenaires : une **ambulance en transport programmé**
dont le patient s'aggrave, et l'**unité sanitaire d'une prison** (contrôle
d'accès à l'arrivée des secours, escorte par les forces de l'ordre).

Dans l'interrogatoire, la catégorie **Crise suicidaire** sert à parler à une
personne qui veut mourir et ne dit pas où elle est. Écouter, l'appeler par son
prénom, poser la question franchement, parler de ceux qui comptent : le lien se
crée, et elle finit par dire où elle est. Un interrogatoire administratif ou un
long silence l'éloigne, jusqu'à ce qu'elle raccroche. La catégorie **Soins sans
consentement** aide à préparer une hospitalisation quand la personne refuse les
soins : un proche peut-il faire la demande, y a-t-il un danger, est-ce sur la
voie publique, y a-t-il une tutelle.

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
  git clone https://github.com/PaoloLeDonut/samu-jecoute.git
  cd samu-jecoute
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

---

# Licence

**SAMU, j'écoute** est distribué sous licence
[PolyForm Noncommercial 1.0.0](LICENSE) :

- ✅ jouer, copier, partager, modifier le jeu et son code, gratuitement ;
- ✅ usage personnel, associatif, éducatif, formation ;
- ❌ **aucun usage commercial** : pas de vente, pas de version payante, pas de
  service payant construit dessus ;
- toute copie ou version modifiée doit garder le fichier [LICENSE](LICENSE) et
  la mention « Copyright (c) 2026 PaoloLeDonut ».

Données tierces, sous leur propre licence : adresses, communes et découpage
administratif issus d'Etalab / Base Adresse Nationale (Licence Ouverte),
fonds de carte IGN – Géoplateforme, bibliothèque Leaflet (BSD-2-Clause).
