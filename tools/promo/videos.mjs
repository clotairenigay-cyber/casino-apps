// Situations de jeu. Chaque réponse est CALCULÉE avec les modules de l'appli (src/…),
// jamais écrite à la main : si la stratégie change, la vidéo change avec elle.
// Les textes (questions, explications, légendes) sont dans texts.mjs, par langue.
import './boot.mjs';
import assert from 'node:assert/strict';
import { bestFor } from '../../src/bj/strategy.js';
import { s21Best } from '../../src/s21/strat.js';
import { tcpPlay, uthPre, uthFlop } from '../../src/tb/rules.js';
import { BETS } from '../../src/tb/bets.js';
import { allHolds, tableById, RANKS, SUITS } from '../../src/vp/engine.js';
import { st } from '../../src/state.js';
import { eval3, rk } from '../../src/pk/cards.js';

const C = (r, s) => ({ r, s, v: r === 'A' ? 11 : ['J', 'Q', 'K'].includes(r) ? 10 : +r });
const HIDE = { hidden: true };
// carte de poker (entier 0-51) à partir de « K♠ »
const pc = txt => { const s = txt.slice(-1), r = txt.slice(0, -1); return RANKS.indexOf(r) * 4 + SUITS.indexOf(s); };
const view = c => ({ r: RANKS[c >> 2], s: SUITS[c & 3] });
const show = txt => ({ r: txt.slice(0, -1), s: txt.slice(-1) });

// --- Blackjack -------------------------------------------------------------------------------
function bj(id, up, mine, extra = {}) {
  const pair = mine.length === 2 && mine[0].v === mine[1].v;
  const { a } = bestFor(mine, up.v, { canD: true, canP: pair, canR: false }, {});
  return {
    id, game: 'bj', kind: 'cards', cardW: pair || mine.length === 2 ? 150 : 150,
    rows: [{ key: 'dealer', cards: [up, HIDE] }, { key: 'you', cards: mine }],
    choices: pair ? ['H', 'S', 'D', 'P'] : ['H', 'S', 'D'], answer: a, ...extra,
  };
}
// --- Spanish 21 : on vérifie que les deux variantes de règle donnent la même réponse -----
function s21(id, up, mine, total, soft, upVal) {
  const old = st.s21s17; const res = [];
  for (const v of [false, true]) { st.s21s17 = v; res.push(s21Best(total, soft, mine.length, upVal, null)); }
  st.s21s17 = old;
  assert.equal(res[0], res[1], id + ' : réponse différente selon H17/S17');
  return { id, game: 's21', kind: 'cards', cardW: 150, rows: [{ key: 'dealer', cards: [up, HIDE] }, { key: 'you', cards: mine }], choices: ['H', 'S', 'D'], answer: res[0] };
}
// --- Video Poker (Jacks or Better 9/6) : tenue exacte calculée comme dans l'exercice --------
function vp(id, hand, check) {
  const cards = hand.map(pc), table = tableById('job-9-6'), all = allHolds(cards, table);
  const best = all[0];
  const ev = mask => all.find(h => h.mask === mask).ev;
  check?.({ ev, best, cards });
  const keep = cards.map((_, i) => !!(best.mask >> i & 1));
  return { id, game: 'vp', kind: 'cards', cardW: 156, rows: [{ key: 'hand', cards: hand.map((h, i) => ({ ...show(h), hold: keep[i] })) }], choices: null, answer: best.mask, holdCount: keep.filter(Boolean).length, hold: keep };
}
const maskOf = (hand, keepTxt) => hand.reduce((m, h, i) => keepTxt.includes(h) ? m | 1 << i : m, 0);

// --- Mises : on cherche la moins chère dans la table de l'appli (src/tb/bets.js) -------------
const bet = (g, b) => { const x = BETS.find(y => y[0] === g && y[1] === b); assert.ok(x, 'mise introuvable : ' + g + ' / ' + b); return x[2]; };
const BETKEYS = {
  roulAm: ['Roulette américaine (0 et 00)', 'Rouge, pair ou un numéro plein'],
  roulEu: ['Roulette européenne (un seul 0)', 'Rouge, pair ou un numéro plein'],
  pass: ['Craps', 'Pass line'], field: ['Craps', 'Field (2 et 12 payés double)'],
  banque: ['Baccarat', 'Banque'], bjBase: ['Blackjack', 'Avec la stratégie de base'],
  ins: ['Blackjack', 'Assurance'], pairPlus: ['Three Card Poker', 'Pair Plus (1-3-6-30-40)'],
  tcpAnte: ['Three Card Poker', 'Ante et Jouer (Dame-6-4)'],
};
function bets(id, keys) {
  const options = keys.map(k => ({ key: k, pct: bet(...BETKEYS[k]) }));
  const min = Math.min(...options.map(o => o.pct));
  options.forEach(o => { o.win = o.pct === min; });
  assert.equal(options.filter(o => o.win).length, 1);
  return { id, game: 'bets', kind: 'bets', options, answer: options.find(o => o.win).key };
}

