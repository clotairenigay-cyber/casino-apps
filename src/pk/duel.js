// Duel avant le flop : estimer les chances de ta main contre celle de l'adversaire.
import { shuffled, evalN, rk, su, classOf } from './cards.js';
import { cardsH, choiceH, mark, pct, handName } from './ui.js';
import { inRange } from './ranges.js';
import { st, save } from '../state.js';
import { set20 } from '../ui/set20.js';
import { onKey, verdict } from '../ui/util.js';
import { record } from '../progress.js';
import { t } from '../i18n.js';

/** Chances de gagner de a contre b (égalité comptée pour moitié), par tirage au sort de 8 000 tableaux. */
export function equity(a, b, n = 8000) {
  const used = new Set([...a, ...b]), rest = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
  let w = 0, t = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 5; j++) { const k = j + Math.floor(Math.random() * (rest.length - j)); [rest[j], rest[k]] = [rest[k], rest[j]]; }
    const bd = rest.slice(0, 5), x = evalN([...a, ...bd]), y = evalN([...b, ...bd]);
    if (x > y) w++; else if (x === y) t++;
  }
  return { eq: (w + t / 2) / n, tie: t / n };
}
/** Le type de duel, avec la règle à retenir. */
function kind(a, b) {
  const [a1, a2] = a.map(rk).sort((x, y) => y - x), [b1, b2] = b.map(rk).sort((x, y) => y - x);
  const pa = a1 === a2, pb = b1 === b2;
  if (pa && pb) return t('Paire contre paire plus petite : environ 80 contre 20.');
  if (pa || pb) {
    const [p, h, l] = pa ? [a1, b1, b2] : [b1, a1, a2];
    if (h > p && l > p) return t('Paire contre deux cartes plus hautes : presque pile ou face, environ 55 contre 45 pour la paire.');
    if (h > p) return t('Paire contre une carte plus haute et une plus basse : environ 70 contre 30 pour la paire.');
    return t('Paire contre deux cartes plus basses : environ 80 contre 20 pour la paire.');
  }
  if (a1 === b1 || a1 === b2 || a2 === b1 || a2 === b2) return t('Main dominée (une carte en commun, l’autre plus faible) : environ 70 contre 30 pour la meilleure carte restante.');
  if (Math.min(a1, a2) > Math.max(b1, b2) || Math.min(b1, b2) > Math.max(a1, a2)) return t('Deux cartes hautes contre deux plus basses : environ 65 contre 35.');
  return t('Cartes croisées (une haute et une basse chacun) : environ 55 contre 45 pour la carte la plus haute.');
}

export function mount(root, setStats) {
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="zone">${t('Adversaire')}</div><div class="cards" id="them"></div>
      <div class="gap"></div>
      <div class="zone">${t('Toi')}</div><div class="cards" id="me"></div>
      <div class="label ask" id="lab">${t('Quelles chances de gagner pour toi ?')}</div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n4" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts"><div class="box"><h2>${t('Les duels à connaître')}</h2>
      <table class="pay"><tr><th>${t('Paire contre paire plus petite')}</th><td>80 / 20</td></tr><tr><th>${t('Paire contre 2 cartes plus basses')}</th><td>80 / 20</td></tr>
      <tr><th>${t('Main dominée (A-R contre A-D)')}</th><td>70 / 30</td></tr><tr><th>${t('Paire contre 1 carte plus haute')}</th><td>70 / 30</td></tr>
      <tr><th>${t('2 cartes hautes contre 2 basses')}</th><td>65 / 35</td></tr><tr><th>${t('Paire contre 2 cartes plus hautes')}</th><td>55 / 45</td></tr></table>
      <p class="small">${t('Des cartes assorties ajoutent 2 à 4 points.')}</p></div></section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let a, b, r, done;
  const stats = () => setStats([[st.duelN ? Math.round((st.duelOk || 0) / st.duelN * 100) + '\u00a0%' : '–', t('justes')], [st.duelStreak || 0, t('série')], [st.duelN || 0, t('duels')]]);
  function deal() {
    do { const d = shuffled(); a = d.slice(0, 2); b = d.slice(2, 4); } while (!inRange('btn', classOf(...a)) || !inRange('btn', classOf(...b)));
    r = equity(a, b); done = false;
    const g = Math.round(r.eq * 20) * 5, o = new Set([g]);
    const pool = [g - 20, g - 10, g + 10, g + 20, g - 30, g + 30].filter(x => x >= 5 && x <= 95);
    while (o.size < 4 && pool.length) o.add(pool.splice(Math.floor(Math.random() * Math.min(pool.length, 4)), 1)[0]);
    $('them').innerHTML = cardsH(b, true); $('me').innerHTML = cardsH(a, true);
    $('acts').innerHTML = choiceH([...o].sort((x, y) => x - y).map(x => [x, x + '\u00a0%', 'var(--H)']));
    $('acts').classList.remove('hide'); $('fb').className = 'fb'; $('fb').innerHTML = '';
  }
  function answer(v) {
    if (done) return; done = true;
    const opts = [...$('acts').querySelectorAll('button[data-c]')].map(x => +x.dataset.c);
    const best = opts.reduce((m, x) => Math.abs(x / 100 - r.eq) < Math.abs(m / 100 - r.eq) ? x : m, opts[0]);
    const ok = +v === best;
    st.duelN = (st.duelN || 0) + 1; if (ok) { st.duelOk = (st.duelOk || 0) + 1; st.duelStreak = (st.duelStreak || 0) + 1; } else st.duelStreak = 0;
    save(); S.add(ok, 'pk|duel'); record(ok, 'dec', 'pk|duel');
    mark($('acts'), best);
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `${verdict(ok, best + '\u00a0%', v + '\u00a0%')}
      <p><b>${t('{a} contre {b} : {p} pour toi', { a: handName(a), b: handName(b), p: pct(r.eq) })}</b></p><p>${kind(a, b)}</p>${su(a[0]) === su(a[1]) || su(b[0]) === su(b[1]) ? `<p class="small">${t('Cartes assorties : quelques points de plus grâce à la couleur.')}</p>` : ''}
      <p class="small">${t('Égalité dans {p} des cas, comptée pour moitié.', { p: pct(r.tie) })}</p>
      <button class="next" id="next">${S.label(t('Duel suivant'))}</button>`;
    $('next').onclick = S.next; $('acts').classList.add('hide'); stats();
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x) answer(x.dataset.c); });
  const off = onKey(e => { if (done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!S.ended()) S.next(); } });
  const S = set20('duel', root.firstElementChild, deal);
  stats(); S.open();
  return off;
}
