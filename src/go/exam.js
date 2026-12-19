// Examen « Prêt pour le casino ? » : 30 questions chronométrées, résultat partageable.
import { st, save } from '../state.js';
import { cardH, actBtns, KEYS } from '../bj/render.js';
import { SU, RANKS, hilo } from '../bj/cards.js';
import { UPL } from '../bj/strategy.js';
import { addXp, checkBadges, sfx, record } from '../progress.js';
import { stratQ, stratLabel, answerOf, actName, fmtTime, share } from './common.js';
import { cardV } from '../bj/render.js';
import { onKey, readInt, sgn } from '../ui/util.js';
import { ic } from '../ui/icons.js';

const LIMIT = 4 * 60 * 1000, PASS = 90;
const card = () => { const r = RANKS[Math.floor(Math.random() * 13)]; return { r, s: SU[Math.floor(Math.random() * 4)], v: r === 'A' ? 11 : isNaN(+r) ? 10 : +r }; };

function build() {
  const qs = [];
  for (let i = 0; i < 20; i++) qs.push({ k: 's', q: stratQ(Math.random) });
  for (let i = 0; i < 5; i++) { const cs = Array.from({ length: 6 }, card); qs.push({ k: 'c', cs, ans: cs.reduce((a, c) => a + hilo(c.v), 0) }); }
  for (let i = 0; i < 5; i++) {
    const left = [1, 1.5, 2, 2.5, 3, 4, 5][Math.floor(Math.random() * 7)], rc = Math.round((Math.random() * 2 - 1) * left * 6);
    const tc = rc / left; qs.push({ k: 't', rc, left, ok: [Math.floor(tc), Math.trunc(tc)] });
  }
  // Mélange en gardant la variété
  for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
  return qs;
}

