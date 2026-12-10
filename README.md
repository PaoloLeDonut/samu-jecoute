# SAMU Centre 15 — simulation de régulation

Jeu de gestion d'un centre de régulation SAMU (prise d'appels, décisions,
moyens sur le terrain). Application de bureau Electron, pensée pour
passer en multijoueur plus tard.

## Télécharger le jeu (Windows 10/11)
Onglet **Releases** du dépôt → télécharger `SAMU-Centre15-x.y.z.exe` → double-clic.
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

- **Fenêtre 1 — Module ARM** : dialogue, dossier à remplir, interrogatoire,
  consignes, carte, moyens engageables.
- **Fenêtre 2 — Tableau de suivi** : dossiers, carte des moyens, bilans à
  traiter, état des moyens, fil des appels. Avec deux écrans, chaque fenêtre
  s'ouvre sur son écran.
- Un appel arrive quelques secondes après le lancement, puis toutes les 40 à
  90 s, depuis une commune de l'Hérault tirée au sort selon sa population.
- **Lieu** : la commune propose les 341 communes du département ; l'adresse
  propose les adresses de l'Hérault (géocodage IGN, **Internet nécessaire**).
  Choisir une proposition localise l'intervention sur la carte.
- **Motif** : liste unique codifiée (ACR01, CARD01, RESP05…), recherche par
  code, libellé ou mots du langage courant.
- **Consignes** (RCP, DAE, désobstruction, PLS, compression…) : elles ont un
  effet sur le patient. Sans la bonne consigne à temps, l'état s'aggrave
  (ex. fausse route sans désobstruction pendant 45 s → arrêt respiratoire).
  Si l'appelant n'est plus en ligne, il rappelle. L'aggravation s'arrête quand
  un moyen arrive sur place.
- **Moyens** : VSAV et VLSM (SDIS 34), VLM et AR (SMUR), hélicoptère, Dragon,
  ASSU (seules certaines sociétés sont de garde). Une fois le lieu localisé,
  ils sont classés par délai d'arrivée. Cycle : déclenché → en route → sur
  place → bilan → transport → hôpital → retour base. Les délais de
  déclenchement et de trajet sont accélérés ×2.
- **Bilans** : un moyen non médicalisé auprès d'un patient grave sans SMUR
  envoie un **bilan flash** (demande de renfort), puis tout moyen envoie un
  **bilan complet** : on l'oriente vers un hôpital ou on le laisse sur place
  (fenêtre 2 ou fiche dossier). Le dossier se clôt quand tous les moyens ont
  fini.
- **Transférer RM** : l'appel part en file d'attente du médecin régulateur.
- **Fiche dossier** : clic sur un dossier → fenêtre dédiée (modifier,
  contre-appeler, engager un renfort, orienter, clôturer, réouvrir).
- **F8** (fenêtre 1) : simule un appel immédiatement (test).

Fond de carte : IGN Plan (Géoplateforme, données ouvertes), via Leaflet.

## Structure
- `src/shared/engine.js` : moteur de jeu — détient tout l'état, modifié
  uniquement par des actions (`APPEL_SUIVANT`, `ENGAGER_MOYEN`, `ORIENTER`…).
  Sans dépendance à Electron : il pourra tourner sur un serveur multijoueur.
- `src/shared/catalog.js` / `motifs.js` : listes RDR, motifs codifiés,
  consignes, questions.
- `src/shared/formulaire.js` : onglets et champs du dossier.
- `src/shared/scenarios/` : un fichier par scénario d'appel, avec ses
  variantes, leurs bilans et l'évolution du patient (`clinique`).
- `src/shared/geo/` : communes de l'Hérault et calculs de distance.
- `src/shared/moyens.js` / `hopitaux.js` : flotte et établissements.
- `src/main/` : processus Electron — fenêtres, liaison interfaces ↔ moteur
  (IPC), géocodage d'adresses.
- `src/renderer/` : interfaces (HTML/CSS/JS) ; `vendor/leaflet` : carte.
- `test/` : tests du moteur (`npm test`).
