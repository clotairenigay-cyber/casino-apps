# Casino Apps — consignes pour Claude

Parle au propriétaire en **français**, simplement : il écrit vite depuis son téléphone et n'est pas développeur.

## Le projet
Des applis d'**entraînement** aux jeux de casino, en **argent fictif uniquement**. But : en faire une appli parfaite et rentable.

- L'appli **Beat the Casino** est à la racine du dépôt (l'ancien entraîneur blackjack y a été fusionné en décembre 2026). Blackjack (exercice de stratégie de base, partie sur sabot réel, compte d'un paquet chronométré, conversion en compte réel, charte) et vidéo poker (Jacks or Better, Deuces Wild : tenue exacte calculée dans un Worker, comparaison de tables de paiement, liste de stratégie). JS en modules ES sans build, `src/main.js` = routeur par hash (`#bj-drill`, `#vp-play`…). La sauvegarde (`src/storage.js`) gère déjà Capacitor Preferences pour une future appli native.
- C'est une PWA (manifest + `sw.js`). **Quand tu modifies des fichiers, change la version du cache dans `sw.js`** : lance `python3 tools/build-sw.py` après chaque modification (il monte la version du cache et liste tous les fichiers).

## Navigation et règles d'interface
- Barre du bas : Accueil, Apprendre (cours, révision, examen), Défi (défi, classement), Profil (profil, réglages) : `src/ui/nav.js`. Les jeux s'ouvrent depuis l'accueil, avec leurs onglets en haut et un bouton « ? » (vocabulaire, `src/ui/gloss.js`).
- Nouveau joueur : entrée (`src/ui/gate.js`) → leçon de 4 mains (`src/go/learn.js`) → exercice. Pas de comptage dans ce parcours ; passer la leçon (`st.learnSkip`) ne donne ni XP ni badge.
- Récompenses en **XP seulement**, jamais en argent fictif. La banque se recharge avec un bouton neutre.
- Deux examens au Blackjack : stratégie de base (`bj`) et comptage (`cnt`, rangé sous Pro).
- Texte ≥ 12 px, zones tactiles ≥ 44 px, contraste ≥ 4,5:1, boutons de décision tous du même poids.

## Langues, icônes, calculs
- 5 langues (fr, en, es, pt, de). Le français est la langue source : tout texte visible passe par `t('texte français')` de `src/i18n.js`, avec sa traduction dans `src/i18n/<zone>.js` (core, bj, vp, pk, s21, crit…). Les mots communs à plusieurs zones sont unifiés dans `SAME` (src/i18n.js). Les noms de jeux restent dans leur langue d'origine (Blackjack, Video Poker, Spanish 21, Three Card Poker, Ultimate Texas Hold'em…).
- Pas d'emojis : icônes maison dans `src/ui/icons.js` (`ic('nom')`), logos des jeux générés par `python3 tools/make-logos.py` dans `logos/`.
- Stratégie du Spanish 21 : calculée par `python3 tools/s21-strategy.py` (écrit `src/s21/data.js`).

## Hébergement
GitHub Pages, source « GitHub Actions » : `.github/workflows/pages.yml` met en ligne à chaque push sur `main`.
Adresse : https://clotairenigay-cyber.github.io/casino-apps/

## Règles à respecter
- Jamais d'argent réel, de paris, ni de lien ou de pub vers un casino en ligne : les stores refusent l'appli et il faudrait des licences.
- Garder les mentions « argent fictif » et « la stratégie réduit les pertes, ne garantit pas de gagner ».
- Tester sur mobile (Playwright, `devices['iPhone 13']`) avant de pousser.

## Voir aussi
`ROADMAP.md` : le plan pour la rendre rentable et les décisions encore ouvertes.

## Hors ligne et vitesse
- `python3 tools/build-sw.py` fait trois choses : `src/i18n/lang/<langue>.js` (l'appli ne charge que sa langue, jamais les zones), la liste `modulepreload` de `index.html`, et la liste de cache de `sw.js`. Ne pas modifier ces trois sorties à la main.
- `sw.js` sert d'abord le cache de la version. Un seul fichier listé mais absent du site casse tout le hors ligne : `tests/offline.test.mjs` le vérifie.
- Fenêtres (aide, compte) : passer par `src/ui/layer.js` pour que Retour les ferme. Bulles (`toast`) : une à la fois, en haut.
- Défi du jour : la partie en cours est dans `st.dailyRun`, effacée à la fin.
- Nouveaux joueurs : comptage éteint dans la Partie (`help:false, quiz:0`) ; il s'allume sous la table.

## Corrections et progression
- `src/go/label.js` donne le nom lisible de chaque situation ratée. Nouvelle clé dans `record()` = nouveau libellé ici, sinon elle n'apparaît pas dans les statistiques (`tests/corrections.test.mjs`).
- Spanish 21 : une seule explication partagée, `src/s21/why.js` (exercice, défi, révision). La raison doit rester vraie pour chaque main.
- Exercice de blackjack par séries de 20 (`src/bj/set.js`, `st.bjSet`), puis bilan.
- Tout premier défi du jour : échauffement de 12 questions qui ne compte pas (`st.warmDone`, `st.warmRun`), avec d'autres questions que le vrai défi.

## Corrections, révision et séries (règles communes)
- Titre d'une correction : toujours `verdict(ok, bonne, choisie)` (`src/ui/util.js`). Explications partagées : `bj/why.js`, `s21/why.js`, `pk/why.js` (`preWhy`), `tb/rules.js` (`uthPreWhy`), `vp/quiz.js` (`machWhy`). Ne pas réécrire la raison dans un écran.
- Une erreur n'arrive en Révision que si `record(ok, type, clé)` reçoit une clé acceptée par `canReview` (`go/rev.js`), nommée par `missLabel` et jouable par `makeQ`. `tests/critique.test.mjs` le vérifie.
- Exercices en séries de 20 : `set20()` (`src/ui/set20.js`), données dans `st.sets[id]` ; le blackjack garde `st.bjSet`.
- Fenêtre par-dessus la page : `modal(boîte)` (`src/ui/layer.js`). Un second appui dans les 300 ms est ignoré (`src/main.js`) : les scripts de test doivent attendre ou truquer `timeStamp`.
