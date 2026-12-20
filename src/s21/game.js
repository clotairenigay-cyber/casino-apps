// Spanish 21 : logique pure de la partie (sabot, actions permises, règlement, bonus).
// Aucun accès à la page : utilisable tel quel dans une simulation Node.

export const SU = ['♠', '♥', '♦', '♣'];
// Paquet espagnol : 48 cartes, sans les 10 (seulement Valet, Dame, Roi).
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'J', 'Q', 'K', 'A'];
export const DECKS = 6;
const CUT = .75;

/** Sabot mélangé (Fisher-Yates). v : 11 pour l'As, 10 pour les figures. */
export function makeShoe(decks = DECKS, rnd = Math.random) {
  const cards = [];
  for (let d = 0; d < decks; d++) for (const s of SU) for (const r of RANKS) cards.push({ r, s, v: r === 'A' ? 11 : 'JQK'.includes(r) ? 10 : +r });
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return { cards, pos: 0, cut: Math.round(cards.length * CUT) };
}
/** Tire une carte ; un sabot vide est refait sur place (cas extrême, la carte de coupe passe avant). */
export function drawCard(shoe, rnd) {
  if (shoe.pos >= shoe.cards.length) Object.assign(shoe, makeShoe(shoe.cards.length / 48, rnd));
  return { ...shoe.cards[shoe.pos++] };
}
export const cutReached = shoe => shoe.pos >= shoe.cut;

export function handValue(cs) {
  let t = 0, a = 0;
  for (const c of cs) { if (c.hidden) continue; t += c.v; if (c.v === 11) a++; }
  while (t > 21 && a) { t -= 10; a--; }
  return { t, soft: a > 0 };
}
export const newHand = bet => ({ cards: [], bet, base: bet, split: false, doubled: false, surr: false, done: false });
export const isBJ = h => h.cards.length === 2 && !h.split && handValue(h.cards).t === 21;
export const dealerBJ = d => d.cards.length === 2 && handValue(d.cards).t === 21;
/** Le croupier regarde sa carte cachée avec un As ou une figure visible. */
export const dealerPeeks = up => up.v >= 10;

/** Actions permises pour la main en cours. */
export function options(h, hands) {
  const two = h.cards.length === 2;
  return {
    canD: !h.doubled, // n'importe quel nombre de cartes, aussi après séparation ; pas de re-doublement
    canP: two && h.cards[0].v === h.cards[1].v && hands.length < 4,
    canR: two && !h.split && hands.length === 1,
  };
}
/** Sépare la main i : chaque moitié reçoit ensuite sa 2e carte. As compris (on peut tirer et doubler). */
export function splitHand(hands, i) {
  const h = hands[i], c = h.cards.pop(), n = newHand(h.bet);
  n.cards = [c]; n.split = h.split = true;
  hands.splice(i + 1, 0, n);
}
/** Ce qu'il faut passer à s21Best pour cette main (1 = As pour le croupier). */
export function stratArgs(h, hands, up) {
  const o = options(h, hands), v = handValue(h.cards);
  const pv = h.cards[0].v === 11 ? 1 : h.cards[0].v;
  return { t: v.t, soft: v.soft, n: h.cards.length, up: up.v === 11 ? 1 : up.v, pair: o.canP ? pv : null, o };
}
/** Meilleure action permise selon la stratégie best(total, souple, nbCartes, croupier, paire). */
export function bestAction(h, hands, up, best) {
  const a = stratArgs(h, hands, up);
  let r = best(a.t, a.soft, a.n, a.up, a.pair);
  // Abandon impossible (après séparation) : on joue comme la main à 3 cartes, comme la charte.
  if (r === 'R' && !a.o.canR) r = best(a.t, a.soft, Math.max(3, a.n), a.up, null);
  if (r === 'P' && !a.o.canP) r = best(a.t, a.soft, a.n, a.up, null);
  return r;
}
/** Le croupier tire-t-il ? s17 = reste sur 17 souple. */
export function dealerHits(cs, s17) {
  const v = handValue(cs);
  return v.t < 17 || (!s17 && v.t === 17 && v.soft);
}

