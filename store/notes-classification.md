# Notes pour les questionnaires du Google Play (et plus tard l'App Store)

À jour au 20 décembre 2026. Les formulaires des stores changent souvent : lis les questions telles qu'elles apparaissent, et réponds honnêtement. Ce qui suit dit **ce que fait vraiment l'appli**.

## 1. Catégorie
- **Éducation** (recommandé : l'appli est un entraîneur) ou **Cartes**. En Éducation, évite de mettre le mot « casino » trop en avant dans le titre.
- Type : **Application** (pas « Jeu »). Si Google la reclasse en jeu, ce n'est pas grave.

## 2. Public cible et contenu
- **Public cible : adultes seulement (18 ans et plus).** Ne coche aucune tranche d'âge d'enfants. L'appli ne doit pas être dans « Conçu pour les familles ».
- L'appli ne s'adresse pas aux enfants (la politique de confidentialité le dit).

## 3. Jeu d'argent simulé (« simulated gambling »)
- L'appli **simule des jeux de casino** (blackjack, vidéo poker, poker, roulette en quiz) avec de l'**argent fictif** : aucun achat de crédits, aucun gain réel, aucun retrait, aucun lien vers un casino.
- Ce n'est **pas** une appli de jeu d'argent réel : à la question « L'appli permet-elle de parier ou de jouer avec de l'argent réel ? », réponds **non**. Pas de licence de jeu nécessaire. Dans la déclaration « Applications de jeux d'argent » du Play Console : **non, ce n'est pas une appli de jeux d'argent réel**.
- Au **questionnaire de classification du contenu (IARC)**, à la section sur les jeux d'argent : réponds **oui à « jeu d'argent simulé »** (contenu qui simule des jeux de casino, sans argent réel). Attends-toi à une classification plus élevée que « tout public » (typiquement **12+/Teen**, parfois plus haut selon le pays) ; c'est normal et cohérent avec un public 18+.
- Pas de violence, pas de contenu sexuel, pas de langage grossier, pas d'alcool/drogue, pas d'achats intégrés pour l'instant, pas de partage de localisation, pas de chat ; seul contenu des utilisateurs : le pseudo public du classement (si les comptes sont activés), filtré.
- Garde ces phrases bien visibles dans l'appli et la fiche : « argent fictif », « la stratégie réduit les pertes, ne garantit pas de gagner », « 18 ans et plus ».
- Si tu ajoutes plus tard des **achats intégrés (Pro)** : ils doivent acheter des fonctions (cours, stats), **jamais des jetons ou des crédits de jeu** utilisables comme mise. Sinon la règle « casino social » de Google (et d'Apple) s'applique avec davantage de contraintes.

## 4. Questionnaire « Sécurité des données » (Data safety)
Il y a deux cas. **Tant que `src/firebase-config.js` vaut `null`** (comptes pas activés), rien n'est envoyé :
- **L'appli collecte-t-elle ou partage-t-elle des données utilisateur ?** Non. Aucune catégorie à cocher. Les données (progression, réglages) restent **sur l'appareil** : cela ne compte pas comme « collecte » pour Google.

**Dès que les comptes joueurs sont activés** (Firebase configuré, voir `store/FIREBASE.md`), réponds ainsi :
- **L'appli collecte-t-elle des données ?** Oui. **Les partage-t-elle ?** Non (Firebase/Google est un sous-traitant : ça ne compte pas comme « partage »).
- **Toutes les données sont-elles chiffrées en transit ?** Oui (HTTPS).
- **Les utilisateurs peuvent-ils demander la suppression ?** Oui : dans l'appli (Profil → Compte → « Supprimer mon compte ») ou par e-mail. Google demande aussi un **lien web de suppression** : mets l'adresse de la politique (`…/privacy.html`), qui explique comment faire.
- **La collecte est-elle facultative ?** Oui : le compte est facultatif, l'appli marche sans.
- Catégories à cocher (toutes « collectées », « facultatives », finalité **Fonctionnalité de l'appli** et **Gestion du compte**, jamais publicité ni analyse) :
  - **Infos personnelles → Adresse e-mail** (connexion ; jamais affichée).
  - **Infos personnelles → Identifiants utilisateur** (identifiant du compte Firebase/Google, pseudo public).
  - **Infos personnelles → Nom** : seulement si tu gardes « Continuer avec Google » (Google transmet le nom du compte ; l'appli ne l'affiche pas).
  - **Activité dans l'appli → Autre contenu généré par l'utilisateur / Autres actions** : progression, scores du défi du jour, XP de la semaine.
- Ne coche pas : position, contacts, photos, infos financières, identifiant publicitaire, infos d'appareil, journaux de plantage (l'appli n'en envoie pas).
- **Contenu généré par les utilisateurs** (question de classification) : le pseudo public est visible des autres. Réponds selon la question : « les utilisateurs peuvent choisir un nom visible des autres », avec filtre des insultes et pas de chat.
- **URL de la politique de confidentialité (obligatoire)** : `https://clotairenigay-cyber.github.io/casino-apps/privacy.html` (vérifie que le champ « adresse e-mail à compléter » est rempli avant de soumettre).
- **À refaire si tu ajoutes** des pubs (identifiant publicitaire), des statistiques (Google Analytics…) ou des achats : le questionnaire, la politique et la fiche doivent être mis à jour.

## 5. Autres déclarations du Play Console
- **Publicités** : « Mon appli ne contient pas de publicités ».
- **Autorisations sensibles** : aucune. L'appli demande seulement Internet (obligatoire pour Android) et les notifications (rappel quotidien, Android 13+). La permission « alarmes exactes » est retirée à la construction.
- **Accès à l'appli** : tout est accessible sans identifiants (le compte joueur est facultatif). Si Google demande quand même un compte de test pour le classement, crée-en un et donne son e-mail et son mot de passe dans ce formulaire.
- **Application d'actualités, santé, finance, gouvernement** : non à tout. (Attention : à la question « application financière », réponds non ; ce n'est pas un service financier.)
- **Pays** : la fiche peut être publiée partout ; si un pays interdit les jeux de casino même simulés, retire-le des pays de distribution.

## 4 bis. App Store (plus tard)
- Classification d'âge : « Jeux d'argent simulés » = **fréquent/intense** selon la question, ce qui donne **17+** (ou 18+ selon la version du questionnaire). C'est cohérent avec le public adulte.
- « App Privacy » : **Données non collectées** tant que les comptes ne sont pas activés ; sinon « Coordonnées → E-mail », « Identifiants → ID utilisateur », « Contenu utilisateur → Gameplay » liés à l'utilisateur, sans pistage. Apple exige aussi la suppression du compte dans l'appli (c'est fait) et, si la connexion Google est proposée sur iPhone, « Se connecter avec Apple » à côté.
- Apple demande que l'appli apporte plus qu'un site web : elle fonctionne hors ligne, avec rappels natifs et sauvegarde locale, ce qui aide.

## 6. Mots à éviter dans la fiche
« gagne de l'argent », « casino en ligne », « paris », « jackpot réel », « retire tes gains ». Utilise : entraînement, stratégie, apprendre, argent fictif.
