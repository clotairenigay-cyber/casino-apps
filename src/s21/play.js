// Partie de Spanish 21 : vraie table (6 paquets espagnols), bonus, banque fictive, correction de chaque décision.
import { s21Best, UPV, UPN } from './strat.js';
import { label } from './drill.js';
import * as G from './game.js';
import { ACT } from '../bj/strategy.js';
import { cardH, actBtns, KEYS } from '../bj/render.js';
import { st, save } from '../state.js';
import { sleep, money, onKey, bankBtn, wireBank, low, verdict } from '../ui/util.js';
import { s21Why } from './why.js';
import { record, sfx } from '../progress.js';
import { ic } from '../ui/icons.js';
import { t } from '../i18n.js';

const START = 1000, MIN = 5, MAX = 500;
const CHIPS = [[5, '#c0392b'], [10, '#285fb8'], [25, '#167a43'], [100, '#222']];
const BNAME = () => ({
  c5: t('21 à 5 cartes (3 pour 2)'), c6: t('21 à 6 cartes (2 pour 1)'), c7: t('21 à 7 cartes ou plus (3 pour 1)'),
  m678: t('6-7-8 dépareillé (3 pour 2)'), s678: t('6-7-8 de même couleur (2 pour 1)'), p678: t('6-7-8 en pique (3 pour 1)'),
  m777: t('7-7-7 dépareillé (3 pour 2)'), s777: t('7-7-7 de même couleur (2 pour 1)'), p777: t('7-7-7 en pique (3 pour 1)'),
});
const RES = () => ({
  surr: t('Abandon'), bust: t('Dépasse'), bj: 'Blackjack', win21: t('21 gagne toujours'), win: t('Gagné'),
  push: t('Égalité'), lose: t('Perdu'), dbj: t('Blackjack du croupier'),
});
// La table survit au changement d'onglet (même session).
const R = { shoe: null, phase: 'bet', bet: 10, dealer: { cards: [] }, hands: [], cur: -1, msg: '', fb: '', cor: '', fbOk: true, sum: null, busy: false, shuffle: true };
const ABORT = Symbol('abort');

