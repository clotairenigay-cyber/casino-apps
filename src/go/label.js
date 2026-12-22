// Nom lisible d'une situation ratée (clés de st.miss et st.rev) : jeu, situation, règle à retenir.
import { rules } from '../state.js';
import { UP, UPL, rule } from '../bj/strategy.js';
import { UPV, UPN } from '../s21/strat.js';
import { s21Rule } from '../s21/why.js';
import { DEVS } from '../pro/devdata.js';
import { POS } from '../pk/ranges.js';
import { t } from '../i18n.js';

const vs = (h, u) => t('{h} contre {u}', { h, u });
const pair = (v, ace) => (v === ace ? t('Paire d’As') : t('Paire de {v}', { v }));
const FIXED = {
  tcp: () => ['threecard', 'Three Card Poker', t('Jouer ou se coucher'), t('On joue avec Dame-6-4 ou mieux.')],
  bets: () => ['bets', 'Roulette, Craps, Baccarat', t('Trouver la mise la moins chère'), ''],
  'uth|pre': () => ['uth', 'Ultimate Texas Hold’em', t('Avant le flop : miser 4× ou checker'), ''],
  'uth|flop': () => ['uth', 'Ultimate Texas Hold’em', t('Au flop : miser 2× ou checker'), ''],
  'uth|river': () => ['uth', 'Ultimate Texas Hold’em', t('À la fin : miser 1× ou se coucher'), ''],
  'pk|outs': () => ['holdem', 'Texas Hold’em', t('Compter tes outs'), ''],
  'pk|pct': () => ['holdem', 'Texas Hold’em', t('Estimer tes chances'), ''],
  'pk|call': () => ['holdem', 'Texas Hold’em', t('Payer ou se coucher'), ''],
  'pk|duel': () => ['holdem', 'Texas Hold’em', t('Duel : estimer tes chances de gagner'), ''],
};
/** { logo, game, name, tip } ou null si la clé est inconnue (jamais de code affiché au joueur). */
export function missLabel(key) {
  const out = a => ({ logo: a[0], game: a[1], name: a[2], tip: a[3] });
  if (FIXED[key]) return out(FIXED[key]());
  const [g, a = '', b] = key.split('|');
  if (g === 'dev') { const d = DEVS.find(x => x.id === a); return d ? out(['blackjack', 'Blackjack', t('Écart : {x}', { x: d.label }), '']) : null; }
  if (g === 'pk' && a === 'pre') { const p = POS.find(x => x[0] === b); return p ? out(['holdem', 'Texas Hold’em', t('Ouvrir ou se coucher, place : {p}', { p: p[1] }), '']) : null; }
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
