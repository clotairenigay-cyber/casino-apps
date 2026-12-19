// Hold'em contre le croupier : 3 décisions par main, comparées à la stratégie optimale.
import { shuffled, evalN, nameOf } from '../pk/cards.js';
import { cardsH, choiceH, pct } from '../pk/ui.js';
import { uthPre, uthFlop, uthRiver, uthSettle, UTH_PRE_TXT, UTH_FLOP_TXT } from './rules.js';
import { st, save } from '../state.js';
import { money, onKey } from '../ui/util.js';
import { record, tipOnce, sfx } from '../progress.js';
import { t, loc } from '../i18n.js';

const ANTE = 10;
const STEPS = [
  [['4', t('Miser 4×'), 'var(--S)'], ['0', t('Checker'), 'var(--H)']],
  [['2', t('Miser 2×'), 'var(--S)'], ['0', t('Checker'), 'var(--H)']],
  [['1', t('Miser 1×'), 'var(--S)'], ['0', t('Se coucher'), 'var(--R)']],
];

export function mount(root, setStats) {
  tipOnce('uth', t('Tu mises une ante et une blinde. Tu ne peux relancer qu’une fois : 4× avant le flop, 2× au flop ou 1× à la fin. Plus tôt tu mises, plus tu gagnes quand tu as raison.'));
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="zone">${t('Croupier')}</div><div class="cards" id="dealer"></div>
      <div class="zone" style="margin-top:12px">${t('Tableau')}</div><div class="cards board" id="board"></div>
      <div class="zone" style="margin-top:12px">${t('Toi')}</div><div class="cards" id="me"></div>
      <div class="label" id="lab"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n2" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts">
      <div class="box"><h2>${t('La stratégie optimale')}</h2>
        <p><b>${t('Avant le flop.')}</b> ${UTH_PRE_TXT}</p>
        <p><b>${t('Au flop.')}</b> ${UTH_FLOP_TXT}</p>
        <p><b>${t('À la fin.')}</b> ${t('Mise 1× si tu as une paire cachée ou mieux, ou si moins de 21 cartes du croupier te battent. Ici l’appli fait le calcul exact sur les 990 mains possibles du croupier.')}</p>
       <p class="small">${t('Bien joué, le casino garde environ 2,2 % de l’ante.')}</p></div>
      <div class="box"><h2>${t('Les paiements')}</h2>
        <p>${t('Si tu bats le croupier : ta mise et ton ante sont payées 1 pour 1. Si le croupier n’a pas au moins une paire, l’ante est rendue.')}</p>
        <table class="pay"><caption>${t('Blinde (si tu gagnes)')}</caption>
        ${[['Quinte flush royale', 500, 1], ['Quinte flush', 50, 1], ['Carré', 10, 1], ['Full', 3, 1], ['Couleur', 3, 2], ['Quinte', 1, 1]].map(([n, a, c]) => `<tr><th>${t(n)}</th><td>${t('{a} pour {b}', { a, b: c })}</td></tr>`).join('')}<tr><th>${t('Moins bien')}</th><td>${t('rendue')}</td></tr></table></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let d, h, dl, b, step, mult, notes, wrong;
  st.uthBank = st.uthBank ?? 1000;

  const stats = () => setStats([[st.uthN ? Math.round((st.uthOk || 0) / st.uthN * 100) + ' %' : '–', t('décisions justes')], [st.uthStreak || 0, t('série')], [money(st.uthBank), t('banque')]]);
  const shown = () => step === 0 ? [null, null, null, null, null] : step === 1 ? [...b.slice(0, 3), null, null] : b;
  function render(anim) {
    $('dealer').innerHTML = cardsH(step === 3 ? dl : [null, null], anim);
    $('board').innerHTML = cardsH(step === 3 ? b : shown(), anim);
    $('me').innerHTML = cardsH(h, anim);
    $('acts').innerHTML = step < 3 ? choiceH(STEPS[step]) : '';
    $('lab').textContent = step >= 1 ? nameOf(evalN([...h, ...(step === 1 ? b.slice(0, 3) : b)])) : '';
  }
  function deal() {
    d = shuffled(); h = d.slice(0, 2); dl = d.slice(2, 4); b = d.slice(4, 9); step = 0; mult = 0; notes = []; wrong = false;
    $('fb').className = 'fb'; $('fb').innerHTML = ''; $('acts').classList.remove('hide');
    render(true);
  }
  function answer(v) {
    const m = +v;
    let good, why;
    if (step === 0) { good = uthPre(h) ? 4 : 0; why = UTH_PRE_TXT; }
    else if (step === 1) { const [y, r] = uthFlop(h, b.slice(0, 3)); good = y ? 2 : 0; why = t('Ici {r}.', { r }); }
    else { const r = uthRiver(h, b); good = r.bet ? 1 : 0; why = t('Tu bats le croupier dans {w} des cas (égalité {e}) : {n} mains sur 990 te battent. Miser rapporte en moyenne {v} ante, se coucher −2.', { w: pct(r.win), e: pct(r.tie), n: r.beat, v: (r.ev >= 0 ? '+' : '−') + Math.abs(r.ev).toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }); }
    const ok = m === good;
    st.uthN = (st.uthN || 0) + 1; if (ok) { st.uthOk = (st.uthOk || 0) + 1; st.uthStreak = (st.uthStreak || 0) + 1; } else st.uthStreak = 0;
    record(ok, 'dec', 'uth|' + ['pre', 'flop', 'river'][step]);
    if (!ok) { wrong = true; notes.push(`<p><b>${t('{p} : il fallait {a}.', { p: t(['Avant le flop', 'Au flop', 'À la fin'][step]), a: STEPS[step].find(x => +x[0] === good)[1].toLowerCase() })}</b> ${why}</p>`); }
    else if (step === 2) notes.push(`<p class="small">${why}</p>`);
    if (m > 0 || step === 2) { mult = m; finish(); } else { step++; render(false); }
    stats();
  }
  function finish() {
    step = 3;
    const net = uthSettle(h, dl, b, mult) * ANTE;
    st.uthBank += net; save();
    render(true);
    $('acts').classList.add('hide');
    const p = evalN([...h, ...b]), q = evalN([...dl, ...b]);
    const res = t(!mult ? 'Couché' : p > q ? 'Gagné' : p < q ? 'Perdu' : 'Égalité');
    sfx(net > 0 ? 'chip' : 'card');
    $('fb').className = 'fb show ' + (wrong ? 'bad' : 'good');
    $('fb').innerHTML = `<h3>${res} : ${net >= 0 ? '+' : ''}${money(net)}</h3>
      <p>${t('Toi : {a} · Croupier : {b}', { a: nameOf(p), b: nameOf(q) })}${mult && p > q && q < 16 ** 5 ? ' ' + t('(pas qualifié, ante rendue)') : ''}</p>
      ${notes.join('') || `<p>${t('Toutes tes décisions étaient justes.')}</p>`}
      <button class="next" id="next">${t('Main suivante')}</button>`;
    $('next').onclick = deal;
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x && step < 3) answer(x.dataset.c); });
  const off = onKey(e => {
    if (step === 3 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); deal(); }
    else if (step < 3 && (e.key === '1' || e.key === '2')) answer(STEPS[step][+e.key - 1][0]);
  });
  stats(); deal();
  return off;
}
