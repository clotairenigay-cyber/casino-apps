// Repère la bonne machine : deux tables de paiement, laquelle rend le plus ?
import { PAYTABLES, CATS } from './engine.js';
import { st, save } from '../state.js';
import { onKey } from '../ui/util.js';
import { record, sfx, tipOnce } from '../progress.js';
import { loc, t } from '../i18n.js';
import { tName } from './ui.js';

const pct = x => x.toLocaleString(loc(), { minimumFractionDigits: 2 }) + ' %';
const TIP = {
  job: t('En Jacks or Better, regarde seulement le full et la couleur pour une mise de 1 : 9 et 6, c’est la bonne machine. Chaque point de moins sur le full coûte environ 1,1 %.'),
  deuces: t('En Deuces Wild, regarde le carré, le quintuple et la quinte flush. Le plein paiement est 5 / 15 / 9 : le carré sort très souvent, alors le payer 4 au lieu de 5 coûte plusieurs points de retour.'),
};

export function mount(root, setStats) {
  root.innerHTML = `<div class="vp">
    <section class="table" aria-live="polite">
      <div class="label" style="margin:0 0 10px">${t('Quelle machine choisir ?')}</div>
      <div class="duo" id="duo"></div>
      <div class="fb" id="fb" style="margin-top:12px"></div>
    </section>
    <div class="dock"><button class="deal" id="go" disabled>${t('Choisis une machine')}</button></div>
    <section class="opts"><div class="box"><h2>${t('Pourquoi c’est important')}</h2>
      <p class="small" style="margin-top:0">${t('Deux machines identiques en apparence peuvent rendre 95 % ou 99,5 %. La stratégie parfaite ne sert à rien sur une mauvaise table : choisir la machine, c’est la première décision.')}</p></div>
      <div class="box"><h2>${t('Retours de référence')}</h2><table class="pay"><tbody>${PAYTABLES.map(tb => `<tr><th>${tName(tb)}</th><td>${pct(tb.ret)}</td></tr>`).join('')}</tbody></table>
      <p class="small">${t('Retours avec stratégie parfaite et mise de 5 crédits.')}</p></div></section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let pair, done;
  const stats = () => setStats([[st.vmN ? Math.round(st.vmOk / st.vmN * 100) + ' %' : '–', t('bons choix')], [st.vmN || 0, t('comparaisons')]]);

  function next() {
    const game = Math.random() < .5 ? 'job' : 'deuces', list = PAYTABLES.filter(tb => tb.game === game);
    const a = list[Math.floor(Math.random() * list.length)]; let b;
    do b = list[Math.floor(Math.random() * list.length)]; while (b === a);
    pair = [a, b]; done = -1; $('fb').className = 'fb'; render();
  }
  function card(tb, i) {
    const other = pair[1 - i], cats = CATS[tb.game];
    const better = done >= 0 && tb.ret > other.ret;
    return `<button class="mach${done === i ? ' picked' : ''}${better ? ' better' : ''}" data-m="${i}" ${done >= 0 ? 'disabled' : ''}>
      <b>${t('Machine {x}', { x: 'AB'[i] })}</b><span class="small">${tb.game === 'job' ? 'Jacks or Better' : 'Deuces Wild'}</span>
      <table class="pay"><tbody>${cats.map((n, k) => `<tr class="${done >= 0 && tb.pay[k] !== other.pay[k] ? 'diff' : ''}"><th>${t(n)}</th><td>${tb.pay[k] * 5}</td></tr>`).join('')}</tbody></table>
      ${done >= 0 ? `<span class="ret">${pct(tb.ret)}</span>` : ''}</button>`;
  }
  function render() {
    $('duo').innerHTML = pair.map(card).join('');
    $('go').disabled = done < 0; $('go').textContent = done < 0 ? t('Choisis une machine') : t('Comparaison suivante');
  }
  function pick(i) {
    if (done >= 0) return;
    done = i; const ok = pair[i].ret > pair[1 - i].ret;
    st.vmN = (st.vmN || 0) + 1; if (ok) st.vmOk = (st.vmOk || 0) + 1; record(ok, 'dec'); stats();
    const g = pair[0].game, diff = Math.abs(pair[0].ret - pair[1].ret);
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `<h3>${ok ? t('Bon choix') : t('Mauvais choix')}</h3><p>${t('Écart : {p} de retour. Les lignes en couleur sont celles qui diffèrent.', { p: pct(diff) })}</p><p class="small">${TIP[g]}</p>`;
    render();
  }
  $('duo').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) pick(+b.dataset.m); });
  $('go').addEventListener('click', () => { if (done >= 0) next(); });
  const off = onKey(e => {
    if (e.key === 'a' || e.key === 'A' || e.key === '1') pick(0);
    else if (e.key === 'b' || e.key === 'B' || e.key === '2') pick(1);
    else if ((e.key === 'Enter' || e.key === ' ') && done >= 0) { e.preventDefault(); next(); }
  });
  stats(); next();
  return off;
}
