// Partie : on mise 5 crédits fictifs, on garde, on tire. Le coût de chaque erreur est compté.
import { RANKS, SUITS, tableById, dealHand, payOf, catName, evalOf, EPS } from './engine.js';
import { solve } from './solver.js';
import { handH, payH, tableChips, fmtEv, holdText, tName } from './ui.js';
import { st, save } from '../state.js';
import { vpKey } from './quiz.js';
import { onKey, sleep, bankBtn, wireBank, verdict, low } from '../ui/util.js';
import { record } from '../progress.js';
import { loc, lang, t } from '../i18n.js';

const BET = 5;
// « Tirer » veut dire Hit au blackjack mais Draw au vidéo poker : clé distincte hors du français.
const DRAW = () => (lang() === 'fr' ? 'Tirer' : t('Tirer (vidéo poker)'));

export function mount(root, setStats) {
  root.innerHTML = `<div class="vp">
    <section class="table vtable" aria-live="polite">
      <div class="zone" id="tname"></div>
      <div class="vhand" id="hand"></div>
      <div class="msg" id="msg"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="rfb" id="fb"></div><div class="brow" style="margin:4px 0"><span>${t('Crédits')} <b id="bank"></b></span><span>${t('Mise : 5')}</span></div><button class="deal" id="go">${t('Distribuer')}</button></div>
    <section class="opts">
      <details class="box fold"><summary>${t('Changer de machine')}</summary><div id="tables"></div></details>
      <div class="box">
        <label class="tog">${t('Montrer la meilleure tenue avant le tirage')}<input type="checkbox" id="adv" ${st.vpAdvice ? 'checked' : ''}></label>
        <p class="small">${t('On mise toujours 5 crédits : c’est la seule mise où la quinte royale paie 4 000 au lieu de 1 250.')} ${bankBtn()}</p></div>
      <div class="box" id="pay"></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let phase = 'bet', deck, hand = null, held = 0, holds = null, pend = null, win = -1, alive = true, fresh = false, busy = false;
  if (st.vpBank == null) st.vpBank = 1000;

  const tb = () => tableById(st.vpTable);
  const stats = () => setStats([[(st.vpBank).toLocaleString(loc()), t('crédits fictifs')], [st.vpHands || 0, t('mains jouées')], [st.vpHands ? fmtEv((st.vpPlayCost || 0) / st.vpHands) : '–', t('coût moyen des erreurs')]]);
  function render() {
    $('tname').textContent = tName(tb());
    const showBest = phase === 'hold' && st.vpAdvice && holds ? holds[0].mask : -1;
    $('hand').innerHTML = hand ? handH(hand, phase === 'hold' ? held : 0, { game: tb().game, best: showBest, anim: fresh }) : handH([0, 0, 0, 0, 0], 0, { back: true });
    fresh = false;
    $('pay').innerHTML = payH(st.vpTable, win);
    $('tables').innerHTML = tableChips(st.vpTable);
    $('bank').textContent = st.vpBank.toLocaleString(loc());
    $('go').textContent = phase === 'hold' ? DRAW() : (st.vpBank < BET ? t('Recharger la banque') : t('Distribuer'));
  }
  function deal() {
    if (st.vpBank < BET) { st.vpBank = 1000; save(); stats(); render(); return; }
    st.vpBank -= BET; save();
    deck = dealHand(); hand = deck.slice(0, 5); held = 0; holds = null; win = -1; phase = 'hold'; fresh = true;
    $('fb').className = 'rfb'; $('fb').textContent = ''; $('msg').textContent = t('Touche les cartes à garder.');
    const mine = hand;
    pend = solve(hand, st.vpTable).then(h => { if (mine === hand) { holds = h; if (st.vpAdvice && phase === 'hold') render(); } return h; });
    stats(); render();
  }
  async function draw() {
    if (busy) return; busy = true;
    const h0 = hand, mask = held, tid = st.vpTable;
    let next = 5; const fin = hand.map((c, i) => (mask >> i & 1) ? c : deck[next++]);
    phase = 'show'; hand = fin;
    await sleep(120); if (!alive) return;
    const ev = evalOf(tb());
    const cat = ev(...fin), pay = payOf(fin, tb()) * BET;
    win = cat; if (pay >= 800 * BET && cat === 0) st.royal = 1; st.vpBank += pay; st.vpHands = (st.vpHands || 0) + 1;
    fresh = true; render();
    $('msg').textContent = pay ? t('{cat} : +{n} crédits', { cat: t(catName(fin, tb())), n: pay.toLocaleString(loc()) }) : t('Pas de gain.');
    const all = await pend; if (!alive) return;
    const best = all[0], mine = all.find(x => x.mask === mask), cost = best.ev - mine.ev;
    st.vpPlayCost = (st.vpPlayCost || 0) + cost;
    const fb = $('fb');
    record(cost < EPS, 'dec', vpKey(tid, h0));
    if (cost < EPS) { fb.className = 'rfb good'; fb.textContent = t('Bonne réponse : {a}', { a: low(holdText(h0, mask)) }); }
    else { fb.className = 'fb show bad'; fb.innerHTML = `${verdict(false, holdText(h0, best.mask), holdText(h0, mask))}<p>${t('Ta main de départ : {c}.', { c: h0.map(c => RANKS[c >> 2] + SUITS[c & 3]).join(' ') })}</p><p>${t(cost * 5 >= 2 ? 'Ton choix rapporte {ev} crédits en moyenne : tu perds {c} crédits par main.' : 'Ton choix rapporte {ev} crédits en moyenne : tu perds {c} crédit par main.', { ev: fmtEv(mine.ev), c: fmtEv(cost) })}</p>`; if (tid === st.vpTable) { st.vpErr = st.vpErr || []; st.vpErr.push({ t: tid, h: h0.slice() }); if (st.vpErr.length > 40) st.vpErr.shift(); } }
    save(); stats(); phase = 'bet'; busy = false; render();
  }
  const go = () => { if (phase === 'hold') draw(); else if (phase === 'bet') deal(); };
  const toggle = i => { if (phase !== 'hold') return; held ^= 1 << i; render(); };

  $('hand').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) toggle(+b.dataset.i); });
  $('go').addEventListener('click', go);
  $('tables').addEventListener('click', e => { const b = e.target.closest('[data-table]'); if (!b || phase === 'hold' || busy) return; st.vpTable = b.dataset.table; save(); render(); });
  $('adv').addEventListener('change', e => { st.vpAdvice = e.target.checked; save(); render(); });
  wireBank($('bankReset'), () => st.vpBank, () => { st.vpBank = 1000; save(); stats(); render(); $('msg').textContent = ''; });
  const off = onKey(e => {
    if (e.target.tagName === 'INPUT') return;
    if (/^[1-5]$/.test(e.key)) toggle(+e.key - 1);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
  });
  stats(); render();
  return () => { alive = false; off(); };
}
