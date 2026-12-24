// Avant le flop : ouvrir (relancer) ou se coucher selon sa place à la table.
import { shuffled, classOf } from './cards.js';
import { cardsH, choiceH, mark, pct, handWords } from './ui.js';
import { POS, inRange, grid, share } from './ranges.js';
import { preWhy } from './why.js';
import { set20 } from '../ui/set20.js';
import { st, save } from '../state.js';
import { onKey, verdict } from '../ui/util.js';
import { record } from '../progress.js';
import { t } from '../i18n.js';

export function mount(root, setStats) {
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="seats" id="seats"></div>
      <div class="zone" style="margin-top:10px" id="pinfo"></div>
      <div class="cards" id="me"></div>
      <div class="label" id="lab"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n2" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts"><div class="box" style="grid-column:1/-1"><h2>${t('Les mains à ouvrir')}</h2>
      <div class="chips" id="gpos"></div>
      <div class="hgrid" id="grid"></div>
      <p class="small" id="gsh"></p>
      <p class="small">${t('En haut à droite : assorties (s). En bas à gauche : dépareillées (o). Diagonale : paires. Fourchettes simplifiées pour une table de 6 joueurs.')}</p></div></section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let pos, cls, hand, done, gp = 'utg';
  const stats = () => setStats([[st.preN ? Math.round((st.preOk || 0) / st.preN * 100) + '\u00a0%' : '–', t('justes')], [st.preStreak || 0, t('série')], [st.preN || 0, t('mains')]]);
  function drawGrid() {
    $('gpos').innerHTML = POS.map(([k, n]) => `<button class="chip" data-g="${k}" aria-pressed="${k === gp}">${n}</button>`).join('');
    $('grid').innerHTML = grid().map(c => `<span class="${inRange(gp, c) ? 'in' : ''}${c === cls && done ? ' me' : ''}">${c.slice(0, 2)}${c[2] ? `<i>${c[2]}</i>` : ''}</span>`).join('');
    $('gsh').textContent = t('{p} : tu ouvres {x} des mains.', { p: POS.find(p => p[0] === gp)[1], x: pct(share(gp)) });
  }
  function deal() {
    const p = POS[Math.floor(Math.random() * POS.length)];
    let h;
    // la moitié du temps, une main proche de la limite (jouable d'une autre place)
    do { h = shuffled().slice(0, 2); cls = classOf(...h); } while (Math.random() < .5 ? !inRange('btn', cls) || (inRange('utg', cls) && Math.random() < .7) : false);
    pos = p[0]; hand = h; done = false;
    $('seats').innerHTML = POS.map(([k, n]) => `<span class="${k === pos ? 'on' : ''}">${n}</span>`).join('') + `<span>${t('Grosse blinde')}</span>`;
    $('pinfo').textContent = t('Tu es {p}', { p: p[1] }) + ' · ' + p[2];
    $('me').innerHTML = cardsH(h, true);
    $('lab').textContent = handWords(h);
    $('acts').innerHTML = choiceH([['1', t('Relancer'), 'var(--S)'], ['0', t('Se coucher'), 'var(--R)']]);
    $('acts').classList.remove('hide'); $('fb').className = 'fb'; $('fb').innerHTML = '';
    gp = pos; drawGrid();
  }
  function answer(v) {
    if (done) return; done = true;
    const good = inRange(pos, cls) ? '1' : '0', ok = v === good;
    st.preN = (st.preN || 0) + 1; if (ok) { st.preOk = (st.preOk || 0) + 1; st.preStreak = (st.preStreak || 0) + 1; } else st.preStreak = 0;
    save(); S.add(ok, 'pk|pre|' + pos); record(ok, 'dec', 'pk|pre|' + pos);
    mark($('acts'), good);
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `${verdict(ok, t(good === '1' ? 'Relancer' : 'Se coucher'), t(v === '1' ? 'Relancer' : 'Se coucher'))}
      <p>${preWhy(pos, hand)} ${t('Regarde la grille ci-dessous.')}</p>
      <button class="next" id="next">${S.label(t('Main suivante'))}</button>`;
    $('next').onclick = S.next; $('acts').classList.add('hide'); drawGrid(); stats();
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x) answer(x.dataset.c); });
  $('gpos').addEventListener('click', e => { const x = e.target.closest('[data-g]'); if (x) { gp = x.dataset.g; drawGrid(); } });
  const off = onKey(e => {
    if (done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!S.ended()) S.next(); }
    else if (!done && e.key === '1') answer('1'); else if (!done && e.key === '2') answer('0');
  });
  const S = set20('pre', root.firstElementChild, deal);
  stats(); S.open();
  return off;
}
