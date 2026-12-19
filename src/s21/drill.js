// Spanish 21 : exercice de stratégie de base, avec des mains de 2 à 5 cartes.
import { s21Best, UPV, UPN } from './strat.js';
import { ACT } from '../bj/strategy.js';
import { cardH, actBtns, KEYS } from '../bj/render.js';
import { SU } from '../bj/cards.js';
import { st, save } from '../state.js';
import { onKey } from '../ui/util.js';
import { record, tipOnce } from '../progress.js';
import { t } from '../i18n.js';

// Paquet espagnol : pas de 10 (seulement Valet, Dame, Roi) ; 1 = As.
const draw = () => { const r = Math.floor(Math.random() * 12); return r === 0 ? 1 : r <= 8 ? r + 1 : 10; };
const face = v => ({ r: v === 1 ? 'A' : v === 10 ? ['J', 'Q', 'K'][Math.floor(Math.random() * 3)] : String(v), s: SU[Math.floor(Math.random() * 4)], v: v === 1 ? 11 : v, anim: true });
function total(cs) {
  let s = 0, a = false; for (const c of cs) { s += c; if (c === 1) a = true; }
  return a && s + 10 <= 21 ? { t: s + 10, soft: true } : { t: s, soft: false };
}
/** Une main où la décision n'est pas évidente (ni 21 ni moins de 8). */
function makeHand() {
  for (;;) {
    const r = Math.random(), n = r < .45 ? 2 : r < .7 ? 3 : r < .9 ? 4 : 5;
    const cs = []; for (let i = 0; i < n; i++) cs.push(draw());
    const { t: tot, soft } = total(cs);
    if (tot >= 21 || tot < 8) continue;
    if (n >= 3 && !soft && tot < 12) { if (Math.random() < .6) continue; }
    if (n === 2 && cs[0] !== cs[1] && Math.random() < .15) { const v = 1 + Math.floor(Math.random() * 10); cs[0] = cs[1] = v; if (v === 1 && Math.random() < .5) continue; }
    const tt = total(cs); if (tt.t >= 21) continue;
    return { cs, ...tt, n, pair: n === 2 && cs[0] === cs[1] ? cs[0] : null };
  }
}
export function label(h) {
  if (h.pair) return h.pair === 1 ? t('Paire d’As') : t('Paire de {v}', { v: h.pair });
  const kind = h.soft ? t('{t} souple', { t: h.t }) : t('{t} dur', { t: h.t });
  return t('{kind} · {n} cartes', { kind, n: h.n });
}
function why(h, a, up) {
  if (h.n >= 3) {
    const two = s21Best(h.t, h.soft, 2, up, null), b2 = two === 'R' ? 'H' : two;
    if (b2 !== a) return t('Avec 2 cartes, il faudrait {a2}. Avec {n} cartes, le bonus du 21 à 5 cartes et plus pousse à tirer.', { a2: ACT[b2][0].toLowerCase(), n: h.n });
  }
  if (a === 'R') return t('Abandonner rend la moitié de la mise : c’est mieux que de jouer cette main.');
  if (a === 'D' && h.n >= 3) return t('Au Spanish 21, tu peux doubler avec n’importe quel nombre de cartes.');
  return '';
}

export function mount(root, setStats) {
  tipOnce('s21', t('Au Spanish 21, il n’y a pas de 10 dans le paquet. Le 21 gagne toujours, et un 21 à 5 cartes ou plus paie un bonus : avec beaucoup de cartes, on tire plus souvent.'));
  root.innerHTML = `<div class="drill">
    <section class="table" aria-live="polite">
      <div class="zone">${t('Croupier')}</div><div class="cards" id="dealer"></div>
      <div class="gap"></div>
      <div class="zone">${t('Toi')}</div><div class="cards s21h" id="player"></div>
      <div class="label" id="hlabel"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts">
      <div class="box"><h2>${t('Règles de la table')}</h2>
        <label class="tog">${t('Le croupier tire sur 17 souple (H17)')}<input type="checkbox" id="h17" ${st.s21s17 ? '' : 'checked'}></label>
        <p class="small">${t('Paquets espagnols (48 cartes, sans les 10). Le 21 et le blackjack du joueur gagnent toujours. Abandon tardif. Doubler avec n’importe quel nombre de cartes, aussi après séparation. Bonus : 21 à 5 cartes 3 pour 2, 6 cartes 2 pour 1, 7 cartes et plus 3 pour 1 (pas après un doublement).')}</p></div>
      <div class="box"><h2>${t('Ce qui change par rapport au blackjack')}</h2>
        <p>${t('Sans les 10, le croupier saute moins souvent : on double et on sépare moins, on reste moins sur 13 et 14.')}</p>
        <p>${t('Avec 3, 4 ou 5 cartes, certaines mains où l’on resterait deviennent des mains où l’on tire, pour viser le bonus.')}</p></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let h, up, answered;
  const stats = () => setStats([[st.s21N ? Math.round((st.s21Ok || 0) / st.s21N * 100) + ' %' : '–', t('précision')], [st.s21Streak || 0, t('série')], [st.s21Best || 0, t('record')]]);
  function deal() {
    answered = false; h = makeHand(); up = UPV[Math.floor(Math.random() * 12) < 3 ? 8 : Math.floor(Math.random() * 10)];
    $('dealer').innerHTML = cardH(face(up)) + '<div class="card back new"></div>';
    $('player').innerHTML = h.cs.map(v => cardH(face(v))).join('');
    $('hlabel').textContent = label(h) + ' · ' + t('contre {u}', { u: UPN[UPV.indexOf(up)] });
    $('acts').innerHTML = actBtns(a => (a === 'P' && !h.pair) || (a === 'R' && h.n > 2));
    $('acts').classList.remove('hide'); $('fb').className = 'fb'; $('fb').innerHTML = '';
  }
  function answer(a) {
    if (answered) return; answered = true;
    const good = s21Best(h.t, h.soft, h.n, up, h.pair), ok = a === good;
    st.s21N = (st.s21N || 0) + 1;
    if (ok) { st.s21Ok = (st.s21Ok || 0) + 1; st.s21Streak = (st.s21Streak || 0) + 1; st.s21Best = Math.max(st.s21Best || 0, st.s21Streak); } else st.s21Streak = 0;
    save(); record(ok, 'dec', 's21|' + (h.pair ? 'p' + h.pair : (h.soft ? 's' : 'h') + h.t + '/' + Math.min(h.n, 5)) + '|' + up);
    root.querySelectorAll('#acts button').forEach(b => { b.disabled = true; b.classList.add(b.dataset.a === good ? 'ok' : 'no'); });
    const w = why(h, good, up);
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `<h3>${ok ? t('Bonne réponse : {a}', { a: ACT[good][0].toLowerCase() }) : t('Non, il fallait {a}', { a: ACT[good][0].toLowerCase() })}</h3>${w ? `<p>${w}</p>` : ''}
      <button class="next" id="next">${t('Main suivante')}</button>`;
    $('next').onclick = deal; $('acts').classList.add('hide'); stats();
  }
  $('acts').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) answer(b.dataset.a); });
  $('h17').addEventListener('change', e => { st.s21s17 = !e.target.checked; save(); deal(); });
  const off = onKey(e => {
    if (e.target.tagName === 'INPUT') return;
    if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); deal(); return; }
    const a = KEYS[e.key.toLowerCase()];
    if (a && !answered) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); }
  });
  stats(); deal();
  return off;
}
