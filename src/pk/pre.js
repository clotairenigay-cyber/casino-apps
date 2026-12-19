// Avant le flop : ouvrir (relancer) ou se coucher selon sa place à la table.
import { shuffled, classOf } from './cards.js';
import { cardsH, choiceH, mark, pct } from './ui.js';
import { POS, inRange, grid, share } from './ranges.js';
import { st, save } from '../state.js';
import { onKey } from '../ui/util.js';
import { record, tipOnce } from '../progress.js';

export function mount(root, setStats) {
  tipOnce('pre', 'Personne n’a relancé avant toi. Plus tu parles tard, plus tu peux ouvrir de mains.');
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="seats" id="seats"></div>
      <div class="zone" style="margin-top:10px" id="pinfo"></div>
      <div class="cards" id="me"></div>
      <div class="label" id="lab"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n2" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts"><div class="box" style="grid-column:1/-1"><h2>Les mains à ouvrir</h2>
      <div class="chips" id="gpos"></div>
      <div class="hgrid" id="grid"></div>
      <p class="small" id="gsh"></p>
      <p class="small">En haut à droite : assorties (s). En bas à gauche : dépareillées (o). Diagonale : paires. Fourchettes simplifiées pour une table de 6 joueurs.</p></div></section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let pos, cls, done, gp = 'utg';
  const stats = () => setStats([[st.preN ? Math.round((st.preOk || 0) / st.preN * 100) + ' %' : '–', 'justes'], [st.preStreak || 0, 'série'], [st.preN || 0, 'mains']]);
  function drawGrid() {
    $('gpos').innerHTML = POS.map(([k, n]) => `<button class="chip" data-g="${k}" aria-pressed="${k === gp}">${n}</button>`).join('');
    $('grid').innerHTML = grid().map(c => `<span class="${inRange(gp, c) ? 'in' : ''}${c === cls && done ? ' me' : ''}">${c}</span>`).join('');
    $('gsh').textContent = `${POS.find(p => p[0] === gp)[1]} : tu ouvres ${pct(share(gp))} des mains.`;
  }
  function deal() {
    const p = POS[Math.floor(Math.random() * POS.length)];
    let h;
    // la moitié du temps, une main proche de la limite (jouable d'une autre place)
    do { h = shuffled().slice(0, 2); cls = classOf(...h); } while (Math.random() < .5 ? !inRange('btn', cls) || (inRange('utg', cls) && Math.random() < .7) : false);
    pos = p[0]; done = false;
    $('seats').innerHTML = POS.map(([k, n]) => `<span class="${k === pos ? 'on' : ''}">${n}</span>`).join('') + '<span>Grosse blinde</span>';
    $('pinfo').textContent = 'Tu es ' + p[1] + ' · ' + p[2];
    $('me').innerHTML = cardsH(h, true);
    $('lab').textContent = cls;
    $('acts').innerHTML = choiceH([['1', 'Relancer', 'var(--S)'], ['0', 'Se coucher', 'var(--R)']]);
    $('acts').classList.remove('hide'); $('fb').className = 'fb'; $('fb').innerHTML = '';
    gp = pos; drawGrid();
  }
  function answer(v) {
    if (done) return; done = true;
    const good = inRange(pos, cls) ? '1' : '0', ok = v === good;
    st.preN = (st.preN || 0) + 1; if (ok) { st.preOk = (st.preOk || 0) + 1; st.preStreak = (st.preStreak || 0) + 1; } else st.preStreak = 0;
    save(); record(ok, 'dec', 'pk|pre|' + pos);
    mark($('acts'), good);
    const from = POS.find(p => inRange(p[0], cls));
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `<h3>${ok ? 'Oui' : 'Non'} : ${good === '1' ? 'relancer' : 'se coucher'} avec ${cls}</h3>
      <p>${from ? `${cls} s’ouvre dès la place « ${from[1]} ».` : `${cls} est trop faible, même au bouton.`} Regarde la grille ci-dessous.</p>
      <button class="next" id="next">Main suivante</button>`;
    $('next').onclick = deal; $('acts').classList.add('hide'); drawGrid(); stats();
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x) answer(x.dataset.c); });
  $('gpos').addEventListener('click', e => { const x = e.target.closest('[data-g]'); if (x) { gp = x.dataset.g; drawGrid(); } });
  const off = onKey(e => {
    if (done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); deal(); }
    else if (!done && e.key === '1') answer('1'); else if (!done && e.key === '2') answer('0');
  });
  stats(); deal();
  return off;
}
