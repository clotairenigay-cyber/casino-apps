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
- Pas de violence, pas de contenu sexuel, pas de langage grossier, pas d'alcool/drogue, pas d'achats intégrés pour l'instant, pas de partage de localisation, pas de contenu généré par les utilisateurs, pas de chat.
- Garde ces phrases bien visibles dans l'appli et la fiche : « argent fictif », « la stratégie réduit les pertes, ne garantit pas de gagner », « 18 ans et plus ».
- Si tu ajoutes plus tard des **achats intégrés (Pro)** : ils doivent acheter des fonctions (cours, stats), **jamais des jetons ou des crédits de jeu** utilisables comme mise. Sinon la règle « casino social » de Google (et d'Apple) s'applique avec davantage de contraintes.

## 4. Questionnaire « Sécurité des données » (Data safety)
Réponses prévues, tant qu'il n'y a ni pub, ni compte, ni statistiques :
- **L'appli collecte-t-elle ou partage-t-elle des données utilisateur ?** Non.
- Donc : aucune catégorie de données à cocher (ni position, ni contacts, ni identifiants, ni activité, ni infos d'appareil…).
- Les données (progression, réglages) restent **sur l'appareil** : cela ne compte pas comme « collecte » pour Google.
- **Chiffrement en transit / suppression des données** : sans objet (rien n'est envoyé). Pour la suppression : désinstaller l'appli efface tout.
- **URL de la politique de confidentialité (obligatoire)** : `https://clotairenigay-cyber.github.io/casino-apps/privacy.html` (une fois mise en ligne ; vérifie que le champ « adresse e-mail à compléter » est rempli avant de soumettre).
- **À refaire si tu ajoutes** des pubs (identifiant publicitaire), des statistiques (Firebase, Google Analytics…), des comptes ou des achats : le questionnaire, la politique et la fiche doivent être mis à jour.

## 5. Autres déclarations du Play Console
- **Publicités** : « Mon appli ne contient pas de publicités ».
- **Autorisations sensibles** : aucune. L'appli demande seulement Internet (obligatoire pour Android) et les notifications (rappel quotidien, Android 13+). La permission « alarmes exactes » est retirée à la construction.
- **Accès à l'appli** : pas de connexion, tout est accessible sans identifiants.
- **Application d'actualités, santé, finance, gouvernement** : non à tout. (Attention : à la question « application financière », réponds non ; ce n'est pas un service financier.)
- **Pays** : la fiche peut être publiée partout ; si un pays interdit les jeux de casino même simulés, retire-le des pays de distribution.

## 4 bis. App Store (plus tard)
- Classification d'âge : « Jeux d'argent simulés » = **fréquent/intense** selon la question, ce qui donne **17+** (ou 18+ selon la version du questionnaire). C'est cohérent avec le public adulte.
- « App Privacy » : **Données non collectées**.
- Apple demande que l'appli apporte plus qu'un site web : elle fonctionne hors ligne, avec rappels natifs et sauvegarde locale, ce qui aide.

## 6. Mots à éviter dans la fiche
« gagne de l'argent », « casino en ligne », « paris », « jackpot réel », « retire tes gains ». Utilise : entraînement, stratégie, apprendre, argent fictif.
