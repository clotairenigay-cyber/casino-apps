// Questions du défi du jour, tirées d'un générateur à graine : les mêmes pour tout le monde ce jour-là.
// Chaque question : jeu (nom + logo), table à afficher, boutons, bonne réponse, explication courte.
import { cardV, cardH, actBtns } from '../bj/render.js';
import { SU } from '../bj/cards.js';
import { ACT } from '../bj/strategy.js';
import { stratQ, stratLabel, answerOf, explain, actName } from './common.js';
import { S21 } from '../s21/data.js';
import { UPV, UPN } from '../s21/strat.js';
import { label as s21Label } from '../s21/drill.js';
import { solve } from '../vp/solver.js';
import { handH, holdText, fmtEv } from '../vp/ui.js';
import { shuffled, classOf, eval3, nameOf, catOf, rk } from '../pk/cards.js';
import { cardsH, choiceH } from '../pk/ui.js';
import { tcpPlay, uthPre, UTH_PRE_TXT } from '../tb/rules.js';
import { POS, inRange } from '../pk/ranges.js';
import { t } from '../i18n.js';

export const N = 20;
/** Nombre de questions par jeu (total 20). */
const MIX = [['bj', 7], ['s21', 3], ['vp', 3], ['tcp', 2], ['uth', 2], ['pk', 3]];
export const GAMES = {
  bj: ['blackjack', 'Blackjack'], s21: ['spanish21', 'Spanish 21'], vp: ['videopoker', 'Video Poker'],
  tcp: ['threecard', 'Three Card Poker'], uth: ['uth', 'Ultimate Texas Hold\'em'], pk: ['holdem', 'Texas Hold\'em'],
};
export const ORDER = MIX.map(m => m[0]);
const VP_TABLE = 'job-9-6';
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const low1 = s => s.charAt(0).toLowerCase() + s.slice(1);

/* ---------- Blackjack : stratégie de base (croupier reste sur 17 souple, pas d'abandon) ---------- */
function bjQ(rnd) {
  const q = stratQ(rnd);
  return {
    g: 'bj', kind: 'a', key: 'bj|' + q.t + q.v + '|' + q.up, good: answerOf(q),
    table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardH(cardV(q.up))}<div class="card back"></div></div>
      <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards">${q.cards.map(v => cardH(cardV(v))).join('')}</div>
      <div class="label">${stratLabel(q)}</div>`,
    acts: () => actBtns(a => a === 'R' || a === 'P' && q.t !== 'p'),
    name: a => actName(a),
    why: () => explain(q),
  };
}

/* ---------- Spanish 21 : mains de 2 à 5 cartes, croupier tire sur 17 souple (H17) ---------- */
const s21Draw = rnd => { const r = Math.floor(rnd() * 12); return r === 0 ? 1 : r <= 8 ? r + 1 : 10; };
function s21Total(cs) {
  let s = 0, a = false; for (const c of cs) { s += c; if (c === 1) a = true; }
  return a && s + 10 <= 21 ? { t: s + 10, soft: true } : { t: s, soft: false };
}
/** Même calcul que s21Best, mais toujours avec la règle H17 (égale pour tous). */
function s21H17(tot, soft, n, up, pair) {
  const T = S21.h17[up];
  if (pair && n === 2) return T.pair[pair];
  if (tot >= 21) return 'S';
  const k = Math.min(6, n);
  if (soft) return tot <= 12 ? 'H' : T.soft[tot][k];
  return T.hard[Math.max(5, tot)][k];
}
function s21Hand(rnd) {
  for (;;) {
    const r = rnd(), n = r < .4 ? 2 : r < .68 ? 3 : r < .9 ? 4 : 5;
    const cs = []; for (let i = 0; i < n; i++) cs.push(s21Draw(rnd));
    if (n === 2 && cs[0] !== cs[1] && rnd() < .15) { const v = 1 + Math.floor(rnd() * 10); cs[0] = cs[1] = v; }
    const tt = s21Total(cs);
    if (tt.t >= 21 || tt.t < 8) continue;
    if (n >= 3 && !tt.soft && tt.t < 12) continue;
    return { cs, ...tt, n, pair: n === 2 && cs[0] === cs[1] ? cs[0] : null };
  }
}
const s21Face = (v, rnd) => ({ r: v === 1 ? 'A' : v === 10 ? pick(['J', 'Q', 'K'], rnd) : String(v), s: pick(SU, rnd), v: v === 1 ? 11 : v, anim: true });
function s21Why(h, a, up) {
  if (h.n >= 3) {
    const two = s21H17(h.t, h.soft, 2, up, null), b2 = two === 'R' ? 'H' : two;
    if (b2 !== a) return t('Avec 2 cartes, il faudrait {a2}. Avec {n} cartes, le bonus du 21 à 5 cartes et plus pousse à tirer.', { a2: ACT[b2][0].toLowerCase(), n: h.n });
  }
  if (a === 'R') return t('Abandonner rend la moitié de la mise : c’est mieux que de jouer cette main.');
  if (a === 'D' && h.n >= 3) return t('Au Spanish 21, tu peux doubler avec n’importe quel nombre de cartes.');
  return t('Au Spanish 21, il n’y a pas de 10 dans le paquet : le croupier saute moins souvent qu’au blackjack.');
}
function s21Q(rnd) {
  const h = s21Hand(rnd), up = UPV[rnd() < .25 ? 8 : Math.floor(rnd() * 10)];
  const faces = h.cs.map(v => s21Face(v, rnd)), upF = s21Face(up, rnd);
  const good = s21H17(h.t, h.soft, h.n, up, h.pair);
  return {
    g: 's21', kind: 'a', good, key: 's21|' + (h.pair ? 'p' + h.pair : (h.soft ? 's' : 'h') + h.t + '/' + Math.min(h.n, 5)) + '|' + up,
    table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardH(upF)}<div class="card back"></div></div>
      <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards s21h">${faces.map(c => cardH(c)).join('')}</div>
      <div class="label">${s21Label(h)} · ${t('contre {u}', { u: UPN[UPV.indexOf(up)] })}</div>`,
    acts: () => actBtns(a => (a === 'P' && !h.pair) || (a === 'R' && h.n > 2)),
    name: a => ACT[a][0],
    why: () => s21Why(h, good, up),
  };
}

