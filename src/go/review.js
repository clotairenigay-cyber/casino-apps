// Révision intelligente : les situations ratées reviennent à intervalles croissants (1, 3, 7, 14 jours)
// jusqu'à ce qu'elles soient maîtrisées. La file vit dans st.rev (voir rev.js) ; ici, l'écran et les questions.
import { st, save, rules } from '../state.js';
import { record, sfx } from '../progress.js';
import { UP, UPL, ACT, best, rule } from '../bj/strategy.js';
import { cardV, cardH, actBtns, KEYS } from '../bj/render.js';
import { SU } from '../bj/cards.js';
import { stratLabel } from './common.js';
import { s21Best, UPV, UPN } from '../s21/strat.js';
import { label as s21Label } from '../s21/drill.js';
import { DEVS, devAction } from '../pro/devdata.js';
import { shuffled, classOf, eval3, evalN, nameOf, catOf, rk, su } from '../pk/cards.js';
import { cardsH, choiceH, mark, pct } from '../pk/ui.js';
import { tcpPlay, uthPre, uthFlop, uthRiver, UTH_PRE_TXT, UTH_FLOP_TXT } from '../tb/rules.js';
import { POS, inRange } from '../pk/ranges.js';
import { BETS } from '../tb/bets.js';
import { noteResult, logReview, sessionKeys, summary, dueList, gameOf, ensure, dayOf, MASTER, GAPS } from './rev.js';
import { weeklyCard, bindWeekly } from './weekly.js';
import { onKey, money, sgn, num } from '../ui/util.js';
import { ic, logo } from '../ui/icons.js';
import { t, lang, loc } from '../i18n.js';

export { noteResult, dueCount } from './rev.js';

const R = n => Math.floor(Math.random() * n);
const pick = a => a[R(a.length)];
// en allemand, les verbes et les noms gardent leur majuscule dans la phrase
const low = s => (lang() === 'de' ? s : s.charAt(0).toLowerCase() + s.slice(1));
/** Jeu → [logo, nom affiché]. Les noms de jeux ne se traduisent pas. */
const GAME = {
  bj: ['blackjack', 'Blackjack'], dev: ['blackjack', 'Blackjack'], s21: ['spanish21', 'Spanish 21'],
  tcp: ['threecard', 'Three Card Poker'], uth: ['uth', 'Ultimate Texas Hold’em'], pk: ['holdem', 'Texas Hold’em'], bets: ['bets', null],
};
const gameName = g => GAME[g][1] || t('Le prix des mises');

