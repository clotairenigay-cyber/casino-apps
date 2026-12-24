// Nom lisible d'une situation ratée (clés de st.miss et st.rev) : jeu, situation, règle à retenir.
import { rules } from '../state.js';
import { UP, UPL, rule } from '../bj/strategy.js';
import { UPV, UPN } from '../s21/strat.js';
import { s21Rule } from '../s21/why.js';
import { DEVS } from '../pro/devdata.js';
import { POS } from '../pk/ranges.js';
import { UTH_PRE_TXT, UTH_FLOP_TXT } from '../tb/rules.js';
import { tableById, PAYTABLES, RANKS, SUITS } from '../vp/engine.js';
import { tName } from '../vp/ui.js';
import { t } from '../i18n.js';

const vs = (h, u) => t('{h} contre {u}', { h, u });
const pair = (v, ace) => (v === ace ? t('Paire d’As') : t('Paire de {v}', { v }));
const FIXED = {
  tcp: () => ['threecard', 'Three Card Poker', t('Jouer ou se coucher'), t('On joue avec Dame-6-4 ou mieux.')],
  bets: () => ['bets', 'Roulette, Craps, Baccarat', t('Trouver la mise la moins chère'), t('Au Craps et au Baccarat, les mises simples coûtent peu ; celles qui paient gros coûtent cher.')],
  'uth|pre': () => ['uth', 'Ultimate Texas Hold’em', t('Avant le flop : miser 4× ou checker'), UTH_PRE_TXT],
  'uth|flop': () => ['uth', 'Ultimate Texas Hold’em', t('Au flop : miser 2× ou checker'), UTH_FLOP_TXT],
  'uth|river': () => ['uth', 'Ultimate Texas Hold’em', t('À la fin : miser 1× ou se coucher'), t('Mise 1× avec une paire cachée ou mieux, ou si moins de 21 cartes du croupier te battent.')],
  'pk|outs': () => ['holdem', 'Texas Hold’em', t('Compter tes outs'), t('Tirage couleur : 9 outs. Quinte par les deux bouts : 8. Quinte ventrale : 4.')],
  'pk|pct': () => ['holdem', 'Texas Hold’em', t('Estimer tes chances'), t('Au flop, tes chances d’ici la river valent environ tes outs × 4.')],
  'pk|call': () => ['holdem', 'Texas Hold’em', t('Payer ou se coucher'), t('Paie si tes chances dépassent la mise divisée par le pot final.')],
  'pk|duel': () => ['holdem', 'Texas Hold’em', t('Duel : estimer tes chances de gagner'), t('Paire contre paire plus petite : 80 / 20. Paire contre deux cartes plus hautes : 55 / 45.')],
};
/** { logo, game, name, tip } ou null si la clé est inconnue (jamais de code affiché au joueur). */
export function missLabel(key) {
  const out = a => ({ logo: a[0], game: a[1], name: a[2], tip: a[3] });
  if (FIXED[key]) return out(FIXED[key]());
  const [g, a = '', b] = key.split('|');
  if (g === 'dev') { const d = DEVS.find(x => x.id === a); return d ? out(['blackjack', 'Blackjack', t('Écart : {x}', { x: d.label }), t('La bonne décision change au compte réel {i}.', { i: (d.idx > 0 ? '+' : d.idx < 0 ? '−' : '') + Math.abs(d.idx) })]) : null; }
  if (g === 'pk' && a === 'pre') { const p = POS.find(x => x[0] === b); return p ? out(['holdem', 'Texas Hold’em', t('Ouvrir ou se coucher, place : {p}', { p: p[1] }), p[2]]) : null; }
  if (g === 'vp') {
    if (!PAYTABLES.some(x => x.id === a)) return null;
    const cs = b ? b.split('.').map(c => RANKS[c >> 2] + SUITS[c & 3]).join(' ') : t('Choisir les cartes à garder');
    return out(['videopoker', 'Video Poker', cs, tName(tableById(a))]);
  }
  if (g === 'mach') { const p = [a, b].map(id => PAYTABLES.find(x => x.id === id)); return p[0] && p[1] ? out(['videopoker', 'Video Poker', t('Choisir la meilleure machine'), t('{a} ou {b}', { a: tName(p[0]), b: tName(p[1]) })]) : null; }
  const k = a[0], v = parseInt(a.slice(1), 10);
  if (!'hsp'.includes(k) || !v) return null;
  if (g === 'bj') {
    const u = UPL[UP.indexOf(+b)]; if (!u) return null;
    const h = k === 'p' ? pair(v, 11) : k === 's' ? t('As-{v} ({s} souple)', { v, s: 11 + v }) : t('{v} dur', { v });
    return out(['blackjack', 'Blackjack', vs(h, u), rule(k, v, rules())]);
  }
  if (g === 's21') {
    const u = UPN[UPV.indexOf(+b)]; if (!u) return null;
    if (k === 'p') return out(['spanish21', 'Spanish 21', vs(pair(v, 1), u), s21Rule({ t: v === 1 ? 12 : 2 * v, soft: v === 1, n: 2, pair: v })]);
    const n = +a.split('/')[1] || 2, soft = k === 's';
    const h = t('{kind} · {n} cartes', { kind: soft ? t('{t} souple', { t: v }) : t('{t} dur', { t: v }), n });
    return out(['spanish21', 'Spanish 21', vs(h, u), s21Rule({ t: v, soft, n, pair: null })]);
  }
  return null;
}