export function mount(root, setStats) {
  if (st.s21Bank == null) st.s21Bank = START;
  root.innerHTML = `<div class="real s21p">
    <section class="table" aria-live="polite">
      <div class="zone">${t('Croupier')}</div><div class="hands" id="pDealer"></div>
      <div class="gap"></div>
      <div class="zone">${t('Toi')}</div><div class="hands" id="pHands"></div>
      <div class="msg" id="pMsg"></div><div class="cnt" id="pShoe"></div>
    </section>
    <div class="dock"><div class="rfb" id="pFb" aria-live="polite"></div><div class="fb" id="pCor" aria-live="polite"></div><div class="acts" id="pActs"></div><div id="pPanel"></div></div>
    <section class="opts">
      <div class="box"><h2>${t('Règles de la table')}</h2>
        <label class="tog">${t('Le croupier tire sur 17 souple (H17)')}<input type="checkbox" id="pH17" ${st.s21s17 ? '' : 'checked'}></label>
        <label class="tog">${t('Conseil : montrer la bonne action avant de jouer')}<input type="checkbox" id="pHint" ${st.s21Hint ? 'checked' : ''}></label>
        <p class="small">${t('6 paquets espagnols (48 cartes, sans les 10), brassés à la carte de coupe. Le croupier vérifie s’il a un blackjack : contre son blackjack, tu ne perds que ta mise de départ. Ton blackjack paie 3 pour 2 et ton 21 gagne toujours. Abandon tardif sur les 2 premières cartes. Doubler avec n’importe quel nombre de cartes, aussi après séparation (une seule fois par main). Séparer jusqu’à 4 mains, As compris : on peut tirer et doubler sur des As séparés.')}</p>
        <h3>${t('Bonus (seulement si la main n’est pas doublée)')}</h3>
        <ul class="s21bon">
          <li>${t('21 à 5 cartes : 3 pour 2 · 6 cartes : 2 pour 1 · 7 cartes et plus : 3 pour 1')}</li>
          <li>${t('6-7-8 ou 7-7-7 : 3 pour 2 dépareillés, 2 pour 1 de même couleur, 3 pour 1 en pique. Pas après une séparation.')}</li>
          <li>${t('Un seul bonus par main : le plus gros.')}</li>
        </ul></div>
      <div class="box"><h2>${t('Banque fictive')}</h2>
        <p class="small">${t('Argent fictif uniquement. La stratégie réduit les pertes, elle ne garantit pas de gagner.')} ${bankBtn('pReset')}</p></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let alive = true, pending = null;
  const fast = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = fast ? 120 : 380;
  const waitAction = () => new Promise((res, rej) => { pending = { res, rej }; });
  const wait = async ms => { await sleep(ms); if (!alive) throw ABORT; };
  const act = a => { if (pending) { const p = pending; pending = null; p.res(a); } };

  const stats = () => setStats([
    [money(st.s21Bank), t('banque fictive')],
    [st.s21pN ? Math.round((st.s21pOk || 0) / st.s21pN * 100) + '\u00a0%' : '–', t('bonnes décisions')],
    [st.s21pHands || 0, t('mains jouées')],
  ]);
  const committed = () => R.hands.reduce((s, h) => s + h.bet, 0);

  async function draw(h, hidden) {
    const c = G.drawCard(R.shoe); c.hidden = !!hidden; c.anim = true;
    h.cards.push(c); sfx('card'); render(); c.anim = false;
    await wait(SPEED);
  }

  async function playRound() {
    if (R.busy || R.phase !== 'bet') return;
    if (st.s21Bank < MIN) return;
    R.bet = Math.max(MIN, Math.min(R.bet, Math.floor(st.s21Bank), MAX));
    R.busy = true; R.fb = ''; R.cor = ''; R.msg = ''; R.sum = null;
    const my = R.token = (R.token || 0) + 1;
    try {
      if (R.shuffle || !R.shoe) {
        R.phase = 'shuffle'; R.dealer = { cards: [] }; R.hands = []; R.msg = t('Brassage du sabot…');
        R.shoe = G.makeShoe(); R.shuffle = false; render(); await wait(fast ? 200 : 900); R.msg = '';
      }
      R.phase = 'deal'; R.dealer = { cards: [] }; R.hands = [G.newHand(R.bet)]; R.cur = -1;
      await draw(R.hands[0]); await draw(R.dealer); await draw(R.hands[0]); await draw(R.dealer, true);
      const up = R.dealer.cards[0], hole = R.dealer.cards[1];
      const reveal = () => { hole.hidden = false; hole.anim = true; render(); hole.anim = false; };
      const dBJ = G.dealerPeeks(up) && G.dealerBJ(R.dealer);
      if (dBJ) { R.msg = t('Le croupier vérifie… blackjack !'); reveal(); await wait(SPEED); }
      else {
        if (G.dealerPeeks(up)) R.msg = t('Le croupier vérifie : pas de blackjack.');
        R.phase = 'play';
        for (let i = 0; i < R.hands.length; i++) {
          const h = R.hands[i]; R.cur = i;
          if (h.cards.length === 1) await draw(h);
          if (G.isBJ(h)) continue;
          while (G.handValue(h.cards).t < 21) {
            const o = G.options(h, R.hands), extra = st.s21Bank - committed() >= h.bet;
            o.canD = o.canD && extra; o.canP = o.canP && extra;
            const best = G.bestAction(h, R.hands, up, s21Best);
            const blocked = (best === 'D' && !o.canD) || (best === 'P' && !o.canP);
            R.hint = st.s21Hint && !blocked ? best : null;
            render(o);
            $('pHands').scrollIntoView({ block: 'nearest', behavior: fast ? 'auto' : 'smooth' });
            const a = await waitAction();
            if ((a === 'D' && !o.canD) || (a === 'P' && !o.canP) || (a === 'R' && !o.canR)) continue;
            R.msg = ''; R.hint = null;
            const args = G.stratArgs(h, R.hands, up);
            const lab = label(args) + ' · ' + t('contre {u}', { u: UPN[UPV.indexOf(args.up)] });
            if (blocked) { R.fbOk = true; R.fb = t('Pas assez en banque pour suivre la charte : décision non comptée.'); }
            else {
              const ok = a === best;
              st.s21pN = (st.s21pN || 0) + 1; if (ok) st.s21pOk = (st.s21pOk || 0) + 1;
              R.fbOk = ok;
              R.fb = ok ? t('Bonne réponse : {a}', { a: low(ACT[best][0]) }) + ' · ' + lab : '';
              record(ok, 'dec', 's21|' + (args.pair ? 'p' + args.pair : (args.soft ? 's' : 'h') + args.t + '/' + Math.min(args.n, 5)) + '|' + args.up);
              stats();
              if (!ok) {
                R.cor = `${verdict(false, ACT[best][0], ACT[a][0])}<p>${s21Why(args, best, args.up, label(args))}</p><button class="next" id="next">${t('Continuer la main')}</button>`;
                render(); while (await waitAction() !== 'next'); R.cor = ''; R.fb = t('Non, il fallait {a}', { a: low(ACT[best][0]) }); render();
              }
            }
            if (a === 'S') break;
            if (a === 'R') { h.surr = true; break; }
            if (a === 'H') { await draw(h); continue; }
            if (a === 'D') { h.doubled = true; h.bet *= 2; await draw(h); break; }
            if (a === 'P') { G.splitHand(R.hands, i); await draw(h); continue; }
          }
        }
        R.cur = -1; R.phase = 'dealer'; R.hint = null;
        reveal(); await wait(SPEED);
        if (R.hands.some(h => !h.surr && G.handValue(h.cards).t <= 21 && !G.isBJ(h))) {
          while (G.dealerHits(R.dealer.cards, !!st.s21s17)) await draw(R.dealer);
        }
      }
      let net = 0; const bon = [];
      for (const h of R.hands) { Object.assign(h, G.settle(h, R.dealer)); net += h.net; if (h.bonus) bon.push(BNAME()[h.bonus.id]); }
      st.s21Bank += net; st.s21pHands = (st.s21pHands || 0) + 1;
      st.bankMax = Math.max(st.bankMax || 0, st.s21Bank);
      const dv = G.handValue(R.dealer.cards).t;
      R.msg = dBJ ? t('Blackjack du croupier : tu ne perds que ta mise de départ.') : dv > 21 ? t('Le croupier dépasse ({v}).', { v: dv }) : t('Le croupier fait {v}.', { v: dv });
      R.sum = { net, bon };
      if (R.fbOk) R.fb = ''; // on ne garde que l'erreur éventuelle de la dernière décision, pour laisser voir le résultat
      if (net > 0) sfx('ok');
      if (G.cutReached(R.shoe)) { R.shuffle = true; R.msg += ' ' + t('La carte de coupe est sortie : on brasse avant la prochaine main.'); }
      R.phase = 'bet'; save(); stats();
    } catch (e) {
      if (e !== ABORT) throw e;
      if (R.token !== my) return;
      // Onglet quitté en pleine main : la main est annulée (rien n'est débité), le sabot est conservé.
      R.phase = 'bet'; R.hands = []; R.dealer = { cards: [] }; R.cur = -1; R.cor = ''; R.msg = t('Main précédente annulée.'); R.busy = false; return;
    }
    R.busy = false; render();
    $('pHands').scrollIntoView({ block: 'nearest', behavior: fast ? 'auto' : 'smooth' });
  }

  function handH(h, on, dealer) {
    const v = G.handValue(h.cards), hid = h.cards.some(c => c.hidden);
    let tx = '';
    if (h.cards.length) {
      tx = (!dealer && G.isBJ(h)) || (dealer && !hid && G.dealerBJ(h)) ? 'Blackjack' : v.t > 21 ? t('{t} · dépasse', { t: v.t }) : v.soft && v.t < 21 ? t('{t} souple', { t: v.t }) : v.t + '';
      if (h.doubled) tx += ' · ' + t('doublé');
      if (!dealer && R.hands.length > 1 || h.doubled) tx += ' · ' + money(h.bet);
    }
    const res = h.res ? `<small class="${h.net > 0 ? 'w' : h.net < 0 ? 'l' : ''}">${h.bonus ? BNAME()[h.bonus.id] : RES()[h.res]} ${h.net ? (h.net > 0 ? '+' : '') + money(h.net) : ''}</small>` : '';
    return `<div class="hand${on ? ' on' : ''}${h.cards.length > 4 ? ' long' : ''}"><div class="cards">${h.cards.map(c => cardH(c)).join('')}</div><div class="ht">${tx || '&nbsp;'}${res}</div></div>`;
  }
  function render(o) {
    if (!alive) return;
    $('pDealer').innerHTML = R.dealer.cards.length ? handH(R.dealer, false, true) : '<div class="hand"><div class="ht">&nbsp;</div></div>';
    $('pHands').classList.toggle('many', R.hands.length > 2);
    $('pHands').innerHTML = R.hands.length ? R.hands.map((h, i) => handH(h, i === R.cur && R.hands.length > 1)).join('') : `<div class="hand"><div class="ht">${t('Place ta mise et distribue')}</div></div>`;
    const play = R.phase === 'play' && o;
    $('pActs').innerHTML = actBtns(a => !play || (a === 'D' && !o.canD) || (a === 'P' && !o.canP) || (a === 'R' && !o.canR));
    if (play && R.hint) { const b = $('pActs').querySelector(`[data-a="${R.hint}"]`); if (b) b.classList.add('adv'); }
    $('pActs').classList.toggle('hide', !!R.cor || R.phase === 'bet');
    if ($('pCor').innerHTML !== R.cor) { $('pCor').innerHTML = R.cor; $('pCor').className = R.cor ? 'fb show bad' : 'fb'; }
    const tip = play && R.hint ? `<span class="tipc">${t('Conseil : {a}', { a: ACT[R.hint][0] })}</span>` : '';
    $('pFb').className = 'rfb ' + (R.fbOk ? 'good' : 'bad');
    $('pFb').innerHTML = (R.fb ? ic(R.fbOk ? 'check' : 'target', 'sm') + ' ' + R.fb : '') + tip;
    $('pMsg').textContent = R.msg;
    $('pShoe').textContent = R.shoe && R.shoe.cut > R.shoe.pos ? t('Sabot : {n} cartes restantes avant la carte de coupe', { n: R.shoe.cut - R.shoe.pos }) : '';
    renderPanel();
  }
  function renderPanel() {
    const p = $('pPanel');
    if (R.phase !== 'bet') { p.innerHTML = ''; return; }
    const s = R.sum;
    const sum = s ? `<div class="s21res ${s.net > 0 ? 'w' : s.net < 0 ? 'l' : ''}"><b>${s.net > 0 ? t('Tu gagnes {m}.', { m: money(s.net) }) : s.net < 0 ? t('Tu perds {m}.', { m: money(-s.net) }) : t('Égalité.')}</b>${s.bon.length ? `<span>${ic('star', 'sm')} ${t('Bonus : {b}', { b: s.bon.join(' · ') })}</span>` : ''}</div>` : '';
    if (st.s21Bank < MIN) {
      p.innerHTML = `${sum}<div class="betp"><p class="small">${t('Ta banque fictive est vide. Recharge-la pour continuer (argent fictif).')}</p><button class="deal" id="pRefill">${t('Recharger la banque')}</button></div>`;
      return;
    }
    R.bet = Math.max(MIN, Math.min(R.bet, Math.floor(st.s21Bank), MAX));
    p.innerHTML = `${sum}<div class="betp"><div class="brow"><span>${t('Mise')} <b>${money(R.bet)}</b> <button class="chipb min s21min" data-chip="0" aria-label="${t('Mise minimum')}">Min</button></span><span>${t('Banque {m}', { m: money(st.s21Bank) })}</span></div>
      <div class="bline">${CHIPS.map(([v, c]) => `<button class="chipb" data-chip="${v}" style="background:${c}" aria-label="${t('Ajouter {v} $', { v })}" ${R.bet + v > Math.min(st.s21Bank, MAX) ? 'disabled' : ''}>+${v}</button>`).join('')}<button class="deal" id="pDeal">${t('Distribuer')}</button></div></div>`;
  }

  $('pCor').addEventListener('click', e => { if (e.target.closest('#next')) act('next'); });
  $('pActs').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) act(b.dataset.a); });
  $('pPanel').addEventListener('click', e => {
    const c = e.target.closest('[data-chip]');
    if (c && !c.disabled) { const v = +c.dataset.chip; R.bet = v ? Math.min(MAX, Math.floor(st.s21Bank), R.bet + v) : MIN; sfx('chip'); renderPanel(); return; }
    if (e.target.closest('#pDeal')) playRound();
    if (e.target.closest('#pRefill')) { st.s21Bank = START; save(); stats(); renderPanel(); }
  });
  $('pH17').addEventListener('change', e => { st.s21s17 = !e.target.checked; save(); });
  $('pHint').addEventListener('change', e => { st.s21Hint = e.target.checked; save(); });
  wireBank($('pReset'), () => st.s21Bank, () => { if (R.busy) return; st.s21Bank = START; save(); stats(); render(); });
  const offKey = onKey(e => {
    if (e.target.tagName === 'INPUT') return;
    if (R.phase === 'bet' && st.s21Bank >= MIN && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); playRound(); return; }
    if (R.cor && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act('next'); return; }
    const a = KEYS[e.key.toLowerCase()];
    if (a && pending) { const b = root.querySelector(`#pActs button[data-a="${a}"]`); if (b && !b.disabled) act(a); }
  });

  if (R.busy) { R.busy = false; R.cor = ''; R.phase = 'bet'; R.hands = []; R.dealer = { cards: [] }; R.cur = -1; }
  stats(); render();
  return () => { alive = false; offKey(); if (pending) { const p = pending; pending = null; p.rej(ABORT); } };
}
