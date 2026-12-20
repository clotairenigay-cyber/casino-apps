/* Scène animée pilotée par le temps : window.setup(params) construit la page,
   window.seek(t) place tous les éléments comme ils sont à l'instant t (en secondes).
   Aucune animation CSS ni minuteur : le script de rendu avance image par image. */
'use strict';
const TL = { deal: 0.25, pills: 1.5, ringIn: 2.2, count: 2.5, reveal: 5.5, endIn: 10.6, total: 13.4 };
window.TL = TL;

const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, d) => clamp((t - a) / d);
const outCubic = x => 1 - Math.pow(1 - x, 3);
const outBack = x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const r2 = v => Math.round(v * 100) / 100;

let dirty = false;
/** Pose une propriété de style seulement si elle change (permet de sauter les images identiques). */
function S(el, prop, val) {
  const m = el._s || (el._s = {});
  if (m[prop] !== val) { m[prop] = val; el.style[prop] = val; dirty = true; }
}
const tf = (el, x, y, sc, rot) => S(el, 'transform', `translate(${r2(x)}px,${r2(y)}px) scale(${r2(sc)}) rotate(${r2(rot || 0)}deg)`);
const op = (el, v) => S(el, 'opacity', String(Math.round(v * 1000) / 1000));
const H = (el, v) => { if (el._h !== v) { el._h = v; el.innerHTML = v; dirty = true; } };
const TX = (el, v) => { if (el._x !== v) { el._x = v; el.textContent = v; dirty = true; } };
const div = (cls, html = '') => { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; return d; };

let P = null, cardEls = [], pillEls = [], optEls = [], holdEls = [], sitEl = null, mythEl = null, noteEl = null, rowEls = [];

function cardNode(c, w) {
  const red = c.s === '♥' || c.s === '♦';
  const d = div('card' + (red ? ' red' : '') + (c.hidden ? ' back' : ''));
  d.style.setProperty('--w', w + 'px');
  if (!c.hidden) d.innerHTML = `<div class="tl">${c.r}<i>${c.s}</i></div><div class="mid">${c.s}</div>`;
  return d;
}

