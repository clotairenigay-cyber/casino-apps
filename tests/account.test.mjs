// Comptes joueurs : fusion de la progression appareil/nuage, pseudos, clé de tri du classement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeState, cloudState, dailyKey, weekXp, touchWeek, MAX_MS } from '../src/sync.js';
import { pseudoError, enabled, onAccount, emit } from '../src/account.js';
import { FIREBASE } from '../src/firebase-config.js';

test('les comptes sont actifs seulement si la configuration Firebase est remplie', () => {
  assert.equal(enabled(), !!FIREBASE);
  if (FIREBASE) for (const k of ['apiKey', 'authDomain', 'projectId', 'appId']) assert.ok(FIREBASE[k], k);
});

test('fusion : max des XP et compteurs, union des badges, diplômes et défis', () => {
  const local = { savedAt: 100, xp: 1200, n: 300, ok: 250, theme: 'light', badges: { first: '2026-12-01', d100: '2026-12-10' },
    dailyLog: { '2026-12-18': { score: 15, time: 90000 }, '2026-12-19': { score: 12, time: 80000 } },
    exams: { bj: { best: 80, n: 3, passedAt: null } }, hist: { '2026-12-19': [10, 12] }, bank: 900, h17: true };
  const cloud = { savedAt: 200, xp: 900, n: 500, ok: 100, theme: 'dark', badges: { first: '2026-11-20', royal: '2026-12-02' },
    dailyLog: { '2026-12-17': { score: 20, time: 70000 }, '2026-12-19': { score: 18, time: 99000 } },
    exams: { bj: { best: 95, n: 1, passedAt: 1700 }, vp: { best: 92, n: 1, passedAt: 1800 } }, hist: { '2026-12-19': [7, 20], '2026-12-18': [3, 4] }, bank: 1500, h17: false };
  const m = mergeState(local, cloud);
  assert.equal(m.xp, 1200); assert.equal(m.n, 500); assert.equal(m.ok, 250);
  assert.equal(m.theme, 'light', 'réglage de l’appareil gardé');
  assert.deepEqual(m.badges, { first: '2026-11-20', d100: '2026-12-10', royal: '2026-12-02' });
  assert.deepEqual(Object.keys(m.dailyLog).sort(), ['2026-12-17', '2026-12-18', '2026-12-19']);
  assert.equal(m.dailyLog['2026-12-19'].score, 18);
  assert.equal(m.exams.bj.best, 95); assert.equal(m.exams.bj.n, 3); assert.equal(m.exams.bj.passedAt, 1700); assert.ok(m.exams.vp);
  assert.deepEqual(m.hist['2026-12-19'], [10, 20]); assert.deepEqual(m.hist['2026-12-18'], [3, 4]);
  assert.equal(m.bank, 1500, 'solde fictif : le plus récent'); assert.equal(m.h17, false, 'réglage de jeu : le plus récent');
  assert.equal(m.savedAt, 200);
});

test('fusion : le plus récent pour le reste, symétrique pour les compteurs', () => {
  const a = { savedAt: 300, bank: 700, vpTable: 'dw', xp: 50 }, b = { savedAt: 100, bank: 2000, vpTable: 'job-9-6', xp: 80 };
  const m = mergeState(a, b);
  assert.equal(m.bank, 700); assert.equal(m.vpTable, 'dw'); assert.equal(m.xp, 80);
  assert.equal(mergeState(b, a).xp, 80);
});

