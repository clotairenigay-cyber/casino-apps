// Moteur du vidéo poker : évaluation des mains et espérance exacte des 32 tenues.
// Carte = rang * 4 + couleur ; rang 0 = 2 … 12 = As ; couleur 0..3.

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['♠', '♥', '♦', '♣'];
export const rankOf = c => c >> 2;
export const suitOf = c => c & 3;

export const CATS = {
  job: ['Quinte flush royale', 'Quinte flush', 'Carré', 'Full', 'Couleur', 'Quinte', 'Brelan', 'Deux paires', 'Paire de valets ou mieux'],
  bonus: ['Quinte flush royale', 'Quinte flush', 'Carré d’As', 'Carré de 2, 3 ou 4', 'Carré de 5 à Roi', 'Full', 'Couleur', 'Quinte', 'Brelan', 'Deux paires', 'Paire de valets ou mieux'],
  deuces: ['Quinte royale naturelle', 'Quatre 2', 'Quinte royale avec joker', 'Quintuple', 'Quinte flush', 'Carré', 'Full', 'Couleur', 'Quinte', 'Brelan'],
};

// Tables de paiement par crédit, mise de 5 crédits (la quinte royale paie 4000 pour 5).
// Retours avec stratégie parfaite : valeurs publiées de référence.
export const PAYTABLES = [
  { id: 'job-9-6', game: 'job', name: 'Jacks or Better 9/6', pay: [800, 50, 25, 9, 6, 4, 3, 2, 1], ret: 99.54 },
  { id: 'job-9-5', game: 'job', name: 'Jacks or Better 9/5', pay: [800, 50, 25, 9, 5, 4, 3, 2, 1], ret: 98.45 },
  { id: 'job-8-6', game: 'job', name: 'Jacks or Better 8/6', pay: [800, 50, 25, 8, 6, 4, 3, 2, 1], ret: 98.39 },
  { id: 'job-8-5', game: 'job', name: 'Jacks or Better 8/5', pay: [800, 50, 25, 8, 5, 4, 3, 2, 1], ret: 97.30 },
  { id: 'job-7-5', game: 'job', name: 'Jacks or Better 7/5', pay: [800, 50, 25, 7, 5, 4, 3, 2, 1], ret: 96.15 },
  { id: 'job-6-5', game: 'job', name: 'Jacks or Better 6/5', pay: [800, 50, 25, 6, 5, 4, 3, 2, 1], ret: 95.00 },
  { id: 'bp-8-5', game: 'bonus', name: 'Bonus Poker 8/5', pay: [800, 50, 80, 40, 25, 8, 5, 4, 3, 2, 1], ret: 99.17 },
  { id: 'db-10-7', game: 'bonus', name: 'Double Bonus 10/7', pay: [800, 50, 160, 80, 50, 10, 7, 5, 3, 1, 1], ret: 100.17 },
  { id: 'dw-full', game: 'deuces', name: 'Deuces Wild plein paiement', pay: [800, 200, 25, 15, 9, 5, 3, 2, 2, 1], ret: 100.76 },
  { id: 'dw-nsud', game: 'deuces', name: 'Deuces Wild « NSUD »', pay: [800, 200, 25, 16, 10, 4, 4, 3, 2, 1], ret: 99.73 },
  { id: 'dw-15-9-4', game: 'deuces', name: 'Deuces Wild 25/15/9/4/4/3', pay: [800, 200, 25, 15, 9, 4, 4, 3, 2, 1], ret: 98.91 },
];
export const tableById = id => PAYTABLES.find(t => t.id === id) || PAYTABLES[0];

const cnt = new Uint8Array(13);

/** Catégorie Jacks or Better (index dans CATS.job), −1 si rien. */
export function evalJob(a, b, c, d, e) {
  const ra = a >> 2, rb = b >> 2, rc = c >> 2, rd = d >> 2, re = e >> 2;
  const flush = (a & 3) === (b & 3) && (a & 3) === (c & 3) && (a & 3) === (d & 3) && (a & 3) === (e & 3);
  cnt[ra]++; cnt[rb]++; cnt[rc]++; cnt[rd]++; cnt[re]++;
  // Somme des effectifs : 5 rien, 7 paire, 9 deux paires, 11 brelan, 13 full, 17 carré.
  const s = cnt[ra] + cnt[rb] + cnt[rc] + cnt[rd] + cnt[re];
  let pairHigh = false;
  if (s === 7) pairHigh = (cnt[ra] === 2 && ra >= 9) || (cnt[rb] === 2 && rb >= 9) || (cnt[rc] === 2 && rc >= 9) || (cnt[rd] === 2 && rd >= 9) || (cnt[re] === 2 && re >= 9);
  cnt[ra] = cnt[rb] = cnt[rc] = cnt[rd] = cnt[re] = 0;
  if (s === 5) {
    const mx = Math.max(ra, rb, rc, rd, re), mn = Math.min(ra, rb, rc, rd, re);
    const straight = mx - mn === 4 || (mx === 12 && Math.max(ra === 12 ? -1 : ra, rb === 12 ? -1 : rb, rc === 12 ? -1 : rc, rd === 12 ? -1 : rd, re === 12 ? -1 : re) === 3);
    if (straight && flush) return mn === 8 ? 0 : 1;
    if (flush) return 4;
    if (straight) return 5;
    return -1;
  }
  if (s === 17) return 2;
  if (s === 13) return 3;
  if (flush) return 4;
  if (s === 11) return 6;
  if (s === 9) return 7;
  return pairHigh ? 8 : -1;
}