/* ---------- Blackjack : la situation exacte (type, total, carte du croupier), avec tes règles de table ---------- */
function bjCards(ty, v) {
  if (ty === 'p') return [v, v];
  if (ty === 's') return [11, v];
  const o = []; for (let a = 2; a <= 10; a++) { const b = v - a; if (b > a && b <= 10) o.push([a, b]); }
  if (o.length) { const p = pick(o); return R(2) ? p : [p[1], p[0]]; }
  return v >= 20 ? [10, 6, v - 16] : [2, v - 2];
}
function bjQ(key) {
  const [, h, u] = key.split('|'), ty = h[0], v = +h.slice(1), up = +u, ui = UP.indexOf(up), q = { t: ty, v, up, ui };
  const cards = bjCards(ty, v), good = best(ty, v, ui, rules());
  return {
    kind: 'a', good,
    table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardH(cardV(up))}<div class="card back"></div></div>
      <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards">${cards.map(c => cardH(cardV(c))).join('')}</div>
      <div class="label">${stratLabel(q)}</div>`,
    acts: () => actBtns(a => (a === 'R' && !st.surr) || (a === 'P' && ty !== 'p')),
    name: a => ACT[a][0],
    why: () => `<b>${t('{h} contre {u} :', { h: stratLabel(q), u: UPL[ui] })}</b> ${rule(ty, v, rules())}`,
  };
}

/* ---------- Spanish 21 : même total, même nombre de cartes, même carte du croupier ---------- */
const s21Draw = () => { const r = R(12); return r === 0 ? 1 : r <= 8 ? r + 1 : 10; };
function s21Total(cs) {
  let s = 0, a = false; for (const c of cs) { s += c; if (c === 1) a = true; }
  return a && s + 10 <= 21 ? { t: s + 10, soft: true } : { t: s, soft: false };
}
/** Cartes (1 = As) qui font ce total, souple ou non, en n cartes (pas de paire à 2 cartes). */
export function s21Cards(tot, soft, n) {
  // Recherche complète en ordre aléatoire : trouve toujours la main si elle existe, même rare (ex. 4 As).
  const sum = soft ? tot - 10 : tot, vals = () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].sort(() => Math.random() - .5);
  const ok = cs => { const x = s21Total(cs); return x.t === tot && x.soft === soft && !(n === 2 && cs[0] === cs[1]); };
  const go = (cs, left) => {
    if (cs.length === n) return left === 0 && ok(cs) ? cs : null;
    for (const v of vals()) if (v <= left - (n - cs.length - 1)) { const r = go([...cs, v], left - v); if (r) return r; }
    return null;
  };
  const r = sum > 0 && go([], sum);
  if (r) return r;
  return n > 2 ? s21Cards(tot, soft, n - 1) : (soft ? [1, tot - 11] : [Math.min(10, tot - 2), tot - Math.min(10, tot - 2)]);
}
const s21Face = v => ({ r: v === 1 ? 'A' : v === 10 ? pick(['J', 'Q', 'K']) : String(v), s: pick(SU), v: v === 1 ? 11 : v, anim: true });
function s21Q(key) {
  const [, h, u] = key.split('|'), up = +u;
  let hand;
  if (h[0] === 'p') { const p = +h.slice(1); hand = { cs: [p, p], ...s21Total([p, p]), n: 2, pair: p }; }
  else {
    const [tot, n] = h.slice(1).split('/').map(Number), cs = s21Cards(tot, h[0] === 's', n);
    hand = { cs, ...s21Total(cs), n: cs.length, pair: null };
  }
  const good = s21Best(hand.t, hand.soft, hand.n, up, hand.pair), faces = hand.cs.map(s21Face), upF = s21Face(up), U = UPN[UPV.indexOf(up)];
  const extra = () => {
    if (hand.n >= 3) {
      const two = s21Best(hand.t, hand.soft, 2, up, null), b2 = two === 'R' ? 'H' : two;
      if (b2 !== good) return t('Avec 2 cartes, il faudrait {a2}. Avec {n} cartes, le bonus du 21 à 5 cartes et plus pousse à tirer.', { a2: ACT[b2][0].toLowerCase(), n: hand.n });
    }
    if (good === 'R') return t('Abandonner rend la moitié de la mise : c’est mieux que de jouer cette main.');
    if (good === 'D' && hand.n >= 3) return t('Au Spanish 21, tu peux doubler avec n’importe quel nombre de cartes.');
    return t('Au Spanish 21, il n’y a pas de 10 dans le paquet : le croupier saute moins souvent qu’au blackjack.');
  };
  return {
    kind: 'a', good,
    table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardH(upF)}<div class="card back"></div></div>
      <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards s21h">${faces.map(c => cardH(c)).join('')}</div>
      <div class="label">${s21Label(hand)} · ${t('contre {u}', { u: U })}</div>`,
    acts: () => actBtns(a => (a === 'P' && !hand.pair) || (a === 'R' && hand.n > 2)),
    name: a => ACT[a][0],
    why: () => `<b>${t('{h} contre {u} :', { h: s21Label(hand), u: U })}</b> ${t('il faut {a}.', { a: low(ACT[good][0]) })} ${extra()}`,
  };
}

