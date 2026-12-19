// Partie réelle : sabot brassé à la carte de coupe, autres joueurs, comptage Hi-Lo.
import { UP, UPL, ACT, bestFor } from './strategy.js';
import { makeShoe, handValue as val, isBJ, hilo, settle, betUnits } from './cards.js';
import { st, save, rules } from '../state.js';
import { cardH, actBtns, rulesBox, KEYS } from './render.js';
import { sleep, sgn, money, num, readInt, chips, onKey } from '../ui/util.js';
import { record, sfx, tipOnce } from '../progress.js';

const SPEEDS = [['Lente', 700], ['Normale', 420], ['Rapide', 200], ['Éclair', 90]];
// Le sabot survit au changement d'onglet (même session).
const R = { since: 0, shoe: [], pos: 0, cut: 0, rc: 0, phase: 'bet', bet: 10, dealer: { cards: [] }, bots: [], hands: [], cur: -1, msg: '', fb: '', fbOk: true, needShuffle: true, rounds: 0, quiz: null, busy: false };
const ABORT = Symbol('abort');

const remDecks = () => (R.shoe.length - R.pos) / 52;
const estDecks = () => Math.max(.5, Math.round(remDecks() * 2) / 2);
const trueCount = () => R.rc / estDecks();
const newHand = bet => ({ cards: [], bet, split: false, aces: false, doubled: false, surr: false, res: '', net: 0 });

