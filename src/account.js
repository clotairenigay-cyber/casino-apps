// Comptes joueurs facultatifs (Firebase) : connexion Google ou e-mail, pseudo public, suppression du compte.
// L'appli marche entièrement sans compte. Tant que src/firebase-config.js vaut null, tout est caché
// et le SDK (vendor/firebase.js) n'est jamais chargé. Il ne l'est ensuite qu'au besoin.
import { layer, unlayer, modal } from './ui/layer.js';
import { FIREBASE } from './firebase-config.js';
import { st, save } from './state.js';
import { t } from './i18n.js';
import { flush, deleteCloud, stopSync } from './sync.js';

/* ---------- Configuration ---------- */
// Mode test : localStorage.btcEmu = '1' sur localhost seulement → émulateurs Firebase locaux (projet de démo).
const EMU = { apiKey: 'demo-key', authDomain: 'demo-btc.firebaseapp.com', projectId: 'demo-btc', appId: 'demo-app' };
const emuOn = () => {
  try { return localStorage.btcEmu === '1' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname); } catch (e) { return false; }
};
export const config = () => FIREBASE || (typeof location !== 'undefined' && emuOn() ? EMU : null);
export const enabled = () => !!config();
/** Appli Android/iOS (Capacitor) : la connexion Google ne marche pas dans la WebView. */
export const isNative = () => !!(typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

/* ---------- Pseudo ---------- */
// Insultes évidentes (5 langues), après passage en minuscules et remplacement des chiffres « leet ».
const RUDE_PART = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'negro', 'negre', 'whore', 'slut', 'pussy', 'asshole', 'bastard', 'retard', 'hitler', 'nazi', 'rape', 'porn',
  'putain', 'salope', 'connard', 'connasse', 'encule', 'batard', 'merde', 'nique', 'tapette', 'pedophil', 'fdp', 'ntm', 'tgueule',
  'mierda', 'cabron', 'pendejo', 'maricon', 'gilipolla', 'caralho', 'buceta', 'foder', 'fodase', 'arrombad',
  'scheiss', 'fotze', 'wichser', 'hurensohn', 'arschloch', 'schlampe', 'missgeburt'];
const RUDE_WORD = ['con', 'pd', 'puta', 'pute', 'bite', 'cul', 'ass', 'sex', 'cock', 'dick', 'fag', 'porra', 'merda', 'viado', 'kkk', 'admin', 'moderateur', 'moderator', 'support'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
/** Erreur de pseudo ('pseudo-len', 'pseudo-chars', 'pseudo-rude') ou null s'il est accepté. */
export function pseudoError(p) {
  p = String(p || '');
  if (p.length < 3 || p.length > 16) return 'pseudo-len';
  if (!/^[A-Za-z0-9_]+$/.test(p)) return 'pseudo-chars';
  const low = p.toLowerCase(), flat = low.replace(/[0-9]/g, d => LEET[d] || '').replace(/_/g, '');
  if (RUDE_PART.some(w => flat.includes(w) || low.includes(w))) return 'pseudo-rude';
  const words = low.split(/[_0-9]+/).filter(Boolean);
  if (words.some(w => RUDE_WORD.includes(w)) || RUDE_WORD.includes(flat)) return 'pseudo-rude';
  return null;
}

/* ---------- État du compte ---------- */
// state : 'off' (pas configuré), 'out' (déconnecté), 'pseudo' (connecté, pseudo à choisir), 'in', 'err' (hors ligne).
export const A = { state: 'out', user: null, pseudo: null, doc: null };
const subs = new Set();
export const onAccount = f => { subs.add(f); return () => subs.delete(f); };
// Copie de la liste : un écran qui se redessine se désabonne et se réabonne ; sur la liste vivante, la boucle ne finirait jamais.
export const emit = () => [...subs].forEach(f => { try { f(A); } catch (e) { /* écran fermé */ } });
let F = null, ready = null, lastChange = Promise.resolve();
const fail = c => Object.assign(new Error(c), { code: c });

/** Sans réseau, une réponse peut ne jamais venir : au bout de ms, on rend une erreur claire. */
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(fail('auth/network-request-failed')), ms))]);

