// Cotes au Hold'em : compter ses outs, en déduire ses chances, puis payer ou se coucher.
import { shuffled, evalN, catOf, rk, su } from './cards.js';
import { cardsH, choiceH, mark, pct } from './ui.js';
import { st, save } from '../state.js';
import { money, onKey, chose } from '../ui/util.js';
import { record, tipOnce } from '../progress.js';
import { t } from '../i18n.js';

const C2 = n => n * (n - 1) / 2;
const hasFlush = cs => [0, 1, 2, 3].some(s => cs.filter(c => su(c) === s).length >= 5);
const hasStraight = cs => { let m = 0; for (const c of cs) m |= 1 << rk(c); m = (m << 1) | ((m >> 12) & 1); for (let i = 0; i <= 9; i++) if (((m >> i) & 31) === 31) return true; return false; };
const made = cs => hasFlush(cs) || hasStraight(cs);

/** Une main au flop avec un tirage quinte ou couleur (au moins 4 outs). */
function scenario() {
  for (;;) {
    const d = shuffled(), h = d.slice(0, 2), f = d.slice(2, 5), cs = [...h, ...f];
    if (made(cs) || catOf(evalN(cs)) >= 3) continue;
    const outs = d.slice(5).filter(c => made([...cs, c]));
    if (outs.length >= 4) {
      const fl = [0, 1, 2, 3].some(s => cs.filter(c => su(c) === s).length === 4);
      return { h, f, outs: outs.length, fl, p2: 1 - C2(47 - outs.length) / C2(47), p1: outs.length / 47 };
    }
  }
}
function opts(good, pool, gap) {
  const o = new Set([good]); const p = pool.filter(x => Math.abs(x - good) >= gap).sort(() => Math.random() - .5);
  while (o.size < 4 && p.length) o.add(p.pop());
  return [...o].sort((a, b) => a - b);
}

