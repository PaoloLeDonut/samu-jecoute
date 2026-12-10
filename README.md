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

## Structure
- `src/main/` : processus principal (fenêtre, future logique de jeu)
- `src/renderer/` : interface (HTML/CSS/JS)
- `src/shared/` : modèles et règles communs client/serveur