/** Charge le SDK Firebase (une seule fois) et attend l'état de connexion. */
export function load() {
  if (!enabled()) return Promise.reject(fail('off'));
  ready = ready || (async () => {
    const m = await import('../vendor/firebase.js');
    const app = m.initializeApp(config());
    const auth = m.initializeAuth(app, { persistence: [m.indexedDBLocalPersistence, m.browserLocalPersistence], popupRedirectResolver: m.browserPopupRedirectResolver });
    const db = m.initializeFirestore(app, {});
    if (config() === EMU) { const h = location.hostname; m.connectAuthEmulator(auth, `http://${h}:9099`, { disableWarnings: true }); m.connectFirestoreEmulator(db, h, 8080); }
    F = Object.assign({}, m, { auth, db });
    try { localStorage.removeItem('btcRedir'); await soon(m.getRedirectResult(auth), 4000); } catch (e) { /* retour de Google annulé */ }
    await soon(new Promise(res => {
      let first = true;
      m.onAuthStateChanged(auth, u => { lastChange = changed(u).finally(() => { if (first) { first = false; res(); } }); });
    }), 10000);
    return F;
  })().catch(e => { ready = null; throw e; });
  return ready;
}
export const fb = () => F;

async function changed(u) {
  A.user = u;
  if (!u) {
    Object.assign(A, { state: 'out', pseudo: null, doc: null });
    if (st.acct) { delete st.acct; save(); }
    emit(); return;
  }
  try {
    const s = await F.getDoc(F.doc(F.db, 'users', u.uid));
    A.doc = s.exists() ? s.data() : null;
    A.pseudo = A.doc ? A.doc.pseudo : null;
    A.state = A.pseudo ? 'in' : 'pseudo';
  } catch (e) {
    // Hors ligne : on garde le pseudo connu sur cet appareil, la synchro reprendra plus tard.
    A.doc = null;
    A.pseudo = st.acct && st.acct.uid === u.uid ? st.acct.pseudo : null;
    A.state = 'err';
  }
  if (A.state === 'in' && (!st.acct || st.acct.uid !== u.uid || st.acct.pseudo !== A.pseudo)) { st.acct = Object.assign({}, st.acct && st.acct.uid === u.uid ? st.acct : {}, { uid: u.uid, pseudo: A.pseudo }); save(); }
  emit();
}
/** Attend que l'état de connexion de l'utilisateur uid soit à jour. */
async function settled(uid) {
  for (let i = 0; i < 100 && !(A.user && A.user.uid === uid); i++) await new Promise(r => setTimeout(r, 50));
  await lastChange;
}

/** Réserve le pseudo (collection pseudos/{minuscules}) et crée le document du joueur, en une transaction. */
export async function claimPseudo(p) {
  const e = pseudoError(p); if (e) throw fail(e);
  await load();
  const u = A.user; if (!u) throw fail('out');
  const low = p.toLowerCase();
  await F.runTransaction(F.db, async tx => {
    const ref = F.doc(F.db, 'pseudos', low), s = await tx.get(ref);
    if (s.exists() && s.data().uid !== u.uid) throw fail('pseudo-taken');
    if (!s.exists()) tx.set(ref, { uid: u.uid, pseudo: p });
    tx.set(F.doc(F.db, 'users', u.uid), { pseudo: p, state: '', updatedAt: F.serverTimestamp() });
  });
  A.pseudo = p; A.doc = { pseudo: p, state: '' }; A.state = 'in';
  st.acct = { uid: u.uid, pseudo: p }; save();
  emit();
}

