# Feuille de route

## Décisions encore ouvertes (à demander au propriétaire)
1. **Où vendre en priorité** : App Store et Play Store (recommandé, via Capacitor), site web seulement (Stripe), ou le web d'abord puis les stores.
2. **Modèle de paiement de la version Pro** : achat unique d'environ 5 à 10 $ (recommandé), abonnement d'environ 2 à 4 $/mois, ou les deux.

## Étapes proposées
1. **Une seule appli** : fusionner l'entraîneur `blackjack/` dans `beat-the-casino/` (barre d'en-tête compacte sur mobile, options de table : 6 ou 8 paquets, joueurs simulés, vitesse, H17, abandon), puis retirer `blackjack/` et simplifier la page d'accueil.
2. **Qualité** : tests de bout en bout sur mobile, chasse aux bugs, accessibilité, performances, hors ligne.
3. **Contenu Pro** :
   - écarts de stratégie selon le compte (Illustrious 18, Fab 4) ;
   - simulations de bankroll et de risque de ruine ;
   - plus de variantes de vidéo poker ;
   - statistiques détaillées et mode examen chronométré.
4. **Paiements** : achats intégrés sur les stores (via RevenueCat par exemple), ou Stripe pour le web.
5. **Publication sur les stores** : emballage Capacitor, classification 17+ (jeu de hasard simulé), fiches des stores, politique de confidentialité. Coûts : Apple Developer 99 $/an, Google Play 25 $ payé une fois.

## Fait
- Les deux applis sont en PWA installables, qui marchent hors ligne, et sont publiées dans ce dépôt (décembre 2026).