/* ---------- Video Poker : Jacks or Better 9/6, trois tenues proposées ---------- */
function vpQ(rnd) {
  const hand = shuffled(rnd).slice(0, 5), r1 = rnd(), r2 = rnd();
  const q = {
    g: 'vp', kind: 'c', key: null, good: null, opts: null, wrap: 'vpq', cls: 'n1', sub: 'Jacks or Better 9/6',
    table: done => `<div class="vhand">${handH(hand, done ? +q.good : 0, { game: 'job', best: done ? +q.good : -1 })}</div>
      <p class="small">${t('Quelles cartes garder ?')}</p>`,
    acts: () => choiceH(q.opts.map(o => [String(o.mask), holdText(hand, o.mask), 'var(--H)'])),
    name: v => holdText(hand, +v),
    why: () => `<p class="small">${t('Meilleures tenues (gain moyen pour 5 crédits misés) :')}</p>
      <ol class="tops">${q.opts.slice().sort((a, b) => b.ev - a.ev).map(o => `<li>${holdText(hand, o.mask)} <b>${fmtEv(o.ev)}</b></li>`).join('')}</ol>`,
    /** Calcule les 32 tenues, garde la meilleure et deux erreurs plausibles (les plus proches qui coûtent vraiment). */
    async prep() {
      const holds = await solve(hand, VP_TABLE), best = holds[0];
      const worse = holds.filter(x => best.ev - x.ev > 0.004);
      const a1 = worse[0], rest = worse.slice(1, 6);
      const a2 = rest[Math.floor(r1 * rest.length)] || worse[1];
      const o = [best, a1, a2];
      const k = Math.floor(r2 * 3); [o[0], o[k]] = [o[k], o[0]];
      q.opts = o; q.good = String(best.mask);
    },
  };
  return q;
}

