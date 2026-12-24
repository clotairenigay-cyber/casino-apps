import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => '{"lang":"fr"}', setItem() {} };
const { UP, code, best } = await import('../src/bj/strategy.js');
const { bjWhy, bjReason, bjKey, bust } = await import('../src/bj/why.js');
const { missLabel } = await import('../src/go/label.js');
const { canReview, missKey } = await import('../src/go/rev.js');
const { POS, inRange } = await import('../src/pk/ranges.js');
const { preWhy } = await import('../src/pk/why.js');
const { classOf } = await import('../src/pk/cards.js');
const { uthPre, uthPreWhy } = await import('../src/tb/rules.js');
const { PAYTABLES } = await import('../src/vp/engine.js');
const { vpKey, machKey, machPair, machWhy, holdQ } = await import('../src/vp/quiz.js');
const { getSet, addTo, resetSet } = await import('../src/bj/set.js');
const { makeQ } = await import('../src/go/review.js');

const bad = /undefined|NaN|\{|\|/;
const deals = function* () { for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) yield [a, b]; };

test('blackjack : chaque main a une règle et une raison, vraies pour la réponse', () => {
  for (const rules of [{}, { surr: true }, { h17: true, surr: true }, { das: false }]) for (const up of UP) {
    const ui = UP.indexOf(up), all = [];
    for (let v = 5; v <= 20; v++) all.push(['h', v]); for (let v = 2; v <= 9; v++) all.push(['s', v]); for (let v = 2; v <= 11; v++) all.push(['p', v]);
    for (const [t, v] of all) {
      const q = { t, v, up }, a = best(t, v, ui, rules), r = bjReason(q, a, rules);
      assert.ok(r.length > 20 && !bad.test(bjWhy(q, a, rules)), `${t}${v}/${up} ${r}`);
      if (/carte faible/.test(r)) assert.ok(up <= 6);
      if (/carte forte/.test(r)) assert.ok(up >= 7);
      if (/Si tu ne peux pas doubler/.test(r)) assert.equal(code(t, v, ui, rules), 'd');
      if (/Aucune carte/.test(r)) assert.ok(t !== 's' && (t === 'p' ? 2 * v : v) <= 11);
    }
  }
  assert.equal(Math.round(bust(12) * 100), 31); assert.equal(Math.round(bust(16) * 100), 62);
});
test('blackjack à la table : une erreur devient une question de révision avec la même réponse', () => {
  assert.equal(bjKey({ t: 'h', v: 16, up: 7 }, 'H'), 'bj|h16|7');
  assert.equal(bjKey({ t: 'h', v: 16, up: 10 }, 'S'), null); // écart au compte
  assert.equal(bjKey({ t: 's', v: 10, up: 7 }, 'S'), null);
});
test('Video Poker : les erreurs sont nommées, révisables, et ne gonflent pas la sauvegarde', () => {
  for (const x of PAYTABLES) {
    const k = vpKey(x.id, [50, 3, 12, 7, 20]);
    assert.ok(canReview(k), k); assert.equal(missKey(k), 'vp|' + x.id);
    for (const y of [k, missKey(k)]) { assert.ok(missLabel(y), y); assert.ok(!bad.test(missLabel(y).name)); assert.ok(makeQ(y)); }
    for (const y of PAYTABLES) if (y.game === x.game && y.id !== x.id && y.ret !== x.ret) {
      const m = machKey([x, y]); assert.ok(canReview(m) && missLabel(m) && makeQ(m), m); assert.equal(machPair(m).length, 2);
      assert.ok(!bad.test(machWhy([x, y])), machWhy([x, y]));
    }
  }
  assert.equal(makeQ('vp|inconnue'), null);
});
test('Video Poker en question : la meilleure tenue et deux erreurs différentes', async () => {
  const q = holdQ([48, 44, 40, 36, 1], PAYTABLES[0].id, .3, .7); await q.prep();
  assert.equal(new Set(q.opts.map(o => o.mask)).size, 3); assert.equal(q.opts.reduce((a, b) => (a.ev > b.ev ? a : b)).mask, +q.good);
});
test('préflop : places emboîtées, et une explication qui ne contredit jamais la réponse', () => {
  const order = POS.map(p => p[0]);
  assert.deepEqual(order, ['utg', 'hj', 'co', 'btn', 'sb']);
  for (const h of deals()) {
    const c = classOf(...h), i = order.map(p => inRange(p, c));
    assert.ok((!i[0] || i[1]) && (!i[1] || i[2]) && (!i[2] || i[3]) && (!i[4] || i[3]), c);
    order.forEach((p, k) => {
      const w = preWhy(p, h); assert.ok(!bad.test(w), w);
      if (i[k]) assert.match(w, /on relance dès|assez forte/); else assert.match(w, /trop faible|trop tôt|pas en petite blinde/);
    });
  }
});
test('Ultimate avant le flop : la raison dit la même chose que la réponse', () => {
  const V = { 3: 5, 4: 6, 6: 8, 8: 10 };
  for (const h of deals()) {
    const w = uthPreWhy(h), x = Math.max(...h.map(c => c >> 2)), y = Math.min(...h.map(c => c >> 2)); assert.ok(!bad.test(w), w);
    let say = /on mise/.test(w);
    const m = w.match(/être un (\d+) ou mieux/); if (m) { assert.ok(Object.values(V).includes(+m[1])); say = y + 2 >= +m[1]; }
    assert.equal(!!uthPre(h), say, `${x} ${y} ${w}`);
  }
});
test('séries de 20 : chaque exercice a la sienne', () => {
  const S = {}; for (let i = 0; i < 25; i++) addTo('pre', null, 'pk|pre|sb', i % 2 === 0, S);
  assert.deepEqual([getSet('pre', S).n, getSet('pre', S).ok, getSet('pre', S).m.length, getSet('duel', S).n], [20, 10, 1, 0]);
  resetSet('pre', S); assert.equal(getSet('pre', S).n, 0);
});
