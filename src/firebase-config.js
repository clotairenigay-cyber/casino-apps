// Configuration Firebase des comptes joueurs (classement et sauvegarde dans le nuage).
//
// Tant que FIREBASE vaut null, l'appli marche sans compte : rien n'est affiché à ce sujet
// et aucun appel réseau n'est fait.
//
// Pour activer les comptes (voir store/FIREBASE.md) : dans la console Firebase,
// Paramètres du projet > Vos applications > appli Web > « Configuration du SDK » > Config,
// copie l'objet et colle-le à la place de null, par exemple :
//
// export const FIREBASE = {
//   apiKey: 'AIza…',
//   authDomain: 'beat-the-casino.firebaseapp.com',
//   projectId: 'beat-the-casino',
//   storageBucket: 'beat-the-casino.firebasestorage.app',
//   messagingSenderId: '123456789',
//   appId: '1:123456789:web:abc123',
// };
//
// Ces valeurs ne sont pas secrètes : elles identifient le projet, la sécurité vient des règles
// (firestore.rules) et des domaines autorisés.
export const FIREBASE = {
  apiKey: 'AIzaSyA1daADe5yoqwXVH_kkppHLjh5M4J4pxU0',
  authDomain: 'beat-the-casino.firebaseapp.com',
  projectId: 'beat-the-casino',
  storageBucket: 'beat-the-casino.firebasestorage.app',
  messagingSenderId: '410646494956',
  appId: '1:410646494956:web:af9a5e8cbd2e375855efc9',
};
