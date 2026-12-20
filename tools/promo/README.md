# Vidéos promo (TikTok, Reels, Shorts)

Ce dossier fabrique de courtes vidéos verticales (1080×1920, 30 images/s, 13 s, MP4) pour Beat the Casino.
Le concept : « Tu ferais quoi ici ? » → compte à rebours 3-2-1 → bonne réponse + explication → écran final
(logo, « Entraîne-toi gratuitement », adresse, « Argent fictif · entraînement »).

**Ce script ne publie rien.** Il écrit seulement des fichiers dans `out/promo/` (ignoré par git).

## Relancer la génération

```
node tools/promo/make.mjs fr          # toutes les vidéos en français
node tools/promo/make.mjs en          # en anglais
node tools/promo/make.mjs all         # toutes les langues
node tools/promo/make.mjs fr --only bj-16-10,vp-paire-valets   # seulement certaines vidéos
node tools/promo/make.mjs fr --still 6.5    # une seule image (à 6,5 s) par vidéo, pour vérifier le dessin
node tools/promo/make.mjs all --jobs 4      # plus de vidéos en parallèle (défaut 3)
```

Il faut Node, ffmpeg et Playwright avec Chromium (déjà installés ici).
Compter environ 25 à 40 secondes de calcul par vidéo.

## Ce qui sort

`out/promo/<langue>/` contient, pour chaque vidéo : `<id>.mp4`, `<id>.txt` (légende + hashtags prête à copier)
et un `index.json` (liste : fichier, légende, hashtags, durée, taille) pour l'outil de publication.
Le son (bips du compte à rebours, « ding » de la réponse) est synthétisé par ffmpeg : aucune musique externe.

## Comment ça marche

- `videos.mjs` : les situations de jeu. **Les bonnes réponses sont calculées avec les modules de l'appli**
  (`src/bj/strategy.js`, `src/s21/strat.js`, `src/tb/rules.js`, `src/tb/bets.js`, `src/vp/engine.js`).
  Si une réponse calculée ne correspond pas à ce qui est attendu, le script s'arrête avec une erreur : mieux vaut
  pas de vidéo qu'une vidéo fausse.
- `texts.mjs` : tous les textes, par langue (fr, en) : questions, explications, légendes, hashtags.
- `scene.html`, `scene.css`, `scene.js` : le dessin et les animations. La page reçoit un temps `t` et place tout ;
  `make.mjs` avance image par image (pas d'enregistrement en direct), prend les captures et assemble avec ffmpeg.
- Zones sûres TikTok : rien d'important dans les 170 px du haut, les 250 px du bas ni les 140 px de droite.

## Ajouter une situation

1. Dans `videos.mjs`, ajouter une ligne dans `scenarios()` avec un identifiant unique :
   - blackjack : `out.push(bj('bj-13-2', C('2','♠'), [C('10','♣'), C('3','♥')]));` (carte du croupier, tes cartes) ;
   - video poker : `vp('mon-id', ['9♠','9♥','K♠','Q♠','J♠'], vérification)` : la tenue est calculée pour toi ;
   - mises : `bets('mon-id', ['roulAm','pass','banque'])` (clés dans `BETKEYS`) ; mythe : copier un `myth-…`.
   Ajouter une vérification de la réponse attendue (`assert`) en bas de la fonction.
2. Dans `texts.mjs`, ajouter l'identifiant dans `v` pour **chaque langue** (`sit`, `exp`, `hook`, et `q`, `title` si besoin).
3. Tester : `node tools/promo/make.mjs fr --only mon-id --still 6.5` puis regarder l'image dans `out/promo/_stills/`.
4. Générer : `node tools/promo/make.mjs all --only mon-id`.

## Ajouter une langue

Dans `texts.mjs`, copier le bloc `en`, le traduire, ajouter la langue dans `LOCALES` et `TAGS`.
Les noms de jeux ne se traduisent jamais.

## Règles de contenu

Jamais de promesse de gain, jamais d'incitation à jouer pour de vrai, pas de lien vers un casino, pas de hashtag
de casino en ligne ou de paris. Ton éducatif : « joue mieux, perds moins ».