export function mount(root, setStats) {
  root.innerHTML = `<div class="real">
    <section class="shoe" aria-label="Sabot et défausse">
      <div><div class="sl"><span id="shoeN">Sabot</span><span id="shoeL"></span></div><div class="trk" id="shoeT"></div></div>
      <div><div class="sl"><span>Défausse</span><span id="discL"></span></div><div class="trk" id="discT"></div></div>
    </section>
    <section class="table" aria-live="polite">
      <div class="zone">Croupier</div><div class="hands" id="rDealer"></div>
      <div class="seats" id="rBots"></div>
      <div class="zone">Toi · dernière place</div><div class="hands" id="rHands"></div>
      <div class="msg" id="rMsg"></div><div class="cnt" id="rCnt"></div>
    </section>
    <div class="dock"><div class="rfb" id="rFb"></div><div class="acts" id="rActs"></div><div id="rPanel"></div></div>
    <section class="opts">
      <div class="box"><h2>Ta table</h2>
        <h3>Paquets dans le sabot</h3><div class="chips" id="oDecks"></div>
        <h3>Autres joueurs</h3><div class="chips" id="oBots"></div>
        <h3>Vitesse de distribution</h3><div class="chips" id="oSpeed"></div>
      </div>
      <div class="box"><h2>Comptage Hi-Lo</h2>
        <label class="tog">Afficher l’aide (valeur des cartes et compte)<input type="checkbox" id="help" ${st.help ? 'checked' : ''}></label>
        <h3>Me questionner sur le compte</h3><div class="chips" id="oQuiz"></div>
        <p class="small">2 à 6 : +1 · 7, 8, 9 : 0 · 10, figures, As : −1. Le compte se cumule sur tout le sabot, main après main, et repart à 0 seulement au brassage. Compte réel = compte courant ÷ paquets restants. <button class="reset" id="bankReset">Remettre la banque à 1 000 $</button></p>
      </div>
      <div class="box" id="rules"></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let alive = true, pending = null;
  const waitAction = () => new Promise((res, rej) => { pending = { res, rej }; });
  const wait = async ms => { await sleep(ms); if (!alive) throw ABORT; };

  const stats = () => setStats([
    [money(st.bank), 'banque fictive'],
    [st.rDec ? Math.round(st.rOk / st.rDec * 100) + ' %' : '–', 'bonnes décisions'],
    [st.cQ ? Math.round(st.cOk / st.cQ * 100) + ' %' : '–', 'comptes justes'],
  ]);

  function newShoe() {
    R.shoe = makeShoe(st.decks); R.pos = 0; R.cut = Math.round(R.shoe.length * .75); R.rc = 0; R.needShuffle = false; R.since = 0;
  }
  async function draw(h, hidden) {
    if (R.pos >= R.shoe.length) { newShoe(); R.msg = 'Sabot vide : nouveau sabot.'; }
    const c = { ...R.shoe[R.pos++], hidden: !!hidden, anim: true };
    h.cards.push(c); sfx('card');
    if (!hidden) R.rc += hilo(c.v);
    render(); c.anim = false;
    await wait(SPEEDS[st.speed][1]);
  }
  const avail = (h, hands) => {
    const two = h.cards.length === 2;
    return { canD: two && !h.aces, canP: two && h.cards[0].v === h.cards[1].v && hands.length < 4, canR: st.surr && two && !h.split && hands.length === 1 };
  };
  function split(hands, i) {
    const h = hands[i], c = h.cards.pop();
    const n = newHand(h.bet); n.cards = [c]; n.split = h.split = true; n.aces = h.aces = c.v === 11;
    hands.splice(i + 1, 0, n);
  }
  async function autoPlay(hands, up) {
    for (let i = 0; i < hands.length; i++) {
      const h = hands[i];
      if (h.cards.length === 1) await draw(h);
      if (h.aces) continue;
      while (val(h.cards).t < 21) {
        const a = bestFor(h.cards, up.v, avail(h, hands), rules()).a;
        if (a === 'S') break;
        if (a === 'R') { h.surr = true; break; }
        if (a === 'H') { await draw(h); continue; }
        if (a === 'D') { h.doubled = true; await draw(h); break; }
        if (a === 'P') { split(hands, i); await draw(h); if (h.aces) break; }
      }
    }
  }

  async function playRound() {
    if (R.busy) return; R.busy = true; R.fb = ''; R.msg = '';
    const my = R.token = (R.token || 0) + 1;
    try {
      if (R.needShuffle || !R.shoe.length) {
        R.phase = 'shuffle'; R.dealer = { cards: [] }; R.bots = []; R.hands = []; R.msg = 'Brassage du sabot… le compte repart à 0.'; newShoe(); render(); await wait(1100); R.msg = '';
      }
      R.phase = 'deal'; R.since++;
      R.dealer = { cards: [] };
      R.bots = Array.from({ length: st.bots }, (_, i) => ({ name: 'Joueur ' + (i + 1), hands: [newHand(10)] }));
      R.hands = [newHand(R.bet)]; R.cur = -1;
      for (let p = 0; p < 2; p++) {
        for (const b of R.bots) await draw(b.hands[0]);
        await draw(R.hands[0]);
        await draw(R.dealer, p === 1);
      }
      const up = R.dealer.cards[0], hole = R.dealer.cards[1];
      const dBJ = up.v + hole.v === 21;
      const reveal = () => { hole.hidden = false; R.rc += hilo(hole.v); hole.anim = true; render(); hole.anim = false; };
      if (dBJ) {
        R.msg = 'Le croupier vérifie… blackjack !'; reveal(); await wait(500);
      } else {
        if (up.v >= 10) R.msg = 'Le croupier vérifie : pas de blackjack.';
        R.phase = 'bots';
        for (const b of R.bots) await autoPlay(b.hands, up);
        R.phase = 'play'; R.msg = '';
        for (let i = 0; i < R.hands.length; i++) {
          const h = R.hands[i]; R.cur = i;
          if (h.cards.length === 1) await draw(h);
          if (h.aces || isBJ(h)) continue;
          while (val(h.cards).t < 21) {
            const o = avail(h, R.hands);
            render(o);
            $('rHands').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            const a = await waitAction();
            if (a === 'D' && !o.canD || a === 'P' && !o.canP || a === 'R' && !o.canR) continue;
            const bf = bestFor(h.cards, up.v, o, rules());
            st.rDec++; if (a === bf.a) st.rOk++;
            R.fbOk = a === bf.a; R.fb = R.fbOk ? '✓ Bonne décision (' + bf.lab + ')' : '✗ La charte dit : ' + ACT[bf.a][0] + ' (' + bf.lab + ')';
            record(R.fbOk, 'dec'); stats();
            if (a === 'S') break;
            if (a === 'R') { h.surr = true; break; }
            if (a === 'H') { await draw(h); continue; }
            if (a === 'D') { h.doubled = true; await draw(h); break; }
            if (a === 'P') { split(R.hands, i); await draw(h); if (h.aces) break; }
          }
        }
        R.cur = -1; R.phase = 'dealer';
        reveal(); await wait(SPEEDS[st.speed][1]);
        const all = [...R.hands, ...R.bots.flatMap(b => b.hands)];
        const live = all.some(h => !h.surr && val(h.cards).t <= 21 && !isBJ(h));
        if (live) while (true) { const v = val(R.dealer.cards); if (v.t < 17 || st.h17 && v.t === 17 && v.soft) await draw(R.dealer); else break; }
      }
      let net = 0;
      for (const h of R.hands) { [h.net, h.res] = settle(h, R.dealer); net += h.net; }
      for (const b of R.bots) for (const h of b.hands) h.res = settle(h, R.dealer)[1];
      st.bank += net;
      const dv = val(R.dealer.cards).t;
      R.msg = (dBJ ? 'Blackjack du croupier. ' : dv > 21 ? 'Le croupier dépasse (' + dv + '). ' : 'Le croupier fait ' + dv + '. ') + (net > 0 ? 'Tu gagnes ' + money(net) + '.' : net < 0 ? 'Tu perds ' + money(-net) + '.' : 'Égalité.');
      R.rounds++;
      if (R.pos >= R.cut) { R.needShuffle = true; R.msg += ' La carte de coupe est sortie : on brasse avant la prochaine main.'; }
      save(); stats();
      R.phase = st.quiz && R.rounds % st.quiz === 0 ? 'quiz' : 'bet';
      if (R.phase === 'quiz') R.quiz = { step: 1, val: 0, res: '', ok: null };
    } catch (e) {
      if (e !== ABORT) throw e;
      if (R.token !== my) return;
      // Onglet quitté en pleine main : la main est annulée, le sabot est conservé.
      R.phase = 'bet'; R.hands = []; R.bots = []; R.dealer = { cards: [] }; R.cur = -1; R.msg = 'Main précédente annulée.';
      R.busy = false; return;
    }
    R.busy = false; render();
  }

  function deckTrack(el, frac, cut) {
    const n = st.decks; let h = `<div class="stk${cut === undefined ? ' d' : ''}" style="width:${(frac * 100).toFixed(1)}%"></div>`;
    for (let i = 1; i < n; i++) h += `<div class="tick" style="left:${(i / n * 100).toFixed(2)}%"></div>`;
    if (cut !== undefined) h += `<div class="cutm" style="left:calc(${(cut * 100).toFixed(1)}% - 2px)" title="Carte de coupe"></div>`;
    el.innerHTML = h;
  }
  function handH(h, on) {
    const v = val(h.cards); let t = h.cards.some(c => c.hidden) ? '' : isBJ(h) ? 'Blackjack' : v.t > 21 ? v.t + ' · dépasse' : v.t + (v.soft && v.t < 21 ? ' souple' : '');
    if (h.doubled) t += ' · doublé';
    return `<div class="hand${on ? ' on' : ''}"><div class="cards">${h.cards.map(c => cardH(c, st.help)).join('')}</div><div class="ht">${t || '&nbsp;'}${h.res ? `<small>${h.res}${h.net ? ' ' + (h.net > 0 ? '+' : '') + money(h.net) : ''}</small>` : ''}</div></div>`;
  }
  function render(o) {
    if (!alive) return;
    const total = st.decks * 52, left = R.shoe.length ? R.shoe.length - R.pos : total, cutFrac = R.shoe.length ? (R.shoe.length - R.cut) / R.shoe.length : .25;
    deckTrack($('shoeT'), left / total, cutFrac); deckTrack($('discT'), (total - left) / total);
    $('shoeL').textContent = st.help ? '≈ ' + num(Math.round(left / 26) / 2) + ' p.' : '';
    $('discL').textContent = st.help ? '≈ ' + num(Math.round((total - left) / 26) / 2) + ' p.' : '';
    $('rDealer').innerHTML = R.dealer.cards.length ? handH(R.dealer, false) : '<div class="hand"><div class="ht">&nbsp;</div></div>';
    $('rBots').innerHTML = R.bots.map(b => `<div class="seat"><div class="zone">${b.name}</div><div class="hands">${b.hands.map(h => handH(h, false)).join('')}</div></div>`).join('');
    $('rHands').innerHTML = R.hands.length ? R.hands.map((h, i) => handH(h, i === R.cur)).join('') : '<div class="hand"><div class="ht">Place ta mise et distribue</div></div>';
    const play = R.phase === 'play' && o;
    $('rActs').innerHTML = actBtns(a => !play || a === 'D' && !o.canD || a === 'P' && !o.canP || a === 'R' && !o.canR);
    $('rActs').classList.toggle('hide', !['play', 'bots', 'deal', 'dealer'].includes(R.phase));
    $('rFb').className = 'rfb ' + (R.fbOk ? 'good' : 'bad'); $('rFb').textContent = R.fb;
    $('rMsg').textContent = R.msg;
    $('shoeN').textContent = R.since ? 'Sabot · main ' + R.since : 'Sabot';
    const tc = trueCount();
    $('rCnt').innerHTML = st.help && R.shoe.length ? `<span>Compte du sabot <b>${sgn(R.rc)}</b></span><span>Paquets restants <b>≈ ${num(estDecks())}</b></span><span>Compte réel <b>≈ ${sgn(Math.round(tc * 10) / 10)}</b></span>` : '';
    renderPanel();
  }
  function renderPanel() {
    const p = $('rPanel');
    if (R.phase === 'bet') {
      const tc = trueCount(), u = betUnits(Math.floor(tc));
      p.innerHTML = `<div class="betp"><div class="brow"><span>Mise <b>${money(R.bet)}</b></span><span>Banque ${money(st.bank)}</span></div>
      ${st.help && R.shoe.length && !R.needShuffle ? `<div class="hint">Compte réel ≈ ${sgn(Math.round(tc * 10) / 10)} → mise conseillée : ${u} unité${u > 1 ? 's' : ''} (${money(u * 10)})</div>` : ''}
      <div class="bline"><button class="chipb min" data-chip="0" aria-label="Mise minimum">Min</button>${[[10, '#2f6fd6'], [25, '#1e9e57'], [100, '#222']].map(([v, c]) => `<button class="chipb" data-chip="${v}" style="background:${c}" aria-label="Ajouter ${v} $">+${v}</button>`).join('')}
      <button class="deal" id="dealBtn">Distribuer</button></div></div>`;
    } else if (R.phase === 'quiz') {
      const q = R.quiz;
      p.innerHTML = `<div class="quiz"><div class="label" style="margin:0;font-size:18px">${q.step === 1 ? 'Compte courant depuis le brassage ?' : 'Et le compte réel ?'}</div>
      <div class="small" style="margin:2px 0 0">${q.step === 1 ? 'Toutes les cartes vues dans le sabot (main n° ' + R.since + '), pas juste cette main.' : 'Estime les paquets restants avec le sabot en haut, puis divise. Arrondis à l’entier.'}</div>
      <div class="step"><button data-q="-1" aria-label="Moins un">−</button><input id="qIn" inputmode="numeric" value="${q.val}" aria-label="Ta réponse"><button data-q="1" aria-label="Plus un">+</button></div>
      ${q.err ? `<div class="qr bad">${q.err}</div>` : ''}${q.res ? `<div class="qr ${q.ok ? 'good' : 'bad'}">${q.res}</div>` : ''}
      <button class="deal" id="qBtn">${q.res ? (q.step === 1 ? 'Question suivante' : 'Continuer') : 'Valider'}</button></div>`;
    } else p.innerHTML = '';
  }
  function quizGo() {
    const q = R.quiz;
    if (!q.res) {
      const v = readInt($('qIn').value);
      if (isNaN(v)) { q.err = 'Entre un nombre d’abord.'; renderPanel(); return; }
      q.err = ''; q.val = v; st.cQ++;
      if (q.step === 1) { q.ok = v === R.rc; q.res = q.ok ? '✓ Exact : ' + sgn(R.rc) + '.' : '✗ Le compte courant est ' + sgn(R.rc) + '.'; }
      else {
        const tc = trueCount(), okv = [Math.trunc(tc), Math.round(tc), Math.floor(tc)];
        q.ok = okv.includes(v); const u = betUnits(Math.floor(tc));
        q.res = (q.ok ? '✓ ' : '✗ ') + sgn(R.rc) + ' ÷ ' + num(estDecks()) + ' paquets ≈ ' + sgn(Math.round(tc * 10) / 10) + '. Mise conseillée : ' + u + ' unité' + (u > 1 ? 's' : '') + '.';
      }
      if (q.ok) st.cOk++; record(q.ok, 'count'); stats(); renderPanel();
    } else if (q.step === 1) { R.quiz = { step: 2, val: 0, res: '', ok: null }; renderPanel(); }
    else { R.phase = 'bet'; render(); }
  }
  const act = a => { if (pending) { const p = pending; pending = null; p.res(a); } };

  $('rActs').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) act(b.dataset.a); });
  $('rPanel').addEventListener('click', e => {
    const c = e.target.closest('[data-chip]');
    if (c) { const v = +c.dataset.chip; R.bet = v ? Math.min(1000, R.bet + v) : 10; renderPanel(); return; }
    if (e.target.closest('#dealBtn')) playRound();
    const q = e.target.closest('[data-q]');
    if (q && !R.quiz.res) { const i = $('qIn'); const v = readInt(i.value) || 0; i.value = v + (+q.dataset.q); R.quiz.val = +i.value; }
    if (e.target.closest('#qBtn')) quizGo();
  });
  chips($('oDecks'), [[6, '6 paquets'], [8, '8 paquets']], () => st.decks, v => { st.decks = v; save(); R.needShuffle = true; R.msg = 'Le sabot sera refait à la prochaine main.'; render(); });
  chips($('oBots'), [[0, 'Aucun'], [1, '1'], [2, '2'], [3, '3']], () => st.bots, v => { st.bots = v; save(); });
  chips($('oSpeed'), SPEEDS.map((s, i) => [i, s[0]]), () => st.speed, v => { st.speed = v; save(); });
  chips($('oQuiz'), [[0, 'Jamais'], [1, 'Chaque main'], [3, 'Toutes les 3'], [5, 'Toutes les 5']], () => st.quiz, v => { st.quiz = v; save(); });
  $('help').addEventListener('change', e => { st.help = e.target.checked; save(); render(); });
  $('bankReset').addEventListener('click', () => { st.bank = 1000; save(); stats(); render(); });
  rulesBox($('rules'), () => { stats(); render(); });
  const offKey = onKey(e => {
    if (R.phase === 'quiz' && e.key === 'Enter') { e.preventDefault(); quizGo(); return; }
    if (e.target.tagName === 'INPUT') return;
    if (R.phase === 'bet' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); playRound(); return; }
    const a = KEYS[e.key.toLowerCase()];
    if (a && pending) { const b = root.querySelector(`#rActs button[data-a="${a}"]`); if (b && !b.disabled) act(a); }
  });

  st.view = 'real'; save();
  if (R.busy) { R.busy = false; R.phase = 'bet'; R.hands = []; R.bots = []; R.dealer = { cards: [] }; }
  stats(); render();
  return () => { alive = false; offKey(); if (pending) { const p = pending; pending = null; p.rej(ABORT); } };
}
