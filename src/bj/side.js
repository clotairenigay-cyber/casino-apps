// Mises annexes : paiements et avantage du casino calculés exactement pour le nombre de paquets.
import { t } from '../i18n.js';
const red = s => s === '♥' || s === '♦';
const RV = { A: 14, K: 13, Q: 12, J: 11 };
const rv = r => RV[r] || +r;

export const PP = { name: 'Perfect Pairs', pays: [[t('Paire parfaite (même couleur et même enseigne)'), 25], [t('Paire de même couleur'), 12], [t('Paire mixte'), 6]] };
export const T3 = { name: '21+3', pays: [[t('Brelan de même enseigne'), 100], [t('Quinte flush'), 40], [t('Brelan'), 30], [t('Quinte'), 10], [t('Couleur'), 5]] };

/** Résultat Perfect Pairs sur les deux premières cartes du joueur : [libellé, paiement] ou null. */
export function ppOf(a, b) {
  if (a.r !== b.r) return null;
  if (a.s === b.s) return PP.pays[0];
  if (red(a.s) === red(b.s)) return PP.pays[1];
  return PP.pays[2];
}
/** Résultat 21+3 : deux cartes du joueur + carte visible du croupier. */
export function t3Of(a, b, c) {
  const flush = a.s === b.s && b.s === c.s;
  const v = [rv(a.r), rv(b.r), rv(c.r)].sort((x, y) => x - y);
  const trips = v[0] === v[2];
  const straight = !trips && v[0] !== v[1] && v[1] !== v[2] && (v[2] - v[0] === 2 || (v[0] === 2 && v[1] === 3 && v[2] === 14));
  if (trips && flush) return T3.pays[0];
  if (straight && flush) return T3.pays[1];
  if (trips) return T3.pays[2];
  if (straight) return T3.pays[3];
  if (flush) return T3.pays[4];
  return null;
}

const C2 = n => n * (n - 1) / 2, C3 = n => n * (n - 1) * (n - 2) / 6;
const cache = {};
/** Avantage du casino exact (en %) de chaque mise annexe pour d paquets. */
export function edges(d) {
  if (cache[d]) return cache[d];
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SU = ['♠', '♥', '♦', '♣'];
  const T = []; for (const r of RANKS) for (const s of SU) T.push({ r, s });
  const N = 52 * d;
  // Perfect Pairs : 2 cartes parmi N.
  let ev = 0, tot = C2(N);
  for (let i = 0; i < 52; i++) for (let j = i; j < 52; j++) {
    const w = i === j ? C2(d) : d * d, r = ppOf(T[i], T[j]);
    ev += w * (r ? r[1] : -1);
  }
  const pp = -ev / tot * 100;
  // 21+3 : 3 cartes parmi N (ordre sans importance).
  ev = 0; tot = C3(N);
  for (let i = 0; i < 52; i++) for (let j = i; j < 52; j++) for (let k = j; k < 52; k++) {
    let w;
    if (i === j && j === k) w = C3(d); else if (i === j) w = C2(d) * d; else if (j === k) w = d * C2(d); else w = d * d * d;
    const r = t3Of(T[i], T[j], T[k]);
    ev += w * (r ? r[1] : -1);
  }
  const t3 = -ev / tot * 100;
  return (cache[d] = { pp, t3 });
}
