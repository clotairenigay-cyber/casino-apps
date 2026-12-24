// Révision espacée (Leitner simplifié) : logique pure, sans DOM.
// Chaque situation ratée entre dans st.rev : { b: boîte 0..5, due: 'AAAA-MM-JJ', m: erreurs, k: réussites, mAt?: date de maîtrise }.
// Ratée : retour en boîte 0, à revoir le jour même. Réussie quand elle est due : boîte +1, revient dans 1, 3, 7, 14 puis 30 jours.
// Maîtrisée à partir de la boîte 4 (4 réussites espacées) ; un contrôle à 14 puis 30 jours la garde en mémoire.
import { st } from '../state.js';
import { track } from './weekly.js';

/** Écart (jours) avant la prochaine révision, selon la boîte atteinte. */
export const GAPS = [0, 1, 3, 7, 14, 30];
export const MASTER = 4;
/** Taille maximale de la file (on oublie d'abord les situations maîtrisées les plus anciennes). */
const MAX = 400;

/** Date locale AAAA-MM-JJ (même format que progress.today). */
export const dayOf = (d = new Date()) => d.toLocaleDateString('en-CA');
/** Ajoute n jours à une date AAAA-MM-JJ. */
export function addDays(s, n) {
  const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d + n, 12);
  return dayOf(x);
}
/** Nombre de jours entiers de a à b (b − a). */
export function daysBetween(a, b) {
  const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 864e5);
}

/** Clés que la séance sait transformer en question jouable. */
const OK_KEY = [
  /^bj\|[hsp]\d{1,2}\|(?:[2-9]|10|11)$/,
  /^s21\|(?:p(?:[1-9]|10)|[hs]\d{1,2}\/[2-5])\|(?:[1-9]|10)$/,
  /^dev\|\w+$/, /^tcp$/, /^bets$/, /^uth\|(?:pre|flop|river)$/, /^pk\|(?:pre\|\w+|outs|pct|call)$/,
  /^vp\|[\w-]+(?:\|\d{1,2}(?:\.\d{1,2}){4})?$/, /^mach\|[\w-]+\|[\w-]+$/,
];
export const canReview = key => !!key && OK_KEY.some(r => r.test(key));
let focusKey = null;
/** Situation à revoir tout de suite (touchée dans les statistiques) ; lue une seule fois par l'écran Révision. */
export const setFocus = k => { focusKey = k; };
export const takeFocus = () => { const k = focusKey; focusKey = null; return k; };
/** Clé comptée dans les erreurs fréquentes (st.miss) : au Video Poker, la table seule, car chaque main est différente. */
export const missKey = k => (k.startsWith('vp|') ? k.split('|').slice(0, 2).join('|') : k);
/** Jeu d'une clé : bj, s21, dev, tcp, uth, pk, bets, vp, mach. */
export const gameOf = key => key.split('|')[0];

/** Prépare st.rev (et l'amorce une seule fois depuis st.miss). */
export function ensure(S = st, today = dayOf()) {
  if (!S.rev) {
    S.rev = {};
    for (const [k, n] of Object.entries(S.miss || {})) if (canReview(k)) S.rev[k] = { b: 0, due: today, m: n, k: 0 };
  }
  S.revLog = S.revLog || {};
  return S.rev;
}
function trim(S) {
  const keys = Object.keys(S.rev);
  if (keys.length <= MAX) return;
  keys.sort((a, b) => (S.rev[b].b >= MASTER) - (S.rev[a].b >= MASTER) || (S.rev[a].due < S.rev[b].due ? -1 : 1));
  for (const k of keys.slice(0, keys.length - MAX)) delete S.rev[k];
}

/**
 * Note une réponse (jeu normal ou séance de révision).
 * Ratée : la situation entre (ou retombe) en boîte 0, due aujourd'hui.
 * Juste : ne compte pour l'espacement que si la situation était due (sinon trop facile de « réviser » en rafale).
 * Renvoie l'état de la situation après la réponse (ou null si elle n'est pas suivie).
 */
export function noteResult(ok, key, S = st, today = dayOf()) {
  try { track(key, S, today); } catch (e) { /* objectifs : jamais bloquant */ }
  if (!canReview(key)) return null;
  const R = ensure(S, today);
  let it = R[key];
  if (!ok) {
    it = R[key] = { b: 0, due: today, m: ((it && it.m) || 0) + 1, k: (it && it.k) || 0 };
    trim(S);
    return it;
  }
  if (!it || it.due > today) return it || null;
  it.b = Math.min(GAPS.length - 1, it.b + 1);
  it.k = (it.k || 0) + 1;
  it.due = addDays(today, GAPS[it.b]);
  if (it.b >= MASTER && !it.mAt) it.mAt = today;
  return it;
}
/** Une réponse donnée pendant une séance de révision (compte pour les objectifs de la semaine). */
export function logReview(S = st, today = dayOf()) {
  ensure(S, today);
  S.revLog[today] = (S.revLog[today] || 0) + 1;
  const days = Object.keys(S.revLog).sort();
  while (days.length > 60) delete S.revLog[days.shift()];
}

/** Situations à revoir aujourd'hui (les plus en retard et les plus ratées d'abord). */
export function dueList(S = st, today = dayOf()) {
  const R = ensure(S, today);
  return Object.keys(R).filter(k => R[k].due <= today)
    .sort((a, b) => (R[a].due < R[b].due ? -1 : R[a].due > R[b].due ? 1 : 0) || R[a].b - R[b].b || (R[b].m || 0) - (R[a].m || 0));
}
export const dueCount = (S = st, today = dayOf()) => dueList(S, today).length;

/** Résumé de la file : à revoir, en cours, maîtrisées, prochaine date (après aujourd'hui). */
export function summary(S = st, today = dayOf()) {
  const R = ensure(S, today), all = Object.values(R);
  const due = all.filter(x => x.due <= today).length, mastered = all.filter(x => x.b >= MASTER).length;
  const later = all.filter(x => x.due > today).map(x => x.due).sort();
  return { total: all.length, due, mastered, learning: all.length - mastered, next: later[0] || null, inDays: later[0] ? daysBetween(today, later[0]) : null };
}

/** Clés de la prochaine séance : jusqu'à 15 situations dues, de jeux variés, deux du même jeu jamais collées si possible. */
export function sessionKeys(S = st, today = dayOf(), max = 15) {
  // tour à tour par jeu (dans l'ordre de priorité) pour varier la séance
  const by = {}; for (const k of dueList(S, today)) (by[gameOf(k)] = by[gameOf(k)] || []).push(k);
  const lists = Object.values(by), list = [], out = [];
  while (list.length < max && lists.some(l => l.length)) for (const l of lists) if (l.length && list.length < max) list.push(l.shift());
  while (list.length) {
    const last = out.length ? gameOf(out[out.length - 1]) : null;
    let i = list.findIndex(k => gameOf(k) !== last);
    if (i < 0) i = 0;
    out.push(list.splice(i, 1)[0]);
  }
  return out;
}
/** Situations devenues maîtrisées entre deux dates incluses. */
export const masteredBetween = (S, from, to) => Object.values(S.rev || {}).filter(x => x.mAt && x.mAt >= from && x.mAt <= to).length;
/** Révisions faites entre deux dates incluses. */
export const reviewsBetween = (S, from, to) => Object.entries(S.revLog || {}).reduce((a, [d, n]) => a + (d >= from && d <= to ? n : 0), 0);
