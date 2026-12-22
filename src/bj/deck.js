// Compte d'un paquet : les cartes défilent, on garde le compte Hi-Lo de tête.
import { makeShoe, hilo } from './cards.js';
import { st, save } from '../state.js';
import { cardH } from './render.js';
import { sgn, readInt, chips, onKey } from '../ui/util.js';
import { record, sfx, tipOnce } from '../progress.js';
import { loc, t } from '../i18n.js';

const SPEEDS = [[0, t('À ton rythme'), 0], [1, (1.5).toLocaleString(loc()) + ' s', 1500], [2, '1 s', 1000], [3, (0.6).toLocaleString(loc()) + ' s', 600], [4, (0.35).toLocaleString(loc()) + ' s', 350]];
const fmtT = ms => (ms / 1000).toLocaleString(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s';

export function mount(root, setStats) {
  root.innerHTML = `<div class="deckx">
    <section class="table" aria-live="polite" id="stage"></section>
    <div class="dock" id="ctl"></div>
    <section class="opts">
      <div class="box"><h2>${t('Réglages')}</h2>
        <h3>${t('Vitesse')}</h3><div class="chips" id="oSp"></div>
        <h3>${t('Cartes par affichage')}</h3><div class="chips" id="oPer"></div>
        <h3>${t('Cartes mises de côté avant de commencer')}</h3><div class="chips" id="oAside"></div>
        <p class="small">${t('Un paquet complet donne toujours 0. En mettant des cartes de côté, le compte final n’est plus 0 : tu ne peux pas deviner, il faut vraiment compter.')}</p>
        <p class="small">${t('À une vraie table, laisse ton téléphone dans ta poche : s’en servir pour compter est interdit, parfois illégal.')}</p>
      </div>
      <div class="box"><h2>${t('Comment s’entraîner')}</h2>
        <p class="small" style="margin-top:0">${t('Commence à ton rythme, chronomètre en main. Les bons compteurs passent un paquet en moins de 25 secondes. Ensuite, passe à 2 cartes par affichage : apprends à voir qu’un 5 et un roi s’annulent sans additionner.')}</p>
      </div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let S = { phase: 'setup' }, timer = null;

  const stats = () => {
    const b = st.deckBest[0];
    setStats([[st.deckN ? Math.round(st.deckOk / st.deckN * 100) + ' %' : '–', t('comptes justes')], [st.deckN, t('paquets')], [b ? fmtT(b) : '–', t('meilleur temps')]]);
  };
  const stop = () => { clearTimeout(timer); timer = null; };

  function start() {
    const deck = makeShoe(1), aside = deck.splice(0, st.deckAside);
    S = { phase: 'run', deck, aside, i: 0, rc: 0, t0: performance.now(), shown: [] };
    show();
  }
  function show() {
    if (S.i >= S.deck.length) return finish();
    S.shown = S.deck.slice(S.i, S.i + (st.deckPer || 1));
    S.i += S.shown.length;
    for (const c of S.shown) S.rc += hilo(c.v);
    render();
    const ms = SPEEDS[st.deckSpeed][2];
    if (ms) timer = setTimeout(show, ms);
  }
  function finish() {
    stop();
    S.time = performance.now() - S.t0;
    S.phase = 'ask'; S.val = 0; render();
    const i = $('dIn'); if (i) i.focus({ preventScroll: true });
  }
  function check() {
    const v = readInt($('dIn').value);
    if (isNaN(v)) { S.err = t('Entre un nombre d’abord.'); render(); return; }
    S.ans = v; S.ok = v === S.rc; S.phase = 'done'; S.err = '';
    st.deckN++; if (S.ok) st.deckOk++;
    record(S.ok, 'count');
    const self = st.deckSpeed === 0;
    S.record = false;
    if (S.ok && self && (!st.deckBest[0] || S.time < st.deckBest[0])) { st.deckBest[0] = Math.round(S.time); S.record = true; }
    save(); stats(); render();
  }

  function render() {
    const stage = $('stage'), ctl = $('ctl');
    if (S.phase === 'setup') {
      stage.innerHTML = `<div class="flash"><div><div class="big">${t('52 cartes')}</div><p class="small">${t('Garde le compte Hi-Lo de tête : 2 à 6 = +1, 7 à 9 = 0, 10 à As = −1.')}${st.deckAside ? ' ' + (st.deckAside > 1 ? t('{n} cartes seront mises de côté, sans que tu les voies.', { n: st.deckAside }) : t('{n} carte sera mise de côté, sans que tu la voies.', { n: st.deckAside })) : ''}</p></div></div>`;
      ctl.innerHTML = `<button class="deal" id="go">${t('Commencer')}</button>`;
    } else if (S.phase === 'run') {
      const self = st.deckSpeed === 0;
      stage.innerHTML = `<div class="flash"><div class="cards">${S.shown.map(c => cardH({ ...c, anim: true })).join('')}</div></div>
        <div class="prog" aria-hidden="true"><i style="width:${(S.i / S.deck.length * 100).toFixed(1)}%"></i></div>
        <p class="small">${S.i} / ${S.deck.length}</p>`;
      ctl.innerHTML = self ? `<button class="deal" id="nx">${t('Carte suivante')} <small>${t('(espace)')}</small></button>` : `<button class="ghost" id="ab" style="width:100%">${t('Arrêter')}</button>`;
    } else {
      const done = S.phase === 'done';
      stage.innerHTML = `<div class="flash"><div>
        <div class="label" style="margin:0">${t('Quel est le compte final ?')}</div>
        ${S.aside.length ? `<p class="small">${S.aside.length > 1 ? t('{n} cartes mises de côté.', { n: S.aside.length }) : t('{n} carte mise de côté.', { n: S.aside.length })}</p>` : ''}
        <div class="step"><button data-q="-1" aria-label="${t('Moins un')}" ${done ? 'disabled' : ''}>−</button><input id="dIn" inputmode="numeric" value="${done ? S.ans : S.val}" aria-label="${t('Ton compte')}" ${done ? 'disabled' : ''}><button data-q="1" aria-label="${t('Plus un')}" ${done ? 'disabled' : ''}>+</button></div>
        ${S.err ? `<div class="qr bad">${S.err}</div>` : ''}
        ${done ? `<div class="qr ${S.ok ? 'good' : 'bad'}">${S.ok ? t('Exact : {n}', { n: sgn(S.rc) }) : t('Le compte était {n}', { n: sgn(S.rc) })}${S.aside.length ? ' ' + t('(les cartes de côté : {c})', { c: S.aside.map(c => c.r).join(', ') }) : ''}.</div>
          <p class="small">${t('Temps : {t}', { t: fmtT(S.time) })}${S.record ? ' · ' + t('nouveau record !') : ''}</p>` : ''}
      </div></div>`;
      ctl.innerHTML = done ? `<button class="deal" id="again">${t('Recommencer')}</button>` : `<button class="deal" id="ok">${t('Valider')}</button>`;
    }
  }

  root.addEventListener('click', e => {
    const id = e.target.closest('button') && e.target.closest('button').id;
    if (id === 'go' || id === 'again') start();
    else if (id === 'nx') show();
    else if (id === 'ab') { stop(); S = { phase: 'setup' }; render(); }
    else if (id === 'ok') check();
    const q = e.target.closest('[data-q]');
    if (q && S.phase === 'ask') { const i = $('dIn'); i.value = (readInt(i.value) || 0) + (+q.dataset.q); S.val = +i.value; }
  });
  const reset = () => { stop(); S = { phase: 'setup' }; render(); };
  chips($('oSp'), SPEEDS.map(s => [s[0], s[1]]), () => st.deckSpeed, v => { st.deckSpeed = v; save(); reset(); });
  chips($('oPer'), [[1, t('1 carte')], [2, t('2 cartes')]], () => st.deckPer || 1, v => { st.deckPer = v; save(); reset(); });
  chips($('oAside'), [[0, t('Aucune')], [1, '1'], [3, '3'], [5, '5']], () => st.deckAside, v => { st.deckAside = v; save(); reset(); });
  const offKey = onKey(e => {
    if (S.phase === 'ask' && e.key === 'Enter') { e.preventDefault(); check(); return; }
    if (e.target.tagName === 'INPUT') return;
    if ((e.key === ' ' || e.key === 'Enter') && (S.phase === 'setup' || S.phase === 'done')) { e.preventDefault(); start(); return; }
    if (e.key === ' ' && S.phase === 'run' && st.deckSpeed === 0) { e.preventDefault(); show(); }
  });
  stats(); render();
  return () => { stop(); offKey(); };
}
