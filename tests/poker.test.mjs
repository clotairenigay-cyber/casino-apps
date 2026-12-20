// Tests des évaluateurs de mains et des règles des jeux de table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evalN, eval3, catOf, shuffled } from '../src/pk/cards.js';
import { uthPre, uthSettle, tcpPlay, tcpSettle } from '../src/tb/rules.js';

// Cartes : rang 0 = 2 … 12 = As ; couleur 0-3. c(rang, couleur)
const c = (r, s) => r * 4 + s;
const R = { 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7, T: 8, J: 9, Q: 10, K: 11, A: 12 };
const h = str => str.split(' ').map(x => c(R[x[0]], 'shdc'.indexOf(x[1])));

test('catégories à 7 cartes', () => {
  assert.equal(catOf(evalN(h('As Ks Qs Js Ts 2h 3d'))), 8);
  assert.equal(catOf(evalN(h('9h 9s 9d 9c 2h 3d 5c'))), 7);
  assert.equal(catOf(evalN(h('9h 9s 9d 4c 4h 3d 5c'))), 6);
  assert.equal(catOf(evalN(h('2h 7h 9h Jh Kh 3d 5c'))), 5);
  assert.equal(catOf(evalN(h('Ah 2s 3d 4c 5h 9d Kc'))), 4); // quinte blanche (roue)
  assert.equal(catOf(evalN(h('7h 7s 7d 2c 4h 9d Kc'))), 3);
  assert.equal(catOf(evalN(h('7h 7s 4d 4c 2h 9d Kc'))), 2);
  assert.equal(catOf(evalN(h('7h 7s 4d 5c 2h 9d Kc'))), 1);
  assert.equal(catOf(evalN(h('7h Qs 4d 5c 2h 9d Kc'))), 0);
});
test('départage', () => {
  assert.ok(evalN(h('Ah 2s 3d 4c 5h')) < evalN(h('2h 3s 4d 5c 6h')), 'la roue est la plus petite quinte');
  assert.ok(evalN(h('Kh Ks 4d 4c 9h')) > evalN(h('Qh Qs Jd Jc Ah')), 'double paire : la plus haute paire décide');
  assert.ok(evalN(h('Ah As 9d 5c 3h')) > evalN(h('Ah Ad 9s 5d 2c')), 'kicker');
  assert.equal(evalN(h('Ah As 9d 5c 3h')), evalN(h('Ac Ad 9s 5d 3c')), 'égalité exacte');
});
test('fréquences à 7 cartes proches des valeurs connues', () => {
  const N = 60000, f = new Array(9).fill(0);
  for (let i = 0; i < N; i++) f[catOf(evalN(shuffled().slice(0, 7)))]++;
  const ref = [17.41, 43.82, 23.5, 4.83, 4.62, 3.03, 2.6, 0.168, 0.031];
  for (const k of [0, 1, 2, 3, 4, 5, 6]) assert.ok(Math.abs(f[k] / N * 100 - ref[k]) < 0.8, `catégorie ${k}`);
});
test('Three Card Poker : ordre des mains et règle Dame-6-4', () => {
  assert.ok(eval3(h('2h 3s 4d')) > eval3(h('2h 7h Jh')), 'la quinte bat la couleur');
  assert.ok(eval3(h('Ah 2s 3d')) < eval3(h('2h 3s 4d')), 'A-2-3 est la plus petite quinte');
  assert.equal(tcpPlay(h('Qh 6s 4d')), true);
  assert.equal(tcpPlay(h('Qh 6s 3d')), false);
  assert.equal(tcpPlay(h('2h 2s 3d')), true);
  assert.equal(tcpSettle(h('Kh 9s 4d'), h('Jh 9d 2c'), true), 1, 'croupier non qualifié : ante payée, mise Jouer rendue');
  assert.equal(tcpSettle(h('7h 7s 4d'), h('Kh 9d 2c'), true), 2);
  assert.equal(tcpSettle(h('Kh 8s 4d'), h('Kd 9d 2c'), false), -1);
});
test('Ultimate Texas Hold’em : relance avant le flop et paiement', () => {
  assert.equal(uthPre(h('Ah 2s')), true);
  assert.equal(uthPre(h('2h 2s')), false);
  assert.equal(uthPre(h('3h 3s')), true);
  assert.equal(uthPre(h('Kh 4s')), false);
  assert.equal(uthPre(h('Kh 4h')), true);
  assert.equal(uthPre(h('Jh Ts')), true);
  assert.equal(uthPre(h('Jh 9s')), false);
  // Quinte flush royale, croupier non qualifié : ante rendue, mise 4 + blinde 500
  assert.equal(uthSettle(h('Ah Kh'), h('2c 7d'), h('Qh Jh Th 3s 4s'), 4), 504);
  // Croupier qualifié (paire de 4) : ante 1 + mise 4 + blinde 500
  assert.equal(uthSettle(h('Ah Kh'), h('4c 7d'), h('Qh Jh Th 3s 4s'), 4), 505);
  assert.equal(uthSettle(h('Ah Kh'), h('2c 7d'), h('Qd Jd 9s 3s 4c'), 0), -2);
});
