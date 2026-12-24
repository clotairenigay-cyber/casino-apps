// Exercice : choisir quelles cartes garder ; la réponse est comparée au calcul exact.
import { tableById, dealHand, EPS } from './engine.js';
import { solve } from './solver.js';
import { handH, payH, tableChips, fmtEv, holdText, tName } from './ui.js';
import { st, save } from '../state.js';
import { set20 } from '../ui/set20.js';
import { vpKey } from './quiz.js';
import { onKey, verdict } from '../ui/util.js';
import { record } from '../progress.js';
import { t } from '../i18n.js';

export function mount(root, setStats) {
  root.innerHTML = `<div class="vp">
    <section class="table vtable" aria-live="polite">
      <div class="zone" id="tname"></div>
      <div class="vhand" id="hand"></div>
      <p class="small" id="hint">${t('Touche les cartes à garder, puis valide.')}</p>
    </section>
    <div class="dock" aria-live="polite"><div class="fb" id="fb"></div><button class="deal" id="go">${t('Valider')}</button></div>
    <section class="opts">
      <details class="box fold"><summary>${t('Changer de machine')}</summary><div id="tables"></div></details>
      <div class="box">
        <label class="tog">${t('Revoir surtout mes erreurs')} <span id="errN" class="small" style="margin:0 auto 0 0"></span><input type="checkbox" id="review" ${st.vpReview ? 'checked' : ''}></label>
        <p class="small keys">${t('Touches : 1 à 5 pour garder une carte, Entrée pour valider.')}</p></div>
      <div class="box" id="pay"></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let hand, held = 0, holds = null, pend = null, done = false, alive = true, fresh = false;

  const stats = () => {
    setStats([[st.vpN ? Math.round(st.vpOk / st.vpN * 100) + '\u00a0%' : '–', t('tenues parfaites')], [st.vpStreak || 0, t('série')], [st.vpN ? fmtEv((st.vpCost || 0) / st.vpN) : '–', t('coût moyen / main')]]);
    const e = (st.vpErr || []).filter(x => x.t === st.vpTable).length; $('errN').textContent = e ? t('({n} à revoir)', { n: e }) : '';
  };
  const tb = () => tableById(st.vpTable);
  function render() {
    $('tname').textContent = tName(tb());
    $('hand').innerHTML = handH(hand, held, { game: tb().game, best: done ? holds[0].mask : -1, anim: fresh });
    fresh = false;
    $('pay').innerHTML = payH(st.vpTable);
    $('tables').innerHTML = tableChips(st.vpTable);
    $('hint').classList.toggle('hide', done); $('go').innerHTML = done ? S.label(t('Main suivante')) : t('Valider');
  }
  function deal() {
    done = false; held = 0; holds = null; $('fb').className = 'fb'; $('fb').innerHTML = '';
    const errs = (st.vpErr || []).filter(x => x.t === st.vpTable);
    hand = st.vpReview && errs.length && Math.random() < .6 ? errs[Math.floor(Math.random() * errs.length)].h.slice() : dealHand().slice(0, 5);
    const mine = hand;
    fresh = true;
    pend = solve(hand, st.vpTable).then(h => { if (mine === hand) holds = h; return h; });
    render();
  }
  async function check() {
    if (done) return S.next();
    $('go').textContent = t('Calcul…'); $('go').disabled = true;
    const h0 = hand; await pend;
    if (!alive) return;
    $('go').disabled = false;
    if (hand !== h0 || !holds) return;
    const best = holds[0], mine = holds.find(x => x.mask === held);
    const ok = best.ev - mine.ev < EPS, cost = best.ev - mine.ev;
    st.vpN = (st.vpN || 0) + 1; st.vpCost = (st.vpCost || 0) + cost;
    st.vpErr = (st.vpErr || []).filter(x => !(x.t === st.vpTable && x.h.join() === hand.join()));
    if (ok) { st.vpOk = (st.vpOk || 0) + 1; st.vpStreak = (st.vpStreak || 0) + 1; }
    else { st.vpStreak = 0; st.vpErr.push({ t: st.vpTable, h: hand.slice() }); if (st.vpErr.length > 40) st.vpErr.shift(); }
    const key = vpKey(st.vpTable, hand); S.add(ok, key); record(ok, 'dec', key);
    done = true;
    const top = holds.slice(0, 3);
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `${verdict(ok, holdText(hand, ok ? held : best.mask), holdText(hand, held))}
      ${ok ? '' : `<p>${t(cost * 5 >= 2 ? 'Ton choix rapporte {ev} crédits en moyenne : tu perds {c} crédits par main.' : 'Ton choix rapporte {ev} crédits en moyenne : tu perds {c} crédit par main.', { ev: fmtEv(mine.ev), c: fmtEv(cost) })}</p>`}
      <p class="small" style="margin-top:6px">${t('Meilleures tenues (gain moyen pour 5 crédits misés) :')}</p>
      <ol class="tops">${top.map(x => `<li class="${x.mask === held ? 'mine' : ''}">${holdText(hand, x.mask)} <b>${fmtEv(x.ev)}</b></li>`).join('')}</ol>`;
    stats(); render();
  }
  const toggle = i => { if (done) return; held ^= 1 << i; render(); };

  $('hand').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) toggle(+b.dataset.i); });
  $('go').addEventListener('click', check);
  $('tables').addEventListener('click', e => { const b = e.target.closest('[data-table]'); if (!b) return; st.vpTable = b.dataset.table; save(); stats(); deal(); });
  $('review').addEventListener('change', e => { st.vpReview = e.target.checked; save(); });
  const off = onKey(e => {
    if (e.target.tagName === 'INPUT') return;
    if (/^[1-5]$/.test(e.key)) toggle(+e.key - 1);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!$('go').disabled && !S.ended()) check(); }
  });
  const S = set20('vp', root.firstElementChild, deal, ['#vp-play', t('Jouer une vraie partie')]);
  stats(); S.open();
  return () => { alive = false; off(); };
}
