// Video Poker en questions : trois tenues pour une main (défi, révision), ou deux machines (révision).
import { tableById, PAYTABLES, CATS } from './engine.js';
import { solve } from './solver.js';
import { handH, holdText, fmtEv, tName } from './ui.js';
import { choiceH } from '../pk/ui.js';
import { t } from '../i18n.js';

/** Clé de révision d'une main : table et cartes triées. */
export const vpKey = (table, hand) => `vp|${table}|${[...hand].sort((a, b) => a - b).join('.')}`;
export const machKey = pair => 'mach|' + pair.map(x => x.id).sort().join('|');
/** « Garder K♠ Q♠ » → minuscule au milieu d'une phrase. */
export function holdQ(hand, table, r1 = Math.random(), r2 = Math.random()) {
  const game = tableById(table).game;
  const q = {
    g: 'vp', kind: 'c', good: null, opts: null, wrap: 'vpq', cls: 'n1', sub: tName(tableById(table)),
    table: done => `<div class="vhand">${handH(hand, done ? +q.good : 0, { game, best: done ? +q.good : -1 })}</div>
      <p class="small">${t('Quelles cartes garder ?')}</p>`,
    acts: () => choiceH(q.opts.map(o => [String(o.mask), holdText(hand, o.mask), 'var(--H)'])),
    name: v => holdText(hand, +v),
    why: () => `<p class="small">${t('Meilleures tenues (gain moyen pour 5 crédits misés) :')}</p>
      <ol class="tops">${q.opts.slice().sort((a, b) => b.ev - a.ev).map(o => `<li>${holdText(hand, o.mask)} <b>${fmtEv(o.ev)}</b></li>`).join('')}</ol>`,
    /** Calcule les 32 tenues, garde la meilleure et deux erreurs plausibles (les plus proches qui coûtent vraiment). */
    async prep() {
      const holds = await solve(hand, table), best = holds[0];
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

/* ---------- Deux machines ---------- */
export const pctRet = (x, loc) => x.toLocaleString(loc, { minimumFractionDigits: 2 }) + '\u00a0%';
/** Pourquoi une machine rend plus : les lignes qui diffèrent, en gains pour 5 crédits, puis ce qui pèse vraiment. */
export function machWhy(pair) {
  const [a, b] = pair[0].ret > pair[1].ret ? pair : [pair[1], pair[0]], g = a.game, cats = CATS[g];
  const d = cats.map((n, k) => [n, a.pay[k] * 5, b.pay[k] * 5]).filter(x => x[1] !== x[2]);
  const rows = d.map(([n, x, y]) => t('{l} : {a} au lieu de {b}', { l: t(n), a: x, b: y })).join(' · ');
  const quad = d.some(x => x[0] === 'Carré');
  const tip = g === 'job' ? t('En Jacks or Better, seuls le full et la couleur changent d’une machine à l’autre. 5 crédits de moins sur une de ces lignes coûtent environ 1,1 % de retour.')
    : quad ? t('Le carré sort environ une main sur 15 : c’est la ligne qui pèse le plus, même si d’autres paient moins.')
      : t('Le carré paie pareil des deux côtés : regarde alors le quintuple et la quinte flush.');
  return `<p>${rows}.</p><p>${tip}</p>`;
}
export const machPair = key => { const p = key.split('|').slice(1).map(id => PAYTABLES.find(x => x.id === id)); return p.length === 2 && p[0] && p[1] ? p : null; };