const BONUS_MAP = [0, 1, -1, 5, 6, 7, 8, 9, 10];
/** Catégorie Bonus Poker / Double Bonus (index dans CATS.bonus) : comme Jacks or Better, le carré dépend du rang. */
export function evalBonus(a, b, c, d, e) {
  const k = evalJob(a, b, c, d, e);
  if (k < 0) return -1;
  if (k !== 2) return BONUS_MAP[k];
  const r = (a >> 2) === (b >> 2) || (a >> 2) === (c >> 2) ? a >> 2 : b >> 2;
  return r === 12 ? 2 : r <= 2 ? 3 : 4;
}

/** Catégorie Deuces Wild (index dans CATS.deuces), −1 si rien. Les 2 sont jokers. */
export function evalDeuces(a, b, c, d, e) {
  const h = [a, b, c, d, e];
  let dz = 0, suit = -1, flushP = true, mx = -1, mn = 99, maxc = 0, pairs = 0, hasA = false, mxLow = -1;
  for (let i = 0; i < 5; i++) {
    const r = h[i] >> 2;
    if (r === 0) { dz++; continue; }
    const s = h[i] & 3;
    if (suit < 0) suit = s; else if (s !== suit) flushP = false;
    cnt[r]++;
    if (cnt[r] > maxc) maxc = cnt[r];
    if (cnt[r] === 2) pairs++;
    if (r > mx) mx = r;
    if (r < mn) mn = r;
    if (r === 12) hasA = true; else if (r > mxLow) mxLow = r;
  }
  for (let i = 0; i < 5; i++) cnt[h[i] >> 2] = 0;
  const n = 5 - dz;
  const straightP = maxc <= 1 && (n === 0 || mx - mn <= 4 || (hasA && mxLow <= 3));
  if (dz === 0 && flushP && straightP && mn === 8) return 0;
  if (dz === 4) return 1;
  if (flushP && straightP && (n === 0 || mn >= 8)) return 2;
  if (maxc + dz >= 5) return 3;
  if (flushP && straightP) return 4;
  if (maxc + dz >= 4) return 5;
  if ((dz === 0 && maxc === 3 && pairs === 2) || (dz === 1 && pairs === 2)) return 6;
  if (flushP) return 7;
  if (straightP) return 8;
  if (maxc + dz >= 3) return 9;
  return -1;
}

/** Fonction d'évaluation du jeu de cette table. */
export const evalOf = table => table.game === 'job' ? evalJob : table.game === 'bonus' ? evalBonus : evalDeuces;

/** Paiement (par crédit) d'une main finale. */
export function payOf(hand, table) {
  const cat = evalOf(table)(...hand);
  return cat < 0 ? 0 : table.pay[cat];
}
export function catName(hand, table) {
  const cat = evalOf(table)(...hand);
  return cat < 0 ? 'Rien' : CATS[table.game][cat];
}

/**
 * Espérance exacte (en crédits par crédit misé) de chacune des 32 tenues.
 * Renvoie [{mask, ev}] trié du meilleur au pire. Bit i du masque = carte i gardée.
 */
export function allHolds(hand, table) {
  const ev = evalOf(table), P = table.pay;
  const pay = (a, b, c, d, e) => { const k = ev(a, b, c, d, e); return k < 0 ? 0 : P[k]; };
  const used = new Set(hand), rest = [];
  for (let x = 0; x < 52; x++) if (!used.has(x)) rest.push(x);
  const R = rest.length, out = [];
  for (let mask = 0; mask < 32; mask++) {
    const H = []; for (let i = 0; i < 5; i++) if (mask >> i & 1) H.push(hand[i]);
    const k = 5 - H.length;
    let sum = 0, n = 0;
    if (k === 0) { sum = pay(H[0], H[1], H[2], H[3], H[4]); n = 1; }
    else if (k === 1) { for (let i = 0; i < R; i++) { sum += pay(H[0], H[1], H[2], H[3], rest[i]); n++; } }
    else if (k === 2) { for (let i = 0; i < R; i++) for (let j = i + 1; j < R; j++) { sum += pay(H[0], H[1], H[2], rest[i], rest[j]); n++; } }
    else if (k === 3) { for (let i = 0; i < R; i++) for (let j = i + 1; j < R; j++) for (let l = j + 1; l < R; l++) { sum += pay(H[0], H[1], rest[i], rest[j], rest[l]); n++; } }
    else if (k === 4) { const h0 = H[0]; for (let i = 0; i < R; i++) for (let j = i + 1; j < R; j++) for (let l = j + 1; l < R; l++) for (let m = l + 1; m < R; m++) { sum += pay(h0, rest[i], rest[j], rest[l], rest[m]); n++; } }
    else { for (let i = 0; i < R; i++) for (let j = i + 1; j < R; j++) for (let l = j + 1; l < R; l++) for (let m = l + 1; m < R; m++) for (let o = m + 1; o < R; o++) { sum += pay(rest[i], rest[j], rest[l], rest[m], rest[o]); n++; } }
    out.push({ mask, ev: sum / n });
  }
  return out.sort((x, y) => y.ev - x.ev || popcount(x.mask) - popcount(y.mask));
}
export const popcount = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1) + (m >> 4 & 1);
export const EPS = 1e-9;

export function dealHand() {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

/** Décrit une tenue en mots : « Garder K♠ Q♠ » ou « Tout jeter ». */
export function holdText(hand, mask) {
  const k = []; for (let i = 0; i < 5; i++) if (mask >> i & 1) k.push(RANKS[hand[i] >> 2] + SUITS[hand[i] & 3]);
  return k.length ? (k.length === 5 ? 'Tout garder' : 'Garder ' + k.join(' ')) : 'Tout jeter';
}