export function mount(root, setStats) {
  let qs = [], i = 0, res = [], t0 = 0, timer = 0, phase = 'intro', msg = '';
  const $ = id => root.querySelector('#' + id);
  const stats = () => setStats([[st.examBest != null ? st.examBest + ' %' : '–', 'meilleur score'], [st.examN || 0, 'examens'], [st.examBest >= PASS ? '✓' : '–', 'réussi']]);
  const left = () => Math.max(0, LIMIT - (performance.now() - t0));
  function tick() {
    if (phase !== 'play') return;
    const el = $('clock'); if (el) el.textContent = fmtTime(left());
    const bar = $('tbar'); if (bar) bar.style.width = (left() / LIMIT * 100) + '%';
    if (left() <= 0) finish();
  }
  function render() {
    if (phase === 'intro') {
      root.innerHTML = `<div class="center"><div class="box big-box"><div class="dico">${ic('target')}</div><h2>Es-tu prêt pour le casino ?</h2>
        <p><b>30 questions en 4 minutes</b> : 20 décisions de stratégie, 5 comptes de cartes, 5 conversions en compte réel. Pas de correction pendant l’examen.</p>
        <p>Réussite à <b>${PASS} %</b> : tu débloques un badge et un résultat à partager.</p>
        <p class="small">Règles : croupier reste sur 17 souple, pas d’abandon.</p>
        <button class="deal" id="start">Lancer l’examen</button></div></div>`;
      $('start').onclick = () => { qs = build(); i = 0; res = []; t0 = performance.now(); phase = 'play'; timer = setInterval(tick, 250); render(); };
      return;
    }
    if (phase === 'done') {
      const ok = res.filter(r => r.ok).length, pct = Math.round(ok / qs.length * 100), pass = pct >= PASS;
      const bad = res.filter(r => !r.ok).slice(0, 8);
      root.innerHTML = `<div class="center"><div class="box big-box"><div class="dico">${ic(pass ? 'target' : 'book')}</div>
        <h2>${pct} %</h2><p>${ok} / ${qs.length} en ${fmtTime(Math.min(LIMIT, res.time))}</p>
        <p><b>${pass ? 'Réussi : tu connais ta stratégie sur le bout des doigts.' : 'Pas encore : vise ' + PASS + ' %. Révise tes erreurs ci-dessous.'}</b></p>
        ${pass ? `<button class="deal" id="share">Partager mon résultat</button><p class="small" id="shmsg">${msg}</p>` : ''}
        <button class="ghost wide" id="again">Repasser l’examen</button></div>
        ${bad.length ? `<div class="box" style="margin-top:12px;text-align:start"><h2>À revoir</h2><ul class="errs">${bad.map(r => `<li>${r.txt}</li>`).join('')}</ul></div>` : ''}</div>`;
      if (pass) $('share').onclick = async () => { msg = await share(`J’ai réussi l’examen Beat the Casino : ${pct} % (stratégie de base et comptage Hi-Lo)`); $('shmsg').textContent = msg; };
      $('again').onclick = () => { phase = 'intro'; render(); };
      return;
    }
    const x = qs[i];
    const head = `<div class="exhead"><span>Question ${i + 1} / ${qs.length}</span><b id="clock">${fmtTime(left())}</b></div><div class="prog"><i id="tbar" style="width:${left() / LIMIT * 100}%"></i></div>`;
    if (x.k === 's') {
      const q = x.q;
      root.innerHTML = `<div class="drill">${head}
        <section class="table"><div class="zone">Croupier</div><div class="cards">${cardH(cardV(q.up))}<div class="card back"></div></div><div class="gap"></div>
        <div class="zone">Toi</div><div class="cards">${q.cards.map(v => cardH(cardV(v))).join('')}</div><div class="label">${stratLabel(q)}</div></section>
        <div class="dock"><div class="acts" id="acts">${actBtns(a => a === 'R' || a === 'P' && q.t !== 'p')}</div></div></div>`;
    } else {
      const isC = x.k === 'c';
      root.innerHTML = `<div class="drill">${head}<section class="table">
        ${isC ? `<div class="zone">Compte Hi-Lo de ces 6 cartes ?</div><div class="cards exrow">${x.cs.map(c => cardH(c)).join('')}</div>`
              : `<div class="zone">Conversion</div><p class="label">Compte courant <b>${sgn(x.rc)}</b> · ${String(x.left).replace('.', ',')} paquet${x.left > 1 ? 's' : ''} restant${x.left > 1 ? 's' : ''}</p><p class="small">Compte réel, arrondi vers le bas ?</p>`}
        </section><div class="dock"><div class="step"><button data-q="-1" aria-label="Moins un">−</button><input id="qIn" inputmode="numeric" value="0" aria-label="Ta réponse"><button data-q="1" aria-label="Plus un">+</button></div>
        <button class="deal" id="ok">Valider</button></div></div>`;
    }
  }
  function answer(v) {
    if (phase !== 'play') return;
    const x = qs[i]; let ok, txt;
    if (x.k === 's') { const g = answerOf(x.q); ok = v === g; txt = `${stratLabel(x.q)} contre ${UPL[x.q.ui]} : ${actName(g).toLowerCase()} (tu as choisi ${actName(v).toLowerCase()})`; record(ok, 'dec', 'bj|' + x.q.t + x.q.v + '|' + x.q.up); }
    else if (x.k === 'c') { ok = v === x.ans; txt = `Compte des 6 cartes : ${sgn(x.ans)} (tu as dit ${sgn(v)})`; }
    else { ok = x.ok.includes(v); txt = `${sgn(x.rc)} ÷ ${String(x.left).replace('.', ',')} = ${sgn(Math.floor(x.rc / x.left))} (tu as dit ${sgn(v)})`; }
    res.push({ ok, txt }); sfx('card');
    i++; if (i >= qs.length) finish(); else render();
  }
  function finish() {
    if (phase !== 'play') return;
    clearInterval(timer); res.time = performance.now() - t0;
    while (res.length < qs.length) res.push({ ok: false, txt: 'Temps écoulé avant cette question.' });
    const pct = Math.round(res.filter(r => r.ok).length / qs.length * 100);
    st.examN = (st.examN || 0) + 1; st.examBest = Math.max(st.examBest || 0, pct);
    addXp(pct >= PASS ? 300 : 50); checkBadges(); save(); sfx(pct >= PASS ? 'level' : 'bad');
    phase = 'done'; stats(); render();
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('#acts button[data-a]'); if (b && !b.disabled) { answer(b.dataset.a); return; }
    const s = e.target.closest('[data-q]'); if (s) { const inp = $('qIn'); inp.value = (readInt(inp.value) || 0) + (+s.dataset.q); return; }
    if (e.target.closest('#ok')) { const v = readInt($('qIn').value); if (!isNaN(v)) answer(v); }
  });
  const off = onKey(e => {
    if (phase !== 'play') return;
    if (e.key === 'Enter' && $('qIn')) { e.preventDefault(); const v = readInt($('qIn').value); if (!isNaN(v)) answer(v); return; }
    if (e.target.tagName === 'INPUT') return;
    const a = KEYS[e.key.toLowerCase()]; if (a && $('acts')) { const b = root.querySelector(`#acts button[data-a="${a}"]`); if (b && !b.disabled) answer(a); }
  });
  stats(); render();
  return () => { clearInterval(timer); off(); };
}
