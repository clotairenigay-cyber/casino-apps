// Cours : de courtes leçons par jeu (une idée, un visuel, une mini-question), puis « S'entraîner ».
// Progression : st.cours = { [jeu]: { done: [id de leçon…], at: index } } ; jeu ouvert : st.coursCur.
import { st, save } from '../state.js';
import { GAMES, edge } from './cours-data.js';
import { cardH } from '../bj/render.js';
import { handValue, hilo } from '../bj/cards.js';
import { BETS } from '../tb/bets.js';
import { onKey } from '../ui/util.js';
import { ic, logo } from '../ui/icons.js';
import { t } from '../i18n.js';

/** Jeux proposés : { id, name, logo, go } (go = route de l'exercice). */
export const COURS_GAMES = GAMES.map(({ id, name, logo, go }) => ({ id, name, logo, go }));
const byId = id => GAMES.find(g => g.id === id);

function doneSet(id) {
  const s = new Set((st.cours && st.cours[id] && st.cours[id].done) || []);
  if (id === 'bj' && st.learnDone) s.add('bases'); // tutoriel déjà fait : la 1re leçon compte
  return s;
}
/** Progression d'un cours : { done, total }. */
export function coursProgress(id) {
  const g = byId(id); if (!g) return { done: 0, total: 0 };
  const s = doneSet(id);
  return { done: g.lessons.filter(l => s.has(l.id)).length, total: g.lessons.length };
}
/** Ouvre directement le cours d'un jeu (pour un lien depuis l'accueil). */
export function openCours(id) {
  st.coursCur = id; save();
  if (location.hash === '#go-cours') window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = '#go-cours';
}

/* ---------- Visuels ---------- */
const C = s => s === '?' ? { hidden: true } : (r => ({ r, s: s.slice(-1), v: r === 'A' ? 11 : 'JQK'.includes(r) ? 10 : +r }))(s.slice(0, -1));
const cards = (list, badge = false) => `<div class="cards">${list.map(s => cardH(C(s), badge)).join('')}</div>`;
const tot = list => list.includes('?') ? '' : `<div class="ht">${handValue(list.map(C)).t}</div>`;