// Bonus : gain par unité misée (3 pour 2 = 1,5). Jamais sur une main doublée.
export const BONUS = {
  c5: 1.5, c6: 2, c7: 3,
  m678: 1.5, s678: 2, p678: 3,
  m777: 1.5, s777: 2, p777: 3,
};
/** Bonus de la main (le plus gros applicable, pas de cumul) ou null. */
export function bonusOf(h) {
  if (h.doubled || h.surr || handValue(h.cards).t !== 21) return null;
  const n = h.cards.length, got = [];
  if (n >= 7) got.push('c7'); else if (n === 6) got.push('c6'); else if (n === 5) got.push('c5');
  if (n === 3 && !h.split) {
    const rs = h.cards.map(c => c.r).sort().join(''), ss = new Set(h.cards.map(c => c.s));
    const kind = rs === '678' ? '678' : rs === '777' ? '777' : null;
    if (kind) got.push((ss.size > 1 ? 'm' : h.cards[0].s === '♠' ? 'p' : 's') + kind);
  }
  if (!got.length) return null;
  got.sort((a, b) => BONUS[b] - BONUS[a]);
  return { id: got[0], mult: BONUS[got[0]] };
}

/**
 * Règlement d'une main. res : 'surr', 'bust', 'bj', 'bonus', 'win21', 'win', 'push', 'lose', 'dbj'.
 * Contre un blackjack du croupier, seule la mise initiale est perdue (il vérifie avant qu'on joue).
 */
export function settle(h, dealer) {
  if (h.surr) return { net: -h.bet / 2, res: 'surr' };
  const p = handValue(h.cards).t;
  if (isBJ(h)) return { net: h.bet * 1.5, res: 'bj' };
  if (dealerBJ(dealer)) return { net: -h.base, res: 'dbj' };
  if (p > 21) return { net: -h.bet, res: 'bust' };
  if (p === 21) {
    const b = bonusOf(h);
    return b ? { net: h.bet * b.mult, res: 'bonus', bonus: b } : { net: h.bet, res: 'win21' };
  }
  const d = handValue(dealer.cards).t;
  if (d > 21 || p > d) return { net: h.bet, res: 'win' };
  if (p === d) return { net: 0, res: 'push' };
  return { net: -h.bet, res: 'lose' };
}

/**
 * Joue une main complète sans affichage (simulation). best = s21Best.
 * Renvoie { net, base, hands, dealer, decisions }.
 */
export function autoRound(shoe, bet, best, s17, rnd) {
  const dr = () => drawCard(shoe, rnd);
  const hands = [newHand(bet)], dealer = { cards: [] };
  hands[0].cards.push(dr()); dealer.cards.push(dr()); hands[0].cards.push(dr()); dealer.cards.push(dr());
  const up = dealer.cards[0];
  let decisions = 0;
  if (!(dealerPeeks(up) && dealerBJ(dealer))) {
    for (let i = 0; i < hands.length; i++) {
      const h = hands[i];
      if (h.cards.length === 1) h.cards.push(dr());
      if (isBJ(h)) continue;
      while (handValue(h.cards).t < 21) {
        const a = bestAction(h, hands, up, best); decisions++;
        if (a === 'S') break;
        if (a === 'R') { h.surr = true; break; }
        if (a === 'H') { h.cards.push(dr()); continue; }
        if (a === 'D') { h.doubled = true; h.bet *= 2; h.cards.push(dr()); break; }
        if (a === 'P') { splitHand(hands, i); h.cards.push(dr()); continue; }
        throw new Error('action inconnue ' + a);
      }
    }
    if (hands.some(h => !h.surr && handValue(h.cards).t <= 21 && !isBJ(h))) while (dealerHits(dealer.cards, s17)) dealer.cards.push(dr());
  }
  let net = 0;
  for (const h of hands) { Object.assign(h, settle(h, dealer)); net += h.net; }
  return { net, base: bet, hands, dealer, decisions };
}
