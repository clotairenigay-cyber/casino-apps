// Séries de 20 : compteur et données du bilan (logique pure, sans DOM). Le blackjack garde la sienne (st.bjSet), les autres exercices st.sets[id].
import { st } from '../state.js';

export const SET = 20;
const blank = () => ({ n: 0, ok: 0, c: {}, m: [] });
/** Série en cours. Un nouveau joueur garde ses premières mains déjà jouées, pour que le compteur suive le parcours. */
export function curSet(S = st) {
  if (!S.bjSet) S.bjSet = S.n > 0 && S.n < SET ? { n: S.n, ok: S.ok || 0, c: JSON.parse(JSON.stringify(S.cat || {})), m: [] } : blank();
  return S.bjSet;
}
/** Ajoute une réponse. type : h (dur), s (souple), p (paire), ou null ; key : situation, gardée si elle est ratée. */
function add(s, type, key, ok) {
  if (s.n >= SET) return s;
  s.n++; if (ok) s.ok++; else if (key && !s.m.includes(key)) s.m.push(key);
  if (type) { const c = s.c[type] = s.c[type] || [0, 0]; c[1]++; if (ok) c[0]++; }
  return s;
}
export const addHand = (type, key, ok, S = st) => add(curSet(S), type, key, ok);
/** Série d'un autre exercice. */
export const getSet = (id, S = st) => { S.sets = S.sets || {}; return S.sets[id] || (S.sets[id] = blank()); };
export const addTo = (id, type, key, ok, S = st) => add(getSet(id, S), type, key, ok);
export const resetSet = (id, S = st) => { getSet(id, S); S.sets[id] = blank(); };
export const newSet = (S = st) => { S.bjSet = blank(); };
/** Type de main le plus raté (au moins 2 erreurs), ou null. */
export function weakest(s) {
  const l = Object.entries(s.c).filter(([, [ok, n]]) => n - ok >= 2).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  return l.length ? l[0][0] : null;
}
