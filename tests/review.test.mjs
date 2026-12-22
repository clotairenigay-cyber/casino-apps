// Révision espacée (src/go/rev.js) et objectifs de la semaine (src/go/weekly.js) : logique pure, date injectée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { noteResult, dueCount, dueList, summary, sessionKeys, logReview, ensure, addDays, daysBetween, canReview, GAPS, MASTER } from '../src/go/rev.js';
import { weekOf, pick, ensureWeek, goals, claim, POOL } from '../src/go/weekly.js';
import { makeQ, s21Cards } from '../src/go/review.js';
import { s21Best } from '../src/s21/strat.js';

const D0 = '2026-12-14'; // un lundi

test('dates', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(daysBetween('2026-12-14', '2026-12-28'), 14);
  assert.equal(weekOf('2026-12-20').id, '2026-12-14', 'dimanche : semaine du lundi précédent');
  assert.equal(weekOf('2026-12-21').id, '2026-12-21');
  assert.equal(weekOf('2026-12-14').left, 6);
  assert.equal(weekOf('2026-12-20').left, 0);
});

test('clés reconnues', () => {
  for (const k of ['bj|h16|10', 'bj|s7|11', 'bj|p8|2', 's21|h16/3|10', 's21|s18/5|1', 's21|p9|7', 'dev|16v10', 'tcp', 'bets', 'uth|flop', 'pk|pre|btn', 'pk|outs'])
    assert.ok(canReview(k), k);
  for (const k of [undefined, '', 'pk|duel', 'vp', 'bj|x|y']) assert.ok(!canReview(k), String(k));
});

test('amorçage depuis st.miss', () => {
  const S = { miss: { 'bj|h16|10': 3, 's21|h16/3|10': 1, 'pk|duel': 4 } };
  ensure(S, D0);
  assert.deepEqual(Object.keys(S.rev).sort(), ['bj|h16|10', 's21|h16/3|10']);
  assert.equal(dueCount(S, D0), 2);
  assert.equal(dueList(S, D0)[0], 'bj|h16|10', 'la plus ratée d’abord');
  // une seule fois : une nouvelle erreur dans st.miss n'ajoute rien sans noteResult
  S.miss['bj|h12|2'] = 1; ensure(S, D0);
  assert.equal(Object.keys(S.rev).length, 2);
});

test('espacement 1, 3, 7, 14 jours puis maîtrise ; une erreur remet à zéro', () => {
  const S = {}, k = 'bj|h12|3';
  let d = D0;
  noteResult(false, k, S, d);
  assert.equal(S.rev[k].b, 0); assert.equal(S.rev[k].due, d);
  assert.equal(dueCount(S, d), 1);
  const gaps = [];
  for (let i = 0; i < 4; i++) {
    noteResult(true, k, S, d);
    const g = daysBetween(d, S.rev[k].due); gaps.push(g);
    assert.equal(dueCount(S, d), 0, 'plus due le jour même');
    // réussie avant l'échéance : ne compte pas
    noteResult(true, k, S, addDays(d, g - 1 >= 0 ? Math.max(0, g - 1) : 0));
    d = S.rev[k].due;
  }
  assert.deepEqual(gaps, [1, 3, 7, 14]);
  assert.ok(S.rev[k].b >= MASTER, 'maîtrisée après 4 réussites espacées');
  assert.equal(S.rev[k].mAt, addDays(D0, 11));
  assert.equal(summary(S, d).mastered, 1);
  noteResult(false, k, S, d);
  assert.equal(S.rev[k].b, 0); assert.equal(S.rev[k].due, d); assert.equal(S.rev[k].m, 2);
  assert.equal(summary(S, d).mastered, 0);
  assert.equal(GAPS[MASTER], 14);
});

test('une bonne réponse sur une situation inconnue ne l’ajoute pas', () => {
  const S = {};
  assert.equal(noteResult(true, 'bj|h16|10', S, D0), null);
  assert.equal(Object.keys(S.rev).length, 0);
  assert.equal(noteResult(false, 'pk|duel', S, D0), null);
});

test('séance : au plus 15, jamais deux du même jeu collées si possible', () => {
  const S = {};
  for (let v = 12; v <= 17; v++) for (const u of [2, 7, 10]) noteResult(false, `bj|h${v}|${u}`, S, D0);
  noteResult(false, 'tcp', S, D0); noteResult(false, 'uth|pre', S, D0); noteResult(false, 's21|h16/3|10', S, D0);
  const ks = sessionKeys(S, D0);
  assert.equal(ks.length, 15);
  assert.equal(new Set(ks).size, 15);
  const g = ks.map(k => k.split('|')[0]);
  assert.ok(['tcp', 'uth', 's21'].every(x => g.includes(x)), 'tous les jeux sont dans la séance : ' + g.join(','));
  assert.ok(g[0] !== g[1] && g[1] !== g[2], 'jeux alternés au début : ' + g.join(','));
});

