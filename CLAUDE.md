# Casino Apps — consignes pour Claude

Parle au propriétaire en **français**, simplement : il écrit vite depuis son téléphone et n'est pas développeur.

## Le projet
Des applis d'**entraînement** aux jeux de casino, en **argent fictif uniquement**. But : en faire une appli parfaite et rentable.

- L'appli **Beat the Casino** est à la racine du dépôt (l'ancien entraîneur blackjack y a été fusionné en décembre 2026). Blackjack (exercice de stratégie de base, partie sur sabot réel, compte d'un paquet chronométré, conversion en compte réel, charte) et vidéo poker (Jacks or Better, Deuces Wild : tenue exacte calculée dans un Worker, comparaison de tables de paiement, liste de stratégie). JS en modules ES sans build, `src/main.js` = routeur par hash (`#bj-drill`, `#vp-play`…). La sauvegarde (`src/storage.js`) gère déjà Capacitor Preferences pour une future appli native.
- C'est une PWA (manifest + `sw.js`). **Quand tu modifies des fichiers, change la version du cache dans `sw.js`** : lance `python3 tools/build-sw.py` après chaque modification (il monte la version du cache et liste tous les fichiers).

## Hébergement
GitHub Pages, source « GitHub Actions » : `.github/workflows/pages.yml` met en ligne à chaque push sur `main`.
Adresse : https://clotairenigay-cyber.github.io/casino-apps/

## Règles à respecter
- Jamais d'argent réel, de paris, ni de lien ou de pub vers un casino en ligne : les stores refusent l'appli et il faudrait des licences.
- Garder les mentions « argent fictif » et « la stratégie réduit les pertes, ne garantit pas de gagner ».
- Tester sur mobile (Playwright, `devices['iPhone 13']`) avant de pousser.

## Voir aussi
`ROADMAP.md` : le plan pour la rendre rentable et les décisions encore ouvertes.
