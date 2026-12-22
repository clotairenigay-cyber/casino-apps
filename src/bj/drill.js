// Exercice : choisir la bonne décision selon la stratégie de base.
import { UP, UPL, ACT, code, best, rule } from './strategy.js';
import { rnd } from './cards.js';
import { st, save, rules } from '../state.js';
import { cardV, cardH, actBtns, rulesBox, KEYS } from './render.js';
import { onKey, chose } from '../ui/util.js';
import { record, sfx, tipOnce } from '../progress.js';
import { curSet, addHand, newSet, weakest, SET } from './set.js';
import { missLabel } from '../go/label.js';
import { t as tr } from '../i18n.js';

const MODES = [['all', tr('Tout')], ['h', tr('Durs')], ['s', tr('Souples')], ['p', tr('Paires')]];
const randUp = () => [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10, 11][rnd(13)];
const pickW = w => { let s = 0; for (const k in w) s += w[k]; let x = Math.random() * s; for (const k in w) { x -= w[k]; if (x < 0) return +k; } };

function makeHand(t, v) {
  if (t === 'p') return [v, v];
  if (t === 's') return [11, v];
  const o = []; for (let a = 2; a <= 10; a++) { const b = v - a; if (b > a && b <= 10) o.push([a, b]); }
  const p = o[rnd(o.length)]; return Math.random() < .5 ? p : [p[1], p[0]];
}
function label(c) {
  if (c.t === 'p') return c.v === 11 ? tr('Paire d’As') : tr('Paire de {v}', { v: c.v });
  if (c.t === 's') return tr('As-{v} · {t} souple', { v: c.v, t: 11 + c.v });
  return tr('{t} dur', { t: c.v });
}
function why(c, a) {
  const raw = code(c.t, c.v, c.ui, rules());
  if (raw === 'd' && a === 'D') return tr('Si tu ne peux pas doubler (3 cartes ou plus), reste.');
  if ((raw === 'R' || raw === 'r' || raw === 'p') && !st.surr) return tr('Si l’abandon était permis, il faudrait abandonner ici.');
  if (c.t === 'h' && c.v >= 12 && c.v <= 16 && c.up <= 6 && a === 'S') return tr('Le croupier montre une carte faible : il risque de sauter, ne prends pas le risque de dépasser.');
  if (c.t === 'h' && c.v >= 12 && c.v <= 16 && c.up >= 7 && a === 'H') return tr('Le croupier montre une carte forte : rester sur ce total perd trop souvent.');
  if (a === 'D') return tr('Situation favorable : tu doubles ta mise quand tu as l’avantage.');
  return '';
}