/* ---------- Écarts de comptage : le même écart, avec un autre compte réel ---------- */
const DEVNAME = () => ({ H: t('Tirer'), S: t('Rester'), D: t('Doubler'), P: t('Séparer'), R: t('Abandonner'), I: t('Prendre l’assurance'), N: t('Refuser l’assurance') });
const idxTxt = i => (i > 0 ? '+' : i < 0 ? '−' : '') + Math.abs(i);
function devQ(key) {
  const d = DEVS.find(x => x.id === key.slice(4));
  if (!d) return null;
  const tc = d.idx + R(7) - 3, good = devAction(d, tc), NAME = DEVNAME();
  let cards = [10, 9];
  if (!d.ins) {
    if (d.pair) cards = [10, 10];
    else { const o = []; for (let a = 2; a <= 10; a++) { const b = d.tot - a; if (b > a && b <= 10) o.push([a, b]); } cards = o.length ? pick(o) : [d.tot - 2, 2]; }
  }
  return {
    kind: 'a', good, sub: t('Écarts'),
    table: () => `<div class="tcb">${t('Compte réel <b>{tc}</b>', { tc: sgn(tc) })}</div>
      <div class="zone">${t('Croupier')}</div><div class="cards">${cardH(cardV(d.up))}<div class="card back"></div></div><div class="gap"></div>
      <div class="zone">${t('Toi')}</div><div class="cards">${cards.map(v => cardH(cardV(v))).join('')}</div>
      <div class="label">${d.ins ? t('Le croupier montre un As : assurance ?') : d.label}</div>`,
    acts: () => (d.ins
      ? `<button data-a="I" style="background:var(--S)">${t('Assurance')}<small>${t('Oui')}</small></button><button data-a="N" style="background:var(--H)">${t('Pas d’assurance')}<small>${t('Non')}</small></button>`
      : actBtns(a => (a === 'P' && !d.pair) || (a === 'R' && !d.surr))),
    two: !!d.ins,
    name: a => NAME[a],
    why: () => t('<b>{lab}, indice {i} :</b> à partir d’un compte réel de {i}, {a} ; en dessous, {b}. Ici le compte est {tc}.', { lab: d.label, i: idxTxt(d.idx), a: low(NAME[d.above]), b: low(NAME[d.below]), tc: sgn(tc) }),
  };
}

