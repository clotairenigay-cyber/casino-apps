// Défi du jour : 20 questions sur tous les jeux, les mêmes pour tout le monde ce jour-là.
import { st, save } from '../state.js';
import { KEYS } from '../bj/render.js';
import { today, seeded, record, addXp, checkBadges, sfx } from '../progress.js';
import { dueCount } from './rev.js';
import { fmtTime, share } from './common.js';
import { build, prepare, N as FULL, WARM, GAMES, ORDER } from './dailyq.js';
import { mark } from '../pk/ui.js';
import { onKey, verdict } from '../ui/util.js';
import { focusMode } from '../ui/guard.js';
import { ic, logo } from '../ui/icons.js';
import { loc, t } from '../i18n.js';
import { rankLink } from '../account.js';

/** Règles affichées, une ligne par jeu. */
const RULES = () => [
  ['bj', t('croupier reste sur 17 souple, pas d’abandon')],
  ['s21', t('croupier tire sur 17 souple (H17), mains de 2 à 5 cartes')],
  ['vp', t('Jacks or Better 9/6 : choisis la meilleure tenue')],
  ['tcp', t('jouer ou se coucher')],
  ['uth', t('avant le flop : miser 4× ou checker')],
  ['pk', t('table de 6, personne n’a relancé : relancer ou se coucher')],
];

/** Échauffement : ce qu'il faut savoir pour répondre, en une ligne par jeu. */
const HINTS = () => ({
  bj: t('Approche-toi de 21 sans dépasser. Le croupier est faible quand il montre de 2 à 6.'),
  s21: t('Comme le blackjack, mais il n’y a pas de 10 dans le paquet.'),
  vp: t('Il faut au moins une paire de Valets pour gagner. Garde d’abord ce qui paie déjà.'),
  tcp: t('Joue avec Dame-6-4 ou mieux. En dessous, couche-toi.'),
  uth: t('Mise 4× avec un As, une paire de 3 ou mieux, ou au moins Roi-5, Dame-8 ou Valet-10. Sinon, checke. Deux cartes assorties : un peu plus large.'),
  pk: t('Plus tu parles tôt, plus il faut une main forte. Au bouton, tu peux relancer souvent.'),
});