export function mount(root, setStats) {
  root.innerHTML = `<div class="drill" id="drill">
    <div class="bilan" id="bilan"></div>
    <div class="seg dtabs" id="modes" role="group" aria-label="${tr('Type de main')}"></div>
    <section class="table" aria-live="polite">
      <div class="zone">${tr('Croupier')}</div><div class="cards" id="dealer"></div>
      <div class="gap"></div>
      <div class="zone">${tr('Toi')} <b id="hlabel"></b> · ${tr('Que fais-tu ?')}</div><div class="cards" id="player"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts">
      <div class="box"><h2>${tr('Révision')}</h2>
        <label class="tog">${tr('Revoir surtout mes erreurs')} <span id="errN" class="small" style="margin:0 auto 0 0"></span><input type="checkbox" id="review" ${st.review ? 'checked' : ''}></label>
        <p class="small keys">${tr('Touches : T tirer · R rester · D doubler · S séparer · A abandonner · Entrée pour continuer.')}</p>
      </div>
      <div class="box" id="rules"></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let cur = null, answered = false;

  const stats = () => {
    setStats([[st.n ? Math.round(st.ok / st.n * 100) + ' %' : '–', tr('précision')], [st.streak, tr('série')], [curSet().n + '/' + SET, tr('mains')]]);
    const e = Object.keys(st.err).length; $('errN').textContent = e ? tr('({n} à revoir)', { n: e }) : '';
  };
  const drawModes = () => {
    const c = st.cat || {};
    $('modes').innerHTML = MODES.map(([k, n]) => { const x = k === 'all' ? [st.ok, st.n] : (c[k] || [0, 0]); return `<button data-m="${k}" aria-pressed="${st.mode === k}">${n}<small>${x[1] ? Math.round(x[0] / x[1] * 100) + ' %' : '–'}</small></button>`; }).join('');
  };
  const render = () => {
    const c = cur;
    $('dealer').innerHTML = cardH(cardV(c.up)) + '<div class="card back new"></div>';
    $('player').innerHTML = c.cards.map(v => cardH(cardV(v))).join('');
    $('hlabel').textContent = label(c);
    $('acts').innerHTML = actBtns(a => a === 'R' ? !st.surr && 'hide' : a === 'P' && c.t !== 'p');
    $('fb').className = 'fb'; $('fb').innerHTML = '';
    $('acts').classList.remove('hide');
  };
  const deal = () => {
    answered = false;
    let t, v, up;
    const errs = Object.keys(st.err);
    if (st.review && errs.length && Math.random() < .7) {
      const k = errs[rnd(errs.length)].split('|'); t = k[0][0]; v = +k[0].slice(1); up = +k[1];
    } else {
      t = st.mode === 'all' ? ['h', 'h', 's', 'p'][rnd(4)] : st.mode;
      if (t === 'h') v = pickW({ 5: 1, 6: 1, 7: 1, 8: 2, 9: 4, 10: 4, 11: 4, 12: 5, 13: 4, 14: 4, 15: 5, 16: 6, 17: 3, 18: 1, 19: 1 });
      else if (t === 's') v = 2 + rnd(8);
      else v = pickW({ 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1.3, 11: 1 });
      up = randUp();
    }
    cur = { t, v, up, ui: UP.indexOf(up), cards: makeHand(t, v) };
    render();
  };
  const answer = a => {
    if (answered) return; answered = true;
    const c = cur, good = best(c.t, c.v, c.ui, rules()), ok = a === good, k = c.t + c.v + '|' + c.up;
    st.n++; st.cat = st.cat || {}; const cc = st.cat[c.t] = st.cat[c.t] || [0, 0]; cc[1]++; if (ok) cc[0]++;
    if (ok) { st.ok++; st.streak++; st.best = Math.max(st.best, st.streak); if (st.err[k] && --st.err[k] <= 0) delete st.err[k]; }
    else { st.streak = 0; st.err[k] = 2; }
    addHand(c.t, 'bj|' + k, ok);
    st.lastHl = { t: c.t, v: c.v, ui: c.ui }; st.tab = c.t;
    save();
    root.querySelectorAll('#acts button').forEach(b => { b.disabled = true; b.classList.add(b.dataset.a === good ? 'ok' : 'no'); });
    const w = why(c, good);
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `<h2>${tr(ok ? 'Bonne réponse : {a}' : 'Non, il fallait {a}', { a: ACT[good][0].toLowerCase() })}</h2>${ok ? '' : chose(ACT[a][0].toLowerCase())}
      <p><b>${tr('{h} contre {u} :', { h: label(c), u: UPL[c.ui] })}</b> ${rule(c.t, c.v, rules())}</p>${w ? `<p>${w}</p>` : ''}
      <button class="next" id="next">${curSet().n >= SET ? tr('Voir mon bilan') : tr('Main suivante')} <small>${curSet().n}/${SET}</small></button>`;
    $('next').onclick = next;
    $('acts').classList.add('hide');
    record(ok, 'dec', 'bj|' + k);
    stats(); drawModes();
  };

  /** Fin des 20 mains : score, point faible, mains à retenir et suite logique. */
  const bilan = () => {
    const s = curSet(), w = weakest(s), good = s.ok >= 16, real = (st.rDec || 0) < 20, exam = (st.examBest || 0) < 90;
    const NAME = { h: tr('Totaux durs'), s: tr('Mains souples'), p: tr('Paires') };
    const main = !good && w ? ['cat', tr('20 mains : {x}', { x: NAME[w] })] : good && real ? ['#bj-real', tr('Jouer une vraie partie')] : good && exam ? ['#go-exam', tr('Passer l’examen')] : ['again', tr('Encore 20 mains')];
    const btn = ([k, n], cls) => (k[0] === '#' ? `<a class="${cls} btnlink" href="${k}" data-end>${n}</a>` : `<button class="${cls}" data-end="${k}">${n}</button>`);
    const miss = s.m.slice(-3).map(missLabel).filter(Boolean);
    $('bilan').innerHTML = `<div class="box big-box"><h2 tabindex="-1">${s.ok} / ${SET}</h2>
      <p>${s.ok >= 18 ? tr('Excellent : tu suis presque toujours la bonne stratégie.') : good ? tr('Très bien : encore quelques réflexes à fixer.') : tr('C’est normal au début : chaque erreur t’apprend une règle.')}</p>
      <table class="dtab">${['h', 's', 'p'].filter(k => s.c[k]).map(k => `<tr class="${k === w ? 'weak' : ''}"><td>${NAME[k]}</td><td>${s.c[k][0]}/${s.c[k][1]}</td><td>${k === w ? tr('à travailler') : ''}</td></tr>`).join('')}</table>
      ${miss.length ? `<h3>${tr('À retenir')}</h3><ul class="bmiss">${miss.map(l => `<li><b>${l.name}</b><small>${l.tip}</small></li>`).join('')}</ul>` : ''}
      ${btn(main, 'deal')}${main[0] === 'again' ? '' : btn(['again', tr('Encore 20 mains')], 'ghost wide')}<a class="ghost wide btnlink" href="#accueil" data-end>${tr('Retour à l’accueil')}</a></div>`;
    $('drill').classList.add('ended'); scrollTo(0, 0); $('bilan').querySelector('h2').focus({ preventScroll: true });
    $('bilan').onclick = e => {
      const b = e.target.closest('[data-end]'); if (!b) return;
      newSet();
      if (b.dataset.end) st.mode = b.dataset.end === 'cat' ? w : 'all';
      save();
      if (b.dataset.end) { $('drill').classList.remove('ended'); drawModes(); stats(); deal(); scrollTo(0, 0); }
    };
  };
  const next = () => { if (curSet().n >= SET) { sfx('level'); bilan(); } else deal(); };

  $('acts').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) answer(b.dataset.a); });
  $('modes').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; st.mode = b.dataset.m; save(); drawModes(); deal(); });
  $('review').addEventListener('change', e => { st.review = e.target.checked; save(); });
  rulesBox($('rules'), () => { stats(); drawModes(); if (!answered) render(); });
  const off = onKey(e => {
    if (e.target.tagName === 'INPUT') return;
    if (answered && (e.key === 'Enter' || e.key === ' ')) { if ($('drill').classList.contains('ended')) return; e.preventDefault(); next(); return; }
    const a = KEYS[e.key.toLowerCase()];
    if (a && !answered) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); }
  });
  st.view = 'drill'; save();
  drawModes(); stats(); deal();
  if (curSet().n >= SET) { answered = true; bilan(); } // série finie puis page quittée : le bilan attend
  return off;
}
