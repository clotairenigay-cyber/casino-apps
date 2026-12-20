// Fabrique vendor/firebase.js : le SDK Firebase (app + auth + firestore « lite », sans temps réel ni cache : bien plus léger) en un seul module ES minifié,
// chargé par l'appli sans étape de build. À relancer seulement pour changer de version de Firebase :
//   npm install && node tools/build-firebase.mjs
import { build } from 'esbuild';
import { statSync } from 'node:fs';

const entry = `
export { initializeApp } from 'firebase/app';
export {
  initializeAuth, getAuth, connectAuthEmulator, onAuthStateChanged, signOut,
  indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification,
  reauthenticateWithCredential, reauthenticateWithPopup, EmailAuthProvider, deleteUser,
} from 'firebase/auth';
export {
  initializeFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, deleteDoc, collection, query, orderBy, limit,
  where, getDocs, getCount, runTransaction, writeBatch, serverTimestamp,
} from 'firebase/firestore/lite';
`;
const out = new URL('../vendor/firebase.js', import.meta.url).pathname;
await build({
  stdin: { contents: entry, resolveDir: new URL('..', import.meta.url).pathname, loader: 'js' },
  bundle: true, format: 'esm', minify: true, target: 'es2020', platform: 'browser', outfile: out,
  legalComments: 'none', banner: { js: '/* Firebase JS SDK (Apache-2.0), fabriqué par tools/build-firebase.mjs */' },
});
console.log('vendor/firebase.js :', Math.round(statSync(out).size / 1024), 'Ko');
