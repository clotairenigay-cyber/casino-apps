// Partie réelle : sabot brassé à la carte de coupe, autres joueurs, comptage Hi-Lo.
import { ACT, bestFor } from './strategy.js';
import { handQ, bjReason, bjKey } from './why.js';
import { makeShoe, handValue as val, isBJ, hilo, settle, betUnits } from './cards.js';
import { st, save, rules } from '../state.js';
import { cardH, actBtns, rulesBox, KEYS } from './render.js';
import { sleep, sgn, money, num, readInt, chips, onKey, bankBtn, wireBank, low, verdict } from '../ui/util.js';
import { record, sfx, levelOf } from '../progress.js';
import { ppOf, t3Of, edges, PP, T3 } from './side.js';
import { devFor } from '../pro/devdata.js';
import { ic } from '../ui/icons.js';
import { loc, lang, t as tr } from '../i18n.js';

export const TABLES = [
  ['deb', tr('Débutant'), 1, { decks: 6, h17: false, surr: false, min: 5 }, tr('6 paquets · croupier reste sur 17 souple · mise min. 5 $')],
  ['vegas', 'Las Vegas', 3, { decks: 6, h17: true, surr: true, min: 10 }, tr('6 paquets · croupier tire sur 17 souple · abandon · min. 10 $')],
  ['high', tr('Haute mise'), 5, { decks: 8, h17: true, surr: true, min: 100 }, tr('8 paquets · H17 · abandon · min. 100 $')],
];
const SIDE = 5;
const minBet = () => (TABLES.find(t => t[0] === st.tbl) || TABLES[0])[3].min;

const SPEEDS = [[tr('Lente'), 700], [tr('Normale'), 420], [tr('Rapide'), 200], [tr('Éclair'), 90]];
// Le sabot survit au changement d'onglet (même session).
const R = { since: 0, shoe: [], pos: 0, cut: 0, rc: 0, phase: 'bet', bet: 10, dealer: { cards: [] }, bots: [], hands: [], cur: -1, msg: '', fb: '', cor: '', fbOk: true, needShuffle: true, rounds: 0, quiz: null, busy: false };
const ABORT = Symbol('abort');

const remDecks = () => (R.shoe.length - R.pos) / 52;
const estDecks = () => Math.max(.5, Math.round(remDecks() * 2) / 2);
const counting = () => st.help && R.phase !== 'quiz'; // pendant une question, la réponse ne doit pas être à l'écran
const trueCount = () => R.rc / estDecks();
const newHand = bet => ({ cards: [], bet, split: false, aces: false, doubled: false, surr: false, res: '', net: 0 });

