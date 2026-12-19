// Pro · Bankroll : gain espéré, écart-type et risque de ruine d'un compteur Hi-Lo.
// Modèle éducatif : avantage ≈ −0,5 % + 0,5 % par point de compte réel, variance 1,3 par main.
import { st, save } from '../state.js';
import { makeShoe, hilo } from '../bj/cards.js';
import { chips, num } from '../ui/util.js';
import { loc } from '../i18n.js';

const OPT = {
  bank: [[100, '100'], [200, '200'], [400, '400'], [800, '800'], [1600, '1 600']],
  spread: [[4, '1 à 4'], [8, '1 à 8'], [12, '1 à 12']],
  pen: [[.65, '65 %'], [.75, '75 %'], [.85, '85 %']],
  unit: [[10, '10 $'], [25, '25 $'], [100, '100 $']],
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
      <div class="box"><h2>Ta méthode</h2>
        <h3>Bankroll (en unités de mise)</h3><div class="chips" id="o-bank"></div>
        <h3>Écart de mise (unités)</h3><div class="chips" id="o-spread"></div>
        <h3>Pénétration du sabot (6 paquets)</h3><div class="chips" id="o-pen"></div>
        <h3>Une unité vaut</h3><div class="chips" id="o-unit"></div>
        <h3>Temps de jeu</h3><div class="chips" id="o-hours"></div></div>
      <div class="box" id="out"></div>
    </section>
    <p class="small">Modèle éducatif simplifié : stratégie de base parfaite, ${ROUNDS_H} mains par heure, avantage d’environ −0,5 % plus 0,5 % par point de compte réel. Le comptage n’est pas illégal, mais un casino peut refuser un joueur. Ne mise jamais de l’argent dont tu as besoin.</p>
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
    const money = u => num(Math.round(u * c.unit)) + ' $', pct = x => (x * 100).toLocaleString(loc(), { maximumFractionDigits: x < .01 ? 2 : 1 }) + ' %';
    setStats([[pct(ror), 'risque de ruine'], [money(evH), 'gain espéré / h'], [pct(ev / avgBet), 'avantage moyen']]);
    $('out').innerHTML = `<h2>Résultat</h2>
      <div class="kpis">
        <div><b>${money(evH)}</b><span>gain espéré par heure</span></div>
        <div><b>± ${money(sdH)}</b><span>écart-type par heure</span></div>
        <div><b class="${ror > .1 ? 'warn' : ''}">${pct(ror)}</b><span>risque de tout perdre</span></div>
        <div><b>${pct(lose)}</b><span>chance d’être perdant après ${c.hours} h</span></div>
      </div>
      <p>Sur ${c.hours} h, tu peux espérer <b>${money(evH * c.hours)}</b>, mais le résultat varie normalement entre <b>${money(evH * c.hours - 2 * sdH * Math.sqrt(c.hours))}</b> et <b>${money(evH * c.hours + 2 * sdH * Math.sqrt(c.hours))}</b> (95 % des cas).</p>
      <p class="small">Pour un risque de ruine sous 5 %, il te faudrait environ <b>${ev > 0 ? money(Math.ceil(-Math.log(.05) * v / (2 * ev))) : 'impossible : sans avantage, la ruine est certaine à long terme'}</b> de bankroll avec cette méthode.</p>
      <p class="small">Il faut environ <b>${n0 === Infinity ? '∞' : num(Math.round(n0 / ROUNDS_H))} h</b> de jeu pour que le gain espéré dépasse les écarts de chance. Ta bankroll : ${money(c.bank)}.</p>`;
  }
  for (const k in OPT) chips($('o-' + k), OPT[k], () => c[k], v => { c[k] = v; save(); calc(); });
  calc(); save();
}