export function mount(root, setStats) {
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="zone">${t('Flop')}</div><div class="cards board" id="board"></div>
      <div class="zone" style="margin-top:12px">${t('Toi')}</div><div class="cards" id="me"></div>
      <div class="label" id="q"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n4" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts">
      <div class="box"><h2>${t('Les outs')}</h2><p>${t('Un <b>out</b> est une carte qui complète ton tirage. Il reste 47 cartes inconnues au flop.')}</p>
        <table class="pay"><tr><th>${t('Tirage couleur')}</th><td>${t('{n} outs', { n: 9 })}</td></tr><tr><th>${t('Quinte par les deux bouts')}</th><td>${t('{n} outs', { n: 8 })}</td></tr><tr><th>${t('Quinte ventrale (il manque une carte au milieu)')}</th><td>${t('{n} outs', { n: 4 })}</td></tr><tr><th>${t('Couleur + quinte par les deux bouts')}</th><td>${t('{n} outs', { n: 15 })}</td></tr></table></div>
      <div class="box"><h2>${t('Payer ou se coucher')}</h2><p>${t('Si l’adversaire mise <b>M</b> dans un pot de <b>P</b>, tu payes M pour gagner P + M. Il te faut au moins <b>M ÷ (P + 2M)</b> de chances.')}</p>
        <p class="small">${t('Exemple : pot {p}, mise {m} → 50 ÷ 200 = 25 %. Ici on suppose que tu gagnes seulement si tu touches ton tirage.', { p: money(100), m: money(50) })}</p></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let s, step, pot, bet, ok3;
  const stats = () => setStats([[st.oddN ? Math.round((st.oddOk || 0) / st.oddN * 100) + ' %' : '–', t('justes')], [st.oddStreak || 0, t('série')], [st.oddN || 0, t('réponses')]]);
  const note = (ok, key) => { st.oddN = (st.oddN || 0) + 1; if (ok) { st.oddOk = (st.oddOk || 0) + 1; st.oddStreak = (st.oddStreak || 0) + 1; } else st.oddStreak = 0; save(); record(ok, 'count', key); stats(); };
  function ask() {
    $('fb').className = 'fb'; $('fb').innerHTML = ''; $('acts').classList.remove('hide');
    if (step === 0) {
      $('q').textContent = t('Combien de cartes te donnent une quinte ou une couleur au turn ?');
      $('acts').className = 'acts n4';
      $('acts').innerHTML = choiceH(opts(s.outs, [3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 15], 1).map(x => [x, x, 'var(--H)']));
    } else if (step === 1) {
      $('q').textContent = t('Avec {n} outs, quelles chances de toucher d’ici la river (2 cartes à venir) ?', { n: s.outs });
      const g = Math.round(s.p2 * 100);
      $('acts').className = 'acts n4';
      $('acts').innerHTML = choiceH(opts(g, [g - 24, g - 16, g - 10, g + 10, g + 16, g + 24].filter(x => x > 2 && x < 90), 8).map(x => [x, x + ' %', 'var(--H)']));
    } else {
      // pot et mise choisis pour que la réponse ne soit pas à 4 points près
      do { pot = 20 * (2 + Math.floor(Math.random() * 14)); bet = 10 * (1 + Math.floor(Math.random() * (pot / 5))); } while (Math.abs(bet / (pot + 2 * bet) - s.p2) < .05);
      $('q').textContent = t('Pot : {p}. L’adversaire fait tapis : {m}. Tu payes ?', { p: money(pot), m: money(bet) });
      $('acts').className = 'acts n2';
      $('acts').innerHTML = choiceH([['1', t('Payer'), 'var(--S)'], ['0', t('Se coucher'), 'var(--R)']]);
    }
  }
  function deal() { s = scenario(); step = 0; $('board').innerHTML = cardsH(s.f, true); $('me').innerHTML = cardsH(s.h, true); ask(); }
  function answer(v) {
    if ($('acts').classList.contains('hide')) return;
    let ok, good, html;
    if (step === 0) {
      good = s.outs; ok = +v === good;
      html = `<h2>${t(ok ? 'Oui : {x}' : 'Non : {x}', { x: t('{n} outs', { n: good }) })}</h2><p>${t(s.fl ? 'Tu as 4 cartes d’une couleur : il en reste 9 de cette couleur.' : (good === 8 ? 'Tirage quinte : 4 cartes à chaque bout, 8 outs.' : good === 4 ? 'Quinte ventrale : il manque une seule hauteur, 4 cartes.' : 'Tu as un tirage quinte.'))}${s.fl && good > 9 ? ' ' + t('En plus, des cartes te donnent la quinte.') : ''}</p>`;
      note(ok, 'pk|outs');
    } else if (step === 1) {
      good = Math.round(s.p2 * 100); ok = +v === good;
      html = `<h2>${t(ok ? 'Oui : {x}' : 'Non : {x}', { x: pct(s.p2, 1) })}</h2><p>${t('Règle express : {n} × 4 = {q} %. Calcul exact : 1 − ({a}/47 × {b}/46).', { n: s.outs, q: s.outs * 4, a: 47 - s.outs, b: 46 - s.outs })}</p>`;
      note(ok, 'pk|pct');
    } else {
      const need = bet / (pot + 2 * bet); good = s.p2 > need ? '1' : '0'; ok = v === good;
      html = `<h2>${t(ok ? 'Bonne décision : {x}' : 'Non : {x}', { x: t(good === '1' ? 'payer' : 'se coucher') })}</h2><p>${t('Tu payes {m} pour gagner {g} : il te faut {n}. Tu as {p}.', { m: money(bet), g: money(pot + bet), n: pct(need), p: pct(s.p2) })}</p>`;
      note(ok, 'pk|call');
    }
    mark($('acts'), good);
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = (ok ? html : html.replace('</h2>', '</h2>' + chose(step === 0 ? t('{n} outs', { n: v }) : step === 1 ? v + ' %' : t(v === '1' ? 'payer' : 'se coucher')))) + `<button class="next" id="next">${t(step < 2 ? 'Question suivante' : 'Nouvelle main')}</button>`;
    $('acts').classList.add('hide');
    $('next').onclick = () => { if (step < 2) { step++; ask(); } else deal(); };
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x && !x.disabled) answer(x.dataset.c); });
  const off = onKey(e => { if ((e.key === 'Enter' || e.key === ' ') && $('acts').classList.contains('hide')) { e.preventDefault(); $('next').click(); } });
  stats(); deal();
  return off;
}