export function mount(root, setStats) {
  root.innerHTML = `<div class="real">
    <section class="shoe" aria-label="${tr('Sabot et défausse')}">
      <div><div class="sl"><span id="shoeN">${tr('Sabot')}</span><span id="shoeL"></span></div><div class="trk" id="shoeT"></div></div>
      <div><div class="sl"><span>${tr('Défausse')}</span><span id="discL"></span></div><div class="trk" id="discT"></div></div>
    </section>
    <section class="table" aria-live="polite">
      <div class="zone">${tr('Croupier')}</div><div class="hands" id="rDealer"></div>
      <div class="seats" id="rBots"></div>
      <div class="zone">${tr('Toi · dernière place')}</div><div class="hands" id="rHands"></div>
      <div class="msg" id="rMsg"></div><div class="cnt" id="rCnt"></div>
    </section>
    <div class="dock"><div class="rfb" id="rFb"></div><div class="fb" id="rCor" aria-live="polite"></div><div class="acts" id="rActs"></div><div id="rPanel"></div></div>
    <section class="opts">
      <details class="box fold"><summary>${tr('Réglages de la table')}</summary>
        <h2 class="h3">${tr('Table')}</h2><div class="chips" id="oTbl"></div><p class="small" id="tblInfo"></p>
        <h2 class="h3">${tr('Paquets dans le sabot')}</h2><div class="chips" id="oDecks"></div>
        <h2 class="h3">${tr('Autres joueurs')}</h2><div class="chips" id="oBots"></div>
        <h2 class="h3">${tr('Vitesse de distribution')}</h2><div class="chips" id="oSpeed"></div>
        <h2 class="h3">${tr('Mises annexes ({n} $ chacune)', { n: SIDE })}</h2><div class="chips" id="oSide"></div><p class="small" id="sideInfo"></p>
        <div id="rules"></div>
      </details>
      <div class="box"><h2>${tr('Comptage Hi-Lo')}</h2>
        <p class="small">${tr('Facultatif : apprends d’abord les bonnes décisions, puis ajoute le comptage.')}</p>
        <label class="tog">${tr('Afficher l’aide (valeur des cartes et compte)')}<input type="checkbox" id="help" ${st.help ? 'checked' : ''}></label>
        <label class="tog">${tr('Appliquer les écarts au compte')} <i class="pro">PRO</i><input type="checkbox" id="useDev" ${st.useDev ? 'checked' : ''}></label>
        <h3>${tr('Me questionner sur le compte')}</h3><div class="chips" id="oQuiz"></div>
        <p class="small">${tr('2 à 6 : +1 · 7, 8, 9 : 0 · 10, figures, As : −1. Le compte se cumule sur tout le sabot, main après main, et repart à 0 seulement au brassage. Compte réel = compte courant ÷ paquets restants.')} </p>
        <p class="small">${tr('Banque fictive')} : ${bankBtn()}</p>
      </div>
      <details class="box fold" id="hist"><summary>${tr('Historique du sabot')}</summary><div id="histBody"></div>
        <p class="small">${tr('Cartes jamais truquées : chaque sabot est mélangé au hasard (mélange de Fisher-Yates) et rien ne dépend de tes mises. Vérifie toi-même ce qui est sorti.')}</p></details>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let alive = true, pending = null;
  const waitAction = () => new Promise((res, rej) => { pending = { res, rej }; });
  const wait = async ms => { await sleep(ms); if (!alive) throw ABORT; };

  const stats = () => setStats([
    [money(st.bank), tr('banque fictive')],
    [st.rDec ? Math.round(st.rOk / st.rDec * 100) + '\u00a0%' : '–', tr('bonnes décisions')],
    [st.cQ ? Math.round(st.cOk / st.cQ * 100) + '\u00a0%' : '–', tr('comptes justes')],
  ]);

  function newShoe() {
    R.shoe = makeShoe(st.decks); R.pos = 0; R.cut = Math.round(R.shoe.length * .75); R.rc = 0; R.needShuffle = false; R.since = 0;
  }
  async function draw(h, hidden) {
    if (R.pos >= R.shoe.length) { newShoe(); R.msg = tr('Sabot vide : nouveau sabot.'); }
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
    if (R.busy) return; R.busy = true; R.fb = ''; R.cor = ''; R.msg = ''; R.side = '';
    R.bet = Math.max(R.bet, minBet());
    const my = R.token = (R.token || 0) + 1;
    try {
      if (R.needShuffle || !R.shoe.length) {
        R.phase = 'shuffle'; R.dealer = { cards: [] }; R.bots = []; R.hands = []; R.msg = tr('Brassage du sabot… le compte repart à 0.'); newShoe(); render(); await wait(1100); R.msg = '';
      }
      R.phase = 'deal'; R.since++;
      R.dealer = { cards: [] };
      R.bots = Array.from({ length: st.bots }, (_, i) => ({ name: tr('Joueur {n}', { n: i + 1 }), hands: [newHand(10)] }));
      R.hands = [newHand(R.bet)]; R.cur = -1;
      for (let p = 0; p < 2; p++) {
        for (const b of R.bots) await draw(b.hands[0]);
        await draw(R.hands[0]);
        await draw(R.dealer, p === 1);
      }
      const up = R.dealer.cards[0], hole = R.dealer.cards[1];
      const sm = [], [c1, c2] = R.hands[0].cards;
      for (const [k, f, name] of [['pp', () => ppOf(c1, c2), PP.name], ['t3', () => t3Of(c1, c2, up), T3.name]]) {
        if (st.side !== k && st.side !== 'both') continue;
        const r = f(); const net = r ? SIDE * r[1] : -SIDE; st.bank += net;
        const rn = r ? r[0].split(' (')[0] : '';
        sm.push(r ? tr('{name} : {r} +{m}', { name, r: lang() === 'de' ? rn : rn.toLowerCase(), m: money(net) }) : tr('{name} : perdu (−{n} $)', { name, n: SIDE }));
      }
      if (sm.length) { R.side = sm.join(' · '); } else R.side = '';
      const dBJ = up.v + hole.v === 21;
      const reveal = () => { hole.hidden = false; R.rc += hilo(hole.v); hole.anim = true; render(); hole.anim = false; };
      if (dBJ) {
        R.msg = tr('Le croupier vérifie… blackjack !'); reveal(); await wait(500);
      } else {
        if (up.v >= 10) R.msg = tr('Le croupier vérifie : pas de blackjack.');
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
            const dv = st.useDev ? devFor(h.cards, up.v, trueCount(), o) : null;
            const v = val(h.cards), q = handQ(h.cards, v.soft, v.t, up.v, o.canP), dev = !!dv && dv.a !== bf.a;
            if (dev) { bf.a = dv.a; bf.lab += ' · ' + tr('écart au compte, indice {i}', { i: (dv.d.idx > 0 ? '+' : '') + dv.d.idx }); }
            st.rDec++; if (a === bf.a) st.rOk++;
            R.fbOk = a === bf.a; const good = low(ACT[bf.a][0]);
            R.fb = R.fbOk ? tr('Bonne réponse : {a}', { a: good }) + ' · ' + bf.lab : '';
            record(R.fbOk, 'dec', (!dev && bjKey(q, bf.a, rules())) || undefined); stats();
            if (!R.fbOk) {
              // Erreur : la même correction qu'à l'exercice, avant de voir la suite des cartes.
              R.cor = `${verdict(false, ACT[bf.a][0], ACT[a][0])}<p><b>${bf.lab}.</b> ${dev ? tr('Le compte fait changer la décision de base.') : bjReason(q, bf.a, rules())}</p><button class="next" id="next">${tr('Continuer la main')}</button>`;
              render(); while (await waitAction() !== 'next'); R.cor = ''; R.fb = tr('Non, il fallait {a}', { a: good }); render();
            }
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
      R.msg = (dBJ ? tr('Blackjack du croupier.') : dv > 21 ? tr('Le croupier dépasse ({v}).', { v: dv }) : tr('Le croupier fait {v}.', { v: dv })) + ' ' + (net > 0 ? tr('Tu gagnes {m}.', { m: money(net) }) : net < 0 ? tr('Tu perds {m}.', { m: money(-net) }) : tr('Égalité.'));
      R.rounds++;
      if (R.pos >= R.cut) { R.needShuffle = true; R.msg += ' ' + tr('La carte de coupe est sortie : on brasse avant la prochaine main.'); }
      save(); stats();
      R.phase = st.quiz && R.rounds % st.quiz === 0 ? 'quiz' : 'bet';
      if (R.phase === 'quiz') R.quiz = { step: 1, val: 0, res: '', ok: null };
    } catch (e) {
      if (e !== ABORT) throw e;
      if (R.token !== my) return;
      // Onglet quitté en pleine main : la main est annulée, le sabot est conservé.
      R.phase = 'bet'; R.hands = []; R.bots = []; R.dealer = { cards: [] }; R.cur = -1; R.cor = ''; R.msg = tr('Main précédente annulée.');
      R.busy = false; return;
    }
    R.busy = false; render();
  }

  function deckTrack(el, frac, cut) {
    const n = st.decks; let h = `<div class="stk${cut === undefined ? ' d' : ''}" style="width:${(frac * 100).toFixed(1)}%"></div>`;
    for (let i = 1; i < n; i++) h += `<div class="tick" style="left:${(i / n * 100).toFixed(2)}%"></div>`;
    if (cut !== undefined) h += `<div class="cutm" style="left:calc(${(cut * 100).toFixed(1)}% - 2px)" title="${tr('Carte de coupe')}"></div>`;
    el.innerHTML = h;
  }
  function handH(h, on) {
    const v = val(h.cards); let t = h.cards.some(c => c.hidden) ? '' : isBJ(h) ? 'Blackjack' : v.t > 21 ? tr('{t} · dépasse', { t: v.t }) : v.soft && v.t < 21 ? tr('{t} souple', { t: v.t }) : v.t + '';
    if (h.doubled) t += ' · ' + tr('doublé');
    return `<div class="hand${on ? ' on' : ''}"><div class="cards">${h.cards.map(c => cardH(c, counting())).join('')}</div><div class="ht">${t || '&nbsp;'}${h.res ? `<small>${h.res}${h.net ? ' ' + (h.net > 0 ? '+' : '') + money(h.net) : ''}</small>` : ''}</div></div>`;
  }
  function render(o) {
    if (!alive) return;
    const total = st.decks * 52, left = R.shoe.length ? R.shoe.length - R.pos : total, cutFrac = R.shoe.length ? (R.shoe.length - R.cut) / R.shoe.length : .25;
    deckTrack($('shoeT'), left / total, cutFrac); deckTrack($('discT'), (total - left) / total);
    $('shoeL').textContent = st.help ? '≈ ' + tr('{n} p.', { n: num(Math.round(left / 26) / 2) }) : '';
    $('discL').textContent = st.help ? '≈ ' + tr('{n} p.', { n: num(Math.round((total - left) / 26) / 2) }) : '';
    $('rDealer').innerHTML = R.dealer.cards.length ? handH(R.dealer, false) : '<div class="hand"><div class="ht">&nbsp;</div></div>';
    $('rBots').innerHTML = R.bots.map(b => `<div class="seat"><div class="zone">${b.name}</div><div class="hands">${b.hands.map(h => handH(h, false)).join('')}</div></div>`).join('');
    $('rHands').innerHTML = R.hands.length ? R.hands.map((h, i) => handH(h, i === R.cur)).join('') : `<div class="hand"><div class="ht">${tr('Place ta mise et distribue')}</div></div>`;
    const play = R.phase === 'play' && o;
    $('rActs').innerHTML = actBtns(a => a === 'R' && !st.surr ? 'hide' : !play || a === 'D' && !o.canD || a === 'P' && !o.canP || a === 'R' && !o.canR);
    $('rActs').classList.toggle('hide', !!R.cor || !['play', 'bots', 'deal', 'dealer'].includes(R.phase));
    if ($('rCor').innerHTML !== R.cor) { $('rCor').innerHTML = R.cor || ''; $('rCor').className = R.cor ? 'fb show bad' : 'fb'; }
    $('rFb').className = 'rfb ' + (R.fbOk ? 'good' : 'bad'); $('rFb').textContent = R.fb;
    $('rMsg').textContent = R.msg + (R.side && ['play', 'bots', 'dealer', 'bet', 'quiz'].includes(R.phase) ? ' · ' + R.side : '');
    $('shoeN').textContent = R.since ? tr('Sabot · main {n}', { n: R.since }) : tr('Sabot');
    const tc = trueCount();
    $('rCnt').innerHTML = counting() && R.shoe.length ? `<span>${tr('Compte du sabot')} <b>${sgn(R.rc)}</b></span><span>${tr('Paquets restants')} <b>≈ ${num(estDecks())}</b></span><span>${tr('Compte réel')} <b>≈ ${sgn(Math.round(tc * 10) / 10)}</b></span>` : '';
    renderPanel(); renderHist();
  }
  function renderHist() {
    const el = $('histBody'); if (!el) return;
    if (!['bet', 'quiz'].includes(R.phase) || !R.shoe.length) { el.innerHTML = `<p class="small">${tr('Visible entre deux mains (la carte cachée du croupier ne doit pas apparaître).')}</p>`; return; }
    const out = R.shoe.slice(0, R.pos), RK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    const seen = Object.fromEntries(RK.map(r => [r, 0])); out.forEach(c => seen[c.r]++);
    const full = st.decks * 4;
    el.innerHTML = `<p class="small">${tr('{a} cartes sorties depuis le brassage, {b} restantes.', { a: R.pos, b: R.shoe.length - R.pos })}</p>
      <table class="hist"><tr><th>${tr('Carte')}</th>${RK.map(r => `<th>${r}</th>`).join('')}</tr>
      <tr><th>${tr('Sorties')}</th>${RK.map(r => `<td>${seen[r]}</td>`).join('')}</tr>
      <tr><th>${tr('Restantes')}</th>${RK.map(r => `<td>${full - seen[r]}</td>`).join('')}</tr></table>`;
  }
  function renderPanel() {
    const p = $('rPanel');
    if (R.phase === 'bet') {
      if (st.bank < minBet()) {
        p.innerHTML = `<div class="betp"><p class="small">${tr('Ta banque fictive est vide. Recharge-la pour continuer (argent fictif).')}</p><button class="deal" id="refill">${tr('Recharger la banque')}</button></div>`;
        return;
      }
      const tc = trueCount(), u = betUnits(Math.floor(tc));
      p.innerHTML = `<div class="betp"><div class="brow"><span>${tr('Mise')} <b>${money(R.bet)}</b></span><span>${tr('Banque {m}', { m: money(st.bank) })}</span></div>
      ${st.help && R.shoe.length && !R.needShuffle ? `<div class="hint">${tr(u > 1 ? 'Compte réel ≈ {tc} → mise conseillée : {u} unités ({m})' : 'Compte réel ≈ {tc} → mise conseillée : {u} unité ({m})', { tc: sgn(Math.round(tc * 10) / 10), u, m: money(u * 10) })}</div>` : ''}
      <div class="bline"><button class="chipb min" data-chip="0" aria-label="${tr('Mise minimum')}">Min</button>${[[10, '#285fb8'], [25, '#167a43'], [100, '#222']].map(([v, c]) => `<button class="chipb" data-chip="${v}" style="background:${c}" aria-label="${tr('Ajouter {v} $', { v })}">+${v}</button>`).join('')}
      <button class="deal" id="dealBtn">${tr('Distribuer')}</button></div></div>`;
    } else if (R.phase === 'quiz') {
      const q = R.quiz;
      p.innerHTML = `<div class="quiz"><div class="label" style="margin:0;font-size:18px">${q.step === 1 ? tr('Compte courant depuis le brassage ?') : tr('Et le compte réel ?')}</div>
      <div class="small" style="margin:2px 0 0">${q.step === 1 ? tr('Toutes les cartes vues dans le sabot (main n° {n}), pas juste cette main.', { n: R.since }) : tr('Estime les paquets restants avec le sabot en haut, puis divise. Arrondis à l’entier.')}</div>
      <div class="step"><button data-q="-1" aria-label="${tr('Moins un')}">−</button><input id="qIn" inputmode="numeric" value="${q.val}" aria-label="${tr('Ta réponse')}"><button data-q="1" aria-label="${tr('Plus un')}">+</button></div>
      ${q.err ? `<div class="qr bad">${q.err}</div>` : ''}${q.res ? `<div class="qr ${q.ok ? 'good' : 'bad'}">${q.res}</div>` : ''}
      <button class="deal" id="qBtn">${q.res ? (q.step === 1 ? tr('Question suivante') : tr('Continuer')) : tr('Valider')}</button></div>`;
    } else p.innerHTML = '';
  }
  function quizGo() {
    const q = R.quiz;
    if (!q.res) {
      const v = readInt($('qIn').value);
      if (isNaN(v)) { q.err = tr('Entre un nombre d’abord.'); renderPanel(); return; }
      q.err = ''; q.val = v; st.cQ++;
      if (q.step === 1) { q.ok = v === R.rc; q.res = q.ok ? tr('Exact : {n}.', { n: sgn(R.rc) }) : tr('Le compte courant est {n}.', { n: sgn(R.rc) }); }
      else {
        const tc = trueCount(), okv = [Math.trunc(tc), Math.round(tc), Math.floor(tc)];
        q.ok = okv.includes(v); const u = betUnits(Math.floor(tc));
        q.res = tr(u > 1 ? '{rc} ÷ {d} paquets ≈ {tc}. Mise conseillée : {u} unités.' : '{rc} ÷ {d} paquets ≈ {tc}. Mise conseillée : {u} unité.', { rc: sgn(R.rc), d: num(estDecks()), tc: sgn(Math.round(tc * 10) / 10), u });
      }
      if (q.ok) st.cOk++; record(q.ok, 'count'); stats(); renderPanel();
    } else if (q.step === 1) { R.quiz = { step: 2, val: 0, res: '', ok: null }; renderPanel(); }
    else { R.phase = 'bet'; render(); }
  }
  const refill = () => { st.bank = 1000; save(); stats(); render(); };
  const act = a => { if (pending) { const p = pending; pending = null; p.res(a); } };

  $('rCor').addEventListener('click', e => { if (e.target.closest('#next')) act('next'); });
  $('rActs').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) act(b.dataset.a); });
  $('rPanel').addEventListener('click', e => {
    const c = e.target.closest('[data-chip]');
    if (c) { const v = +c.dataset.chip; R.bet = v ? Math.min(minBet() * 50, R.bet + v) : minBet(); sfx('chip'); renderPanel(); return; }
    if (e.target.closest('#dealBtn')) playRound();
    if (e.target.closest('#refill')) refill();
    const q = e.target.closest('[data-q]');
    if (q && !R.quiz.res) { const i = $('qIn'); const v = readInt(i.value) || 0; i.value = v + (+q.dataset.q); R.quiz.val = +i.value; }
    if (e.target.closest('#qBtn')) quizGo();
  });
  const drawDecks = chips($('oDecks'), [[6, tr('6 paquets')], [8, tr('8 paquets')]], () => st.decks, v => { st.decks = v; save(); drawSide(); R.needShuffle = true; R.msg = tr('Le sabot sera refait à la prochaine main.'); render(); });
  chips($('oBots'), [[0, tr('Aucun')], [1, '1'], [2, '2'], [3, '3']], () => st.bots, v => { st.bots = v; save(); });
  chips($('oSpeed'), SPEEDS.map((s, i) => [i, s[0]]), () => st.speed, v => { st.speed = v; save(); });
  chips($('oQuiz'), [[0, tr('Jamais')], [1, tr('Chaque main')], [3, tr('Toutes les 3')], [5, tr('Toutes les 5')]], () => st.quiz, v => { st.quiz = v; save(); });
  const lvl = levelOf().n;
  const drawTbl = () => {
    $('oTbl').innerHTML = TABLES.map(([id, n, need]) => `<button class="chip" data-tbl="${id}" aria-pressed="${(st.tbl || 'deb') === id}" ${lvl < need ? 'disabled' : ''}>${lvl < need ? ic('lock', 'sm') + ' ' : ''}${n}${lvl < need ? ' · ' + tr('niv. {n}', { n: need }) : ''}</button>`).join('');
    const t = TABLES.find(x => x[0] === (st.tbl || 'deb')); $('tblInfo').textContent = t[4];
  };
  const drawSide = () => {
    $('oSide').innerHTML = [['none', tr('Aucune')], ['pp', PP.name], ['t3', T3.name], ['both', tr('Les deux')]].map(([v, n]) => `<button class="chip" data-side="${v}" aria-pressed="${(st.side || 'none') === v}">${n}</button>`).join('');
    const e = edges(st.decks), f = x => x.toLocaleString(loc(), { maximumFractionDigits: 1 });
    $('sideInfo').innerHTML = tr('Avantage du casino calculé exactement pour {d} paquets : <b>Perfect Pairs {pp} %</b> (25/12/6), <b>21+3 {t3} %</b> (100/40/30/10/5), contre environ {b} % pour la main de base bien jouée. Les mises annexes sont amusantes, mais ce sont de mauvais paris.', { d: st.decks, pp: f(e.pp), t3: f(e.t3), b: f(0.5) });
  };
  drawTbl(); drawSide();
  $('oTbl').addEventListener('click', e => {
    const b = e.target.closest('[data-tbl]'); if (!b || b.disabled) return;
    const t = TABLES.find(x => x[0] === b.dataset.tbl); st.tbl = t[0];
    const changed = st.decks !== t[3].decks; Object.assign(st, { decks: t[3].decks, h17: t[3].h17, surr: t[3].surr }); R.bet = Math.max(t[3].min, Math.min(R.bet, t[3].min * 50));
    if (changed) { R.needShuffle = true; R.msg = tr('Nouvelle table : le sabot sera refait à la prochaine main.'); }
    save(); drawTbl(); drawSide(); drawDecks(); root.querySelectorAll('[data-r]').forEach(i => { i.checked = !!st[i.dataset.r]; }); render(); sfx('chip');
  });
  $('oSide').addEventListener('click', e => { const b = e.target.closest('[data-side]'); if (!b) return; st.side = b.dataset.side; save(); drawSide(); });
  $('useDev').addEventListener('change', e => { st.useDev = e.target.checked; save(); });
  $('help').addEventListener('change', e => { st.help = e.target.checked; save(); render(); });
  wireBank($('bankReset'), () => st.bank, refill);
  rulesBox($('rules'), () => { stats(); render(); });
  const offKey = onKey(e => {
    if (R.phase === 'quiz' && e.key === 'Enter') { e.preventDefault(); quizGo(); return; }
    if (e.target.tagName === 'INPUT') return;
    if (R.phase === 'bet' && st.bank >= minBet() && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); playRound(); return; }
    if (R.cor && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act('next'); return; }
    const a = KEYS[e.key.toLowerCase()];
    if (a && pending) { const b = root.querySelector(`#rActs button[data-a="${a}"]`); if (b && !b.disabled) act(a); }
  });

  st.view = 'real'; save();
  if (R.busy) { R.busy = false; R.cor = ''; R.phase = 'bet'; R.hands = []; R.bots = []; R.dealer = { cards: [] }; }
  stats(); render();
  return () => { alive = false; offKey(); if (pending) { const p = pending; pending = null; p.rej(ABORT); } };
}
