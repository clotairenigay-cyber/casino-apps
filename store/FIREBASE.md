# Activer les comptes joueurs (Firebase) : le guide pas à pas

Les comptes servent à deux choses : **sauvegarder la progression dans le nuage** (la retrouver sur un autre téléphone) et **le classement** entre joueurs. Ils sont **facultatifs** : sans compte, l'appli marche comme avant, hors ligne.

Tant que tu n'as pas fait ce guide, l'appli ne montre rien à ce sujet. Compte **20 minutes**. Tout se fait dans un navigateur ; sur téléphone, ça marche aussi (mets Chrome en mode « Version pour ordinateur » si un menu est caché).

C'est **gratuit** : la formule Spark (gratuite) de Firebase suffit largement au début (50 000 lectures et 20 000 écritures par jour). Ne mets pas de carte bancaire.

---

## Étape 1 : créer le projet
1. Va sur **console.firebase.google.com** et connecte-toi avec ton compte Google.
2. Appuie sur **« Créer un projet »** (ou « Ajouter un projet »).
3. Nom : `beat-the-casino` (ou ce que tu veux). Accepte les conditions → **Continuer**.
4. Écran **Google Analytics** : **désactive-le** (interrupteur sur « off »). On n'en veut pas : ça changerait la politique de confidentialité.
5. **Créer le projet**, attends, puis **Continuer**.

## Étape 2 : ajouter une appli Web et copier la configuration
1. Sur la page d'accueil du projet, appuie sur l'icône **`</>`** (« Web »).
2. Surnom de l'appli : `Beat the Casino web`. **Ne coche pas** « Firebase Hosting » (le site reste sur GitHub Pages).
3. **Enregistrer l'appli**. Firebase affiche un bout de code avec un objet qui ressemble à ça :
   ```js
   const firebaseConfig = {
     apiKey: "AIza…",
     authDomain: "beat-the-casino.firebaseapp.com",
     projectId: "beat-the-casino",
     storageBucket: "beat-the-casino.firebasestorage.app",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123"
   };
   ```
4. **Copie ces 6 lignes** (de `apiKey` à `appId`) et envoie-les-moi (à Claude) dans la conversation, ou colle-les toi-même dans `src/firebase-config.js` à la place de `null` (le fichier montre un exemple).
   - **Ces valeurs ne sont PAS secrètes.** Elles disent seulement « quel projet » ; elles finissent de toute façon dans le code du site, visibles par tous. La sécurité vient des **règles** (étape 5) et des **domaines autorisés** (étape 3). Tu peux les envoyer sans crainte.
   - Tu retrouves cet objet plus tard dans : roue dentée ⚙ → **Paramètres du projet** → onglet **Général** → en bas, « Vos applications » → « Configuration du SDK » → **Config**.
5. **Continuer vers la console**.

## Étape 3 : activer la connexion (Authentication)
1. Menu de gauche (☰ sur téléphone) → **Créer** (« Build ») → **Authentication** → **Commencer**.
2. Onglet **Sign-in method** (« Mode de connexion ») :
   - **E-mail/Mot de passe** → active le **premier** interrupteur (« E-mail/Mot de passe »). Laisse « Lien par e-mail » désactivé. **Enregistrer**.
   - **Ajouter un fournisseur** → **Google** → **Activer**. Choisis ton e-mail dans « Adresse e-mail d'assistance du projet ». **Enregistrer**.
3. Onglet **Settings** (« Paramètres ») → **Domaines autorisés** → **Ajouter un domaine** → tape exactement :
   ```
   clotairenigay-cyber.github.io
   ```
   → **Ajouter**. (`localhost` et `…firebaseapp.com` sont déjà dans la liste : laisse-les.)
4. Facultatif mais conseillé : onglet **Templates** (« Modèles ») → « Validation de l'adresse e-mail » et « Réinitialisation du mot de passe » : choisis la langue (français) et mets « Beat the Casino » comme nom d'expéditeur.

## Étape 4 : créer la base de données (Firestore)
1. Menu de gauche → **Créer** → **Firestore Database** → **Créer une base de données**.
2. Édition : **Standard** si on te demande.
3. Emplacement : **`northamerica-northeast1` (Montréal)**. Attention, **on ne peut plus le changer après**.
4. Mode : **Démarrer en mode production** → **Créer**.

## Étape 5 : coller les règles de sécurité
1. Dans Firestore Database, onglet **Règles** (« Rules »).
2. **Efface tout** ce qu'il y a dans l'éditeur.
3. Ouvre le fichier **`firestore.rules`** du dépôt (sur GitHub : le dépôt `casino-apps` → `firestore.rules` → bouton « Copy raw file »), **copie tout** et **colle-le** dans l'éditeur.
4. **Publier**. Si un message rouge apparaît, c'est qu'il manque un morceau : recommence le copier-coller en entier.

Ces règles garantissent que : chacun ne lit et n'écrit que **sa** sauvegarde ; un score du défi ne s'écrit **qu'une fois par jour** et seulement entre 0 et 20 ; personne ne peut écrire au nom d'un autre ; les pseudos sont uniques ; le classement est lisible par tous.

## Étape 6 : me prévenir
Envoie-moi l'objet de configuration (étape 2) si ce n'est pas déjà fait. Je le mets dans `src/firebase-config.js`, je relance les tests et je mets en ligne. À partir de là :
- le profil affiche une section **Compte** et une petite invitation à créer un compte ;
- la page **Classement** apparaît (défi du jour et semaine).

## Bon à savoir
- **Appli Android** : dans l'appli installée, la connexion **Google** ne marche pas encore (limite de la WebView) : le bouton est caché et l'**e-mail** fonctionne. Pour avoir Google dans l'appli, il faudra plus tard un module natif (par ex. `@capacitor-firebase/authentication`) et l'empreinte SHA-1 de la clé de signature dans Firebase.
- **iPhone (plus tard)** : si on propose Google sur iOS, Apple exige aussi « Se connecter avec Apple ».
- **Supprimer un joueur à la main** : Authentication → Utilisateurs → ⋮ → Supprimer, puis dans Firestore, supprime `users/<son uid>` et `pseudos/<son pseudo en minuscules>`. Normalement le joueur le fait lui-même dans l'appli (Profil → Compte → « Supprimer mon compte »).
- **Pseudo insultant passé entre les mailles** : supprime son document `pseudos/<pseudo>` et ses scores dans `daily/<date>/scores/<uid>` et `weekly/<lundi>/xp/<uid>`.
- **Factures** : rien à payer tant que tu restes sur la formule Spark. Si l'appli décolle, Firebase te préviendra avant d'atteindre les limites.
- Pour moi (technique) : tests sur les émulateurs avec `npx firebase-tools@14 emulators:start --only auth,firestore --project demo-btc` (la version 15+ demande Java 25) et, dans la page servie sur localhost, `localStorage.btcEmu = '1'`.
