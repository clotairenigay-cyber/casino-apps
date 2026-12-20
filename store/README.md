# Publier Beat the Casino sur le Google Play : ce que tu dois faire toi-même

Tout le travail technique est prêt. Il reste les étapes qui demandent **ton identité et ta carte bancaire**. Rien n'a été publié ni envoyé nulle part.

## Ce qui est déjà prêt
- Le projet Android (construit automatiquement par GitHub, rien à installer sur ton ordinateur).
- La politique de confidentialité : fichier `privacy.html` (en 5 langues).
- Les fiches du store en 5 langues : `listing-fr.md`, `listing-en.md`, `listing-es.md`, `listing-pt.md`, `listing-de.md`.
- Les captures d'écran (dossier `screenshots/fr` et `screenshots/en`, 8 images 1080×1920) et l'image de couverture 1024×500 (`feature-graphic-fr.png`, `feature-graphic-en.png`).
- Les réponses conseillées aux questionnaires : `notes-classification.md`.

## Les étapes

### 1. Tester l'appli sur ton téléphone (gratuit, tout de suite)
1. Sur GitHub, ouvre ton dépôt, onglet **Actions**, workflow **Appli Android (APK de test)**, bouton **Run workflow**.
2. Attends 8 à 15 minutes (la pastille devient verte).
3. Ouvre l'exécution terminée, descends à **Artifacts**, télécharge **beat-the-casino-apk-debug** (un fichier zip contenant `app-debug.apk`).
4. Envoie l'APK sur ton téléphone Android (e-mail, Drive…), ouvre-le et autorise « installer des applis inconnues ». Vérifie : les jeux, la sauvegarde, et le rappel quotidien (il demande l'autorisation des notifications).
5. Si le workflow est rouge, copie-moi le message d'erreur (c'est la première fois qu'il tourne).

### 2. Créer le compte développeur Google Play (25 $, une seule fois)
- Va sur **play.google.com/console**, connecte-toi avec un compte Google, paie **25 $**, vérifie ton identité (pièce d'identité, et souvent une vérification de ton téléphone).
- Un compte **personnel** créé récemment doit d'abord faire un **test fermé** : au moins **12 testeurs** qui gardent l'appli installée **14 jours de suite**, avant de pouvoir publier pour tout le monde. Prépare des amis / de la famille (donne-leur leur adresse Gmail dans la liste de testeurs). Un compte « organisation » (entreprise) n'a pas cette règle.

### 3. Choisir l'identifiant de l'appli (à confirmer)
- Proposition actuelle : `com.beatthecasino.trainer` (dans `capacitor.config.json`). **Il ne pourra plus jamais être changé après la publication.** Si tu préfères un autre nom (par exemple avec ton nom de domaine), dis-le-moi avant la première publication.

### 4. Créer ta clé de signature (importante : ne la perds JAMAIS)
- Le plus simple : à la première création de l'appli dans le Play Console, laisse **Play App Signing** activé (Google garde la clé finale). Il te faut quand même une **clé de téléversement**, que je peux préparer avec toi : on la crée une fois sur ton ordinateur (outil `keytool`), tu gardes le fichier `.jks` et le mot de passe dans un endroit sûr (gestionnaire de mots de passe + copie hors ligne), puis on les met dans les **Secrets** GitHub (Settings > Secrets and variables > Actions). Je modifierai alors le workflow pour produire un bundle **signé** (.aab).
- Sans cette étape, le workflow produit seulement l'APK de test et un bundle **non signé** (non publiable tel quel).

### 5. Héberger la politique de confidentialité
- Elle est publiée avec le site : `https://clotairenigay-cyber.github.io/casino-apps/privacy.html` (après la prochaine mise en ligne).
- **Avant de soumettre**, remplace `[adresse e-mail à compléter]` par une vraie adresse de contact dans `privacy.html` (5 endroits).

### 6. Remplir la fiche dans le Play Console
1. **Créer l'application** : nom « Beat the Casino : Blackjack » (30 caractères max), langue par défaut, « Application », gratuite.
2. **Fiche principale** : copie les textes de `listing-xx.md` (une langue à la fois, bouton « Gérer les traductions »). Ajoute l'icône 512×512 (`icons/icon-512.png`), l'image de couverture (`feature-graphic-xx.png`) et les captures (`screenshots/xx/`, 2 minimum, 8 conseillées).
3. **Contenu de l'appli** : suis `notes-classification.md` question par question (public 18+, jeu d'argent simulé, sécurité des données, publicités = non, URL de la politique de confidentialité).
4. **Test fermé** puis **Production** : téléverse le bundle `.aab` signé, ajoute les testeurs, envoie en examen. L'examen de Google dure de quelques heures à quelques jours.

### 7. Plus tard : l'App Store d'Apple (99 $/an)
- Il faut un compte **Apple Developer** (99 $ par an) et un Mac (ou un service de build cloud). Je préparerai le projet iOS quand tu auras le compte. Classification d'âge 17+ (voir `notes-classification.md`).

## Ce que je ne peux pas faire à ta place
Payer, créer les comptes, prouver ton identité, garder la clé de signature, appuyer sur « Publier ».

## Régénérer les images
- Captures : `node tools/store-shots.js fr` (puis `en`, `es`, `pt`, `de`), avec le serveur local lancé (`python3 -m http.server 8767`) et Playwright installé.
- Image de couverture : `node tools/feature-graphic.js fr en`.
- Icônes Android : prises automatiquement dans `icons/icon-512.png` par le workflow (`store/android/apply-android-assets.sh`).
