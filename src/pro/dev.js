// Pro · Écarts de comptage : Illustrious 18 et Fab 4.
import { st, save } from '../state.js';
import { ACT, UPL, UP } from '../bj/strategy.js';
import { cardH, cardV, actBtns, KEYS } from '../bj/render.js';
import { record, tipOnce } from '../progress.js';
import { onKey, sgn } from '../ui/util.js';
import { DEVS, devAction } from './devdata.js';

const NAME = { ...Object.fromEntries(Object.entries(ACT).map(([k, v]) => [k, v[0]])), I: 'Prendre l’assurance', N: 'Refuser l’assurance' };
const rnd = n => Math.floor(Math.random() * n);
function cardsFor(d) {
  if (d.ins) return [10, 9];
  if (d.pair) return [10, 10];
  const o = []; for (let a = 2; a <= 10; a++) { const b = d.tot - a; if (b > a && b <= 10) o.push([a, b]); }
  return o.length ? o[rnd(o.length)] : [d.tot - 2, 2];
}
const idxTxt = i => (i > 0 ? '+' : i < 0 ? '−' : '') + Math.abs(i);

export function mount(root, setStats) {
  let set = st.devSet || 'all', cur = null, answered = false;
  const pool = () => DEVS.filter(d => set === 'all' || d.set === set);
  const stats = () => setStats([[st.devN ? Math.round((st.devOk || 0) / st.devN * 100) + ' %' : '–', 'justes'], [st.devStreak || 0, 'série'], [DEVS.length, 'écarts']]);
  root.innerHTML = `<div class="drill">
    <div class="seg dtabs three-t" id="sets"></div>
    <section class="table" aria-live="polite">
      <div class="tcb" id="tc"></div>
      <div class="zone">Croupier</div><div class="cards" id="dealer"></div><div class="gap"></div>
      <div class="zone">Toi</div><div class="cards" id="player"></div><div class="label" id="lab"></div>
    </section>
    <div class="dock"><div class="acts" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts"><div class="box"><h2>Les écarts</h2><p class="small">Quand le compte réel atteint l’indice, la bonne décision change. Les 18 écarts de l’« Illustrious 18 » et les 4 abandons du « Fab 4 » font l’essentiel du gain du comptage.</p>
      <table class="dtab"><tr><th>Situation</th><th>Indice</th><th>À partir de l’indice</th></tr>${DEVS.map(d => `<tr><td>${d.label}</td><td>${idxTxt(d.idx)}</td><td>${NAME[d.above]}</td></tr>`).join('')}</table>
      <p class="small">Indices Hi-Lo pour 6 à 8 paquets, croupier qui reste sur 17 souple. Sous l’indice, on joue la stratégie de base.</p></div></section></div>`;
  const $ = id => root.querySelector('#' + id);
  const drawSets = () => { $('sets').innerHTML = [['all', 'Tout'], ['I18', 'Illustrious 18'], ['Fab 4', 'Fab 4']].map(([k, n]) => `<button data-s="${k}" aria-pressed="${set === k}">${n}</button>`).join(''); };
  function deal() {
    answered = false;
    const d = pool()[rnd(pool().length)];
    const tc = d.idx + rnd(7) - 3;
    cur = { d, tc, cards: cardsFor(d) };
    $('tc').innerHTML = `Compte réel <b>${sgn(tc)}</b>`;
    $('dealer').innerHTML = cardH(cardV(d.up)) + '<div class="card back new"></div>';
    $('player').innerHTML = cur.cards.map(v => cardH(cardV(v))).join('');
    $('lab').textContent = d.ins ? 'Le croupier montre un As : assurance ?' : d.label;
    $('acts').innerHTML = d.ins
      ? `<button data-a="I" style="background:var(--S)">Assurance<small>Oui</small></button><button data-a="N" style="background:var(--H)">Pas d’assurance<small>Non</small></button>`
      : actBtns(a => (a === 'P' && !d.pair) || (a === 'R' && !d.surr));
    $('acts').classList.toggle('two', !!d.ins);
    $('acts').classList.remove('hide'); $('fb').className = 'fb';
  }
  function answer(a) {
    if (answered) return; answered = true;
    const { d, tc } = cur, good = devAction(d, tc), ok = a === good;
    st.devN = (st.devN || 0) + 1; if (ok) { st.devOk = (st.devOk || 0) + 1; st.devStreak = (st.devStreak || 0) + 1; } else st.devStreak = 0;
    record(ok, 'count', 'dev|' + d.id);
    root.querySelectorAll('#acts button').forEach(b => { b.disabled = true; b.classList.add(b.dataset.a === good ? 'ok' : 'no'); });
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `<h3>${ok ? '✓ ' : '✗ Il fallait : '}${NAME[good]}</h3>
      <p><b>${d.label}, indice ${idxTxt(d.idx)} :</b> à partir d’un compte réel de ${idxTxt(d.idx)}, ${NAME[d.above].toLowerCase()} ; en dessous, ${NAME[d.below].toLowerCase()}. Ici le compte est ${sgn(tc)}.</p>
      <button class="next" id="next">Situation suivante</button>`;
    $('next').onclick = deal; $('acts').classList.add('hide');
    stats();
  }
  $('sets').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; set = st.devSet = b.dataset.s; save(); drawSets(); deal(); });
  $('acts').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) answer(b.dataset.a); });
  const off = onKey(e => {
    if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); deal(); return; }
    const a = KEYS[e.key.toLowerCase()]; if (a && !answered) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); }
  });
  tipOnce('dev', 'Ces écarts s’appliquent aussi dans « Partie » : active-les dans les options de la table.');
  drawSets(); stats(); deal();
  return off;
}