/* ---------- Three Card Poker, Ultimate Texas Hold'em, Texas Hold'em : une nouvelle main du même type ---------- */
function tcpQ() {
  let h;
  const near = Math.random() < .7;
  do h = shuffled().slice(0, 3); while (near && !(catOf(eval3(h)) === 0 && (s => s[0] === 10 && s[1] <= 5)(h.map(rk).sort((a, b) => b - a))));
  const good = tcpPlay(h) ? '1' : '0';
  return {
    kind: 'c', good, wrap: 'pk', cls: 'n2',
    table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardsH([null, null, null])}</div>
      <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards">${cardsH(h, true)}</div>
      <div class="label">${nameOf(eval3(h), true)}</div>`,
    acts: () => choiceH([['1', t('Jouer'), 'var(--S)', t('mise = ante')], ['0', t('Se coucher'), 'var(--R)', t('tu perds l’ante')]]),
    name: v => t(v === '1' ? 'Jouer' : 'Se coucher'),
    why: () => t(good === '1' ? 'Ta main vaut Dame-6-4 ou mieux : on joue.' : 'Ta main est sous Dame-6-4 : on se couche.'),
  };
}
function uthQ(key) {
  const step = key.split('|')[1];
  if (step === 'pre') {
    let h;
    const near = Math.random() < .6;
    do h = shuffled().slice(0, 2); while (near && !(rk(h[0]) !== rk(h[1]) && [9, 10, 11].includes(Math.max(rk(h[0]), rk(h[1])))));
    const good = uthPre(h) ? '4' : '0';
    return {
      kind: 'c', good, wrap: 'pk', cls: 'n2', sub: t('Avant le flop'),
      table: () => `<div class="zone">${t('Croupier')}</div><div class="cards">${cardsH([null, null])}</div>
        <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards">${cardsH(h, true)}</div><div class="label">${classOf(...h)}</div>`,
      acts: () => choiceH([['4', t('Miser 4×'), 'var(--S)'], ['0', t('Checker'), 'var(--H)']]),
      name: v => t(v === '4' ? 'Miser 4×' : 'Checker'),
      why: () => UTH_PRE_TXT,
    };
  }
  // au flop ou à la river : on a checké avant (main qui ne vaut pas 4×)
  let d, h, b;
  do { d = shuffled(); h = d.slice(0, 2); b = d.slice(2, 7); } while (uthPre(h) || (step === 'river' && uthFlop(h, b.slice(0, 3))[0]));
  const board = step === 'flop' ? [...b.slice(0, 3), null, null] : b;
  let good, why, opts, sub;
  if (step === 'flop') {
    const [y, r] = uthFlop(h, b.slice(0, 3));
    good = y ? '2' : '0'; why = t('Ici {r}.', { r }) + ' ' + UTH_FLOP_TXT; sub = t('Au flop');
    opts = [['2', t('Miser 2×'), 'var(--S)'], ['0', t('Checker'), 'var(--H)']];
  } else {
    const r = uthRiver(h, b);
    good = r.bet ? '1' : '0'; sub = t('À la fin');
    why = t('Tu bats le croupier dans {w} des cas : {n} de ses 990 mains possibles te battent.', { w: pct(r.win), n: r.beat }) + ' ' + t('Mise 1× si tu as une paire cachée ou mieux, ou si moins de 21 cartes du croupier te battent. Ici l’appli fait le calcul exact sur les 990 mains possibles du croupier.');
    opts = [['1', t('Miser 1×'), 'var(--S)'], ['0', t('Se coucher'), 'var(--R)']];
  }
  const shown = step === 'flop' ? [...h, ...b.slice(0, 3)] : [...h, ...b];
  return {
    kind: 'c', good, wrap: 'pk', cls: 'n2', sub,
    table: () => `<div class="zone">${t('Tableau')}</div><div class="cards board">${cardsH(board, true)}</div>
      <div class="zone" style="margin-top:12px">${t('Toi')}</div><div class="cards">${cardsH(h, true)}</div><div class="label">${nameOf(evalN(shown))}</div>`,
    acts: () => choiceH(opts),
    name: v => opts.find(o => o[0] === v)[1],
    why: () => why,
  };
}
function pkPreQ(key) {
  const p = POS.find(x => x[0] === key.split('|')[2]) || pick(POS);
  let h, cls;
  const near = Math.random() < .6;
  do { h = shuffled().slice(0, 2); cls = classOf(...h); } while (near && (!inRange('btn', cls) || inRange('utg', cls)));
  const good = inRange(p[0], cls) ? '1' : '0', from = POS.find(x => inRange(x[0], cls));
  return {
    kind: 'c', good, wrap: 'pk', cls: 'n2', sub: t('Avant le flop'),
    table: () => `<div class="seats">${POS.map(([k, n]) => `<span class="${k === p[0] ? 'on' : ''}">${n}</span>`).join('')}<span>${t('Grosse blinde')}</span></div>
      <div class="zone" style="margin-top:10px">${t('Tu es {p}', { p: p[1] })} · ${p[2]}</div>
      <div class="cards">${cardsH(h, true)}</div><div class="label">${cls}</div>`,
    acts: () => choiceH([['1', t('Relancer'), 'var(--S)'], ['0', t('Se coucher'), 'var(--R)']]),
    name: v => t(v === '1' ? 'Relancer' : 'Se coucher'),
    why: () => (from ? t('{c} s’ouvre dès la place « {p} ».', { c: cls, p: from[1] }) : t('{c} est trop faible, même au bouton.', { c: cls })),
  };
}
/* Cotes : une main au flop avec un tirage, puis la question ratée (outs, pourcentage ou payer) */
const C2 = n => n * (n - 1) / 2;
const hasFlush = cs => [0, 1, 2, 3].some(s => cs.filter(c => su(c) === s).length >= 5);
const hasStraight = cs => { let m = 0; for (const c of cs) m |= 1 << rk(c); m = (m << 1) | ((m >> 12) & 1); for (let i = 0; i <= 9; i++) if (((m >> i) & 31) === 31) return true; return false; };
const made = cs => hasFlush(cs) || hasStraight(cs);
function draw() {
  for (;;) {
    const d = shuffled(), h = d.slice(0, 2), f = d.slice(2, 5), cs = [...h, ...f];
    if (made(cs) || catOf(evalN(cs)) >= 3) continue;
    const outs = d.slice(5).filter(c => made([...cs, c])).length;
    if (outs >= 4) return { h, f, outs, fl: [0, 1, 2, 3].some(s => cs.filter(c => su(c) === s).length === 4), p2: 1 - C2(47 - outs) / C2(47) };
  }
}
function spread(good, pool, gap) {
  const o = new Set([good]); const p = pool.filter(x => Math.abs(x - good) >= gap).sort(() => Math.random() - .5);
  while (o.size < 4 && p.length) o.add(p.pop());
  return [...o].sort((a, b) => a - b);
}
function oddsQ(key) {
  const step = key.split('|')[1], s = draw();
  const table = q => () => `<div class="zone">${t('Flop')}</div><div class="cards board">${cardsH(s.f, true)}</div>
    <div class="zone" style="margin-top:12px">${t('Toi')}</div><div class="cards">${cardsH(s.h, true)}</div><div class="label">${q}</div>`;
  if (step === 'outs') {
    const good = String(s.outs), opts = spread(s.outs, [3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 15], 1);
    return {
      kind: 'c', good, wrap: 'pk', cls: 'n4', sub: t('Cotes'),
      table: table(t('Combien de cartes te donnent une quinte ou une couleur au turn ?')),
      acts: () => choiceH(opts.map(x => [x, x, 'var(--H)'])),
      name: v => t('{n} outs', { n: v }),
      why: () => t(s.fl ? 'Tu as 4 cartes d’une couleur : il en reste 9 de cette couleur.' : (s.outs === 8 ? 'Tirage quinte : 4 cartes à chaque bout, 8 outs.' : s.outs === 4 ? 'Quinte ventrale : il manque une seule hauteur, 4 cartes.' : 'Tu as un tirage quinte.')) + (s.fl && s.outs > 9 ? ' ' + t('En plus, des cartes te donnent la quinte.') : ''),
    };
  }
  if (step === 'pct') {
    const g = Math.round(s.p2 * 100), opts = spread(g, [g - 24, g - 16, g - 10, g + 10, g + 16, g + 24].filter(x => x > 2 && x < 90), 8);
    return {
      kind: 'c', good: String(g), wrap: 'pk', cls: 'n4', sub: t('Cotes'),
      table: table(t('Avec {n} outs, quelles chances de toucher d’ici la river (2 cartes à venir) ?', { n: s.outs })),
      acts: () => choiceH(opts.map(x => [x, x + ' %', 'var(--H)'])),
      name: v => v + ' %',
      why: () => t('Règle express : {n} × 4 = {q} %. Calcul exact : 1 − ({a}/47 × {b}/46).', { n: s.outs, q: s.outs * 4, a: 47 - s.outs, b: 46 - s.outs }),
    };
  }
  let pot, bet;
  do { pot = 20 * (2 + R(14)); bet = 10 * (1 + R(pot / 5)); } while (Math.abs(bet / (pot + 2 * bet) - s.p2) < .05);
  const need = bet / (pot + 2 * bet), good = s.p2 > need ? '1' : '0';
  return {
    kind: 'c', good, wrap: 'pk', cls: 'n2', sub: t('Cotes'),
    table: table(t('Avec {n} outs, tu as {p} de chances de toucher d’ici la river.', { n: s.outs, p: pct(s.p2) }) + ' ' + t('Pot : {p}. L’adversaire fait tapis : {m}. Tu payes ?', { p: money(pot), m: money(bet) })),
    acts: () => choiceH([['1', t('Payer'), 'var(--S)'], ['0', t('Se coucher'), 'var(--R)']]),
    name: v => t(v === '1' ? 'Payer' : 'Se coucher'),
    why: () => t('Tu payes {m} pour gagner {g} : il te faut {n}. Tu as {p}.', { m: money(bet), g: money(pot + bet), n: pct(need), p: pct(s.p2) }),
  };
}
/* Le prix des mises : deux mises, laquelle coûte le moins ? */
const fpc = x => x.toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %';
function betsQ() {
  let a, b;
  do { a = pick(BETS); b = pick(BETS); } while (a === b || Math.abs(a[2] - b[2]) < .1);
  const pair = [a, b], good = a[2] < b[2] ? '0' : '1', g = pair[+good], o = pair[1 - good];
  return {
    kind: 'c', good, wrap: 'pk', cls: 'n1 betq',
    table: () => `<div class="zone">${t('Laquelle coûte le moins cher sur la durée ?')}</div>`,
    acts: () => choiceH(pair.map((x, i) => [i, x[0], 'var(--H)', x[1]])),
    name: v => `${pair[+v][0]}, ${low(pair[+v][1])}`,
    why: () => `<p>${g[3]} (${fpc(g[2])})</p><p class="small">${t('L’autre : {a}, {b} → {c}.', { a: o[0], b: low(o[1]), c: fpc(o[2]) })} ${o[3]}</p>`,
  };
}

