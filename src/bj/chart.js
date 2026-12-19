// Charte complète de la stratégie de base.
import { UP, UPL, ACT, best } from './strategy.js';
import { st, save, rules } from '../state.js';
import { rulesBox } from './render.js';
import { t } from '../i18n.js';

const TABS = [['h', t('Totaux durs')], ['s', t('Mains souples')], ['p', t('Paires')]];

export function mount(root, setStats) {
  root.innerHTML = `<section class="chart">
    <p class="small">${t('La case de la dernière main de l’Exercice est encadrée.')}</p>
    <div class="tabs" id="tabs"></div><div class="key" id="key"></div><div id="tbl"></div>
    <div class="tips">
      <div class="tip">${t('<b>Toujours séparer</b> les As et les 8.')}</div>
      <div class="tip">${t('<b>Ne jamais séparer</b> les 10 ni les 5 (une paire de 5, c’est un 10 dur : on double).')}</div>
      <div class="tip">${t('<b>12 contre 2 ou 3 :</b> on tire. On ne reste sur 12 que contre 4, 5, 6.')}</div>
      <div class="tip">${t('<b>13 à 16 :</b> rester contre 2–6, tirer contre 7 à As. Le croupier faible risque de sauter.')}</div>
      <div class="tip">${t('<b>As-7 (18 souple) :</b> le piège. On tire contre 9, 10 et As.')}</div>
      <div class="tip">${t('<b>Plus de 2 cartes :</b> si la charte dit Doubler, tu tires (avec As-7, tu restes).')}</div>
    </div>
    <section class="opts"><div class="box" id="rules"></div></section>
  </section>`;
  const $ = id => root.querySelector('#' + id);
  const draw = () => {
    const hl = st.lastHl;
    $('tabs').innerHTML = TABS.map(([k, n]) => `<button class="chip" data-t="${k}" aria-pressed="${st.tab === k}">${n}</button>`).join('');
    $('key').innerHTML = ['H', 'S', 'D', 'P', 'R'].filter(a => a !== 'R' || st.surr).map(a => `<span style="--c:${ACT[a][2]}">${ACT[a][1]} = ${ACT[a][0]}</span>`).join('');
    let rows;
    if (st.tab === 'h') rows = [[8, t('8 ou moins')], [9, '9'], [10, '10'], [11, '11'], [12, '12'], [13, '13'], [14, '14'], [15, '15'], [16, '16'], [17, '17'], [18, t('18 et +')]];
    else if (st.tab === 's') rows = [2, 3, 4, 5, 6, 7, 8, 9].map(v => [v, 'A-' + v + ' (' + (11 + v) + ')']);
    else rows = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map(v => [v, v === 11 ? 'A-A' : v + '-' + v]);
    let hv = null;
    if (hl && hl.t === st.tab) hv = hl.t === 'h' ? Math.min(18, Math.max(8, hl.v)) : hl.v;
    $('tbl').innerHTML = `<table class="st"><thead><tr><th>${t('Ta main')}</th>${UPL.map(u => `<th>${u}</th>`).join('')}</tr></thead><tbody>${rows.map(([v, l]) => `<tr><th>${l}</th>${UP.map((u, i) => { const a = best(st.tab, v, i, rules()); return `<td class="${hv === v && hl.ui === i ? 'cur' : ''}" style="background:${ACT[a][2]}" title="${ACT[a][0]}">${ACT[a][1]}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  };
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; st.tab = b.dataset.t; save(); draw(); });
  rulesBox($('rules'), draw);
  setStats([]);
  draw();
}
