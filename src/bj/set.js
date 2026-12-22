// Séries de 20 mains à l'exercice de blackjack : compteur et données du bilan (logique pure, sans DOM).
import { st } from '../state.js';

export const SET = 20;
const blank = () => ({ n: 0, ok: 0, c: {}, m: [] });
/** Série en cours. Un nouveau joueur garde ses premières mains déjà jouées, pour que le compteur suive le parcours. */
export function curSet(S = st) {
  if (!S.bjSet) S.bjSet = S.n > 0 && S.n < SET ? { n: S.n, ok: S.ok || 0, c: JSON.parse(JSON.stringify(S.cat || {})), m: [] } : blank();
  return S.bjSet;
}
/** Ajoute une réponse. type : h (dur), s (souple), p (paire) ; key : situation, gardée si elle est ratée. */
export function addHand(type, key, ok, S = st) {
  const s = curSet(S); if (s.n >= SET) return s;
  const c = s.c[type] = s.c[type] || [0, 0];
  s.n++; c[1]++;
  if (ok) { s.ok++; c[0]++; } else if (!s.m.includes(key)) s.m.push(key);
  return s;
}
export const newSet = (S = st) => { S.bjSet = blank(); };
/** Type de main le plus raté (au moins 2 erreurs), ou null. */
export function weakest(s) {
  const l = Object.entries(s.c).filter(([, [ok, n]]) => n - ok >= 2).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  return l.length ? l[0][0] : null;
}