/** Réduit la taille de police jusqu'à ce que le texte tienne dans sa boîte. */
function fit(el, minPx) {
  let fs = parseFloat(getComputedStyle(el).fontSize);
  while ((el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && fs > minPx) { fs -= 2; el.style.fontSize = fs + 'px'; }
}

window.setup = function (p) {
  P = p; dirty = true;
  document.documentElement.lang = p.lang;
  $('logo').src = '../../logos/' + p.game.logo + '.svg';
  $('gname').textContent = p.game.name;
  $('q').innerHTML = '<span>' + p.question + '</span>';
  fit($('q'), 60);
  const table = $('table'); table.innerHTML = ''; table.className = p.kind === 'bets' ? 'bare' : '';
  cardEls = []; holdEls = []; optEls = []; pillEls = []; rowEls = []; sitEl = noteEl = mythEl = null;
  const pills = $('pills'); pills.innerHTML = '';

  if (p.kind === 'cards') {
    if (p.situation) { sitEl = div('sit'); sitEl.textContent = p.situation; table.appendChild(sitEl); }
    if (p.note) { noteEl = div('note'); noteEl.textContent = p.note; table.appendChild(noteEl); }
    p.rows.forEach(r => {
      const row = div('row'); if (r.label) row.appendChild(div('rlabel')).textContent = r.label;
      const cs = div('cards'); const w = r.w || p.cardW;
      r.cards.forEach((c, i) => {
        const wrap = div('cwrap'); wrap.appendChild(cardNode(c, w));
        const h = div('hold'); h.textContent = p.ui.hold; wrap.appendChild(h);
        cs.appendChild(wrap); cardEls.push({ el: wrap, hold: !!c.hold, hidden: !!c.hidden }); holdEls.push(h);
      });
      if (r.cards.some(c => c.hold)) { row.style.margin = '36px 0 56px'; }
      row.appendChild(cs); table.appendChild(row); rowEls.push(row);
    });
  } else if (p.kind === 'bets') {
    p.options.forEach(o => {
      const d = div('opt', `<div class="l"><div class="g"></div><div class="b"></div></div><div class="p"></div>`);
      d.querySelector('.g').textContent = o.game; d.querySelector('.b').textContent = o.bet;
      table.appendChild(d); optEls.push({ el: d, p: d.querySelector('.p'), o });
    });
  } else if (p.kind === 'myth') {
    mythEl = div('myth', `<span class="tag"></span><div class="st"></div>`);
    mythEl.querySelector('.tag').textContent = p.ui.myth; mythEl.querySelector('.st').textContent = p.statement;
    table.appendChild(mythEl);
    const L = p.statement.length; mythEl.querySelector('.st').style.fontSize = (L < 45 ? 78 : L < 70 ? 68 : 58) + 'px';
  }

  (p.choices || []).forEach(c => {
    const d = div('pill', `<svg viewBox="0 0 24 24"><path d="M4.5 12.5l5 5 10-11" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>`);
    d.querySelector('span').textContent = c.label; d.style.background = c.color;
    pills.appendChild(d); pillEls.push({ el: d, c });
  });

  // zone du bas : plus haute quand il n'y a pas de boutons de réponse
  const hasPills = !!(p.choices && p.choices.length);
  const zone = $('zone'); zone.style.top = hasPills ? '1420px' : '1320px'; zone.style.height = hasPills ? '250px' : '350px';
  $('ring').style.top = hasPills ? '-4px' : '45px';
  $('atext').textContent = p.answerTitle; $('aexp').textContent = p.explain;
  $('aexp').style.fontSize = ''; $('atext').style.fontSize = '';
  fitAns(hasPills ? 250 : 350);
  $('etag').textContent = p.ui.tagline; $('eurl').textContent = p.ui.urlText;
  $('edisc').textContent = p.ui.disclaimer; $('emotto').textContent = p.ui.motto;
  document.fonts.ready.then(() => { window.__ready = true; });
  window.seek(0);
};

function fitAns(maxH) {
  const t = $('atext'), e = $('aexp'), box = $('ans'); box.style.opacity = 0; box.style.display = 'block';
  let fs = 40, ts = 90;
  e.style.fontSize = fs + 'px'; t.style.fontSize = ts + 'px';
  const h = () => $('atitle').offsetHeight + 14 + e.offsetHeight;
  while (h() > maxH && fs > 28) { fs -= 2; e.style.fontSize = fs + 'px'; }
  while (($('atitle').scrollWidth > 880 || h() > maxH) && ts > 50) { ts -= 4; t.style.fontSize = ts + 'px'; }
}

window.seek = function (t) {
  dirty = false;
  const T = TL, p = P;
  // en-tête et question : visibles dès la première image (couverture de la vidéo)
  op($('hdr'), 1); op($('q'), 1);
  // table
  const tb = $('table');
  op(tb, outCubic(prog(t, 0, 0.35)));
  if (sitEl) { const a = outBack(prog(t, 0.15, 0.4)); op(sitEl, prog(t, 0.15, 0.2)); tf(sitEl, 0, (1 - a) * 20, 0.9 + 0.1 * a); }
  if (noteEl) op(noteEl, prog(t, 0.3, 0.3));
  if (mythEl) { const a = outBack(prog(t, 0.2, 0.5)); op(mythEl, prog(t, 0.2, 0.25)); tf(mythEl, 0, (1 - a) * 40, 0.92 + 0.08 * a); }
  const rev = prog(t, T.reveal, 0.5);
  // cartes : distribution une à une, puis tenues (video poker)
  const anyHold = cardEls.some(c => c.hold);
  cardEls.forEach((c, i) => {
    const a0 = T.deal + 0.13 * i, k = prog(t, a0, 0.5), e = outBack(k);
    let x = 0, y = (1 - e) * -90, sc = 0.7 + 0.3 * e, rot = (1 - e) * -8, o = clamp(k * 3);
    if (anyHold && t >= T.reveal) {
      const m = outCubic(rev);
      if (c.hold) { y += -26 * m; sc *= 1 + 0.05 * m; } else { y += 18 * m; o *= 1 - 0.68 * m; }
      const h = holdEls[i]; op(h, c.hold ? outBack(prog(t, T.reveal + 0.2 + 0.07 * i, 0.35)) : 0);
      tf(h, 0, 0, 1);
    }
    tf(c.el, x, y, sc, rot); op(c.el, o);
  });
  // options de mise
  optEls.forEach((x, i) => {
    const k = outBack(prog(t, T.deal + 0.18 * i, 0.5));
    let o = clamp(prog(t, T.deal + 0.18 * i, 0.25)), sc = 0.9 + 0.1 * k, y = (1 - k) * 40;
    const win = x.o.win, m = outCubic(rev);
    if (t >= T.reveal) {
      const cnt = outCubic(prog(t, T.reveal + 0.1 + 0.12 * i, 0.7));
      H(x.p, `${(x.o.pct * cnt).toLocaleString(p.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %<small>${p.ui.perHundred}</small>`);
      op(x.p, clamp(cnt * 4));
      if (win) { S(x.el, 'borderColor', '#f2c14e'); S(x.el, 'background', 'rgba(242,193,78,.22)'); sc *= 1 + 0.035 * m; }
      else { o *= 1 - 0.55 * m; }
    }
    tf(x.el, 0, y, sc); op(x.el, o);
  });
  // boutons de réponse
  pillEls.forEach((x, i) => {
    const k = outBack(prog(t, T.pills + 0.1 * i, 0.4));
    let o = clamp(prog(t, T.pills + 0.1 * i, 0.2)), sc = 0.8 + 0.2 * k, y = (1 - k) * 30;
    if (t >= T.reveal) {
      const m = outCubic(rev);
      if (x.c.correct) { sc *= 1 + 0.08 * m; S(x.el, 'boxShadow', `0 0 0 ${r2(8 * m)}px #fff, 0 0 ${r2(60 * m)}px ${r2(14 * m)}px rgba(242,193,78,.8)`); S(x.el, 'zIndex', '2'); x.el.classList.add('ok'); }
      else { o *= 1 - 0.72 * m; sc *= 1 - 0.04 * m; }
    }
    tf(x.el, 0, y, sc); op(x.el, o);
  });
  // compte à rebours 3-2-1
  const ring = $('ring');
  if (t < T.reveal + 0.3) {
    const k = prog(t, T.ringIn, 0.3);
    const since = t - T.count, n = since < 0 ? 3 : Math.min(2, Math.floor(since)), f = since < 0 ? 0 : clamp(since - Math.floor(since));
    let sc = outBack(k), o = clamp(k * 2);
    if (since >= 0) { const pop = outCubic(prog(since - Math.floor(since), 0, 0.25)); sc *= 1 + 0.28 * (1 - pop); }
    if (t >= T.reveal) { const e = prog(t, T.reveal, 0.3); sc *= 1 + 0.6 * e; o *= 1 - e; }
    TX($('num'), String(3 - (since < 0 ? 0 : Math.min(2, Math.floor(since)))));
    const arc = $('arc'); const C = 2 * Math.PI * 112;
    S(arc, 'strokeDasharray', `${r2(C)}`); S(arc, 'strokeDashoffset', String(r2(C * (since < 0 ? 0 : f))));
    tf(ring, 0, 0, sc); op(ring, o);
  } else op(ring, 0);
  // réponse + explication
  const a = outBack(prog(t, T.reveal + 0.12, 0.45));
  const ans = $('ans');
  op(ans, prog(t, T.reveal + 0.12, 0.2));
  const ti = $('atitle'), ex = $('aexp');
  tf(ti, 0, (1 - a) * 40, 0.85 + 0.15 * a);
  op(ex, prog(t, T.reveal + 0.5, 0.45)); tf(ex, 0, (1 - outCubic(prog(t, T.reveal + 0.5, 0.45))) * 20, 1);
  // éclair au moment de la réponse
  op($('flash'), t >= T.reveal ? 0.3 * (1 - prog(t, T.reveal, 0.3)) : 0);
  // écran final
  const end = $('end'); const e = prog(t, T.endIn, 0.45);
  op(end, e);
  const st = (id, d, dy) => { const el = $(id); const k = outBack(prog(t, T.endIn + d, 0.5)); op(el, prog(t, T.endIn + d, 0.25)); tf(el, 0, (1 - k) * dy, 0.9 + 0.1 * k); };
  st('elogo', 0.25, 50); st('ename', 0.42, 40); st('etag', 0.58, 40); st('eurl', 0.74, 30); st('edisc', 0.9, 20); st('emotto', 1.05, 20);
  return dirty;
};
