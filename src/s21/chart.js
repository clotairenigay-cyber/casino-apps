// Spanish 21 : charte complète, avec le nombre de cartes à partir duquel la décision change.
import { cell, UPV, UPN } from './strat.js';
import { ACT } from '../bj/strategy.js';
import { st, save } from '../state.js';
import { t } from '../i18n.js';

export function mount(root, setStats) {
  const TABS = [['h', t('Totaux durs')], ['s', t('Mains souples')], ['p', t('Paires')]];
  root.innerHTML = `<section class="chart">
    <div class="tabs" id="tabs"></div><div class="key" id="key"></div><div id="tbl"></div>
    <p class="small">${t('Un petit chiffre dans une case : à partir de ce nombre de cartes, on tire. Exemple : {ex} = rester avec 2 ou 3 cartes, tirer avec 4 cartes ou plus.', { ex: ACT.S[1] + '4' })}</p>
    ${ACT.R[1] === 'A' ? `<p class="small">${t('Attention : la colonne A est l’As du croupier ; une case A veut dire Abandonner.')}</p>` : ''}
    <label class="tog">${t('Le croupier tire sur 17 souple (H17)')}<input type="checkbox" id="h17" ${st.s21s17 ? '' : 'checked'}></label>
    <div class="tips">
      <div class="tip"><b>${t('Abandonner')}</b> ${t('16 et 17 contre As, et la paire de 8 contre As (H17).')}</div>
      <div class="tip"><b>${t('12 :')}</b> ${t('toujours tirer.')}</div>
      <div class="tip"><b>${t('As-7 (18 souple) :')}</b> ${t('tirer contre 9, 10 et As.')}</div>
    </div>
  </section>`;
  const $ = id => root.querySelector('#' + id);
  st.s21tab = st.s21tab || 'h';
  const draw = () => {
    $('tabs').innerHTML = TABS.map(([k, n]) => `<button class="chip" data-t="${k}" aria-pressed="${st.s21tab === k}">${n}</button>`).join('');
    $('key').innerHTML = ['H', 'S', 'D', 'P', 'R'].map(a => `<span style="--c:${ACT[a][2]}">${ACT[a][1]} = ${ACT[a][0]}</span>`).join('');
    const k = st.s21tab;
    const rows = k === 'h' ? [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(v => [v, v === 8 ? t('8 ou moins') : v === 18 ? t('18 et +') : String(v)])
      : k === 's' ? [13, 14, 15, 16, 17, 18, 19, 20].map(v => [v, 'A-' + (v - 11) + ' (' + v + ')'])
        : [1, 10, 9, 8, 7, 6, 5, 4, 3, 2].map(v => [v, v === 1 ? 'A-A' : v + '-' + v]);
    $('tbl').innerHTML = `<table class="st"><thead><tr><th>${t('Ta main')}</th>${UPN.map(u => `<th>${u}</th>`).join('')}</tr></thead><tbody>${rows.map(([v, l]) => `<tr><th>${l}</th>${UPV.map(u => {
      const c = cell(k, v, u), A = ACT[c.a];
      const tip = c.from ? t('{a} ; avec {n} cartes ou plus : {b}', { a: A[0], n: c.from, b: ACT[c.then][0].toLowerCase() }) : A[0];
      return `<td style="background:${A[2]}" title="${tip}">${A[1]}${c.from ? `<sub>${c.from}</sub>` : ''}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table>`;
  };
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; st.s21tab = b.dataset.t; save(); draw(); });
  $('h17').addEventListener('change', e => { st.s21s17 = !e.target.checked; save(); draw(); });
  setStats([]);
  draw();
}