test('chaque clé devient une question jouable et cohérente', () => {
  for (const k of ['bj|h16|10', 'bj|s7|11', 'bj|p8|2', 'bj|h5|6', 'bj|h19|10', 's21|h16/3|10', 's21|s18/5|1', 's21|p9|7', 's21|h12/2|4',
    'dev|16v10', 'dev|ins', 'tcp', 'bets', 'uth|pre', 'uth|flop', 'uth|river', 'pk|pre|utg', 'pk|outs', 'pk|pct', 'pk|call']) {
    const q = makeQ(k);
    assert.ok(q, k);
    assert.ok(typeof q.good === 'string' && q.good.length, k + ' : bonne réponse');
    assert.match(q.table(), /\S/, k);
    assert.ok(q.acts().includes(`"${q.good}"`), k + ' : la bonne réponse a un bouton');
    assert.ok(q.why().length > 5, k + ' : explication');
  }
});

test('Spanish 21 : les cartes refont bien la main de la clé', () => {
  for (const [tot, soft, n] of [[16, false, 3], [18, true, 5], [12, false, 2], [14, true, 4], [20, false, 5]]) {
    const cs = s21Cards(tot, soft, n);
    assert.equal(cs.length, n);
    let s = cs.reduce((a, c) => a + c, 0); const ace = cs.includes(1), sf = ace && s + 10 <= 21; if (sf) s += 10;
    assert.equal(s, tot); assert.equal(sf, soft);
  }
  const q = makeQ('s21|h16/3|10');
  assert.equal(q.good, s21Best(16, false, 3, 10, null));
});

test('objectifs : 3 par semaine, déterministes, familles différentes', () => {
  const a = pick('2026-12-14', {}), b = pick('2026-12-14', {}), c = pick('2026-12-21', {});
  assert.deepEqual(a, b); assert.equal(a.length, 3);
  const fam = id => POOL.find(p => p[0] === id)[1];
  assert.equal(new Set(a.map(fam)).size, 3);
  assert.ok(!a.some(id => fam(id) === 'rev'), 'pas d’objectif de révision sans file');
  let differ = false; for (let w = 0; w < 6; w++) if (pick(addDays('2026-12-21', 7 * w), {}).join() !== a.join()) differ = true;
  assert.ok(differ, 'les objectifs changent d’une semaine à l’autre');
  assert.equal(c.length, 3);
});

test('objectifs : progression, récompense une seule fois, nouvelle semaine', () => {
  const S = { bank: 1000, vpBank: 1000, vpN: 10, hist: {}, dailyLog: {} };
  ensureWeek(S, D0);
  S.week.goals = ['ok100', 'vp50', 'daily3'];
  S.hist['2026-12-13'] = [500, 500]; // la veille du lundi : ne compte pas
  S.hist['2026-12-15'] = [60, 70]; S.hist['2026-12-16'] = [45, 50];
  S.vpN = 40; S.vpHands = 25; // +55 depuis le début de semaine
  S.dailyLog['2026-12-15'] = { score: 15, time: 1 };
  let G = goals(S, '2026-12-16');
  assert.deepEqual(G.map(g => [g.id, g.cur, g.done]), [['ok100', 100, true], ['vp50', 50, true], ['daily3', 1, false]]);
  const r = claim('ok100', S, '2026-12-16');
  assert.ok(r && r.xp > 0);
  assert.equal(S.bank, 1000, 'jamais d’argent, même fictif, en récompense');
  assert.equal(claim('ok100', S, '2026-12-16'), null, 'pas deux fois');
  assert.equal(claim('daily3', S, '2026-12-16'), null, 'pas avant d’être rempli');
  G = goals(S, '2026-12-17');
  assert.ok(G[0].claimed);
  // semaine suivante : tout repart de zéro
  G = goals(S, '2026-12-21');
  assert.equal(S.week.id, '2026-12-21');
  assert.ok(G.every(g => !g.claimed && !g.done));
});

test('objectif révisions : compte les réponses en séance de la semaine', () => {
  const S = {};
  for (let i = 0; i < 12; i++) noteResult(false, 'bj|h' + (5 + i) + '|10', S, D0);
  ensureWeek(S, D0); S.week.goals = ['rev20', 'master5', 'days4'];
  for (let i = 0; i < 25; i++) logReview(S, i < 5 ? '2026-12-13' : '2026-12-15');
  const G = goals(S, '2026-12-15');
  assert.equal(G[0].cur, 20); assert.ok(G[0].done);
  assert.equal(G[1].cur, 0);
});
