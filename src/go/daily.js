// Défi du jour : 20 mains de stratégie, les mêmes pour tout le monde ce jour-là.
import { st, save } from '../state.js';
import { cardV, cardH, actBtns, KEYS } from '../bj/render.js';
import { today, seeded, record, addXp, checkBadges, sfx } from '../progress.js';
import { stratQ, stratLabel, answerOf, explain, actName, fmtTime, share } from './common.js';
import { onKey } from '../ui/util.js';
import { ic } from '../ui/icons.js';
import { loc, t } from '../i18n.js';

const N = 20;

export function mount(root, setStats) {
  const d = today(), rnd = seeded('btc-' + d), Q = Array.from({ length: N }, () => stratQ(rnd));
  st.dailyLog = st.dailyLog || {};
  const official = () => !st.dailyLog[d];
  let i = 0, score = 0, t0 = 0, answered = false, phase = st.dailyLog[d] ? 'done' : 'intro', practice = false, msg = '';
  const $ = id => root.querySelector('#' + id);
  const stats = () => {
    const days = Object.keys(st.dailyLog).length;
    setStats([[st.dailyLog[d] ? st.dailyLog[d].score + '/20' : '–', t('aujourd’hui')], [(st.dayStreak || 0) + '', t('série de jours')], [days, t('défis finis')]]);
  };
  function render() {
    if (phase === 'intro') {
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic('calendar')}</div><h2>${t('Défi du {d}', { d: new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }) })}</h2>
        <p>${t('20 mains de stratégie de base, <b>les mêmes pour tout le monde aujourd’hui</b>. Une seule tentative compte : vise 20 sur 20, le plus vite possible.')}</p>
        <p class="small">${t('Règles du défi : croupier reste sur 17 souple, pas d’abandon.')}</p>
        <button class="deal" id="start">${t('Commencer le défi')}</button></div></div>`;
      $('start').onclick = () => { phase = 'play'; i = 0; score = 0; t0 = performance.now(); render(); };
      return;
    }
    if (phase === 'done') {
      const r = st.dailyLog[d];
      const left = new Date(); left.setHours(24, 0, 0, 0);
      const h = Math.floor((left - Date.now()) / 3600000), m = Math.floor((left - Date.now()) / 60000) % 60;
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic(r.score === N ? 'star' : r.score >= 17 ? 'flame' : 'calendar')}</div>
        <h2>${r.score} / ${N}</h2><p>${t('en {t}', { t: fmtTime(r.time) })}${practice ? ' · ' + t('essai pour le plaisir : {s}/{n}', { s: score, n: N }) : ''}</p>
        <p>${r.score === N ? t('Parfait !') + ' ' : ''}${(st.dayStreak || 0) > 1 ? t('Série : <b>{n} jours</b>', { n: st.dayStreak }) : t('Série : <b>{n} jour</b>', { n: st.dayStreak || 0 })}</p>
        <p class="small">${t('Prochain défi dans {h} h {m} min.', { h, m })}</p>
        <button class="deal" id="share">${t('Partager mon score')}</button><p class="small" id="shmsg">${msg}</p>
        <button class="ghost wide" id="again">${t('Rejouer pour m’entraîner (ne compte pas)')}</button></div></div>`;
      $('share').onclick = async () => { msg = await share(t('Beat the Casino · défi du {d} : {s}/{n} en {t} · {k} jours de suite', { d, s: r.score, n: N, t: fmtTime(r.time), k: st.dayStreak || 0 })); $('shmsg').textContent = msg; };
      $('again').onclick = () => { practice = true; phase = 'play'; i = 0; score = 0; t0 = performance.now(); render(); };
      return;
    }
    const q = Q[i];
    root.innerHTML = `<div class="drill daily">
      <div class="prog" aria-label="${t('Progression')}"><i style="width:${i / N * 100}%"></i></div>
      <p class="small center">${t('Main {i} sur {n}', { i: i + 1, n: N })} · ${score > 1 ? t('{n} justes', { n: score }) : t('{n} juste', { n: score })}${practice ? ' · ' + t('entraînement') : ''}</p>
      <section class="table"><div class="zone">${t('Croupier')}</div><div class="cards">${cardH(cardV(q.up))}<div class="card back"></div></div>
        <div class="gap"></div><div class="zone">${t('Toi')}</div><div class="cards">${q.cards.map(v => cardH(cardV(v))).join('')}</div>
        <div class="label">${stratLabel(q)}</div></section>
      <div class="dock"><div class="acts" id="acts">${actBtns(a => a === 'R' || a === 'P' && q.t !== 'p')}</div><div class="fb" id="fb"></div></div></div>`;
    answered = false;
  }
  function answer(a) {
    if (phase !== 'play' || answered) return; answered = true;
    const q = Q[i], good = answerOf(q), ok = a === good;
    if (ok) score++;
    record(ok, 'dec', 'bj|' + q.t + q.v + '|' + q.up);
    root.querySelectorAll('#acts button').forEach(b => { b.disabled = true; b.classList.add(b.dataset.a === good ? 'ok' : 'no'); });
    const fb = $('fb'); fb.className = 'fb show ' + (ok ? 'good' : 'bad');
    fb.innerHTML = `<h3>${ok ? t('✓ Juste') : t('✗ Il fallait {a}', { a: actName(good).toLowerCase() })}</h3><p>${explain(q)}</p><button class="next" id="next">${i + 1 < N ? t('Main suivante') : t('Voir mon score')}</button>`;
    $('acts').classList.add('hide');
    $('next').onclick = next;
  }
  function next() {
    if (!answered) return;
    i++;
    if (i < N) { render(); return; }
    const time = performance.now() - t0;
    if (!practice && official()) {
      st.dailyLog[d] = { score, time: Math.round(time) };
      addXp(score * 5 + (score === N ? 100 : 0));
      checkBadges(); save();
    }
    sfx('level'); phase = 'done'; stats(); render();
  }
  root.addEventListener('click', e => { const b = e.target.closest('#acts button[data-a]'); if (b && !b.disabled) answer(b.dataset.a); });
  const off = onKey(e => {
    if (phase !== 'play') return;
    if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); return; }
    const a = KEYS[e.key.toLowerCase()]; if (a) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); }
  });
  stats(); render();
  return off;
}
