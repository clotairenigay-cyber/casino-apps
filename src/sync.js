// Sauvegarde de la progression dans le nuage (comptes facultatifs) et écritures du classement.
// Le stockage local reste la source principale : on envoie au plus toutes les 10 s après une sauvegarde,
// et quand l'appli passe en arrière-plan. À la connexion, la sauvegarde du nuage est fusionnée avec l'appareil.
import { st, save, onSave } from './state.js';
import { A, onAccount, load, enabled } from './account.js';
import { weekOf } from './go/weekly.js';
import { dayOf, addDays } from './go/rev.js';

/** Clés propres à l'appareil (réglages, écran ouvert…) : jamais envoyées, jamais écrasées par le nuage. */
export const LOCAL = new Set(['theme', 'textSize', 'sound', 'haptic', 'remind', 'remindHour', 'lang', 'ageOk', 'acct', 'accInvite',
  'view', 'tab', 'mode', 'lastSec', 'coach', 'tips', 's21tab', 'coursCur', 'lastHl']);
/** Nombres où l'on garde la valeur la plus récente (soldes fictifs, réglages, séries en cours) plutôt que le maximum. */
const RECENT = new Set(['bank', 'vpBank', 's21Bank', 'uthBank', 'tcpBank', 'decks', 'bots', 'speed', 'quiz', 'deckSpeed', 'deckAside', 'deckPer', 'streak', 'cQ']);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = v => typeof v === 'number' && isFinite(v);

/** Copie de l'état sans les clés propres à l'appareil. */
export function cloudState(S) {
  const o = {};
  for (const k in S) if (!LOCAL.has(k) && S[k] !== undefined && typeof S[k] !== 'function') o[k] = S[k];
  return JSON.parse(JSON.stringify(o));
}

/** Fusion générique : nombres → max, objets → clé par clé, listes de valeurs → union, le reste → le plus récent. */
function deep(a, b, bNew) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (isNum(a) && isNum(b)) return Math.max(a, b);
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length === b.length && a.every(isNum) && b.every(isNum)) return a.map((x, i) => Math.max(x, b[i]));
    if (a.every(x => typeof x !== 'object') && b.every(x => typeof x !== 'object')) return [...new Set([...a, ...b])];
    return bNew ? b : a;
  }
  if (isObj(a) && isObj(b)) { const o = Object.assign({}, a); for (const k in b) o[k] = deep(a[k], b[k], bNew); return o; }
  return bNew ? b : a;
}
const perKey = (a, b, f) => { const o = Object.assign({}, a || {}); for (const k in b || {}) o[k] = k in o ? f(o[k], b[k]) : b[k]; return o; };
const minPos = (x, y) => (x > 0 && y > 0 ? Math.min(x, y) : x > 0 ? x : y);

/**
 * Fusionne la progression de l'appareil (local) et celle du nuage (cloud). Fonction pure.
 * Max des XP et compteurs, union des badges, diplômes et défis du jour, le plus récent (savedAt) pour le reste.
 */
