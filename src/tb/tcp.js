// Poker à 3 cartes : jouer ou se coucher, comparé à la règle Dame-6-4.
import { shuffled, eval3, nameOf } from '../pk/cards.js';
import { cardsH, choiceH, mark } from '../pk/ui.js';
import { tcpPlay, tcpSettle } from './rules.js';
import { st, save } from '../state.js';
import { money, onKey } from '../ui/util.js';
import { record, tipOnce, sfx } from '../progress.js';

const ANTE = 10;
export function mount(root, setStats) {
  tipOnce('tcp', 'Une seule règle à retenir : joue dès que ta main vaut Dame-6-4 ou mieux, couche-toi en dessous.');
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="zone">Croupier</div><div class="cards" id="dealer"></div>
      <div class="gap"></div>
      <div class="zone">Toi</div><div class="cards" id="me"></div>
      <div class="label" id="lab"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="acts n2" id="acts"></div><div class="fb" id="fb"></div></div>
    <section class="opts">
      <div class="box"><h2>La stratégie optimale</h2>
        <p><b>Joue avec Dame-6-4 ou mieux</b> (toute paire, couleur, quinte… comptent comme mieux). Couche-toi avec moins.</p>
        <p>Exemples : Dame-6-5 → joue. Dame-6-3 → couche-toi. Roi-3-2 → joue.</p>
        <p class="small">Bien joué, le casino garde environ 3,4 % de l’ante. Ordre des mains : quinte flush, brelan, quinte, couleur, paire, hauteur.</p></div>
      <div class="box"><h2>Les paiements</h2>
        <p>Le croupier se qualifie avec Dame ou mieux. S’il ne se qualifie pas : ante payée 1 pour 1, mise Jouer rendue. Sinon, la meilleure main gagne l’ante et la mise Jouer.</p>
        <table class="pay"><caption>Bonus d’ante (toujours payé si tu joues)</caption><tr><th>Quinte flush</th><td>5 pour 1</td></tr><tr><th>Brelan</th><td>4 pour 1</td></tr><tr><th>Quinte</th><td>1 pour 1</td></tr></table>
        <p class="small">La mise annexe « Pair Plus » (1, 3, 6, 30, 40 pour 1) coûte 7,3 % : à éviter.</p></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let h, dl, done;
  st.tcpBank = st.tcpBank ?? 1000;
  const stats = () => setStats([[st.tcpN ? Math.round((st.tcpOk || 0) / st.tcpN * 100) + ' %' : '–', 'décisions justes'], [st.tcpStreak || 0, 'série'], [money(st.tcpBank), 'banque']]);
  function deal() {
    const d = shuffled(); h = d.slice(0, 3); dl = d.slice(3, 6); done = false;
    $('dealer').innerHTML = cardsH([null, null, null], true);
    $('me').innerHTML = cardsH(h, true);
    $('lab').textContent = nameOf(eval3(h), true);
    $('acts').innerHTML = choiceH([['1', 'Jouer', 'var(--S)', 'mise = ante'], ['0', 'Se coucher', 'var(--R)', 'tu perds l’ante']]);
    $('acts').classList.remove('hide'); $('fb').className = 'fb'; $('fb').innerHTML = '';
  }
  function answer(v) {
    if (done) return; done = true;
    const play = v === '1', good = tcpPlay(h), ok = play === good;
    st.tcpN = (st.tcpN || 0) + 1; if (ok) { st.tcpOk = (st.tcpOk || 0) + 1; st.tcpStreak = (st.tcpStreak || 0) + 1; } else st.tcpStreak = 0;
    record(ok, 'dec', 'tcp');
    mark($('acts'), good ? '1' : '0');
    const net = tcpSettle(h, dl, play) * ANTE; st.tcpBank += net; save();
    $('dealer').innerHTML = cardsH(dl, true);
    const p = eval3(h), q = eval3(dl);
    const res = !play ? 'Couché' : q < 10 * 16 ** 4 ? 'Croupier pas qualifié' : p > q ? 'Gagné' : p < q ? 'Perdu' : 'Égalité';
    sfx(net > 0 ? 'chip' : 'card');
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `<h3>${ok ? 'Bonne décision' : 'Il fallait ' + (good ? 'jouer' : 'se coucher')} · ${res} ${net >= 0 ? '+' : ''}${money(net)}</h3>
      <p>Toi : ${nameOf(p, true)} · Croupier : ${nameOf(q, true)}</p>
      <p>${good ? 'Ta main vaut Dame-6-4 ou mieux : on joue.' : 'Ta main est sous Dame-6-4 : on se couche.'}${ok ? '' : ' Le résultat de cette main ne change rien : sur la durée, c’est la règle qui perd le moins.'}</p>
      <button class="next" id="next">Main suivante</button>`;
    $('next').onclick = deal; $('acts').classList.add('hide');
    stats();
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x) answer(x.dataset.c); });
  const off = onKey(e => {
    if (done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); deal(); }
    else if (!done && e.key === '1') answer('1'); else if (!done && e.key === '2') answer('0');
  });
  stats(); deal();
  return off;
}
