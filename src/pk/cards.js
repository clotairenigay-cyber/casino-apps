// Cartes de poker : 0 à 51, rang = c >> 2 (0 = 2 … 12 = As), couleur = c & 3.
import { SU, RANKS } from '../bj/cards.js';
import { t, lang } from '../i18n.js';

export const rk = c => c >> 2, su = c => c & 3;
export const RN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Dame', 'Roi', 'As'];
export const RS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
export const CAT = ['Hauteur', 'Paire', 'Double paire', 'Brelan', 'Quinte', 'Couleur', 'Full', 'Carré', 'Quinte flush'];
export const CAT3 = ['Hauteur', 'Paire', 'Couleur', 'Quinte', 'Brelan', 'Quinte flush'];

export function shuffled(rnd = Math.random) {
  const a = [...Array(52).keys()];
  for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Carte au format de l'affichage blackjack (cardH). */
export const view = (c, anim) => ({ r: RANKS[rk(c)], s: SU[su(c)], v: 0, anim });

const B = 16 ** 5;
const pack = (cat, ks) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 16 + (ks[i] ?? 0); return v; };
export const catOf = sc => Math.floor(sc / B);

/** Rang de la carte haute de la meilleure quinte dans un masque de rangs, ou -1. */
function topStraight(m) {
  m = (m << 1) | ((m >> 12) & 1);
  for (let hi = 13; hi >= 4; hi--) if (((m >> (hi - 4)) & 31) === 31) return hi - 1;
  return -1;
}

/** Valeur de la meilleure main de 5 cartes parmi 5 à 7 cartes (plus grand = meilleur). */
export function evalN(cs) {
  const cnt = new Array(13).fill(0), sm = [0, 0, 0, 0], sc = [0, 0, 0, 0];
  let m = 0;
  for (const c of cs) { const r = c >> 2, s = c & 3; cnt[r]++; sm[s] |= 1 << r; sc[s]++; m |= 1 << r; }
  // Avec 7 cartes au plus, une couleur exclut le carré et le full.
  for (let s = 0; s < 4; s++) if (sc[s] >= 5) {
    const t = topStraight(sm[s]); if (t >= 0) return pack(8, [t]);
    const ks = []; for (let r = 12; r >= 0 && ks.length < 5; r--) if (sm[s] >> r & 1) ks.push(r);
    return pack(5, ks);
  }
  const g = [[], [], [], [], []];
  for (let r = 12; r >= 0; r--) g[cnt[r]].push(r);
  if (g[4].length) { const q = g[4][0]; let k = -1; for (let r = 12; r >= 0; r--) if (r !== q && cnt[r]) { k = r; break; } return pack(7, [q, k]); }
  if (g[3].length && (g[3].length > 1 || g[2].length)) return pack(6, [g[3][0], Math.max(g[3][1] ?? -1, g[2][0] ?? -1)]);
  const t = topStraight(m); if (t >= 0) return pack(4, [t]);
  if (g[3].length) return pack(3, [g[3][0], ...g[1].slice(0, 2)]);
  if (g[2].length >= 2) return pack(2, [g[2][0], g[2][1], Math.max(g[2][2] ?? -1, g[1][0] ?? -1)]);
  if (g[2].length) return pack(1, [g[2][0], ...g[1].slice(0, 3)]);
  return pack(0, g[1].slice(0, 5));
}

/** Poker à 3 cartes : la quinte bat la couleur. */
export function eval3(cs) {
  const r = cs.map(rk).sort((a, b) => b - a), fl = su(cs[0]) === su(cs[1]) && su(cs[1]) === su(cs[2]);
  let st = -1;
  if (r[0] !== r[1] && r[1] !== r[2]) { if (r[0] - r[2] === 2) st = r[0]; else if (r[0] === 12 && r[1] === 1 && r[2] === 0) st = 1; }
  if (st >= 0 && fl) return pack(5, [st]);
  if (r[0] === r[2]) return pack(4, [r[0]]);
  if (st >= 0) return pack(3, [st]);
  if (fl) return pack(2, r);
  if (r[0] === r[1]) return pack(1, [r[0], r[2]]);
  if (r[1] === r[2]) return pack(1, [r[1], r[0]]);
  return pack(0, r);
}
export const score3 = (cat, ks) => pack(cat, ks);

/** Nom d'une main dans la langue choisie, ex. « Paire de Rois ». */
// Rangs au pluriel : clé « pl.Rois », le français est le texte après « pl. ».
const PL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valets', 'Dames', 'Rois', 'As'];
const HI = { 9: 'Hauteur Valet', 10: 'Hauteur Dame', 11: 'Hauteur Roi', 12: 'Hauteur As' };
export function nameOf(sc, three = false) {
  const cat = catOf(sc), k = []; let v = sc;
  for (let i = 0; i < 5; i++) { k.unshift(v % 16); v = Math.floor(v / 16); }
  const pl = r => { const x = t('pl.' + PL[r]); return x === 'pl.' + PL[r] ? PL[r] : x; };
  const hi = r => HI[r] ? t(HI[r]) : t('Hauteur {r}', { r: RN[r] });
  // en français : « Paire d’As », pas « Paire de As »
  const fr = x => lang() === 'fr' ? x.replace(/\bde As\b/, 'd’As') : x;
  const names = three ? CAT3 : CAT;
  const n = t(names[cat]);
  if (three) {
    if (cat === 1) return fr(t('Paire de {r}', { r: pl(k[0]) }));
    if (cat === 4) return fr(t('Brelan de {r}', { r: pl(k[0]) }));
    if (cat === 0) return hi(k[0]);
    return n;
  }
  if (cat === 0) return hi(k[0]);
  if (cat === 1) return fr(t('Paire de {r}', { r: pl(k[0]) }));
  if (cat === 2) return t('Double paire {a} et {b}', { a: pl(k[0]), b: pl(k[1]) });
  if (cat === 3) return fr(t('Brelan de {r}', { r: pl(k[0]) }));
  if (cat === 6) return t('Full aux {r}', { r: pl(k[0]) });
  if (cat === 7) return fr(t('Carré de {r}', { r: pl(k[0]) }));
  if (cat === 8) return k[0] === 12 ? t('Quinte flush royale') : t('Quinte flush');
  return n;
}

/** Nom court d'une main de départ : « AKs », « 77 », « T9o ». */
export function classOf(a, b) {
  let x = rk(a), y = rk(b); if (y > x) [x, y] = [y, x];
  return x === y ? RS[x] + RS[y] : RS[x] + RS[y] + (su(a) === su(b) ? 's' : 'o');
}
