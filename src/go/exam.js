// Examens : un par jeu, chronométrés, sans correction pendant, diplôme à partager si 90 % ou plus.
// Blackjack : l'examen d'origine (30 questions en 4 minutes, stratégie + comptage), qui garde st.examBest/st.examN
// pour le badge « Prêt pour le casino ». Les autres jeux réutilisent les questions du défi du jour (dailyq.js).
import { st, save } from '../state.js';
import { cardH, actBtns, KEYS } from '../bj/render.js';
import { SU, RANKS, hilo } from '../bj/cards.js';
import { UPL } from '../bj/strategy.js';
import { addXp, checkBadges, sfx, record } from '../progress.js';
import { stratQ, stratLabel, answerOf, actName, fmtTime } from './common.js';
import { cardV } from '../bj/render.js';
import * as DQ from './dailyq.js';
import { drawDiploma, toBlob, shareDiploma, download, canShareFiles, SITE } from './diploma.js';
import { onKey, readInt, sgn, num } from '../ui/util.js';
import { ic, logo } from '../ui/icons.js';
import { loc, t } from '../i18n.js';

const PASS = 90, MIN = 60 * 1000;
/** Les examens, dans l'ordre affiché : jeu, nombre de questions, durée, règle en une ligne. */
const EXAMS = () => [
  ['bj', 30, 4 * MIN, t('stratégie de base et comptage Hi-Lo')],
  ['vp', 20, 5 * MIN, t('Jacks or Better 9/6 : choisis la meilleure tenue')],
  ['s21', 25, 4 * MIN, t('croupier tire sur 17 souple (H17), mains de 2 à 5 cartes')],
  ['pk', 25, 3 * MIN, t('table de 6, personne n’a relancé : relancer ou se coucher')],
  ['uth', 20, 2.5 * MIN, t('avant le flop : miser 4× ou checker')],
  ['tcp', 20, 2 * MIN, t('jouer ou se coucher')],
];
const conf = g => EXAMS().find(e => e[0] === g);
const G = g => DQ.GAMES[g]; // [logo, nom]
const pctTxt = p => (p / 100).toLocaleString(loc(), { style: 'percent' });
/** Icônes locales (même trait que src/ui/icons.js) : partager, télécharger. */
const LOC = { share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>', download: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5M5 19h14"/>' };
const ic2 = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LOC[n]}</svg>`;
const low1 = s => s.charAt(0).toLowerCase() + s.slice(1);

/* ---------- Questions ---------- */
const card = () => { const r = RANKS[Math.floor(Math.random() * 13)]; return { r, s: SU[Math.floor(Math.random() * 4)], v: r === 'A' ? 11 : isNaN(+r) ? 10 : +r }; };
function buildBj() {
  const qs = [];
  for (let i = 0; i < 20; i++) qs.push({ k: 's', q: stratQ(Math.random) });
  for (let i = 0; i < 5; i++) { const cs = Array.from({ length: 6 }, card); qs.push({ k: 'c', cs, ans: cs.reduce((a, c) => a + hilo(c.v), 0) }); }
  for (let i = 0; i < 5; i++) {
    const left = [1, 1.5, 2, 2.5, 3, 4, 5][Math.floor(Math.random() * 7)], rc = Math.round((Math.random() * 2 - 1) * left * 6);
    const tc = rc / left; qs.push({ k: 't', rc, left, ok: [Math.floor(tc), Math.trunc(tc)] });
  }
  for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
  return qs;
}
/**
 * n questions d'un seul jeu. Si dailyq.js exporte ses générateurs (MAKE), on les appelle directement ;
 * sinon on tire des défis complets et on garde ceux du jeu voulu. Pas deux fois la même main si possible.
 */
export function buildGame(g, n, rnd = Math.random) {
  const out = [], seen = new Set();
  const one = DQ.MAKE && DQ.MAKE[g] ? () => [DQ.MAKE[g](rnd)] : () => DQ.build(rnd).filter(q => q.g === g);
  for (let guard = 0; out.length < n && guard < 400; guard++) {
    for (const q of one()) {
      if (out.length >= n) break;
      const k = q.g === 'vp' ? null : q.table(false).replace(/anim|style="[^"]*"/g, '');
      if (k && seen.has(k) && guard < 300) continue;
      if (k) seen.add(k);
      if (!q.logo) { [q.logo, q.title] = G(g); q.verb = v => low1(q.name(v)); }
      out.push(q);
    }
  }
  return out;
}

/* ---------- Sauvegarde ---------- */
function exams() {
  st.exams = st.exams || {};
  // anciens joueurs : l'examen blackjack réussi avant les diplômes compte (date inconnue : aujourd'hui)
  if (!st.exams.bj && st.examN) st.exams.bj = { best: st.examBest || 0, n: st.examN, passedAt: (st.examBest || 0) >= PASS ? Date.now() : null };
  return st.exams;
}
/** Enregistre un résultat. Renvoie true si c'est un nouveau meilleur score. */
function store(g, pct, ok, n) {
  const E = exams(), e = E[g] || (E[g] = { best: 0, n: 0, passedAt: null });
  e.n++;
  const better = pct > (e.best || 0) || (pct >= PASS && !e.passedAt);
  if (pct >= (e.best || 0)) { e.best = pct; e.ok = ok; e.q = n; if (pct >= PASS) e.passedAt = Date.now(); }
  if (g === 'bj') { st.examN = (st.examN || 0) + 1; st.examBest = Math.max(st.examBest || 0, pct); }
  return better;
}
const passed = g => { const e = exams()[g]; return !!(e && e.passedAt && e.best >= PASS); };

export function mount(root, setStats) {
  let g = null, qs = [], i = 0, res = [], t0 = 0, timer = 0, phase = 'menu', msg = '', LIMIT = 0, ready = false, alive = true;
  let dip = null; // { g, blob, url }
  const $ = id => root.querySelector('#' + id);
  const stats = () => {
    if (phase === 'menu' || !g) {
      const E = exams(), got = EXAMS().filter(e => passed(e[0])).length;
      setStats([[got + '/' + EXAMS().length, t('diplômes')], [Object.values(E).reduce((a, e) => a + (e.n || 0), 0), t('examens')], [st.examBest != null ? st.examBest + ' %' : '–', 'Blackjack']]);
      return;
    }
    const e = exams()[g];
    setStats([[e && e.n ? e.best + ' %' : '–', t('meilleur score')], [e ? e.n : 0, t('examens')], [passed(g) ? '✓' : '–', t('réussi')]]);
  };
  const left = () => Math.max(0, LIMIT - (performance.now() - t0));
  function tick() {
    if (phase !== 'play') return;
    const el = $('clock'); if (el) el.textContent = fmtTime(left());
    const bar = $('tbar'); if (bar) bar.style.width = (left() / LIMIT * 100) + '%';
    if (left() <= 0) finish();
  }
  function open(x) {
    g = x; const c = conf(g); LIMIT = c[2]; phase = 'intro'; msg = '';
    if (g === 'bj') { ready = true; }
    else {
      ready = false; qs = buildGame(g, c[1]);
      Promise.all(qs.filter(q => q.prep).map(q => q.prep())).then(() => { ready = true; if (alive && phase === 'intro' && g === x) render(); });
    }
    stats(); render(); window.scrollTo(0, 0);
  }
  function start() {
    if (!ready) return;
    if (g === 'bj') qs = buildBj();
    i = 0; res = []; t0 = performance.now(); phase = 'play'; clearInterval(timer); timer = setInterval(tick, 250); render();
  }

  /* ---------- Écrans ---------- */
  function menu() {
    const E = exams(), got = EXAMS().filter(e => passed(e[0]));
    const row = ([k, n, ms]) => {
      const e = E[k], ok = passed(k);
      const st2 = ok ? `<em class="ok">${ic('medal')}${pctTxt(e.best)}</em>` : e && e.n ? `<em>${pctTxt(e.best)}</em>` : `<em class="new">${t('À tenter')}</em>`;
      return `<button class="exg${ok ? ' got' : ''}" data-g="${k}">${logo(G(k)[0], 44)}<span><b>${G(k)[1]}</b><small>${t('{n} questions · {m} min', { n, m: num(ms / MIN) })}</small></span>${st2}</button>`;
    };
    const tiles = got.map(([k]) => {
      const e = E[k];
      return `<button class="dipt" data-d="${k}" aria-label="${t('Voir le diplôme {g}', { g: G(k)[1] })}"><i>${t('Diplôme')}</i>${logo(G(k)[0], 40)}<b>${G(k)[1]}</b><span>${pctTxt(e.best)}</span><small>${new Date(e.passedAt).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' })}</small></button>`;
    }).join('');
    root.innerHTML = `<div class="ex2">
      <div class="exintro"><div class="dico">${ic('medal')}</div><div><h2>${t('Examens')}</h2>
        <p>${t('Un examen par jeu, chronométré, avec un diplôme à partager.')}</p></div></div>
      <ol class="exsteps"><li>${t('Choisis un jeu')}</li><li>${t('Réponds vite : pas de correction pendant l’examen')}</li><li>${t('{p} % ou plus : ton diplôme est à toi', { p: PASS })}</li></ol>
      <div class="exlist">${EXAMS().map(row).join('')}</div>
      <h3 class="sect">${t('Mes diplômes')} <small>${got.length}/${EXAMS().length}</small></h3>
      ${got.length ? `<div class="diplist">${tiles}</div>` : `<p class="exnone">${ic('medal')}<span>${t('Pas encore de diplôme. Réussis un examen à {p} % pour obtenir le premier.', { p: PASS })}</span></p>`}</div>`;
  }
  function intro() {
    const [k, n, ms, rl] = conf(g), e = exams()[g];
    const head = `<div class="dgame">${logo(G(k)[0], 40)}<b>${G(k)[1]}</b></div>`;
    const best = e && e.n ? `<p class="small">${t('Ton meilleur score : {p}', { p: pctTxt(e.best) })} · ${e.n > 1 ? t('{n} essais', { n: e.n }) : t('{n} essai', { n: e.n })}</p>` : '';
    const body = k === 'bj'
      ? `<h2>${t('Es-tu prêt pour le casino ?')}</h2>
        <p>${t('<b>30 questions en 4 minutes</b> : 20 décisions de stratégie, 5 comptes de cartes, 5 conversions en compte réel. Pas de correction pendant l’examen.')}</p>
        <p>${t('Réussite à <b>{p} %</b> : tu débloques un badge et un diplôme à partager.', { p: PASS })}</p>
        <p class="small">${t('Règles : croupier reste sur 17 souple, pas d’abandon.')}</p>`
      : `<h2>${t('Examen {g}', { g: G(k)[1] })}</h2>
        <p>${t('<b>{n} questions en {m} min</b>. Pas de correction pendant l’examen : tu vois tes erreurs à la fin.', { n, m: num(ms / MIN) })}</p>
        <p>${t('Réussite à <b>{p} %</b> : tu obtiens ton diplôme à partager.', { p: PASS })}</p>
        <p class="small">${t('Règles : {r}', { r: rl })}</p>`;
    root.innerHTML = `<div class="ex2 daily center"><div class="box big-box">${head}${body}${best}
      <button class="deal" id="start" ${ready ? '' : 'disabled'}>${ready ? t('Lancer l’examen') : t('Préparation…')}</button>
      <button class="ghost wide" id="menu">${t('Tous les examens')}</button></div></div>`;
  }
  function done() {
    const n = qs.length, ok = res.filter(r => r.ok).length, pct = Math.round(ok / n * 100), pass = pct >= PASS;
    const wrong = res.filter(r => !r.ok && !r.late), late = res.filter(r => r.late).length;
    const items = g === 'bj'
      ? wrong.map(r => `<li>${r.txt}</li>`).join('')
      : wrong.map(r => { const q = r.q, why = q.why();
          return `<li class="exrev"><div class="${q.wrap || ''}"><section class="table">${q.table(true)}</section></div>
          <p class="exans"><b>${t('Il fallait {a}', { a: q.verb(q.good) })}</b> · ${t('tu as choisi {b}', { b: q.verb(r.v) })}</p>
          ${why.startsWith('<') && !why.startsWith('<b>') ? why : `<p class="small">${why}</p>`}</li>`; }).join('');
    root.innerHTML = `<div class="ex2 daily center"><div class="box big-box">
        <div class="dgame">${logo(G(g)[0], 32)}<b>${G(g)[1]}</b></div>
        <div class="dico">${ic(pass ? 'medal' : 'book')}</div>
        <h2>${pctTxt(pct)}</h2><p>${t('{a} / {b} en {t}', { a: ok, b: n, t: fmtTime(Math.min(LIMIT, res.time)) })}</p>
        <p><b>${pass ? (g === 'bj' ? t('Réussi : tu connais ta stratégie sur le bout des doigts.') : t('Réussi : ton diplôme {g} t’attend.', { g: G(g)[1] })) : t('Pas encore : vise {p} %. Révise tes erreurs ci-dessous.', { p: PASS })}</b></p>
        ${pass ? `<button class="deal" id="dip">${ic('medal')} ${t('Voir mon diplôme')}</button>` : ''}
        <button class="${pass ? 'ghost' : 'deal'} wide" id="again">${t('Repasser l’examen')}</button>
        <button class="ghost wide" id="menu">${t('Tous les examens')}</button></div>
        ${wrong.length || late ? `<div class="box exerrs"><h2>${t('À revoir')}</h2>
          ${late ? `<p class="small">${late > 1 ? t('Temps écoulé : {n} questions sans réponse.', { n: late }) : t('Temps écoulé : {n} question sans réponse.', { n: late })}</p>` : ''}
          ${items ? `<ul class="errs">${items}</ul>` : ''}</div>` : ''}</div>`;
  }
  async function diploma(k) {
    const e = exams()[k], c = conf(k);
    phase = 'dip'; g = k; stats();
    const sh = canShareFiles();
    root.innerHTML = `<div class="ex2 center"><div class="dipview">
      <div class="dipimg" id="dimg"><span class="small">${t('Préparation…')}</span></div>
      <label class="dipname"><span>${t('Ton prénom ou pseudo (facultatif)')}</span><input id="dname" maxlength="24" autocomplete="nickname" value="${(st.dipName || '').replace(/"/g, '&quot;')}"></label>
      <button class="deal" id="dshare">${ic2(sh ? 'share' : 'download')} ${sh ? t('Partager') : t('Télécharger l’image')}</button>
      ${sh ? `<button class="ghost wide" id="ddl">${t('Télécharger l’image')}</button>` : ''}
      <p class="small" id="shmsg" aria-live="polite"></p>
      <button class="ghost wide" id="menu">${t('Tous les examens')}</button></div></div>`;
    const draw = async () => {
      const cv = await drawDiploma({ logo: G(k)[0], title: G(k)[1], pct: e.best, ok: e.ok ?? Math.round(e.best * c[1] / 100), n: e.q || c[1], date: e.passedAt, name: st.dipName || '' });
      const blob = await toBlob(cv);
      if (!alive || phase !== 'dip' || g !== k) return;
      if (dip && dip.url) URL.revokeObjectURL(dip.url);
      dip = { g: k, blob, url: URL.createObjectURL(blob) };
      const box = $('dimg'); if (box) box.innerHTML = `<img src="${dip.url}" alt="${t('Diplôme {g}', { g: G(k)[1] })}" width="1080" height="1350">`;
    };
    let tm = 0;
    $('dname').oninput = ev => { st.dipName = ev.target.value.slice(0, 24); clearTimeout(tm); tm = setTimeout(() => { save(); draw(); }, 350); };
    const fname = () => 'diplome-beat-the-casino-' + G(k)[0] + '.png';
    const text = () => t('J’ai obtenu mon diplôme {g} sur Beat the Casino ({p}). Entraîne-toi gratuitement, en argent fictif : {u}', { g: G(k)[1], p: pctTxt(e.best), u: SITE });
    $('dshare').onclick = async () => { if (!dip) return; const m = await shareDiploma(dip.blob, fname(), text()); const el = $('shmsg'); if (el) el.textContent = m; };
    if (sh) $('ddl').onclick = () => { if (dip) download(dip.blob, fname()); };
    await draw();
  }
  function play() {
    const head = `<div class="exhead"><span>${t('Question {i} / {n}', { i: i + 1, n: qs.length })}</span><b id="clock">${fmtTime(left())}</b></div><div class="prog"><i id="tbar" style="width:${left() / LIMIT * 100}%"></i></div>`;
    if (g !== 'bj') {
      const q = qs[i];
      root.innerHTML = `<div class="drill daily ex2">${head}
        <div class="dgame">${logo(q.logo, 28)}<b>${q.title}</b>${q.sub ? `<small>${q.sub}</small>` : ''}</div>
        <div class="${q.wrap || ''}"><section class="table">${q.table(false)}</section></div>
        <div class="dock"><div class="acts ${q.cls || ''}" id="acts">${q.acts()}</div></div></div>`;
      return;
    }
    const x = qs[i];
    if (x.k === 's') {
      const q = x.q;
      root.innerHTML = `<div class="drill">${head}
        <section class="table"><div class="zone">${t('Croupier')}</div><div class="cards">${cardH(cardV(q.up))}<div class="card back"></div></div><div class="gap"></div>
        <div class="zone">${t('Toi')}</div><div class="cards">${q.cards.map(v => cardH(cardV(v))).join('')}</div><div class="label">${stratLabel(q)}</div></section>
        <div class="dock"><div class="acts" id="acts">${actBtns(a => a === 'R' || a === 'P' && q.t !== 'p')}</div></div></div>`;
    } else {
      const isC = x.k === 'c';
      root.innerHTML = `<div class="drill">${head}<section class="table">
        ${isC ? `<div class="zone">${t('Compte Hi-Lo de ces 6 cartes ?')}</div><div class="cards exrow">${x.cs.map(c => cardH(c)).join('')}</div>`
              : `<div class="zone">${t('Conversion')}</div><p class="label">${t('Compte courant <b>{c}</b>', { c: sgn(x.rc) })} · ${x.left > 1 ? t('{n} paquets restants', { n: num(x.left) }) : t('{n} paquet restant', { n: num(x.left) })}</p><p class="small">${t('Compte réel, arrondi vers le bas ?')}</p>`}
        </section><div class="dock"><div class="step"><button data-q="-1" aria-label="${t('Moins un')}">−</button><input id="qIn" inputmode="numeric" value="0" aria-label="${t('Ta réponse')}"><button data-q="1" aria-label="${t('Plus un')}">+</button></div>
        <button class="deal" id="ok">${t('Valider')}</button></div></div>`;
    }
  }
  function render() {
    if (phase === 'menu') menu();
    else if (phase === 'intro') intro();
    else if (phase === 'done') done();
    else if (phase === 'play') play();
  }

  /* ---------- Réponses ---------- */
  function answer(v) {
    if (phase !== 'play') return;
    const x = qs[i];
    if (g !== 'bj') {
      const ok = v === x.good;
      res.push({ q: x, v, ok }); record(ok, 'dec', x.key || undefined);
    } else {
      let ok, txt;
      if (x.k === 's') { const gd = answerOf(x.q); ok = v === gd; txt = t('{h} contre {u} : {a} (tu as choisi {b})', { h: stratLabel(x.q), u: UPL[x.q.ui], a: actName(gd).toLowerCase(), b: actName(v).toLowerCase() }); record(ok, 'dec', 'bj|' + x.q.t + x.q.v + '|' + x.q.up); }
      else if (x.k === 'c') { ok = v === x.ans; txt = t('Compte des 6 cartes : {a} (tu as dit {b})', { a: sgn(x.ans), b: sgn(v) }); }
      else { ok = x.ok.includes(v); txt = t('{c} ÷ {l} = {r} (tu as dit {b})', { c: sgn(x.rc), l: num(x.left), r: sgn(Math.floor(x.rc / x.left)), b: sgn(v) }); }
      res.push({ ok, txt });
    }
    sfx('card');
    i++; if (i >= qs.length) finish(); else render();
  }
  function finish() {
    if (phase !== 'play') return;
    clearInterval(timer); res.time = performance.now() - t0;
    while (res.length < qs.length) res.push({ ok: false, late: true, q: qs[res.length] });
    const ok = res.filter(r => r.ok).length, pct = Math.round(ok / qs.length * 100);
    store(g, pct, ok, qs.length);
    addXp(pct >= PASS ? 300 : 50); checkBadges(); save(); sfx(pct >= PASS ? 'level' : 'bad');
    phase = 'done'; stats(); render(); window.scrollTo(0, 0);
  }

  root.addEventListener('click', e => {
    const gb = e.target.closest('[data-g]'); if (gb && phase === 'menu') { open(gb.dataset.g); return; }
    const db = e.target.closest('[data-d]'); if (db && phase === 'menu') { diploma(db.dataset.d); window.scrollTo(0, 0); return; }
    if (e.target.closest('#menu')) { clearInterval(timer); phase = 'menu'; g = null; stats(); render(); window.scrollTo(0, 0); return; }
    if (e.target.closest('#start')) { start(); return; }
    if (e.target.closest('#again')) { open(g); return; }
    if (e.target.closest('#dip')) { diploma(g); window.scrollTo(0, 0); return; }
    if (phase !== 'play') return;
    const b = e.target.closest('#acts button[data-a], #acts button[data-c]'); if (b && !b.disabled) { answer(b.dataset.a || b.dataset.c); return; }
    const s = e.target.closest('[data-q]'); if (s) { const inp = $('qIn'); inp.value = (readInt(inp.value) || 0) + (+s.dataset.q); return; }
    if (e.target.closest('#ok')) { const v = readInt($('qIn').value); if (!isNaN(v)) answer(v); }
  });
  const off = onKey(e => {
    if (phase !== 'play') return;
    if (e.key === 'Enter' && $('qIn')) { e.preventDefault(); const v = readInt($('qIn').value); if (!isNaN(v)) answer(v); return; }
    if (e.target.tagName === 'INPUT') return;
    const q = qs[i];
    if (g !== 'bj' && q.kind === 'c') { if (/^[1-3]$/.test(e.key)) { const b = root.querySelectorAll('#acts button[data-c]')[+e.key - 1]; if (b) answer(b.dataset.c); } return; }
    const a = KEYS[e.key.toLowerCase()]; if (a && $('acts')) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); }
  });
  // pour les tests automatiques : bonne réponse de la question affichée
  root.__good = () => { if (phase !== 'play') return null; const x = qs[i]; return g !== 'bj' ? x.good : x.k === 's' ? answerOf(x.q) : x.k === 'c' ? x.ans : x.ok[0]; };
  stats(); render();
  return () => { alive = false; clearInterval(timer); off(); if (dip && dip.url) URL.revokeObjectURL(dip.url); };
}