export async function signUp(email, pass, pseudo) {
  const e = pseudoError(pseudo); if (e) throw fail(e);
  await load();
  try { if ((await F.getDoc(F.doc(F.db, 'pseudos', pseudo.toLowerCase()))).exists()) throw fail('pseudo-taken'); } catch (x) { if (x.code === 'pseudo-taken') throw x; }
  const c = await F.createUserWithEmailAndPassword(F.auth, email.trim(), pass);
  F.sendEmailVerification(c.user).catch(() => {});
  await settled(c.user.uid);
  if (A.state === 'pseudo') await claimPseudo(pseudo);
}
export async function signIn(email, pass) {
  await load();
  const c = await F.signInWithEmailAndPassword(F.auth, email.trim(), pass);
  await settled(c.user.uid);
}
export async function google() {
  await load();
  const p = new F.GoogleAuthProvider();
  try {
    const c = await F.signInWithPopup(F.auth, p);
    await settled(c.user.uid);
  } catch (e) {
    if (!['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'].includes(e.code)) throw e;
    localStorage.btcRedir = '1';
    await F.signInWithRedirect(F.auth, p);
  }
}
export async function resetPass(email) { await load(); await F.sendPasswordResetEmail(F.auth, email.trim()); }
export async function resendVerify() { await load(); await F.sendEmailVerification(A.user); }
export const usesPassword = () => !!(A.user && A.user.providerData.some(p => p.providerId === 'password'));
export async function signOut() {
  await load();
  await flush().catch(() => {});
  stopSync();
  await F.signOut(F.auth);
}
/** Supprime tout : données du nuage, pseudo, puis l'utilisateur. La progression locale reste sur l'appareil. */
export async function deleteAccount(pass) {
  await load();
  const u = A.user; if (!u) throw fail('out');
  if (usesPassword()) await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, pass || ''));
  else if (!isNative()) await F.reauthenticateWithPopup(u, new F.GoogleAuthProvider());
  stopSync();
  await deleteCloud(u.uid, A.pseudo);
  await F.deleteUser(u);
  delete st.acct; save();
}

/* ---------- Messages ---------- */
export function errText(e) {
  const c = (e && e.code) || '';
  const M = {
    'pseudo-len': t('Le pseudo doit faire de 3 à 16 caractères.'),
    'pseudo-chars': t('Seulement des lettres, des chiffres et _ (sans espace ni accent).'),
    'pseudo-rude': t('Ce pseudo n’est pas accepté. Choisis-en un autre.'),
    'pseudo-taken': t('Ce pseudo est déjà pris. Choisis-en un autre.'),
    'auth/email-already-in-use': t('Cet e-mail a déjà un compte : connecte-toi.'),
    'auth/invalid-email': t('Adresse e-mail invalide.'),
    'auth/missing-email': t('Adresse e-mail invalide.'),
    'auth/weak-password': t('Mot de passe trop court : 6 caractères minimum.'),
    'auth/missing-password': t('Mot de passe trop court : 6 caractères minimum.'),
    'auth/invalid-credential': t('E-mail ou mot de passe incorrect.'),
    'auth/invalid-login-credentials': t('E-mail ou mot de passe incorrect.'),
    'auth/wrong-password': t('E-mail ou mot de passe incorrect.'),
    'auth/user-not-found': t('E-mail ou mot de passe incorrect.'),
    'auth/too-many-requests': t('Trop d’essais. Réessaie dans quelques minutes.'),
    'auth/requires-recent-login': t('Pour ta sécurité, reconnecte-toi puis recommence.'),
    'auth/user-mismatch': t('Ce n’est pas le compte connecté.'),
    'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/user-cancelled': '',
  };
  if (c in M) return M[c];
  if (c === 'off' || c === 'auth/network-request-failed' || c === 'unavailable' || c === 'deadline-exceeded' || (e && /fetch|network|import/i.test(e.message || ''))) return t('Pas de connexion internet. Réessaie plus tard.');
  return t('Une erreur est survenue. Réessaie.');
}

/* ---------- Interface ---------- */
const P = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  cloud: '<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.3 9.1 4.5 4.5 0 0 0 7 18z"/><path d="M12 11v5m-2.5-2.5L12 11l2.5 2.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4m8-4h3a3 3 0 0 1-3 4M12 13v4m-4 3h8"/>',
};
export const aic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const GLOGO = '<svg class="gg" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[c]);

/** Lien vers le classement (vide si les comptes ne sont pas configurés). */
export const rankLink = (cls = 'ghost wide') => (enabled() ? `<a class="${cls} acc-link" href="#go-rank">${aic('trophy')} ${t('Voir le classement')}</a>` : '');

