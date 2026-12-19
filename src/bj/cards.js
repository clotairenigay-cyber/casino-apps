import { t } from '../i18n.js';

export const SU = ['♠', '♥', '♦', '♣'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const rnd = n => Math.floor(Math.random() * n);

export const hilo = v => (v <= 6 ? 1 : v >= 10 ? -1 : 0);

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function makeShoe(decks) {
  const a = [];
  for (let d = 0; d < decks; d++) for (const s of SU) for (const r of RANKS) a.push({ r, s, v: r === 'A' ? 11 : isNaN(+r) ? 10 : +r });
  return shuffle(a);
}

export function handValue(cs) {
  let t = 0, a = 0;
  for (const c of cs) { if (c.hidden) continue; t += c.v; if (c.v === 11) a++; }
  while (t > 21 && a) { t -= 10; a--; }
  return { t, soft: a > 0 };
}

export const isBJ = h => h.cards.length === 2 && !h.split && handValue(h.cards).t === 21;

/** Unités de mise selon le compte réel (arrondi vers le bas). */
export const betUnits = tc => (tc < 2 ? 1 : tc < 3 ? 2 : tc < 4 ? 4 : tc < 5 ? 6 : 8);

/** Gain net et libellé d'une main du joueur contre le croupier. */
export function settle(h, d) {
  const b = h.bet * (h.doubled ? 2 : 1), pv = handValue(h.cards).t, dv = handValue(d.cards).t;
  const dBJ = d.cards.length === 2 && dv === 21, pBJ = isBJ(h);
  if (h.surr) return [-h.bet / 2, t('Abandon')];
  if (pv > 21) return [-b, t('Dépasse')];
  if (pBJ && !dBJ) return [h.bet * 1.5, t('Blackjack !')];
  if (dBJ && !pBJ) return [-b, t('Perdu')];
  if (pBJ && dBJ) return [0, t('Égalité')];
  if (dv > 21 || pv > dv) return [b, t('Gagné')];
  if (pv < dv) return [-b, t('Perdu')];
  return [0, t('Égalité')];
}
