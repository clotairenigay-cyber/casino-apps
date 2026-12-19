# Feuille de route

## Décisions encore ouvertes (à demander au propriétaire)
1. **Où vendre en priorité** : App Store et Play Store (recommandé, via Capacitor), site web seulement (Stripe), ou le web d'abord puis les stores.
2. **Modèle de paiement de la version Pro** : achat unique d'environ 5 à 10 $ (recommandé), abonnement d'environ 2 à 4 $/mois, ou les deux.

## Étapes proposées
1. ~~Une seule appli~~ (fait).
2. **Qualité** — en premier : dans Blackjack › Partie sur téléphone, la table est trop haute et la main du joueur est cachée sous les boutons d'action ; compacter la table (croupier, autres joueurs, toi) pour que tout tienne au-dessus du dock. Ensuite : tests de bout en bout sur mobile, chasse aux bugs, accessibilité, performances, hors ligne.
3. **Contenu Pro** :
   - écarts de stratégie selon le compte (Illustrious 18, Fab 4) ;
   - simulations de bankroll et de risque de ruine ;
   - plus de variantes de vidéo poker ;
   - statistiques détaillées et mode examen chronométré.
4. **Paiements** : achats intégrés sur les stores (via RevenueCat par exemple), ou Stripe pour le web.
5. **Publication sur les stores** : emballage Capacitor, classification 17+ (jeu de hasard simulé), fiches des stores, politique de confidentialité. Coûts : Apple Developer 99 $/an, Google Play 25 $ payé une fois.

## Fait
- Fusion en une seule appli Beat the Casino à la racine, en-tête compact sur mobile, déploiement automatique par GitHub Actions (décembre 2026).
- Les deux applis sont en PWA installables, qui marchent hors ligne, et sont publiées dans ce dépôt (décembre 2026).