/** Petite invitation refermable à créer un compte (une seule fois : elle ne revient plus une fois fermée). */
export function inviteHTML() {
  if (!enabled() || st.acct || st.accInvite) return '';
  return `<div class="acc-inv" id="accInv">${aic('cloud')}<p>${t('Crée un compte pour sauvegarder ta progression et entrer au classement.')}</p>
    <button class="acc-go" data-acc="open">${t('Créer un compte')}</button><button class="acc-x" data-acc="noinv" aria-label="${t('Fermer')}">${aic('x')}</button></div>`;
}

/** Section « Compte » du profil (vide si les comptes ne sont pas configurés). */
export function accountBox() {
  if (!enabled()) return '';
  const s = A.user ? A.state : st.acct ? 'in' : 'out', pseudo = A.pseudo || (st.acct && st.acct.pseudo);
  let body;
  if (s === 'out') {
    body = `<p class="small">${t('Facultatif : sauvegarde ta progression dans le nuage pour la retrouver sur un autre appareil, et entre au classement.')}</p>
      <button class="deal acc-main" data-acc="open">${t('Créer un compte ou se connecter')}</button>
      <p class="small">${t('Sans compte, tout reste sur cet appareil.')}</p>`;
  } else if (s === 'pseudo') {
    body = `<p class="small">${t('Il reste à choisir ton pseudo public pour terminer.')}</p>
      <button class="deal acc-main" data-acc="pseudo">${t('Choisir mon pseudo')}</button>
      <button class="reset" data-acc="out">${t('Se déconnecter')}</button>`;
  } else {
    const at = st.acct && st.acct.at;
    body = `<div class="acc-who"><span class="acc-av" aria-hidden="true">${esc((pseudo || '?')[0].toUpperCase())}</span><div><b>${esc(pseudo || '…')}</b>
      <span class="small">${s === 'err' ? t('Hors ligne : la sauvegarde reprendra au retour d’internet.') : at ? t('Progression sauvegardée dans le nuage.') : t('Connecté.')}</span></div></div>
      ${A.user && usesPassword() && !A.user.emailVerified ? `<p class="small acc-warn">${t('E-mail pas encore vérifié : regarde ta boîte de réception.')} <button class="reset" data-acc="verify">${t('Renvoyer l’e-mail')}</button></p>` : ''}
      <div class="acc-row"><button class="ghost" data-acc="out">${t('Se déconnecter')}</button></div>
      <button class="reset" data-acc="del">${t('Supprimer mon compte')}</button>`;
  }
  return `<section class="box acc" id="accBox"><h2>${aic('user')} ${t('Compte')}</h2>${body}${rankLink()}</section>`;
}

/** Branche les boutons de compte dans root (profil, classement…). Renvoie la fonction de nettoyage. */
export function bindAccount(root, rerender) {
  if (!enabled()) return () => {};
  if (root.__accOff) root.__accOff(); // écran redessiné : un seul branchement à la fois
  const click = async e => {
    const b = e.target.closest('[data-acc]'); if (!b || !root.contains(b)) return;
    const a = b.dataset.acc;
    if (a === 'open') openAuth('start');
    else if (a === 'pseudo') openAuth('pseudo');
    else if (a === 'del') openAuth('del');
    else if (a === 'noinv') { st.accInvite = 1; save(); const el = root.querySelector('#accInv'); if (el) el.remove(); }
    else if (a === 'out') { b.disabled = true; try { await signOut(); } catch (x) { b.disabled = false; } }
    else if (a === 'verify') { b.disabled = true; try { await resendVerify(); b.textContent = t('E-mail envoyé.'); } catch (x) { b.disabled = false; } }
  };
  root.addEventListener('click', click);
  const off = onAccount(() => rerender());
  if (st.acct && !A.user) load().catch(() => {});
  const mine = () => { root.removeEventListener('click', click); off(); if (root.__accOff === mine) root.__accOff = null; };
  root.__accOff = mine;
  return mine;
}

/* ---------- Fenêtre de connexion ---------- */
let sheet = null, free = null;
export function closeAuth(keep) { if (sheet) { if (keep !== true) unlayer(); sheet.remove(); sheet = null; free(); document.removeEventListener('keydown', onEsc); window.removeEventListener('hashchange', gone); } }
const gone = () => closeAuth(true); // Retour ou changement de page
const onEsc = e => { if (e.key === 'Escape') closeAuth(); };

