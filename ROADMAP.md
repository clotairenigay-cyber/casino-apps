# Feuille de route

## Décisions encore ouvertes (à demander au propriétaire)
1. **Où vendre en priorité** : App Store et Play Store (recommandé, via Capacitor), site web seulement (Stripe), ou le web d'abord puis les stores.
2. **Modèle de paiement de la version Pro** : achat unique d'environ 5 à 10 $ (recommandé), abonnement d'environ 2 à 4 $/mois, ou les deux.

## Prochaines étapes
1. **Paiements** : achats intégrés sur les stores (via RevenueCat par exemple), ou Stripe pour le web. Le verrou Pro est prêt : `PRO_FREE` dans `src/progress.js` (mettre `false` pour réserver le contenu Pro à `st.pro`). Les écrans Pro : `src/pro/` et l'option « écarts » de la partie.
2. **Publication sur les stores** : emballage Capacitor (la sauvegarde le gère déjà), classification 17+ ou 18+ (jeu de hasard simulé), fiches des stores, politique de confidentialité. Coûts : Apple Developer 99 $/an, Google Play 25 $ payé une fois.
3. **Améliorations possibles** : rappel quotidien par notification (appli native), liste de stratégie pour Bonus Poker et Double Bonus dans `src/vp/strat.js`, examen pour le poker, re-doublement et « sauvetage » au Spanish 21, traduire aussi le manifest et la description du site.
4. Écarté : vente de jetons, tournois et joueurs en direct (il faudrait un serveur et de la modération).

## Fait (décembre 2026)
- Cours par jeu (39 leçons), révision intelligente (répétition espacée), objectifs de la semaine, examen par jeu avec diplôme image partageable.
- Appli Android : workflow « android.yml » (lancé à la main ou par une étiquette v*) qui fabrique l'APK de test et le .aab non signé. Rappel quotidien par notification (src/native.js). Page privacy.html, fiche du store et captures dans store/ (voir store/README.md).
- Vidéos promo « Tu ferais quoi ici ? » : `node tools/promo/make.mjs fr` (sortie dans out/promo, non publiée).
- Tests automatiques (`npm test`, dossier `tests/`) : mains de poker, règles, chartes, traductions. Ils tournent avant chaque mise en ligne ; s'ils échouent, rien n'est publié.
- Défi du jour sur tous les jeux (20 questions), partie de Spanish 21 avec bonus (6-7-8, 7-7-7, 21 à 5 cartes et plus), mini-tutoriels guidés par écran (`src/ui/coach.js`), thème clair/sombre/auto, grand texte, animations plus douces.
- 5 langues (français, anglais, espagnol, portugais, allemand), choix à l’entrée et dans les réglages.
- Spanish 21 : stratégie calculée (sabot infini espagnol, bonus 21 à 5/6/7 cartes, 21 toujours gagnant, H17/S17), exercice avec mains de 2 à 5 cartes et charte qui indique à partir de combien de cartes on tire.
- Logos originaux pour chaque jeu, icônes maison à la place des emojis, noms de jeux d’origine.
- Texas Hold’em (`src/pk/`) : outs et cotes du pot (outs calculés exactement), mains à ouvrir selon la place (fourchettes simplifiées, table de 6), duels de mains (chances par 8 000 tirages).
- Jeux de table (`src/tb/`) : Hold’em contre le croupier (avant flop et flop : règles optimales connues ; river : calcul exact sur les 990 mains du croupier ; avantage maison simulé ≈ 2,2–2,5 %), poker à 3 cartes (règle Dame-6-4, ≈ 3,4 %), quiz du prix des mises (roulette, craps, baccara…). Évaluateur de mains vérifié sur les fréquences connues ; Pair Plus recalculé exactement à 7,28 %.
- Mise à jour automatique : `sw.js` va d’abord chercher la version en ligne, l’appli se recharge quand une nouvelle version arrive.
- **Contenu Pro** (débloqué pendant le lancement) : écarts de comptage Illustrious 18 et Fab 4 (exercice + application dans la partie), simulateur de bankroll (comptes réels tirés de 1 500 sabots simulés), statistiques détaillées (erreurs fréquentes, précision par exercice, 30 jours), Bonus Poker 8/5 et Double Bonus 10/7.
- **Ambiance de table** : 3 tables débloquées par niveau, mises annexes Perfect Pairs et 21+3 avec avantage du casino calculé exactement (vérifié par simulation), historique du sabot, sons et vibrations, astuces montrées une seule fois.
- **Progression** : XP gagnée en jouant juste, 10 niveaux, 20 badges, série de jours, +50 XP après 10 bonnes réponses dans la journée, défi du jour identique pour tous, examens chronométrés avec pause (stratégie de base et comptage séparés), entrée qui montre une vraie main, puis leçon de 4 mains (3 guidées, 1 sans aide ; « Passer » ne rapporte rien), écran Profil.
- **Affichage mobile** : partie compacte (main du joueur visible au-dessus des boutons), bouton d'accueil « Commencer » (la classification d'âge reste à déclarer sur les stores).
- Fusion en une seule appli Beat the Casino à la racine, déploiement automatique par GitHub Actions.
- PWA installable qui marche hors ligne.
