// Hold'em contre le croupier : 3 décisions par main, comparées à la stratégie optimale.
import { shuffled, evalN, nameOf } from '../pk/cards.js';
import { cardsH, choiceH, pct } from '../pk/ui.js';
import { uthPre, uthFlop, uthRiver, uthSettle, UTH_PRE_TXT, UTH_FLOP_TXT } from './rules.js';
import { st, save } from '../state.js';
import { money, onKey } from '../ui/util.js';
import { record, tipOnce, sfx } from '../progress.js';

const ANTE = 10;
const STEPS = [
  [['4', 'Miser 4×', 'var(--S)'], ['0', 'Checker', 'var(--H)']],
  [['2', 'Miser 2×', 'var(--S)'], ['0', 'Checker', 'var(--H)']],
  [['1', 'Miser 1×', 'var(--S)'], ['0', 'Se coucher', 'var(--R)']],
];

export function mount(root, setStats) {
  tipOnce('uth', 'Tu mises une ante et une blinde. Tu ne peux relancer qu’une fois : 4× avant le flop, 2× au flop ou 1× à la fin. Plus tôt tu mises, plus tu gagnes quand tu as raison.');
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="zone">Croupier</div><div class="cards" id="dealer"></div>
      <div class="zone" style="margin-top:12px">Tableau</div><div class="cards board" id="board"></div>
      <div class="zone" style="margin-top:12px">Toi</div><div class="cards" id="me"></div>
      <div class="label" id="lab"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n2" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts">
      <div class="box"><h2>La stratégie optimale</h2>
        <p><b>Avant le flop.</b> ${UTH_PRE_TXT}</p>
        <p><b>Au flop.</b> ${UTH_FLOP_TXT}</p>
        <p><b>À la fin.</b> Mise 1× si tu as une paire cachée ou mieux, ou si moins de 21 cartes du croupier te battent. Ici l’appli fait le calcul exact sur les 990 mains possibles du croupier.</p>
        <p class="small">Appelé « Ultimate Texas Hold’em » dans les casinos. Bien joué, le casino garde environ 2,2 % de l’ante.</p></div>
      <div class="box"><h2>Les paiements</h2>
        <p>Si tu bats le croupier : ta mise et ton ante sont payées 1 pour 1. Si le croupier n’a pas au moins une paire, l’ante est rendue.</p>
        <table class="pay"><caption>Blinde (si tu gagnes)</caption>
        <tr><th>Quinte flush royale</th><td>500 pour 1</td></tr><tr><th>Quinte flush</th><td>50 pour 1</td></tr><tr><th>Carré</th><td>10 pour 1</td></tr>
        <tr><th>Full</th><td>3 pour 1</td></tr><tr><th>Couleur</th><td>3 pour 2</td></tr><tr><th>Quinte</th><td>1 pour 1</td></tr><tr><th>Moins bien</th><td>rendue</td></tr></table></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let d, h, dl, b, step, mult, notes;
  st.uthBank = st.uthBank ?? 1000;

  const stats = () => setStats([[st.uthN ? Math.round((st.uthOk || 0) / st.uthN * 100) + ' %' : '–', 'décisions justes'], [st.uthStreak || 0, 'série'], [money(st.uthBank), 'banque']]);
  const shown = () => step === 0 ? [null, null, null, null, null] : step === 1 ? [...b.slice(0, 3), null, null] : b;
  function render(anim) {
    $('dealer').innerHTML = cardsH(step === 3 ? dl : [null, null], anim);
    $('board').innerHTML = cardsH(step === 3 ? b : shown(), anim);
    $('me').innerHTML = cardsH(h, anim);
    $('acts').innerHTML = step < 3 ? choiceH(STEPS[step]) : '';
    $('lab').textContent = step >= 1 ? nameOf(evalN([...h, ...(step === 1 ? b.slice(0, 3) : b)])) : '';
  }
  function deal() {
    d = shuffled(); h = d.slice(0, 2); dl = d.slice(2, 4); b = d.slice(4, 9); step = 0; mult = 0; notes = [];
    $('fb').className = 'fb'; $('fb').innerHTML = ''; $('acts').classList.remove('hide');
    render(true);
  }
  function answer(v) {
    const m = +v;
    let good, why;
    if (step === 0) { good = uthPre(h) ? 4 : 0; why = UTH_PRE_TXT; }
    else if (step === 1) { const [y, r] = uthFlop(h, b.slice(0, 3)); good = y ? 2 : 0; why = 'Ici ' + r + '.'; }
    else { const r = uthRiver(h, b); good = r.bet ? 1 : 0; why = `Tu bats le croupier dans ${pct(r.win)} des cas (égalité ${pct(r.tie)}) : ${r.beat} mains sur 990 te battent. Miser rapporte en moyenne ${r.ev >= 0 ? '+' : '−'}${Math.abs(r.ev).toFixed(2)} ante, se coucher −2.`; }
    const ok = m === good;
    st.uthN = (st.uthN || 0) + 1; if (ok) { st.uthOk = (st.uthOk || 0) + 1; st.uthStreak = (st.uthStreak || 0) + 1; } else st.uthStreak = 0;
    record(ok, 'dec', 'uth|' + ['pre', 'flop', 'river'][step]);
    if (!ok) notes.push(`<p><b>${['Avant le flop', 'Au flop', 'À la fin'][step]} : il fallait ${STEPS[step].find(x => +x[0] === good)[1].toLowerCase()}.</b> ${why}</p>`);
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
    const res = !mult ? 'Couché' : p > q ? 'Gagné' : p < q ? 'Perdu' : 'Égalité';
    sfx(net > 0 ? 'chip' : 'card');
    $('fb').className = 'fb show ' + (notes.some(x => x.includes('il fallait')) ? 'bad' : 'good');
    $('fb').innerHTML = `<h3>${res} : ${net >= 0 ? '+' : ''}${money(net)}</h3>
      <p>Toi : ${nameOf(p)} · Croupier : ${nameOf(q)}${mult && p > q && q < 16 ** 5 ? ' (pas qualifié, ante rendue)' : ''}</p>
      ${notes.join('') || '<p>Toutes tes décisions étaient justes.</p>'}
      <button class="next" id="next">Main suivante</button>`;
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