export function mergeState(local, cloud) {
  local = local || {}; cloud = cloud || {};
  const bNew = (cloud.savedAt || 0) > (local.savedAt || 0);
  const out = {};
  const keys = new Set([...Object.keys(local), ...Object.keys(cloud)]);
  for (const k of keys) {
    if (LOCAL.has(k)) { if (k in local) out[k] = local[k]; continue; }
    const a = local[k], b = cloud[k];
    if (a === undefined || b === undefined) { out[k] = a === undefined ? b : a; continue; }
    switch (k) {
      case 'badges': out[k] = perKey(a, b, (x, y) => (String(x) < String(y) ? x : y)); break; // date d'obtention la plus ancienne
      case 'dailyLog': out[k] = perKey(a, b, (x, y) => (y.score > x.score || (y.score === x.score && y.time < x.time) ? y : x)); break;
      case 'dailyRun': out[k] = a.d !== b.d ? (a.d > b.d ? a : b) : b.i > a.i ? b : a; break; // défi en cours : le plus avancé
      case 'bjSet': case 'sets': case 'warmRun': out[k] = bNew ? b : a; break; // série ou échauffement en cours : un bloc, jamais mélangé
      case 'deckBest': out[k] = perKey(a, b, minPos); break;
      case 'exams': out[k] = perKey(a, b, (x, y) => {
        const best = (y.best || 0) > (x.best || 0) ? y : x, o = Object.assign(deep(x, y, bNew), { best: best.best, ok: best.ok, q: best.q });
        const p = [x.passedAt, y.passedAt].filter(Boolean); o.passedAt = p.length ? Math.min(...p) : (x.passedAt ?? y.passedAt ?? null);
        for (const z of ['ok', 'q']) if (o[z] === undefined) delete o[z];
        return o;
      }); break;
      case 'rev': out[k] = perKey(a, b, (x, y) => { const n = z => (z.m || 0) + (z.k || 0); return n(y) > n(x) || (n(y) === n(x) && bNew) ? y : x; }); break;
      case 'week': case 'xpWk': {
        const id = k === 'week' ? 'id' : 'w';
        if (a[id] !== b[id]) { out[k] = a[id] > b[id] ? a : b; break; }
        const o = Object.assign({}, bNew ? b : a);
        if (k === 'xpWk') o.base = Math.min(a.base || 0, b.base || 0);
        else { o.base = perKey(a.base, b.base, Math.min); o.seen = Object.assign({}, a.seen, b.seen); o.claimed = Object.assign({}, a.claimed, b.claimed); }
        out[k] = o; break;
      }
      case 'lastDay': case 'dayStreak': {
        const la = local.lastDay || '', lb = cloud.lastDay || '';
        out.lastDay = la > lb ? la : lb;
        out.dayStreak = la === lb ? Math.max(local.dayStreak || 0, cloud.dayStreak || 0) : la > lb ? local.dayStreak : cloud.dayStreak;
        break;
      }
      case 'savedAt': out[k] = Math.max(a || 0, b || 0); break;
      default: out[k] = RECENT.has(k) || /Streak$/.test(k) || k === 'bankSim' ? (bNew ? b : a) : deep(a, b, bNew);
    }
  }
  return out;
}

/** Clé de tri du défi du jour : score d'abord, puis le temps le plus court (un seul champ, pas d'index composé). */
export const MAX_MS = 9999999;
export const dailyKey = (score, timeMs) => score * 1e7 + (MAX_MS - timeMs);
/** XP gagné depuis le lundi de la semaine w. */
export const weekXp = (S, w) => (S.xpWk && S.xpWk.w === w ? Math.max(0, (S.xp || 0) - (S.xpWk.base || 0)) : 0);
/** Ouvre le compteur de la semaine (XP au début de la semaine). */
export function touchWeek(S, w) { if (!S.xpWk || S.xpWk.w !== w) { S.xpWk = { w, base: S.xp || 0 }; return true; } return false; }
export const WEEK_MAX = 100000;

/* ---------- Synchro (navigateur) ---------- */
let started = false, tm = 0, dirty = false, busy = null, quiet = false, pulled = null, stopped = false;
const quietSave = () => { quiet = true; try { save(); } finally { quiet = false; } };
let due = 0;
/** Programme un envoi dans ms (sans repousser un envoi déjà prévu plus tôt : au plus un envoi toutes les 10 s). */
const soon = ms => {
  const at = Date.now() + ms;
  if (tm && due <= at) return;
  clearTimeout(tm); due = at;
  tm = setTimeout(() => { tm = 0; flush().catch(() => {}); }, ms);
};

export function boot() {
  if (!enabled() || started) return;
  started = true;
  if (touchWeek(st, weekOf().id)) quietSave();
  onSave(() => {
    if (quiet) return;
    touchWeek(st, weekOf().id);
    if (stopped || A.state !== 'in') return;
    dirty = true;
    const d = dayOf(), r = st.dailyLog && st.dailyLog[d];
    soon(r && st.acct && st.acct.posted !== d ? 1500 : 10000); // le score du défi part tout de suite
  });
  onAccount(a => { if (a.state === 'in') { stopped = false; pull().catch(() => {}); } else if (a.state === 'out') pulled = null; });
  let redir = false; try { redir = !!localStorage.btcRedir; } catch (e) { /* ignoré */ }
  if (st.acct || redir) load().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush().catch(() => {}); });
  addEventListener('pagehide', () => flush().catch(() => {}));
  addEventListener('online', () => { if (dirty || A.state === 'err') { if (A.state === 'err' && A.user) load().catch(() => {}); flush().catch(() => {}); } });
}
export function stopSync() { stopped = true; clearTimeout(tm); tm = 0; dirty = false; }

