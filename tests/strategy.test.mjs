// Tests des stratégies de base (blackjack et Spanish 21).
import test from 'node:test';
import assert from 'node:assert/strict';
import { best, UP } from '../src/bj/strategy.js';
import { S21 } from '../src/s21/data.js';

const ui = u => UP.indexOf(u);
test('blackjack : cases connues de la charte (S17)', () => {
  assert.equal(best('h', 16, ui(10), {}), 'H');
  assert.equal(best('h', 16, ui(10), { surr: true }), 'R');
  assert.equal(best('h', 12, ui(4), {}), 'S');
  assert.equal(best('h', 12, ui(2), {}), 'H');
  assert.equal(best('h', 11, ui(10), {}), 'D');
  assert.equal(best('s', 7, ui(9), {}), 'H');
  assert.equal(best('p', 8, ui(11), {}), 'P');
  assert.equal(best('p', 10, ui(6), {}), 'S');
});
test('Spanish 21 : table complète et cases publiées', () => {
  for (const r of ['h17', 's17']) for (const up of [2, 3, 4, 5, 6, 7, 8, 9, 10, 1]) {
    const T = S21[r][up];
    for (let t = 5; t <= 21; t++) for (const n of [2, 3, 4, 5, 6]) assert.match(T.hard[t][n], /^[HSDR]$/);
    for (let t = 13; t <= 21; t++) for (const n of [2, 3, 4, 5, 6]) assert.match(T.soft[t][n], /^[HSDR]$/);
    for (let p = 1; p <= 10; p++) assert.match(T.pair[p], /^[HSDPR]$/);
  }
  const H = S21.h17;
  assert.equal(H[2].hard[12][2], 'H', '12 : toujours tirer');
  assert.equal(H[6].hard[13][2], 'S');
  assert.equal(H[6].hard[13][4], 'H', '13 contre 6 : tirer avec 4 cartes');
  assert.equal(H[1].hard[16][2], 'R');
  assert.equal(H[1].pair[1], 'P');
  assert.equal(H[9].soft[18][2], 'H', 'As-7 contre 9 : tirer');
});