/** Ouvre la fenêtre de compte : 'start', 'signup', 'signin', 'reset', 'pseudo', 'del'. */
export function openAuth(mode = 'start') {
  if (!enabled()) return;
  closeAuth(true);
  load().catch(() => {});
  sheet = document.createElement('div');
  sheet.className = 'acc-ov';
  sheet.innerHTML = '<div class="acc-sheet" role="dialog" aria-modal="true" aria-labelledby="accT"></div>';
  document.body.appendChild(sheet); free = modal(sheet);
  document.addEventListener('keydown', onEsc);
  layer(gone); window.addEventListener('hashchange', gone); // changer de page ferme la fenêtre
  sheet.addEventListener('click', e => { if (e.target === sheet) closeAuth(); });
  let msg = '', ok = '';
  const box = sheet.firstChild;
  const field = (id, label, type, ac, extra = '') => `<label class="acc-f"><span>${label}</span><input id="${id}" type="${type}" autocomplete="${ac}" ${extra}></label>`;
  const pseudoField = () => field('aPs', t('Pseudo public'), 'text', 'nickname', 'minlength="3" maxlength="16" autocapitalize="off" spellcheck="false" pattern="[A-Za-z0-9_]{3,16}"') + `<p class="small">${t('3 à 16 caractères : lettres, chiffres et _. C’est le seul nom visible au classement.')}</p>`;
  const render = () => {
    const head = (title, back) => `<div class="acc-hd">${back ? `<button class="acc-x" data-m="${back}" aria-label="${t('Retour')}"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>` : ''}<h2 id="accT">${title}</h2><button class="acc-x" data-m="close" aria-label="${t('Fermer')}">${aic('x')}</button></div>`;
    const foot = `<p class="acc-msg" role="alert">${esc(msg)}</p>${ok ? `<p class="acc-ok" role="status">${esc(ok)}</p>` : ''}`;
    let h = '';
    if (mode === 'start') {
      h = head(t('Compte joueur')) + `<p class="small">${t('Facultatif : sauvegarde ta progression dans le nuage pour la retrouver sur un autre appareil, et entre au classement.')}</p>
        ${isNative() ? '' : `<button class="acc-g" data-do="google">${GLOGO}${t('Continuer avec Google')}</button><div class="acc-or"><span>${t('ou')}</span></div>`}
        <button class="deal" data-m="signup">${aic('mail')} ${t('Créer un compte avec un e-mail')}</button>
        <button class="ghost wide" data-m="signin">${t('J’ai déjà un compte')}</button>
        <p class="small">${t('Ton e-mail reste privé : seul ton pseudo est visible des autres joueurs.')} <a href="privacy.html" target="_blank" rel="noopener">${t('Politique de confidentialité')}</a></p>`;
    } else if (mode === 'signup') {
      h = head(t('Créer un compte'), 'start') + `<form data-do="signup" novalidate>${pseudoField()}${field('aEm', t('E-mail'), 'email', 'email', 'inputmode="email" autocapitalize="off"')}${field('aPw', t('Mot de passe (6 caractères minimum)'), 'password', 'new-password', 'minlength="6"')}
        <button class="deal" type="submit">${t('Créer mon compte')}</button></form>`;
    } else if (mode === 'signin') {
      h = head(t('Se connecter'), 'start') + `<form data-do="signin" novalidate>${field('aEm', t('E-mail'), 'email', 'email', 'inputmode="email" autocapitalize="off"')}${field('aPw', t('Mot de passe'), 'password', 'current-password')}
        <button class="deal" type="submit">${t('Se connecter')}</button></form><button class="reset" data-m="reset">${t('Mot de passe oublié ?')}</button>`;
    } else if (mode === 'reset') {
      h = head(t('Mot de passe oublié'), 'signin') + `<form data-do="reset" novalidate><p class="small">${t('Tu vas recevoir un lien pour choisir un nouveau mot de passe.')}</p>${field('aEm', t('E-mail'), 'email', 'email', 'inputmode="email" autocapitalize="off"')}
        <button class="deal" type="submit">${t('Envoyer le lien')}</button></form>`;
    } else if (mode === 'pseudo') {
      h = head(t('Choisis ton pseudo')) + `<form data-do="pseudo" novalidate>${pseudoField()}<button class="deal" type="submit">${t('Valider')}</button></form>`;
    } else if (mode === 'del') {
      h = head(t('Supprimer mon compte')) + `<form data-do="del" novalidate><p>${t('Ton compte, ton pseudo, ta sauvegarde dans le nuage et tes scores au classement seront effacés pour de bon.')}</p>
        <p class="small">${t('La progression enregistrée sur cet appareil reste là.')}</p>
        ${usesPassword() ? field('aPw', t('Mot de passe, pour confirmer'), 'password', 'current-password') : isNative() ? '' : `<p class="small">${t('Google va te demander de confirmer que c’est bien toi.')}</p>`}
        <button class="deal acc-danger" type="submit">${t('Supprimer définitivement')}</button><button class="ghost wide" type="button" data-m="close">${t('Annuler')}</button></form>`;
    } else if (mode === 'done') {
      h = head(t('Compte joueur')) + `<p class="acc-big">${aic('cloud')}</p><p class="center">${esc(ok)}</p><button class="deal" data-m="close">${t('Continuer')}</button>`;
      ok = '';
    }
    box.innerHTML = h + (mode === 'done' ? '' : foot);
    const first = box.querySelector('input, .acc-g, .deal');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
  };
  const val = id => { const el = box.querySelector('#' + id); return el ? el.value : ''; };
  const busy = on => box.querySelectorAll('button, input').forEach(el => { el.disabled = on; });
  const run = async (what, fn) => {
    msg = ''; ok = ''; const m = box.querySelector('.acc-msg'); if (m) m.textContent = '';
    busy(true);
    try { await fn(); }
    catch (e) {
      busy(false); msg = errText(e);
      if (e.code === 'pseudo-taken' && what === 'signup' && A.state === 'pseudo') { mode = 'pseudo'; render(); }
      const el = box.querySelector('.acc-msg'); if (el) el.textContent = msg;
      return;
    }
  };
  const doIt = async what => {
    if (what === 'google') return run(what, async () => { await google(); if (!sheet) return; if (A.state === 'pseudo') { mode = 'pseudo'; render(); } else if (A.state === 'in') { ok = t('Connecté. Ta progression est sauvegardée dans le nuage.'); mode = 'done'; render(); } });
    if (what === 'signup') return run(what, async () => {
      const p = val('aPs').trim(), pe = pseudoError(p); if (pe) throw fail(pe);
      if (val('aPw').length < 6) throw fail('auth/weak-password');
      await signUp(val('aEm'), val('aPw'), p);
      ok = t('Compte créé. Un e-mail de vérification t’a été envoyé.'); mode = 'done'; render();
    });
    if (what === 'signin') return run(what, async () => {
      await signIn(val('aEm'), val('aPw'));
      if (A.state === 'pseudo') { mode = 'pseudo'; render(); return; }
      ok = t('Connecté. Ta progression est sauvegardée dans le nuage.'); mode = 'done'; render();
    });
    if (what === 'reset') return run(what, async () => {
      if (!/.+@.+\..+/.test(val('aEm'))) throw fail('auth/invalid-email');
      try { await resetPass(val('aEm')); } catch (e) { if (e.code !== 'auth/user-not-found') throw e; }
      busy(false); ok = t('Si un compte existe avec cet e-mail, un lien vient d’y être envoyé.'); render();
    });
    if (what === 'pseudo') return run(what, async () => { await claimPseudo(val('aPs').trim()); ok = t('Bienvenue, {p} !', { p: A.pseudo }); mode = 'done'; render(); });
    if (what === 'del') return run(what, async () => {
      await deleteAccount(val('aPw'));
      ok = t('Ton compte a été supprimé.'); mode = 'done'; render();
    });
  };
  box.addEventListener('click', e => {
    const m = e.target.closest('[data-m]');
    if (m) { if (m.dataset.m === 'close') closeAuth(); else { mode = m.dataset.m; msg = ''; ok = ''; render(); } return; }
    const d = e.target.closest('button[data-do]'); if (d) doIt(d.dataset.do);
  });
  box.addEventListener('submit', e => { e.preventDefault(); doIt(e.target.dataset.do); });
  render();
}