export function mount(root, setStats) {
  const d = today(), Q0 = build(seeded('btc-' + d));
  // Tout premier défi : un échauffement qui ne compte pas, avec d'autres questions que le vrai défi du jour.
  let warm = !st.warmDone && !Object.keys(st.dailyLog || {}).length && !(st.dailyRun && st.dailyRun.d === d);
  const QW = warm ? build(seeded('btc-warm-' + d), WARM) : null;
  let Q = warm ? QW : Q0, N = Q.length;
  const setWarm = on => { warm = on; Q = on ? QW : Q0; N = Q.length; };
  let ready = false, alive = true;
  const prep = prepare([...Q0, ...(QW || [])]).then(() => { ready = true; if (alive && phase === 'intro') render(); });
  st.dailyLog = st.dailyLog || {};
  const official = () => !st.dailyLog[d];
  let i = 0, score = 0, t0 = 0, answered = false, phase = st.dailyLog[d] ? 'done' : 'intro', practice = false, msg = '', res = [], spent = 0, clock = 0;
  /** Défi commencé aujourd'hui et pas fini : gardé après chaque réponse, pour reprendre sans recommencer. */
  const run = () => { const r = warm ? st.warmRun : st.dailyRun; return r && r.d === d && official() ? r : null; };
  const elapsed = () => spent + (t0 ? performance.now() - t0 : 0);
  const keep = () => { if (!practice && official()) { st[warm ? 'warmRun' : 'dailyRun'] = { d, i: i + (answered ? 1 : 0), score, res, ms: Math.round(elapsed()) }; save(); } };
  const tick = () => { const el = $('clock'); if (el) el.textContent = fmtTime(elapsed()); };
  const runClock = on => { clearInterval(clock); if (on) { t0 = performance.now(); clock = setInterval(tick, 1000); } else if (t0) { spent = elapsed(); t0 = 0; } };
  /** Pause : chrono arrêté, retour à l'écran de départ. */
  function pause() {
    if (phase !== 'play') return;
    runClock(false); keep(); focusMode(false);
    if (practice) { phase = 'done'; res = []; practice = false; } else if (run() && run().i >= N) { i = N; finish(); return; } else phase = 'intro';
    render(); scrollTo(0, 0);
  }
  const onVis = () => { if (phase !== 'play') return; if (document.hidden) { runClock(false); keep(); } else if (!t0) runClock(true); };
  const $ = id => root.querySelector('#' + id);
  const stats = () => {
    const days = Object.keys(st.dailyLog).length;
    setStats([[st.dailyLog[d] ? st.dailyLog[d].score + '/' + FULL : '–', t('aujourd’hui')], [(st.dayStreak || 0) + '', t('série de jours')], [days, t('défis finis')]]);
  };
  async function start(pr) {
    await prep; if (!alive) return;
    const r = pr ? null : run();
    practice = pr; phase = 'play'; answered = false;
    [i, score, res, spent] = r ? [r.i, r.score, [...r.res], r.ms] : [0, 0, [], 0];
    if (i >= N) { finish(); return; }
    focusMode(true); t0 = 0; runClock(true); keep(); render(); scrollTo(0, 0);
  }
  /** Résultat par jeu de la partie qui vient d'être jouée. */
  const perGame = () => ORDER.map(g => {
    const r = res.filter(x => x.g === g);
    return `<span title="${GAMES[g][1]}">${logo(GAMES[g][0], 26)}<b>${r.filter(x => x.ok).length}/${r.length}</b></span>`;
  }).join('');
  function render() {
    if (phase === 'intro' && warm) {
      const r = run();
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic('calendar')}</div><h2>${t('On s’échauffe d’abord')}</h2>
        <p>${t('Le défi du jour mélange tous les jeux. Voici {n} questions pour les découvrir, avec la règle affichée à chaque fois. <b>Ça ne compte pas au classement.</b>', { n: N })}</p>
        <button class="deal" id="start" ${ready ? '' : 'disabled'}>${!ready ? t('Préparation…') : r && r.i ? t('Reprendre à la question {i}', { i: Math.min(N, r.i + 1) }) : t('Commencer l’échauffement')}</button>
        <button class="ghost wide" id="skipw">${t('Je connais déjà : aller au vrai défi')}</button></div></div>`;
      $('start').onclick = () => start(false);
      $('skipw').onclick = () => { setWarm(false); render(); };
      return;
    }
    if (phase === 'warmend') {
      const bad = res.filter(x => !x.ok).length;
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic('check')}</div><h2>${score} / ${N}</h2>
        <p>${t('Échauffement terminé : tu as vu tous les jeux du défi.')}</p><div class="dgames">${perGame()}</div>
        <p class="small">${t('Le vrai défi : 20 questions, une seule tentative par jour, sans la règle affichée.')}</p>
        ${bad ? `<a class="deal btnlink" href="#go-review">${t('Revoir mes erreurs')}</a><button class="ghost wide" id="real">${t('Aller au vrai défi')}</button>` : `<button class="deal" id="real">${t('Aller au vrai défi')}</button>`}
        <a class="ghost wide btnlink" href="#accueil">${t('Retour à l’accueil')}</a></div></div>`;
      $('real').onclick = () => { setWarm(false); res = []; score = 0; phase = 'intro'; render(); scrollTo(0, 0); };
      return;
    }
    if (phase === 'intro') {
      const r = run();
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic('calendar')}</div><h2>${t('Défi du {d}', { d: new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }) })}</h2>
        <p>${t('20 questions sur tous les jeux, <b>les mêmes pour tout le monde aujourd’hui</b>. Une seule tentative compte : vise 20 sur 20, le plus vite possible.')}</p>
        <button class="deal" id="start" ${ready ? '' : 'disabled'}>${!ready ? t('Préparation…') : r && r.i ? t('Reprendre à la question {i}', { i: Math.min(N, r.i + 1) }) : t('Commencer le défi')}</button>
        ${r && r.i ? `<p class="small">${t('Déjà {s} sur {n}, en {t}. Le chrono repart quand tu reprends.', { s: r.score, n: r.i, t: fmtTime(r.ms) })}</p>` : `<p class="small">${t('Tu peux faire une pause : tes réponses sont gardées.')}</p>`}
        <details class="more"><summary>${t('Règles par jeu')}</summary><ul class="drules">${RULES().map(([g, x]) => `<li>${logo(GAMES[g][0], 24)}<span><b>${GAMES[g][1]}</b> · ${x}</span></li>`).join('')}</ul></details></div></div>`;
      $('start').onclick = () => start(false);
      return;
    }
    if (phase === 'done') {
      const r = st.dailyLog[d];
      // Sous 17 sur 20, revoir ses erreurs passe avant le partage.
      const toRev = r.score < FULL && dueCount() > 0, rev = c => `<a class="${c} btnlink" href="#go-review">${t('Revoir mes erreurs')}</a>`;
      const left = new Date(); left.setHours(24, 0, 0, 0);
      const h = Math.floor((left - Date.now()) / 3600000), m = Math.floor((left - Date.now()) / 60000) % 60;
      root.innerHTML = `<div class="daily center"><div class="box big-box">
        <div class="dico">${ic(r.score === N ? 'star' : r.score >= 17 ? 'flame' : 'calendar')}</div>
        <h2>${r.score} / ${N}</h2><p>${t('en {t}', { t: fmtTime(r.time) })}${practice ? ' · ' + t('essai pour le plaisir : {s}/{n}', { s: score, n: N }) : ''}</p>
        ${res.length === N ? `<div class="dgames">${perGame()}</div>` : ''}
        <p>${r.score === N ? t('Parfait !') + ' ' : ''}${(st.dayStreak || 0) > 1 ? t('Série : <b>{n} jours</b>', { n: st.dayStreak }) : t('Série : <b>{n} jour</b>', { n: st.dayStreak || 0 })}</p>
        <p class="small">${t('Prochain défi dans {h} h {m} min.', { h, m })}</p>
        ${toRev && r.score < 17 ? `${rev('deal')}<button class="ghost wide" id="share">${t('Partager mon score')}</button>` : `<button class="deal" id="share">${t('Partager mon score')}</button>${toRev ? rev('ghost wide') : ''}`}<p class="small" id="shmsg">${msg}</p>
        ${rankLink()}<button class="ghost wide" id="again">${t('Rejouer pour m’entraîner (ne compte pas)')}</button></div></div>`;
      $('share').onclick = async () => { msg = await share(t('Beat the Casino · défi du {d} : {s}/{n} en {t} · {k} jours de suite', { d, s: r.score, n: N, t: fmtTime(r.time), k: st.dayStreak || 0 })); $('shmsg').textContent = msg; };
      $('again').onclick = () => start(true);
      return;
    }
    const q = Q[i];
    root.innerHTML = `<div class="drill daily"><h1 class="sr">${warm ? t('Échauffement') : t('Défi du jour')}</h1>
      <div class="exhead"><span>${t('Question {i} / {n}', { i: i + 1, n: N })}${practice ? ' · ' + t('entraînement') : warm ? ' · ' + t('échauffement') : ''}</span>${warm ? '' : `<b id="clock">${fmtTime(elapsed())}</b>`}<button class="reset" id="stop">${t('Pause')}</button></div>
      <div class="prog"><i style="width:${i / N * 100}%"></i></div>
      <div class="dgame">${logo(q.logo, 28)}<b>${q.title}</b>${q.sub ? `<small>${q.sub}</small>` : ''}</div>
      ${warm ? `<p class="whint"><b>${t('La règle')}</b>${HINTS()[q.g]}</p>` : ''}
      <div class="${q.wrap || ''}"><section class="table" id="tbl" aria-live="polite">${q.table(false)}</section></div>
      <div class="dock"><div class="acts ${q.cls || ''}" id="acts">${q.acts()}</div><div class="fb" id="fb"></div></div></div>`;
    answered = false;
  }
  function answer(v) {
    if (phase !== 'play' || answered) return; answered = true;
    const q = Q[i], ok = v === q.good;
    if (ok) score++;
    res.push({ g: q.g, ok });
    keep(); record(ok, 'dec', q.key || undefined);
    if (q.kind === 'a') root.querySelectorAll('#acts button').forEach(b => { b.disabled = true; b.classList.add(b.dataset.a === q.good ? 'ok' : 'no'); });
    else mark($('acts'), q.good);
    if (q.g === 'vp') $('tbl').innerHTML = q.table(true);
    const fb = $('fb'); fb.className = 'fb show ' + (ok ? 'good' : 'bad');
    const why = q.why();
    fb.innerHTML = `${verdict(ok, q.name(q.good), q.name(v))}${why.startsWith('<') && !why.startsWith('<b>') ? why : `<p>${why}</p>`}<button class="next" id="next">${i + 1 < N ? t('Question suivante') : t('Voir mon score')}</button>`;
    $('acts').classList.add('hide');
    $('next').onclick = next;
  }
  function next() {
    if (!answered) return;
    i++; answered = false;
    if (i < N) { render(); return; }
    finish();
  }
  function finish() {
    const time = elapsed(); clearInterval(clock); t0 = 0; focusMode(false);
    if (warm) { st.warmDone = d; delete st.warmRun; save(); sfx('level'); phase = 'warmend'; stats(); render(); scrollTo(0, 0); return; }
    if (!practice && official()) {
      st.dailyLog[d] = { score, time: Math.round(time) };
      delete st.dailyRun;
      addXp(score * 5 + (score === N ? 100 : 0));
      checkBadges(); save();
    }
    sfx('level'); phase = 'done'; stats(); render();
  }
  root.addEventListener('click', e => {
    if (e.target.closest('#stop')) { pause(); return; }
    const b = e.target.closest('#acts button[data-a], #acts button[data-c]');
    if (b && !b.disabled) answer(b.dataset.a || b.dataset.c);
  });
  const off = onKey(e => {
    if (phase !== 'play') return;
    if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); return; }
    if (answered) return;
    const q = Q[i];
    if (q.kind === 'a') { const a = KEYS[e.key.toLowerCase()]; if (a) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); } }
    else if (/^[1-3]$/.test(e.key)) { const b = root.querySelectorAll('#acts button[data-c]')[+e.key - 1]; if (b) answer(b.dataset.c); }
  });
  document.addEventListener('visibilitychange', onVis);
  stats(); render();
  return () => { if (phase === 'play') { runClock(false); keep(); } alive = false; clearInterval(clock); document.removeEventListener('visibilitychange', onVis); off(); };
}