test('fusion : série de jours, révision espacée, objectifs de la semaine, temps de paquet', () => {
  const a = { savedAt: 1, lastDay: '2026-12-19', dayStreak: 4, dayBest: 9, rev: { k1: { b: 2, m: 1, k: 2 }, k2: { b: 0, m: 1, k: 0 } },
    week: { id: '2026-12-14', base: { bj: 10, vp: 5 }, claimed: { ok100: '2026-12-15' }, seen: { bj: 1 } }, deckBest: { 0: 41000 }, xpWk: { w: '2026-12-14', base: 500 } };
  const b = { savedAt: 2, lastDay: '2026-12-20', dayStreak: 2, dayBest: 6, rev: { k1: { b: 4, m: 1, k: 5, mAt: '2026-12-20' }, k3: { b: 1, m: 2, k: 1 } },
    week: { id: '2026-12-14', base: { bj: 4, vp: 8 }, claimed: { daily3: '2026-12-18' }, seen: { vp: 1 } }, deckBest: { 0: 38000 }, xpWk: { w: '2026-12-14', base: 300 } };
  const m = mergeState(a, b);
  assert.equal(m.lastDay, '2026-12-20'); assert.equal(m.dayStreak, 2); assert.equal(m.dayBest, 9);
  assert.equal(m.rev.k1.b, 4); assert.ok(m.rev.k2 && m.rev.k3);
  assert.deepEqual(m.week.base, { bj: 4, vp: 5 }); assert.deepEqual(Object.keys(m.week.claimed).sort(), ['daily3', 'ok100']);
  assert.equal(m.deckBest[0], 38000);
  assert.equal(m.xpWk.base, 300);
  const n = mergeState({ week: { id: '2026-12-07', base: {} } }, { week: { id: '2026-12-14', base: {} } });
  assert.equal(n.week.id, '2026-12-14');
});

test('fusion : nuage vide ou appareil vide', () => {
  assert.deepEqual(mergeState({ xp: 5, theme: 'dark' }, {}), { xp: 5, theme: 'dark' });
  assert.deepEqual(mergeState({}, { xp: 7, theme: 'light' }), { xp: 7 }, 'les réglages du nuage n’écrasent rien');
});

test('la sauvegarde envoyée ne contient pas les réglages de l’appareil', () => {
  const c = cloudState({ xp: 1, theme: 'light', sound: false, acct: { uid: 'x' }, lang: 'de', dailyLog: {} });
  assert.deepEqual(c, { xp: 1, dailyLog: {} });
});

test('pseudos : longueur, caractères, insultes', () => {
  assert.equal(pseudoError('Ace_21'), null);
  assert.equal(pseudoError('Clotaire'), null);
  assert.equal(pseudoError('Constance'), null, 'pas de faux positif sur « con »');
  assert.equal(pseudoError('computadora'), null);
  assert.equal(pseudoError('ab'), 'pseudo-len');
  assert.equal(pseudoError('a'.repeat(17)), 'pseudo-len');
  assert.equal(pseudoError('jean luc'), 'pseudo-chars');
  assert.equal(pseudoError('Zoé123'), 'pseudo-chars');
  for (const p of ['fuck_you', 'SaLoPe', 'Scheisse99', 'puta', 'con_2', 'sh1t_man', 'admin']) assert.equal(pseudoError(p), 'pseudo-rude', p);
});

test('clé de tri du défi : score d’abord, puis le temps', () => {
  assert.ok(dailyKey(20, 300000) > dailyKey(19, 20000));
  assert.ok(dailyKey(18, 60000) > dailyKey(18, 61000));
  assert.ok(dailyKey(0, MAX_MS) >= 0);
});

test('XP de la semaine', () => {
  const S = { xp: 1000 };
  assert.equal(touchWeek(S, '2026-12-14'), true); assert.equal(weekXp(S, '2026-12-14'), 0);
  S.xp = 1350; assert.equal(touchWeek(S, '2026-12-14'), false); assert.equal(weekXp(S, '2026-12-14'), 350);
  assert.equal(weekXp(S, '2026-12-21'), 0);
});

test('un écran qui se redessine pendant un changement de compte ne bloque pas l’appli', () => {
  let n = 0, off;
  const redraw = () => { if (++n > 50) throw new Error('boucle'); off(); off = onAccount(redraw); };
  off = onAccount(redraw);
  emit(); emit(); off();
  assert.equal(n, 2);
});
test('défi en cours : le plus avancé du jour l’emporte sur les deux appareils', () => {
  const a = { savedAt: 2, dailyRun: { d: '2026-12-22', i: 3 } }, b = { savedAt: 1, dailyRun: { d: '2026-12-22', i: 9 } };
  assert.equal(mergeState(a, b).dailyRun.i, 9);
  assert.equal(mergeState(a, { savedAt: 9, dailyRun: { d: '2026-12-21', i: 19 } }).dailyRun.i, 3);
});
