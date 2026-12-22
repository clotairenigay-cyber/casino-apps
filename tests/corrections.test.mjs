import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => '{"lang":"fr"}', setItem() {} }; // les phrases vérifiées sont en français
const { missLabel } = await import('../src/go/label.js');
const { canReview } = await import('../src/go/rev.js');
const { s21Best, UPV } = await import('../src/s21/strat.js');
const { s21Why, bust } = await import('../src/s21/why.js');
const { curSet, addHand, newSet, weakest, SET } = await import('../src/bj/set.js');
const { build, WARM, N } = await import('../src/go/dailyq.js');
const { DEVS } = await import('../src/pro/devdata.js');
const { seeded } = await import('../src/progress.js');

/** Toutes les mains de Spanish 21 possibles, avec leur clé. */
function* hands() {
  for (const up of UPV) {
    for (let v = 1; v <= 10; v++) yield [{ t: v === 1 ? 12 : 2 * v, soft: v === 1, n: 2, pair: v }, up, `s21|p${v}|${up}`];
    for (let n = 2; n <= 5; n++) {
      for (let t = 8; t <= 20; t++) yield [{ t, soft: false, n, pair: null }, up, `s21|h${t}/${n}|${up}`];
      for (let t = 13; t <= 20; t++) yield [{ t, soft: true, n, pair: null }, up, `s21|s${t}/${n}|${up}`];
    }
  }
}
test('statistiques : chaque situation a un nom lisible, jamais une clé interne', () => {
  const keys = ['tcp', 'bets', 'uth|pre', 'uth|flop', 'uth|river', 'pk|outs', 'pk|pct', 'pk|call', 'pk|duel', ...['utg', 'hj', 'co', 'btn', 'sb'].map(p => 'pk|pre|' + p), ...DEVS.map(d => 'dev|' + d.id)];
  for (const [, , k] of hands()) keys.push(k);
  for (const u of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) { for (let v = 5; v <= 19; v++) keys.push(`bj|h${v}|${u}`); for (let v = 2; v <= 9; v++) keys.push(`bj|s${v}|${u}`); for (let v = 2; v <= 11; v++) keys.push(`bj|p${v}|${u}`); }
  for (const k of keys) {
    const l = missLabel(k); assert.ok(l, k);
    assert.ok(!/[|]|undefined|NaN|\{/.test(l.name + l.tip + l.game), k + ' → ' + l.name + ' ' + l.tip);
    if (k !== 'pk|duel') assert.ok(canReview(k), k);
  }
  assert.equal(missLabel('s21|h19/3|5').name, '19 dur · 3 cartes contre 5');
  assert.equal(missLabel('inconnu|x'), null);
});
test('Spanish 21 : la raison dépend de la décision et n’en contredit aucune', () => {
  const by = {};
  for (const [h, up] of hands()) {
    const a = s21Best(h.t, h.soft, h.n, up, h.pair), w = s21Why(h, a, up, 'x').split('<br>')[1];
    assert.ok(w && !/undefined|NaN|\{/.test(w), JSON.stringify(h) + up);
    (by[w.replace(/\d+/g, '#')] ||= new Set()).add(a);
    if (/ne te fait jamais dépasser|jamais dépasser/.test(w)) assert.ok(h.soft);
    if (/Aucune carte/.test(w)) assert.ok(!h.soft && h.t <= 11);
    if (/baisser plus souvent/.test(w)) assert.ok(h.soft && h.t >= 18, JSON.stringify(h));
  }
  for (const [w, s] of Object.entries(by)) assert.equal(s.size, 1, w);
  assert.equal(bust(11), 0); assert.equal(Math.round(bust(19) * 100), 83); assert.equal(bust(17), 8 / 12);
});
test('série de 20 : compteur, reprise des premières mains, point faible', () => {
  const S = { n: 4, ok: 3, cat: { h: [3, 4] } };
  assert.equal(curSet(S).n, 4);
  for (let i = 0; i < 20; i++) addHand(i % 2 ? 's' : 'h', 'bj|s3|' + i, i % 2 === 0, S);
  assert.equal(S.bjSet.n, SET); assert.equal(S.bjSet.ok, 11); assert.equal(weakest(S.bjSet), 's');
  assert.deepEqual(S.cat, { h: [3, 4] });
  newSet(S); assert.equal(curSet(S).n, 0); assert.equal(weakest(S.bjSet), null);
});
test('échauffement : 12 questions, 2 par jeu ; le défi officiel ne change pas', () => {
  const w = build(seeded('btc-warm-2026-12-22'), WARM), c = {};
  w.forEach(q => { c[q.g] = (c[q.g] || 0) + 1; });
  assert.equal(w.length, 12); assert.deepEqual(Object.values(c), Array(6).fill(2)); assert.ok(w.every((q, i) => !i || q.g !== w[i - 1].g));
  assert.equal(build(seeded('btc-2026-12-22')).length, N);
});