function visual(v, answered) {
  if (!v) return '';
  const T = h => `<section class="table cvis">${h}</section>`;
  switch (v.k) {
    case 'vs': return T(`<div class="zone">${t('Croupier')}</div>${cards(v.d)}${v.tot ? tot(v.d) : ''}
      <div class="zone gap">${t('Toi')}</div>${cards(v.p)}${v.tot ? tot(v.p) : ''}`);
    case 'board': return T(`<div class="zone">${t('Tableau')}</div>${cards(v.b)}<div class="zone gap">${t('Toi')}</div>${cards(v.me)}`);
    case 'hand': return T(cards(v.cards));
    case 'hilo': return T(`${cards(v.cards, answered)}${answered ? `<div class="ht">${t('Compte : {n}', { n: (s => s > 0 ? '+' + s : s < 0 ? '−' + -s : '0')(v.cards.reduce((a, s) => a + hilo(C(s).v), 0)) })}</div>` : ''}`);
    case 'rows': return T(v.rows.map(([cs, cap]) => `<div class="crow">${cards(cs)}<p>${cap}</p></div>`).join(''));
    case 'rank': return `<ol class="crank">${v.list.map(([n, cs], i) => `<li><span><em>${i + 1}</em>${t(n)}</span>${cards(cs)}</li>`).join('')}</ol>`;
    case 'pay': return `<table class="pay cpay">${v.head ? `<tr>${v.head.map(h => `<th>${h}</th>`).join('')}</tr>` : ''}${v.rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
    case 'bars': {
      const max = Math.max(...v.ids.map(i => BETS[i][2]));
      return `<ul class="cbars">${v.ids.map(i => `<li><span>${BETS[i][0]} · ${BETS[i][1]}</span><b>${edge(BETS[i][2])}</b><i><em style="width:${Math.max(1.5, BETS[i][2] / max * 100)}%"></em></i></li>`).join('')}</ul>`;
    }
  }
  return '';
}

/* ---------- Page ---------- */
export function mount(root, setStats) {
  st.cours = st.cours || {};
  let g = byId(st.coursCur) || null, i = 0, ans = null, finished = false;

  const stats = () => {
    const all = GAMES.map(x => coursProgress(x.id));
    setStats([[all.reduce((a, p) => a + p.done, 0) + '/' + all.reduce((a, p) => a + p.total, 0), t('leçons faites')], [all.filter(p => p.done === p.total).length, t('cours finis')]]);
  };
  const mem = () => (st.cours[g.id] = st.cours[g.id] || { done: [] });
  const firstTodo = () => { const s = doneSet(g.id); const k = g.lessons.findIndex(l => !s.has(l.id)); return k < 0 ? 0 : k; };
  function open(id) {
    g = byId(id); st.coursCur = id;
    const at = st.cours[id] && st.cours[id].at;
    i = coursProgress(id).done === g.lessons.length ? 0 : (Number.isInteger(at) && at < g.lessons.length ? at : firstTodo());
    ans = null; finished = false; save(); render(); window.scrollTo(0, 0);
  }
  function go(k) {
    ans = null;
    if (k >= g.lessons.length) finished = true; else { finished = false; i = Math.max(0, k); mem().at = i; }
    save(); render(); window.scrollTo(0, 0);
  }

  function list() {
    root.innerHTML = `<div class="cours">
      <p class="cintro">${t('Une leçon dure moins d’une minute : une idée, un exemple, une question. Ensuite, entraîne-toi.')}</p>
      <div class="clist">${GAMES.map(x => {
        const p = coursProgress(x.id), full = p.done === p.total;
        return `<button class="cgame${full ? ' full' : ''}" data-g="${x.id}">${logo(x.logo, 48)}<span class="cgt"><b>${x.name}</b><small>${x.desc}</small>
          <span class="cmeter"><i style="width:${p.done / p.total * 100}%"></i></span><em>${full ? ic('check') : ''}${t('{d}/{n} leçons', { d: p.done, n: p.total })}</em></span></button>`;
      }).join('')}</div>
      <p class="small cwarn">${t('Argent fictif seulement. La stratégie réduit l’avantage du casino sans garantir de gain. N’utilise jamais d’appareil à une vraie table.')}</p></div>`;
    root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => open(b.dataset.g));
  }

  function head() {
    const s = doneSet(g.id), n = g.lessons.length;
    return `<div class="chead"><button class="ghost cback" id="cback">${t('← Tous les cours')}</button>${finished ? '' : `<span class="tag">${t('Leçon {i}/{n}', { i: i + 1, n })}</span>`}</div>
      <div class="cgname">${logo(g.logo, 36)}<b>${g.name}</b></div>
      <div class="csteps" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${coursProgress(g.id).done}" aria-label="${t('Progression du cours')}">${g.lessons.map((l, k) => `<i class="${s.has(l.id) ? 'ok' : ''}${k === i && !finished ? ' cur' : ''}"></i>`).join('')}</div>`;
  }

  function end() {
    const p = coursProgress(g.id), full = p.done === p.total;
    root.innerHTML = `<div class="cours">${head()}<div class="box big-box center cend"><div class="dico">${ic(full ? 'medal' : 'book')}</div>
      <h2>${full ? t('Cours terminé !') : t('Fin du cours')}</h2>
      <p>${t('{d}/{n} leçons réussies.', { d: p.done, n: p.total })} ${full ? t('Passe à la pratique : l’appli te corrige à chaque décision.') : t('Reprends les leçons manquées, ou passe directement à la pratique.')}</p>
      <a class="deal btnlink" href="${g.go}">${t('S’entraîner')}</a>
      ${full ? '' : `<button class="ghost wide" id="cmiss">${t('Revoir les leçons manquées')}</button>`}
      <button class="ghost wide" id="cagain">${t('Revoir depuis le début')}</button></div>
      <p class="small cwarn">${t('Argent fictif seulement. La stratégie réduit l’avantage du casino sans garantir de gain. N’utilise jamais d’appareil à une vraie table.')}</p></div>`;
    root.querySelector('#cback').onclick = back;
    const m = root.querySelector('#cmiss'); if (m) m.onclick = () => go(firstTodo());
    root.querySelector('#cagain').onclick = () => go(0);
  }

  function lesson() {
    const L = g.lessons[i], last = i === g.lessons.length - 1, ok = ans === L.a;
    root.innerHTML = `<div class="cours">${head()}
      <article class="box clbox"><h2>${L.title}</h2>${visual(L.v, ans !== null)}<p class="cbody">${L.body}</p>
        ${L.link ? `<a class="deal btnlink" href="${L.link[0]}">${ic('cap')}${L.link[1]}</a>` : ''}
        ${L.note ? `<p class="small">${L.note}</p>` : ''}</article>
      <section class="box cq" aria-live="polite"><h3>${ic('target')}${t('Mini-question')}</h3><p class="cqq">${L.q}</p>
        <div class="copts">${L.o.map((o, k) => `<button data-o="${k}" class="${ans === null ? '' : k === L.a ? 'good' : k === ans ? 'bad' : 'dim'}" ${ans === null ? '' : 'disabled'}>${o}</button>`).join('')}</div>
        <div class="fb${ans === null ? '' : ' show ' + (ok ? 'good' : 'bad')}">${ans === null ? '' : `<h3>${ok ? t('Bonne réponse') : t('Pas tout à fait : {a}', { a: L.o[L.a] })}</h3><p>${L.why}</p>${ok ? '' : `<button class="ghost wide" id="cretry">${t('Réessayer')}</button>`}`}</div></section>
      <div class="cnav"><button class="ghost" id="cprev" ${i ? '' : 'disabled'}>${t('Précédent')}</button><button class="deal" id="cnext">${last ? t('Terminer') : t('Suivant')}</button></div>
      <a class="ghost wide btnlink ctrain" href="${L.go || g.go}">${ic('target')}${t('S’entraîner')}</a></div>`;
    root.querySelector('#cback').onclick = back;
    root.querySelector('#cprev').onclick = () => go(i - 1);
    root.querySelector('#cnext').onclick = () => go(i + 1);
    root.querySelectorAll('[data-o]').forEach(b => b.onclick = () => answer(+b.dataset.o));
    const r = root.querySelector('#cretry'); if (r) r.onclick = () => { ans = null; render(); root.querySelector('[data-o]').focus(); };
  }
  function answer(k) {
    if (ans !== null) return;
    const L = g.lessons[i]; ans = k;
    if (k === L.a) { const m = mem(); if (!m.done.includes(L.id)) m.done.push(L.id); save(); }
    render();
  }
  function back() { st.coursCur = null; g = null; save(); render(); window.scrollTo(0, 0); }
  function render() { stats(); if (!g) list(); else if (finished) end(); else lesson(); }

  const off = onKey(e => {
    if (!g || finished || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const L = g.lessons[i];
    if (/^[1-9]$/.test(e.key) && +e.key <= L.o.length && ans === null) { e.preventDefault(); answer(+e.key - 1); }
    else if (e.key === 'ArrowRight') go(i + 1);
    else if (e.key === 'ArrowLeft' && i > 0) go(i - 1);
  });
  if (g) open(g.id); else render();
  return off;
}
