// Défi du jour : 20 mains de stratégie, les mêmes pour tout le monde ce jour-là.
import { st, save } from '../state.js';
import { cardV, cardH, actBtns, KEYS } from '../bj/render.js';
import { today, seeded, record, addXp, checkBadges, sfx } from '../progress.js';
import { stratQ, stratLabel, answerOf, explain, actName, fmtTime, share } from './common.js';
import { onKey } from '../ui/util.js';
import { ic } from '../ui/icons.js';
import { loc } from '../i18n.js';

const N = 20;

export function mount(root, setStats) {
  const d = today(), rnd = seeded('btc-' + d), Q = Array.from({ length: N }, () => stratQ(rnd));
  st.dailyLog = st.dailyLog || {};
  const official = () => !st.dailyLog[d];
  let i = 0, score = 0, t0 = 0, answered = false, phase = st.dailyLog[d] ? 'done' : 'intro', practice = false, msg = '';
  const $ = id => root.querySelector('#' + id);
  const stats = () => {
    const days = Object.keys(st.dailyLog).length;
    setStats([[st.dailyLog[d] ? st.dailyLog[d].score + '/20' : '–', 'aujourd’hui'], [(st.dayStreak || 0) + '', 'série de jours'], [days, 'défis finis']]);
  };
  function render() {
    if (phase === 'intro') {
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic('calendar')}</div><h2>Défi du ${new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <p>20 mains de stratégie de base, <b>les mêmes pour tout le monde aujourd’hui</b>. Une seule tentative compte : vise 20 sur 20, le plus vite possible.</p>
        <p class="small">Règles du défi : croupier reste sur 17 souple, pas d’abandon.</p>
        <button class="deal" id="start">Commencer le défi</button></div></div>`;
      $('start').onclick = () => { phase = 'play'; i = 0; score = 0; t0 = performance.now(); render(); };
      return;
    }
    if (phase === 'done') {
      const r = st.dailyLog[d];
      const left = new Date(); left.setHours(24, 0, 0, 0);
      const h = Math.floor((left - Date.now()) / 3600000), m = Math.floor((left - Date.now()) / 60000) % 60;
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic(r.score === N ? 'star' : r.score >= 17 ? 'flame' : 'calendar')}</div>
        <h2>${r.score} / ${N}</h2><p>en ${fmtTime(r.time)}${practice ? ` · essai pour le plaisir : ${score}/${N}` : ''}</p>
        <p>${r.score === N ? 'Parfait ! ' : ''}Série : <b>${st.dayStreak || 0} jour${(st.dayStreak || 0) > 1 ? 's' : ''}</b></p>
        <p class="small">Prochain défi dans ${h} h ${m} min.</p>
        <button class="deal" id="share">Partager mon score</button><p class="small" id="shmsg">${msg}</p>
        <button class="ghost wide" id="again">Rejouer pour m’entraîner (ne compte pas)</button></div></div>`;
      $('share').onclick = async () => { msg = await share(`Beat the Casino · défi du ${d} : ${r.score}/${N} en ${fmtTime(r.time)} · ${st.dayStreak || 0} jours de suite`); $('shmsg').textContent = msg; };
      $('again').onclick = () => { practice = true; phase = 'play'; i = 0; score = 0; t0 = performance.now(); render(); };
      return;
    }
    const q = Q[i];
    root.innerHTML = `<div class="drill daily">
      <div class="prog" aria-label="Progression"><i style="width:${i / N * 100}%"></i></div>
      <p class="small center">Main ${i + 1} sur ${N} · ${score} juste${score > 1 ? 's' : ''}${practice ? ' · entraînement' : ''}</p>
      <section class="table"><div class="zone">Croupier</div><div class="cards">${cardH(cardV(q.up))}<div class="card back"></div></div>
        <div class="gap"></div><div class="zone">Toi</div><div class="cards">${q.cards.map(v => cardH(cardV(v))).join('')}</div>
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
    fb.innerHTML = `<h3>${ok ? '✓ Juste' : '✗ Il fallait ' + actName(good).toLowerCase()}</h3><p>${explain(q)}</p><button class="next" id="next">${i + 1 < N ? 'Main suivante' : 'Voir mon score'}</button>`;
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