/* ---------- Three Card Poker : jouer ou se coucher (règle Dame-6-4) ---------- */
function tcpQ(rnd) {
  let h;
  // souvent une main proche de la limite (Dame-7 ou moins)
  const near = rnd() < .6;
  do h = shuffled(rnd).slice(0, 3); while (near && !(catOf(eval3(h)) === 0 && (s => s[0] === 10 && s[1] <= 5)(h.map(rk).sort((a, b) => b - a))));
  const good = tcpPlay(h) ? '1' : '0';
  return {
    g: 'tcp', kind: 'c', good, key: 'tcp', wrap: 'pk', cls: 'n2',
    table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardsH([null, null, null])}</div>
      <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards">${cardsH(h, true)}</div>
      <div class="label">${nameOf(eval3(h), true)}</div>`,
    acts: () => choiceH([['1', t('Jouer'), 'var(--S)', t('mise = ante')], ['0', t('Se coucher'), 'var(--R)', t('tu perds l’ante')]]),
    name: v => t(v === '1' ? 'Jouer' : 'Se coucher'),
    why: () => t(good === '1' ? 'Ta main vaut Dame-6-4 ou mieux : on joue.' : 'Ta main est sous Dame-6-4 : on se couche.'),
  };
}

/* ---------- Ultimate Texas Hold'em : avant le flop, miser 4× ou checker ---------- */
function uthQ(rnd) {
  let h;
  const near = rnd() < .6;
  do h = shuffled(rnd).slice(0, 2); while (near && !(rk(h[0]) !== rk(h[1]) && [9, 10, 11].includes(Math.max(rk(h[0]), rk(h[1])))));
  const good = uthPre(h) ? '4' : '0';
  return {
    g: 'uth', kind: 'c', good, key: 'uth|pre', wrap: 'pk', cls: 'n2', sub: t('Avant le flop'),
    table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardsH([null, null])}</div>
      <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards">${cardsH(h, true)}</div>
      <div class="label">${classOf(...h)}</div>`,
    acts: () => choiceH([['4', t('Miser 4×'), 'var(--S)'], ['0', t('Checker'), 'var(--H)']]),
    name: v => t(v === '4' ? 'Miser 4×' : 'Checker'),
    why: () => UTH_PRE_TXT,
  };
}

/* ---------- Texas Hold'em : ouvrir ou se coucher selon la place (personne n'a relancé) ---------- */
function pkQ(rnd) {
  const p = pick(POS, rnd);
  let h, cls;
  // la moitié du temps, une main proche de la limite (jouable d'une autre place)
  const near = rnd() < .5;
  do { h = shuffled(rnd).slice(0, 2); cls = classOf(...h); } while (near && (!inRange('btn', cls) || inRange('utg', cls)));
  const good = inRange(p[0], cls) ? '1' : '0', from = POS.find(x => inRange(x[0], cls));
  return {
    g: 'pk', kind: 'c', good, key: 'pk|pre|' + p[0], wrap: 'pk', cls: 'n2', sub: t('Avant le flop'),
    table: () => `<div class="seats">${POS.map(([k, n]) => `<span class="${k === p[0] ? 'on' : ''}">${n}</span>`).join('')}<span>${t('Grosse blinde')}</span></div>
      <div class="zone" style="margin-top:10px">${t('Tu es {p}', { p: p[1] })} · ${p[2]}</div>
      <div class="cards">${cardsH(h, true)}</div><div class="label">${cls}</div>`,
    acts: () => choiceH([['1', t('Relancer'), 'var(--S)'], ['0', t('Se coucher'), 'var(--R)']]),
    name: v => t(v === '1' ? 'Relancer' : 'Se coucher'),
    why: () => from ? t('{c} s’ouvre dès la place « {p} ».', { c: cls, p: from[1] }) : t('{c} est trop faible, même au bouton.', { c: cls }),
  };
}

export const MAKE = { bj: bjQ, s21: s21Q, vp: vpQ, tcp: tcpQ, uth: uthQ, pk: pkQ };

/** Les 20 questions du jour, mélangées avec la même graine (deux du même jeu jamais collées si possible). */
export function build(rnd) {
  const qs = [];
  for (const [g, n] of MIX) for (let i = 0; i < n; i++) qs.push(MAKE[g](rnd));
  for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
  // jamais deux questions du même jeu à la suite : on prend, dans l'ordre mélangé, la première qui garde
  // une suite possible jusqu'au bout (sans nouveau hasard : identique pour tous)
  const ok = (rem, last) => {
    const c = {}; for (const x of rem) c[x.g] = (c[x.g] || 0) + 1;
    return Object.entries(c).every(([g, n]) => n <= (g === last ? rem.length / 2 : (rem.length + 1) / 2));
  };
  const out = [];
  while (qs.length) {
    const last = out.length ? out[out.length - 1].g : null;
    let k = qs.findIndex((x, j) => x.g !== last && ok(qs.filter((_, m) => m !== j), x.g));
    if (k < 0) k = 0;
    out.push(qs.splice(k, 1)[0]);
  }
  qs.push(...out);
  qs.forEach(q => { [q.logo, q.title] = GAMES[q.g]; q.verb = v => low1(q.name(v)); });
  return qs;
}
/** Prépare les questions qui demandent un calcul (Video Poker) avant de lancer le chrono. */
export const prepare = qs => Promise.all(qs.filter(q => q.prep).map(q => q.prep()));
