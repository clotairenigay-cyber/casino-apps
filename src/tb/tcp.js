// Poker à 3 cartes : jouer ou se coucher, comparé à la règle Dame-6-4.
import { shuffled, eval3, nameOf } from '../pk/cards.js';
import { cardsH, choiceH, mark } from '../pk/ui.js';
import { tcpPlay, tcpSettle } from './rules.js';
import { st, save } from '../state.js';
import { set20 } from '../ui/set20.js';
import { money, onKey, bankBtn, wireBank, verdict } from '../ui/util.js';
import { record, sfx } from '../progress.js';
import { t } from '../i18n.js';

const ANTE = 10;
export function mount(root, setStats) {
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="zone">${t('Croupier')}</div><div class="cards" id="dealer"></div>
      <div class="gap"></div>
      <div class="zone">${t('Toi')}</div><div class="cards" id="me"></div>
      <div class="label" id="lab"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n2" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts">
      <div class="box"><h2>${t('La stratégie optimale')}</h2>
        <p>${t('<b>Joue avec Dame-6-4 ou mieux</b> (toute paire, couleur, quinte… comptent comme mieux). Couche-toi avec moins.')}</p>
        <p>${t('Exemples : Dame-6-5 → joue. Dame-6-3 → couche-toi. Roi-3-2 → joue.')}</p>
        <p class="small">${t('Bien joué, le casino garde environ 3,4 % de l’ante. Ordre des mains : quinte flush, brelan, quinte, couleur, paire, hauteur.')}</p></div>
      <div class="box"><h2>${t('Les paiements')}</h2>
        <p>${t('Le croupier se qualifie avec Dame ou mieux. S’il ne se qualifie pas : ante payée 1 pour 1, mise Jouer rendue. Sinon, la meilleure main gagne l’ante et la mise Jouer.')}</p>
        <table class="pay"><caption>${t('Bonus d’ante (toujours payé si tu joues)')}</caption><tr><th>${t('Quinte flush')}</th><td>${t('{a} pour {b}', { a: 5, b: 1 })}</td></tr><tr><th>${t('Brelan')}</th><td>${t('{a} pour {b}', { a: 4, b: 1 })}</td></tr><tr><th>${t('Quinte')}</th><td>${t('{a} pour {b}', { a: 1, b: 1 })}</td></tr></table>
        <p class="small">${t('La mise annexe « Pair Plus » (1, 3, 6, 30, 40 pour 1) coûte 7,3 % : à éviter.')}</p></div>
      <p class="small">${t('Banque fictive')} : ${bankBtn()}</p>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let h, dl, done;
  st.tcpBank = st.tcpBank ?? 1000;
  const stats = () => setStats([[st.tcpN ? Math.round((st.tcpOk || 0) / st.tcpN * 100) + '\u00a0%' : '–', t('décisions justes')], [st.tcpStreak || 0, t('série')], [money(st.tcpBank), t('banque')]]);
  function deal() {
    const d = shuffled(); h = d.slice(0, 3); dl = d.slice(3, 6); done = false;
    $('dealer').innerHTML = cardsH([null, null, null], true);
    $('me').innerHTML = cardsH(h, true);
    $('lab').textContent = nameOf(eval3(h), true);
    $('acts').innerHTML = choiceH([['1', t('Jouer'), 'var(--S)', t('mise = ante')], ['0', t('Se coucher'), 'var(--R)', t('tu perds l’ante')]]);
    $('acts').classList.remove('hide'); $('fb').className = 'fb'; $('fb').innerHTML = '';
  }
  function answer(v) {
    if (done) return; done = true;
    const play = v === '1', good = tcpPlay(h), ok = play === good;
    st.tcpN = (st.tcpN || 0) + 1; if (ok) { st.tcpOk = (st.tcpOk || 0) + 1; st.tcpStreak = (st.tcpStreak || 0) + 1; } else st.tcpStreak = 0;
    S.add(ok, 'tcp'); record(ok, 'dec', 'tcp');
    mark($('acts'), good ? '1' : '0');
    const net = tcpSettle(h, dl, play) * ANTE; st.tcpBank += net; save();
    $('dealer').innerHTML = cardsH(dl, true);
    const p = eval3(h), q = eval3(dl);
    const res = t(!play ? 'Couché' : q < 10 * 16 ** 4 ? 'Croupier pas qualifié' : p > q ? 'Gagné' : p < q ? 'Perdu' : 'Égalité');
    sfx(net > 0 ? 'chip' : 'card');
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `${verdict(ok, t(good ? 'Jouer' : 'Se coucher'), t(play ? 'Jouer' : 'Se coucher'))}
      <p>${t(good ? 'Ta main vaut Dame-6-4 ou mieux : on joue.' : 'Ta main est sous Dame-6-4 : on se couche.')}${ok ? '' : ' ' + t('Le résultat de cette main ne change rien : sur la durée, c’est la règle qui perd le moins.')}</p>
      <p class="small">${t('Toi : {a} · Croupier : {b}', { a: nameOf(p, true), b: nameOf(q, true) })} · ${res} ${net > 0 ? '+' : ''}${money(net)}</p>
      <button class="next" id="next">${S.label(t('Main suivante'))}</button>`;
    $('next').onclick = S.next; $('acts').classList.add('hide');
    stats();
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x) answer(x.dataset.c); });
  const off = onKey(e => {
    if (done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!S.ended()) S.next(); }
    else if (!done && e.key === '1') answer('1'); else if (!done && e.key === '2') answer('0');
  });
  wireBank($('bankReset'), () => st.tcpBank, () => { st.tcpBank = 1000; save(); stats(); });
  const S = set20('tcp', root.firstElementChild, deal);
  stats(); S.open();
  return off;
}
