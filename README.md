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
- **Fenêtre 1 — Prise d'appel** : dialogue, dossier à remplir, questions, moyens.
- **Fenêtre 2 — Suivi** : dossiers en cours, véhicules, fil des appels.
  Avec deux écrans, chaque fenêtre s'ouvre sur son écran.
- Un appel arrive quelques secondes après le lancement, puis toutes les 40 à 90 s.
- **Transférer RM** : l'appel part en file d'attente du médecin régulateur
  (onglet « En attente RM »).
- **Moyens** : « Engager » depuis la fenêtre 1 sur le dossier en cours ; ils
  passent « sur place » après un trajet simulé ; « Libérer » depuis la fenêtre 2.
- **Dossiers** : raccrocher sans moyen engagé termine le dossier (onglet
  « Terminé ») ; sinon il reste « Actif » jusqu'à sa clôture.
- **Dossier** : onglets Récapitulatif / Circonstances / Patient / Appelant,
  listes issues du guide des variables RDR ; motif de recours avec recherche
  par mots-clés.
- **Interrogatoire** : 5 questions réflexes, 11 catégories, 73 questions.
  3 scénarios × 5 variantes (`src/shared/scenarios/`).
- **Fiche dossier** : clic sur un dossier dans le tableau de suivi →
  fenêtre dédiée (modifier, contre-appeler, clôturer, réouvrir).
- **F8** (fenêtre 1) : simule un appel immédiatement (test).

## Structure
- `src/shared/engine.js` : moteur de jeu — détient tout l'état, modifié
  uniquement par des actions (`APPEL_SUIVANT`, `RACCROCHER`…). Sans
  dépendance à Electron : il pourra tourner sur un serveur multijoueur.
- `src/shared/catalog.js` : listes de référence (RDR), motifs, questions.
- `src/shared/formulaire.js` : onglets et champs du dossier.
- `src/shared/scenarios/` : un fichier par scénario d'appel, avec ses variantes.
- `src/main/` : processus Electron — fenêtres + liaison interfaces ↔ moteur (IPC).
- `src/renderer/` : interfaces (HTML/CSS/JS), qui affichent l'état et envoient des actions.
- `test/` : tests du moteur (`npm test`).