/** Question jouable pour une clé de st.miss (null si on ne sait pas la refaire). */
export function makeQ(key) {
  const g = gameOf(key);
  const q = g === 'bj' ? bjQ(key) : g === 's21' ? s21Q(key) : g === 'dev' ? devQ(key) : g === 'tcp' ? tcpQ()
    : g === 'uth' ? uthQ(key) : g === 'bets' ? betsQ() : key.startsWith('pk|pre|') ? pkPreQ(key) : g === 'pk' ? oddsQ(key) : null;
  if (!q) return null;
  [q.logo, q.title] = [GAME[g][0], gameName(g)];
  q.key = key; q.g = g;
  return q;
}

/* ---------- Écran ---------- */
const MAXQ = 20;
const nextTxt = s => s.next == null ? '' : s.inDays <= 1 ? t('Prochaine révision demain.') : t('Prochaine révision dans {n} jours.', { n: s.inDays });

export function mount(root, setStats) {
  const D = dayOf();
  ensure(st, D);
  let phase = 'intro', Q = [], i = 0, score = 0, answered = false, res = [], retried = new Set(), offW = null;
  const $ = id => root.querySelector('#' + id);
  const stats = () => { const s = summary(st, dayOf()); setStats([[s.due, t('à revoir')], [s.learning, t('en cours')], [s.mastered, t('maîtrisées')]]); };

  /** Répartition par boîte : nouvelles, 1 j, 3 j, 7 j, maîtrisées. */
  const boxes = () => {
    const c = [0, 0, 0, 0, 0];
    for (const x of Object.values(st.rev)) c[Math.min(MASTER, x.b)]++;
    const lab = [t('Ratées'), t('{n} j', { n: GAPS[1] }), t('{n} j', { n: GAPS[2] }), t('{n} j', { n: GAPS[3] }), t('Maîtrisées')];
    return `<div class="rvbox" aria-label="${t('Ta file de révision')}">${c.map((n, k) => `<span class="b${k}"><b>${n}</b><small>${lab[k]}</small></span>`).join('')}</div>`;
  };
  const perGame = keys => {
    const c = {}; for (const k of keys) { const g = gameOf(k) === 'dev' ? 'bj' : gameOf(k); c[g] = (c[g] || 0) + 1; }
    return `<div class="rvg">${Object.entries(c).map(([g, n]) => `<span>${logo(GAME[g][0], 26)}<span>${gameName(g)}</span><b>${n}</b></span>`).join('')}</div>`;
  };
  const how = () => `<details class="rvhow"><summary>${t('Comment ça marche ?')}</summary>
    <p>${t('Chaque erreur que tu fais en jouant entre ici. Une situation ratée revient le jour même. Juste, elle revient dans 1 jour, puis 3, 7 et 14 jours. Après 4 réussites espacées, elle est maîtrisée. Une erreur la remet au début.')}</p></details>`;

  function render() {
    if (offW) { offW(); offW = null; }
    stats();
    const s = summary(st, dayOf());
    if (phase === 'intro') {
      if (!s.total) {
        root.innerHTML = `<div class="rv center"><div class="box big-box">
          <div class="dico">${ic('target')}</div><h2>${t('Rien à réviser pour l’instant')}</h2>
          <p>${t('Joue un peu : tes erreurs viendront ici, et reviendront jusqu’à ce que tu les maîtrises.')}</p>
          <a class="deal btnlink" href="#bj-drill">${t('Jouer au Blackjack')}</a>
          <a class="ghost btnlink" href="#go-daily">${t('Faire le défi du jour')}</a>${how()}</div></div>`;
        return;
      }
      if (!s.due) {
        root.innerHTML = `<div class="rv center"><div class="box big-box">
          <div class="dico">${ic('calcheck')}</div><h2>${t('Tout est à jour')}</h2>
          <p>${t('Reviens demain : tes prochaines situations t’attendront ici.')} ${s.inDays > 1 ? nextTxt(s) : ''}</p>
          ${boxes()}
          <a class="deal btnlink" href="#accueil">${t('Choisir un jeu')}</a>${how()}</div></div>`;
        return;
      }
      const keys = sessionKeys(st, dayOf());
      root.innerHTML = `<div class="rv center"><div class="box big-box">
        <div class="dico">${ic('target')}</div>
        <h2>${s.due > 1 ? t('{n} situations à revoir', { n: s.due }) : t('1 situation à revoir')}</h2>
        <p>${t('Les mains où tu t’es trompé, rejouées avec la correction. Vise juste : chaque bonne réponse les espace un peu plus.')}</p>
        ${perGame(keys)}
        <button class="deal" id="start">${keys.length > 1 ? t('Réviser {n} situations', { n: keys.length }) : t('Réviser 1 situation')}</button>
        ${boxes()}${how()}</div></div>`;
      $('start').onclick = start;
      return;
    }
    if (phase === 'end') {
      const keys = [...new Set(res.map(r => r.key))];
      const last = k => res.filter(r => r.key === k).pop();
      const mastered = keys.filter(k => st.rev[k] && st.rev[k].mAt === D && st.rev[k].b === MASTER && res.some(r => r.key === k && r.ok)).length;
      const again = keys.filter(k => !last(k).ok).length;
      const more = dueList(st, dayOf()).length;
      root.innerHTML = `<div class="rv center"><div class="box big-box">
        <div class="dico">${ic(score === res.length ? 'star' : 'target')}</div>
        <h2>${t('{s} sur {n} justes', { s: score, n: res.length })}</h2>
        <div class="rvsum">
          <span class="ok">${ic('shield')}<b>${mastered}</b><small>${mastered > 1 ? t('maîtrisées') : t('maîtrisée')}</small></span>
          <span class="rev">${ic('target')}<b>${again}</b><small>${again > 1 ? t('encore ratées') : t('encore ratée')}</small></span>
          <span class="when">${ic('calendar')}<b>${more ? t('Aujourd’hui') : s.inDays == null ? '–' : s.inDays <= 1 ? t('Demain') : t('{n} j', { n: num(s.inDays) })}</b><small>${t('prochaine révision')}</small></span>
        </div>
        <p>${more > 1 ? t('Il reste {n} situations à revoir aujourd’hui.', { n: more }) : more ? t('Il reste 1 situation à revoir aujourd’hui.') : nextTxt(s)}</p>
        ${more ? `<button class="deal" id="again">${t('Continuer la révision')}</button>` : `<a class="deal btnlink" href="#accueil">${t('Choisir un jeu')}</a>`}
        ${boxes()}</div>
        <div class="rvweek">${weeklyCard()}</div></div>`;
      offW = bindWeekly(root.querySelector('.rvweek'), () => { root.querySelector('.rvweek').innerHTML = weeklyCard(); });
      if (more) $('again').onclick = start;
      return;
    }
    const q = Q[i];
    root.innerHTML = `<div class="drill daily rv">
      <div class="prog" aria-label="${t('Progression')}"><i style="width:${i / Q.length * 100}%"></i></div>
      <p class="small center">${t('Question {i} / {n}', { i: i + 1, n: Q.length })}${q.retry ? ' · ' + t('deuxième essai') : ''}</p>
      <div class="dgame">${logo(q.logo, 28)}<b>${q.title}</b>${q.sub ? `<small>${q.sub}</small>` : ''}</div>
      <div class="${q.wrap || ''}"><section class="table" id="tbl" aria-live="polite">${q.table()}</section></div>
      <div class="dock"><div class="acts ${q.cls || ''}${q.two ? ' two' : ''}" id="acts">${q.acts()}</div><div class="fb" id="fb"></div></div></div>`;
    answered = false;
  }
  function start() {
    Q = sessionKeys(st, dayOf()).map(makeQ).filter(Boolean);
    if (!Q.length) { phase = 'intro'; render(); return; }
    phase = 'play'; i = 0; score = 0; res = []; retried = new Set(); render();
  }
  function answer(v) {
    if (phase !== 'play' || answered) return; answered = true;
    const q = Q[i], ok = String(v) === String(q.good), D2 = dayOf();
    if (ok) score++;
    res.push({ key: q.key, ok });
    noteResult(ok, q.key, st, D2); logReview(st, D2);
    if (!ok) { st.miss = st.miss || {}; st.miss[q.key] = (st.miss[q.key] || 0) + 1; }
    record(ok, 'dec'); // sans clé : la file est déjà mise à jour ci-dessus
    let pushed = false;
    if (!ok && !retried.has(q.key) && Q.length < MAXQ) { retried.add(q.key); const r = makeQ(q.key); if (r) { r.retry = true; Q.push(r); pushed = true; } }
    if (q.kind === 'a') root.querySelectorAll('#acts button').forEach(b => { b.disabled = true; b.classList.add(b.dataset.a === q.good ? 'ok' : 'no'); });
    else mark($('acts'), q.good);
    const it = st.rev[q.key], fb = $('fb');
    const when = !it ? '' : it.b >= MASTER && ok ? t('Maîtrisée ! Un dernier contrôle dans {n} jours.', { n: GAPS[it.b] })
      : ok ? (GAPS[it.b] === 1 ? t('Elle revient demain.') : t('Elle revient dans {n} jours.', { n: GAPS[it.b] }))
        : pushed ? t('Elle revient à la fin de cette séance.') : t('Elle reste à revoir aujourd’hui.');
    const why = q.why();
    fb.className = 'fb show ' + (ok ? 'good' : 'bad');
    fb.innerHTML = `<h3>${ok ? t('✓ Juste') : t('✗ Il fallait {a}', { a: low(q.name(q.good)) })}</h3>${why.startsWith('<p') ? why : `<p>${why}</p>`}
      <p class="rvwhen">${ic(ok ? 'calcheck' : 'target')}<span>${when}</span></p>
      <button class="next" id="next">${i + 1 < Q.length ? t('Question suivante') : t('Voir le bilan')}</button>`;
    $('acts').classList.add('hide');
    $('next').onclick = next;
    save(); stats();
  }
  function next() {
    if (!answered) return;
    i++;
    if (i < Q.length) { render(); return; }
    sfx('level'); phase = 'end'; save(); render();
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('#acts button[data-a], #acts button[data-c]');
    if (b && !b.disabled) answer(b.dataset.a || b.dataset.c);
  });
  const off = onKey(e => {
    if (phase !== 'play') return;
    if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); return; }
    if (answered) return;
    const q = Q[i];
    if (q.kind === 'a') { const a = KEYS[e.key.toLowerCase()]; if (a) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); } }
    else if (/^[1-4]$/.test(e.key)) { const b = root.querySelectorAll('#acts button[data-c]')[+e.key - 1]; if (b) answer(b.dataset.c); }
  });
  save(); render();
  return () => { off(); if (offW) offW(); };
}
