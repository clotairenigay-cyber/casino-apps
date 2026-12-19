# Casino Apps — consignes pour Claude

Parle au propriétaire en **français**, simplement : il écrit vite depuis son téléphone et n'est pas développeur.

## Le projet
Des applis d'**entraînement** aux jeux de casino, en **argent fictif uniquement**. But : en faire une appli parfaite et rentable.

- `beat-the-casino/` : l'appli principale. Blackjack (exercice de stratégie de base, partie sur sabot réel, compte d'un paquet chronométré, conversion en compte réel, charte) et vidéo poker (Jacks or Better, Deuces Wild : tenue exacte calculée dans un Worker, comparaison de tables de paiement, liste de stratégie). JS en modules ES sans build, `src/main.js` = routeur par hash (`#bj-drill`, `#vp-play`…). La sauvegarde (`src/storage.js`) gère déjà Capacitor Preferences pour une future appli native.
- `blackjack/` : ancien entraîneur blackjack, un seul fichier `index.html`. Fait doublon avec Beat the Casino. Prévu : reprendre ce qu'il fait mieux dans Beat the Casino, puis le retirer.
- `index.html` : page d'accueil qui mène aux deux applis.
- Chaque appli est une PWA (manifest + `sw.js`). **Quand tu modifies des fichiers, change la version du cache dans le `sw.js` concerné** (`btc-v1` → `btc-v2`…) ; dans `beat-the-casino/sw.js`, ajoute aussi tout nouveau fichier à la liste `FILES`.

## Hébergement
GitHub Pages depuis `main`, dossier racine : https://clotairenigay-cyber.github.io/casino-apps/
Le propriétaire doit l'activer lui-même (Settings › Pages) : l'API Pages est bloquée depuis les sessions cloud.

## Règles à respecter
- Jamais d'argent réel, de paris, ni de lien ou de pub vers un casino en ligne : les stores refusent l'appli et il faudrait des licences.
- Garder les mentions « argent fictif » et « la stratégie réduit les pertes, ne garantit pas de gagner ».
- Tester sur mobile (Playwright, `devices['iPhone 13']`) avant de pousser.

## Voir aussi
`ROADMAP.md` : le plan pour la rendre rentable et les décisions encore ouvertes.
