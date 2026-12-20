// Cours : structure des leçons et réponses vérifiées par les moteurs de l'appli.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/go/cours-data.js';
import { best, UP, ACT } from '../src/bj/strategy.js';
import { hilo } from '../src/bj/cards.js';
import { S21 } from '../src/s21/data.js';
import { settle, newHand } from '../src/s21/game.js';
import { allHolds, tableById, RANKS, SUITS } from '../src/vp/engine.js';
import { uthPre, uthFlop, uthRiver, uthSettle, tcpPlay, tcpSettle } from '../src/tb/rules.js';
import { BETS } from '../src/tb/bets.js';

const N = s => RANKS.indexOf(s.slice(0, -1)) * 4 + SUITS.indexOf(s.slice(-1));
const V = s => (r => r === 'A' ? 11 : 'JQK'.includes(r) ? 10 : +r)(s.slice(0, -1));
const s21 = (r, tot, soft, n, up, pair) => { const T = S21[r][up]; if (pair && n === 2) return T.pair[pair]; return soft ? T.soft[tot][Math.min(6, n)] : T.hard[Math.max(5, tot)][Math.min(6, n)]; };

test('cours : 5 à 8 leçons par jeu, ids uniques, une bonne réponse valide', () => {
  assert.equal(GAMES.length, 7);
  for (const g of GAMES) {
    assert.ok(g.lessons.length >= 5 && g.lessons.length <= 8, g.id);
    assert.equal(new Set(g.lessons.map(l => l.id)).size, g.lessons.length, g.id);
    assert.match(g.go, /^#\w+-\w+$/);
    for (const l of g.lessons) {
      assert.ok(l.title && l.body && l.q && l.why, g.id + ' ' + l.id);
      assert.ok(l.o.length >= 2 && l.o.length <= 3 && l.a >= 0 && l.a < l.o.length, g.id + ' ' + l.id);
      assert.equal(new Set(l.o).size, l.o.length, 'options distinctes ' + l.id);
      if (l.go) assert.match(l.go, /^#\w+-\w+$/);
    }
  }
  assert.equal(GAMES[0].lessons[0].link[0], '#go-learn');
});

test('cours : chaque réponse vérifiée par le moteur', () => {
  let n = 0;
  for (const g of GAMES) for (const l of g.lessons) {
    const c = l.check; if (!c) continue; n++;
    const ans = l.o[l.a], id = g.id + ' ' + l.id;
    if (c.bj) for (const r of [{}, { h17: true }, { surr: true }, { h17: true, surr: true }]) {
      const [tt, v, up] = c.bj; assert.equal(ans, ACT[best(tt, v, UP.indexOf(up), r)][0], id);
    }
    if (c.hilo !== undefined) { const s = l.v.cards.reduce((a, x) => a + hilo(V(x)), 0); assert.equal(s, c.hilo); assert.equal(ans, '+1'); }
    if (c.s21) for (const r of ['h17', 's17']) {
      assert.equal(s21(r, ...c.s21), 'H', id + ' ' + r); assert.equal(ans, ACT.H[0]);
      if (c.s21two) assert.equal(s21(r, ...c.s21two.slice(0, 4)), c.s21two[4], id + ' 2 cartes ' + r);
    }
    if (c.s21win21) { const h = newHand(1); h.cards = l.v.p.map(x => ({ r: x.slice(0, -1), s: x.slice(-1), v: V(x) })); assert.equal(settle(h, { cards: l.v.d.map(x => ({ r: x.slice(0, -1), v: V(x) })) }).res, 'win21'); }
    if (c.s21double) { const h = newHand(1); h.cards = ['2♠', '3♥', '4♦', '5♣', '7♠'].map(x => ({ r: x.slice(0, -1), s: x.slice(-1), v: V(x) })); h.doubled = true; h.bet = 2; const r = settle(h, { cards: [{ v: 10 }, { v: 9 }] }); assert.equal(r.net, 2); assert.equal(r.res, 'win21'); }
    if (c.vp) { const h = l.v.cards.map(N), b = allHolds(h, tableById('job-9-6'))[0]; assert.deepEqual([0, 1, 2, 3, 4].filter(i => b.mask >> i & 1), c.vp, id); }
    if (c.uthPre) assert.equal(uthPre(c.uthPre[0].map(N)), c.uthPre[1]);
    if (c.uthFlop) assert.equal(uthFlop(c.uthFlop[0].map(N), c.uthFlop[1].map(N))[0], c.uthFlop[2]);
    if (c.uthRiver) assert.equal(uthRiver(c.uthRiver[0].map(N), c.uthRiver[1].map(N)).bet, c.uthRiver[2]);
    if (c.uthBlind) { // deux paires gagnantes contre une paire du croupier : relance 1 + ante 1 + blinde 0
      const b = ['K♣', '9♥', '2♦', '7♠', '4♣'].map(N);
      assert.equal(uthSettle(['K♠', '9♦'].map(N), ['2♥', 'J♣'].map(N), b, 1), 2);
    }
    if (c.tcpPlay) assert.equal(tcpPlay(c.tcpPlay[0].map(N)), c.tcpPlay[1]);
    if (c.tcpSettle) assert.equal(tcpSettle(c.tcpSettle[0].map(N), c.tcpSettle[1].map(N), true), c.tcpSettle[2]);
    if (c.lose) assert.equal(Math.round(c.lose[0] * BETS[c.lose[1]][2] / 100), c.lose[2]);
    if (c.zero !== undefined) assert.equal(BETS[c.zero][2], 0);
  }
  assert.ok(n >= 18, 'vérifications : ' + n);
});

test('cours : valeurs reprises de l’appli', () => {
  assert.equal(BETS[0][2], 2.70); assert.equal(BETS[1][2], 5.26); assert.equal(BETS[13][2], 1.06);
  assert.equal(BETS[18][0], 'Three Card Poker'); assert.equal(BETS[16][0], 'Blackjack');
  assert.equal(Math.round(1000 * BETS[0][2] / 100), 27);
  assert.equal(tableById('job-9-6').ret, 99.54); assert.equal(tableById('job-8-5').ret, 97.30);
});
