// Règles et stratégie optimale : Hold'em contre le croupier et poker à 3 cartes.
import { rk, su, RN, evalN, eval3, catOf, score3 } from '../pk/cards.js';
import { t } from '../i18n.js';

/* ---------- Hold'em contre le croupier (en casino : « Ultimate Texas Hold'em ») ---------- */
export const BLIND = [0, 0, 0, 0, 1, 1.5, 3, 10, 50]; // par catégorie ; quinte flush royale : 500
export const blindPay = sc => (catOf(sc) === 8 && Math.floor(sc / 16 ** 4) % 16 === 12 ? 500 : BLIND[catOf(sc)]);

/** Avant le flop : relancer 4 fois ? */
export function uthPre(h) {
  let x = rk(h[0]), y = rk(h[1]); if (y > x) [x, y] = [y, x];
  const s = su(h[0]) === su(h[1]);
  if (x === y) return x >= 1;              // paire de 3 ou mieux
  if (x === 12) return true;               // n'importe quel As
  if (x === 11) return s || y >= 3;        // Roi : assorti toujours, sinon K5+
  if (x === 10) return s ? y >= 4 : y >= 6; // Dame : Q6s+, Q8o+
  if (x === 9) return s ? y >= 6 : y >= 8;  // Valet : J8s+, JTo
  return false;
}
/** Raison propre à cette main : le seuil qui la concerne. */
export function uthPreWhy(h) {
  const [x, y] = h.map(rk).sort((a, b) => b - a), s = su(h[0]) === su(h[1]), n = r => (r > 8 ? t(RN[r]) : RN[r]);
  if (x === y) return x >= 1 ? t('Une paire de 3 ou mieux : on mise 4×.') : t('Une paire de 2 est trop petite : il faut une paire de 3 ou mieux.');
  if (x === 12) return t('Avec un As, on mise toujours 4×.');
  if (x === 11 && s) return t('Un Roi et une autre carte de la même couleur : on mise toujours 4×.');
  const min = { 11: [3, 3], 10: [6, 4], 9: [8, 6] }[x];
  if (!min) return t('Ni paire, ni As, Roi, Dame ou Valet : on checke.');
  return t(s ? '{c} et même couleur : la deuxième carte doit être un {n} ou mieux. La tienne : {y}.' : '{c} et couleurs différentes : la deuxième carte doit être un {n} ou mieux. La tienne : {y}.', { c: n(x), n: n(min[+s]), y: n(y) });
}
export const UTH_PRE_TXT = t('Relance 4× avec : toute paire de 3 ou mieux, tout As, Roi assorti ou Roi-5 et mieux, Dame-6 assortie ou Dame-8 et mieux, Valet-8 assorti ou Valet-10.');

/** Paire qui utilise au moins une de tes cartes (paire cachée). */
function hiddenPair(h, b, noDeuces) {
  if (rk(h[0]) === rk(h[1])) return !(noDeuces && rk(h[0]) === 0);
  return h.some(c => b.some(d => rk(d) === rk(c)));
}
/** Au flop : miser 2 fois ? Renvoie [oui/non, raison]. */
export function uthFlop(h, b) {
  const me = catOf(evalN([...h, ...b])), board = catOf(evalN3(b));
  if (me >= 2 && me > board) return [true, t('tu as une double paire ou mieux')];
  if (hiddenPair(h, b, true)) return [true, t('tu as une paire cachée (sauf paire de 2 en main)')];
  for (let s = 0; s < 4; s++) {
    const n = [...h, ...b].filter(c => su(c) === s).length;
    if (n === 4 && h.some(c => su(c) === s && rk(c) >= 8)) return [true, t('tu as 4 cartes à la couleur avec un 10 ou mieux en main')];
  }
  return [false, t('pas de paire cachée, pas de double paire, pas de tirage couleur avec un 10 ou mieux en main')];
}
function evalN3(b) { // 3 cartes seules : paire ou brelan
  const r = b.map(rk); if (r[0] === r[1] && r[1] === r[2]) return 3 * 16 ** 5; if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) return 16 ** 5; return 0;
}
export const UTH_FLOP_TXT = t('Mise 2× avec : double paire ou mieux, paire cachée (sauf 2-2 en main), ou 4 cartes à la couleur avec un 10 ou mieux de cette couleur en main.');

/** Gain net (en antes) d'une main finie. mult = 0 si couché. */
export function uthSettle(h, d, b, mult) {
  if (!mult) return -2;
  const p = evalN([...h, ...b]), q = evalN([...d, ...b]), qual = catOf(q) >= 1;
  if (p > q) return mult + (qual ? 1 : 0) + blindPay(p);
  if (p < q) return -(2 + mult);
  return 0;
}
/** À la river : calcul exact sur toutes les mains possibles du croupier. */
export function uthRiver(h, b) {
  const used = new Set([...h, ...b]), rest = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
  const p = evalN([...h, ...b]); let win = 0, tie = 0, n = 0, ev = 0;
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) {
    const d = [rest[i], rest[j]], q = evalN([...d, ...b]); n++;
    if (p > q) { win++; ev += 1 + (catOf(q) >= 1 ? 1 : 0) + blindPay(p); } else if (p < q) ev -= 3; else tie++;
  }
  ev /= n;
  return { bet: ev > -2, ev, win: win / n, tie: tie / n, beat: n - win - tie };
}

/* ---------- Poker à 3 cartes ---------- */
export const Q64 = score3(0, [10, 4, 2]);
export const tcpPlay = h => eval3(h) >= Q64;
export const ANTE_BONUS = [0, 0, 0, 1, 4, 5];
export const PAIR_PLUS = [0, 1, 3, 6, 30, 40];
/** Gain net en antes. play = false si couché. */
export function tcpSettle(h, d, play) {
  if (!play) return -1;
  const p = eval3(h), q = eval3(d), bonus = ANTE_BONUS[catOf(p)];
  if (q < score3(0, [10, 0, 0])) return 1 + bonus; // le croupier ne se qualifie pas : ante payé, mise Jouer rendue
  if (p > q) return 2 + bonus;
  if (p < q) return -2 + bonus;
  return bonus;
}
