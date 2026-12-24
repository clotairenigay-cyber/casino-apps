// Pro · Bankroll : gain espéré, écart-type et risque de ruine d'un compteur Hi-Lo.
// Modèle éducatif : avantage ≈ −0,5 % + 0,5 % par point de compte réel, variance 1,3 par main.
import { st, save } from '../state.js';
import { makeShoe, hilo } from '../bj/cards.js';
import { chips, num } from '../ui/util.js';
import { loc, t } from '../i18n.js';

const OPT = {
  bank: [[100, '100'], [200, '200'], [400, '400'], [800, '800'], [1600, (1600).toLocaleString(loc())]],
  spread: [[4, t('1 à {n}', { n: 4 })], [8, t('1 à {n}', { n: 8 })], [12, t('1 à {n}', { n: 12 })]],
  pen: [[.65, '65 %'], [.75, '75 %'], [.85, '85 %']],
  unit: [[10, t('{n} $', { n: 10 })], [25, t('{n} $', { n: 25 })], [100, t('{n} $', { n: 100 })]],
  hours: [[10, '10 h'], [50, '50 h'], [200, '200 h']],
};
const ROUNDS_H = 80, VAR = 1.3;
const betOf = (tc, max) => (tc < 1 ? 1 : Math.min(max, Math.max(1, Math.round(tc * max / 4))));
const edgeOf = tc => -0.005 + 0.005 * tc;

const cache = {};
/** Comptes réels exacts au moment de miser, sur 1 500 sabots simulés (2 joueurs à table environ). */
function tcSample(decks, pen) {
  const k = decks + '|' + pen; if (cache[k]) return cache[k];
  const out = [];
  for (let s = 0; s < 1500; s++) {
    const sh = makeShoe(decks), cut = Math.floor(sh.length * pen); let pos = 0, rc = 0;
    while (pos < cut) {
      out.push(rc / Math.max(.5, (sh.length - pos) / 52));
      const used = 4 + Math.floor(Math.random() * 4);
      for (let i = 0; i < used && pos < sh.length; i++) rc += hilo(sh[pos++].v);
    }
  }
  return (cache[k] = Float64Array.from(out));
}
// Fonction de répartition de la loi normale (approximation d'Abramowitz et Stegun).
function Phi(x) { const t = 1 / (1 + .2316419 * Math.abs(x)), d = .3989423 * Math.exp(-x * x / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }

export function mount(root, setStats) {
  const c = st.bankSim = Object.assign({ bank: 800, spread: 8, pen: .75, unit: 25, hours: 50 }, st.bankSim || {});
  root.innerHTML = `<div class="banksim">
    <section class="opts">
      <div class="box"><h2>${t('Ta méthode')}</h2>
        <h3>${t('Bankroll (en unités de mise)')}</h3><div class="chips" id="o-bank"></div>
        <h3>${t('Écart de mise (unités)')}</h3><div class="chips" id="o-spread"></div>
        <h3>${t('Pénétration du sabot (6 paquets)')}</h3><div class="chips" id="o-pen"></div>
        <h3>${t('Une unité vaut')}</h3><div class="chips" id="o-unit"></div>
        <h3>${t('Temps de jeu')}</h3><div class="chips" id="o-hours"></div></div>
      <div class="box" id="out"></div>
    </section>
    <p class="small">${t('Modèle éducatif simplifié : stratégie de base parfaite, {n} mains par heure, avantage d’environ −0,5 % plus 0,5 % par point de compte réel. Le comptage n’est pas illégal, mais un casino peut refuser un joueur. Ne mise jamais de l’argent dont tu as besoin.', { n: ROUNDS_H })}</p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  function calc() {
    const T = tcSample(6, c.pen); let ev = 0, v = 0, avgBet = 0;
    for (const tc of T) { const b = betOf(Math.floor(tc), c.spread); ev += b * edgeOf(tc); v += b * b * VAR; avgBet += b; }
    ev /= T.length; v /= T.length; avgBet /= T.length;
    const n = ROUNDS_H * c.hours, evH = ev * ROUNDS_H, sdH = Math.sqrt(v * ROUNDS_H);
    const ror = ev > 0 ? Math.exp(-2 * ev * c.bank / v) : 1;
    const lose = ev > 0 ? Phi(-(ev * n) / Math.sqrt(v * n)) : 1;
    const n0 = ev > 0 ? v / (ev * ev) : Infinity;
    const money = u => t('{n} $', { n: num(Math.round(u * c.unit)) }), pct = x => (x * 100).toLocaleString(loc(), { maximumFractionDigits: x < .01 ? 2 : 1 }) + '\u00a0%';
    setStats([[pct(ror), t('risque de ruine')], [money(evH), t('gain espéré / h')], [pct(ev / avgBet), t('avantage moyen')]]);
    $('out').innerHTML = `<h2>${t('Résultat')}</h2>
      <div class="kpis">
        <div><b>${money(evH)}</b><span>${t('gain espéré par heure')}</span></div>
        <div><b>± ${money(sdH)}</b><span>${t('écart-type par heure')}</span></div>
        <div><b class="${ror > .1 ? 'warn' : ''}">${pct(ror)}</b><span>${t('risque de tout perdre')}</span></div>
        <div><b>${pct(lose)}</b><span>${t('chance d’être perdant après {h} h', { h: c.hours })}</span></div>
      </div>
      <p>${t('Sur {h} h, tu peux espérer <b>{ev}</b>, mais le résultat varie normalement entre <b>{lo}</b> et <b>{hi}</b> (95 % des cas).', { h: c.hours, ev: money(evH * c.hours), lo: money(evH * c.hours - 2 * sdH * Math.sqrt(c.hours)), hi: money(evH * c.hours + 2 * sdH * Math.sqrt(c.hours)) })}</p>
      <p class="small">${t('Pour un risque de ruine sous 5 %, il te faudrait environ <b>{x}</b> de bankroll avec cette méthode.', { x: ev > 0 ? money(Math.ceil(-Math.log(.05) * v / (2 * ev))) : t('impossible : sans avantage, la ruine est certaine à long terme') })}</p>
      <p class="small">${t('Il faut environ <b>{h} h</b> de jeu pour que le gain espéré dépasse les écarts de chance. Ta bankroll : {b}.', { h: n0 === Infinity ? '∞' : num(Math.round(n0 / ROUNDS_H)), b: money(c.bank) })}</p>`;
  }
  for (const k in OPT) chips($('o-' + k), OPT[k], () => c[k], v => { c[k] = v; save(); calc(); });
  calc(); save();
}