/** À la connexion : fusionne la sauvegarde du nuage avec celle de l'appareil, puis renvoie le résultat. */
async function pull() {
  const u = A.user; if (!u || pulled === u.uid) return;
  pulled = u.uid;
  let cloud = null;
  try { cloud = A.doc && A.doc.state ? JSON.parse(A.doc.state) : null; } catch (e) { cloud = null; }
  if (cloud && Object.keys(cloud).length) {
    const m = mergeState(cloudState(st), cloud);
    Object.assign(st, m);
    window.dispatchEvent(new CustomEvent('btcsync'));
  }
  dirty = true;
  await flush();
}

/** Envoie maintenant la progression (si elle a changé), le score du défi du jour et l'XP de la semaine. */
export function flush() {
  if (busy) return busy.then(() => (dirty ? flush() : undefined));
  clearTimeout(tm); tm = 0;
  if (!dirty || stopped || A.state !== 'in' || !A.user) return Promise.resolve();
  dirty = false;
  busy = (async () => {
    const F = await load(), uid = A.user.uid, pseudo = A.pseudo;
    try {
      await F.setDoc(F.doc(F.db, 'users', uid), { pseudo, state: JSON.stringify(cloudState(st)), updatedAt: F.serverTimestamp() });
      const w = weekOf().id, xp = Math.min(WEEK_MAX, weekXp(st, w));
      if (xp > 0 && st.acct && st.acct.wxp !== w + ':' + xp) {
        await F.setDoc(F.doc(F.db, 'weekly', w, 'xp', uid), { pseudo, xp, at: F.serverTimestamp() });
        st.acct.wxp = w + ':' + xp;
      }
      await postDaily(F, uid, pseudo);
      if (st.acct) st.acct.at = Date.now();
      quietSave();
    } catch (e) { dirty = true; throw e; }
  })().finally(() => { busy = null; });
  return busy;
}

/** Score de la tentative officielle du défi du jour : écrit une seule fois (les règles refusent une 2e écriture). */
async function postDaily(F, uid, pseudo) {
  const d = dayOf(), r = st.dailyLog && st.dailyLog[d];
  if (!r || !st.acct || st.acct.posted === d) return;
  const timeMs = Math.min(MAX_MS, Math.round(r.time || 0));
  if (timeMs > 10000 && r.score >= 0 && r.score <= 20) {
    try {
      await F.setDoc(F.doc(F.db, 'daily', d, 'scores', uid), { pseudo, score: r.score, timeMs, k: dailyKey(r.score, timeMs), at: F.serverTimestamp() });
    } catch (e) { if (e.code !== 'permission-denied') throw e; /* déjà enregistré */ }
  }
  st.acct.posted = d;
}

/** Efface les données du joueur dans le nuage : sauvegarde, pseudo, scores des défis et XP des semaines. */
export async function deleteCloud(uid, pseudo) {
  const F = await load(), b = F.writeBatch(F.db), today = dayOf();
  b.delete(F.doc(F.db, 'users', uid));
  if (pseudo) {
    const ref = F.doc(F.db, 'pseudos', pseudo.toLowerCase());
    try { const s = await F.getDoc(ref); if (s.exists() && s.data().uid === uid) b.delete(ref); } catch (e) { /* hors ligne : échouera plus bas */ }
  }
  const days = new Set([today, addDays(today, -1), addDays(today, 1), ...Object.keys(st.dailyLog || {}).sort().slice(-120)]);
  const weeks = new Set([...days].map(d => weekOf(d).id));
  for (let i = 1; i <= 12; i++) weeks.add(weekOf(addDays(today, -7 * i)).id);
  for (const d of days) b.delete(F.doc(F.db, 'daily', d, 'scores', uid));
  for (const w of weeks) b.delete(F.doc(F.db, 'weekly', w, 'xp', uid));
  await b.commit();
}