export function scenarios() {
  const out = [];
  // Blackjack
  out.push(bj('bj-16-10', C('10', '♦'), [C('10', '♠'), C('6', '♥')]));
  out.push(bj('bj-8-8-as', C('A', '♠'), [C('8', '♣'), C('8', '♦')]));
  out.push(bj('bj-as-7-9', C('9', '♥'), [C('A', '♣'), C('7', '♦')]));
  out.push(bj('bj-11-6', C('6', '♠'), [C('5', '♥'), C('6', '♣')]));
  out.push(bj('bj-12-3', C('3', '♦'), [C('10', '♣'), C('2', '♥')]));
  out.push(bj('bj-10-10-6', C('6', '♥'), [C('K', '♠'), C('10', '♦')]));
  // Spanish 21 : 11 dur contre un 10 (valet), dans la charte du Spanish 21
  out.push(s21('s21-11-10', C('K', '♠'), [C('5', '♥'), C('6', '♣')], 11, false, 10));
  // Video Poker
  const h1 = ['9♠', '9♥', 'K♠', 'Q♠', 'J♠'];
  out.push(vp('vp-quinte-flush', h1, ({ ev, best }) => { assert.equal(best.mask, maskOf(h1, ['9♠', 'K♠', 'Q♠', 'J♠'])); assert.ok(ev(maskOf(h1, ['9♠', '9♥'])) < best.ev); }));
  const h2 = ['A♥', 'K♥', 'Q♥', 'J♦', 'J♣'];
  out.push(vp('vp-paire-valets', h2, ({ ev, best }) => { assert.equal(best.mask, maskOf(h2, ['J♦', 'J♣'])); assert.ok(ev(maskOf(h2, ['A♥', 'K♥', 'Q♥'])) < best.ev); }));
  const h3 = ['Q♣', 'J♣', '10♣', '9♥', '5♦'];
  out.push(vp('vp-quinte-royale-3', h3, ({ ev, best }) => { assert.equal(best.mask, maskOf(h3, ['Q♣', 'J♣', '10♣'])); assert.ok(ev(maskOf(h3, ['Q♣', 'J♣', '10♣', '9♥'])) < best.ev); }));
  // Three Card Poker
  for (const [id, hand] of [['tcp-q64', ['Q♠', '6♥', '4♦']], ['tcp-q63', ['Q♠', '6♥', '3♦']]]) {
    const play = tcpPlay(hand.map(pc));
    out.push({ id, game: 'tcp', kind: 'cards', cardW: 156, rows: [{ key: 'dealer', cards: [HIDE, HIDE, HIDE] }, { key: 'you', cards: hand.map(show) }], choices: ['play', 'fold'], answer: play ? 'play' : 'fold' });
  }
  // Ultimate Texas Hold'em
  for (const [id, hand] of [['uth-pre-k7', ['K♠', '7♦']], ['uth-pre-22', ['2♠', '2♦']]]) {
    const r = uthPre(hand.map(pc));
    out.push({ id, game: 'uth', kind: 'cards', cardW: 200, rows: [{ key: 'you', cards: hand.map(show) }], choices: ['raise4', 'check'], answer: r ? 'raise4' : 'check', phase: 'pre' });
  }
  { const hand = ['A♣', '6♦'], flop = ['6♠', 'K♥', '2♣']; const [r] = uthFlop(hand.map(pc), flop.map(pc));
    out.push({ id: 'uth-flop-paire', game: 'uth', kind: 'cards', cardW: 156, rows: [{ key: 'flop', cards: flop.map(show) }, { key: 'you', cards: hand.map(show) }], choices: ['raise2', 'check'], answer: r ? 'raise2' : 'check', phase: 'flop' }); }
  // Mises
  out.push(bets('bets-baccarat', ['roulAm', 'pass', 'banque']));
  out.push(bets('bets-blackjack', ['roulEu', 'field', 'bjBase']));
  out.push(bets('bets-tcp', ['pairPlus', 'tcpAnte', 'roulAm']));
  // Mythes
  const ins = bet(...BETKEYS.ins), base = bet(...BETKEYS.bjBase);
  out.push({ id: 'myth-assurance', game: 'myth', kind: 'myth', choices: ['yes', 'no'], answer: 'no', nums: { ins } });
  out.push({ id: 'myth-rouge', game: 'myth', kind: 'myth', choices: ['yes', 'no'], answer: 'no', nums: { red: 18 / 37 * 100 } });
  out.push({ id: 'myth-strategie', game: 'myth', kind: 'myth', choices: ['yes', 'no'], answer: 'no', nums: { base } });
  // garde-fou : quelques réponses attendues (si l'appli change, on le saura)
  const A = Object.fromEntries(out.map(s => [s.id, s.answer]));
  assert.deepEqual([A['bj-16-10'], A['bj-8-8-as'], A['bj-as-7-9'], A['bj-11-6'], A['bj-12-3'], A['bj-10-10-6']], ['H', 'P', 'H', 'D', 'H', 'S']);
  assert.deepEqual([A['tcp-q64'], A['tcp-q63'], A['uth-pre-k7'], A['uth-pre-22'], A['uth-flop-paire']], ['play', 'fold', 'raise4', 'check', 'raise2']);
  assert.equal(A['s21-11-10'], 'H');
  assert.deepEqual([A['bets-baccarat'], A['bets-blackjack'], A['bets-tcp']], ['banque', 'bjBase', 'tcpAnte']);
  return out;
}
