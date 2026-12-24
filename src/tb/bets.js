// « Quelle mise coûte le moins ? » : avantage de la maison des mises courantes.
import { choiceH, mark } from '../pk/ui.js';
import { st, save } from '../state.js';
import { set20 } from '../ui/set20.js';
import { onKey, verdict, low } from '../ui/util.js';
import { record } from '../progress.js';
import { t, loc } from '../i18n.js';

// [jeu, mise, avantage de la maison en %, explication courte]
export const BETS = [
  [t('Roulette européenne (un seul 0)'), t('Rouge, pair ou un numéro plein'), 2.70, t('Le 0 fait perdre toutes les chances simples : 1 case sur 37.')],
  [t('Roulette américaine (0 et 00)'), t('Rouge, pair ou un numéro plein'), 5.26, t('Deux zéros : 2 cases sur 38 pour le casino, le double de la roulette européenne.')],
  [t('Roulette américaine (0 et 00)'), t('Les 5 numéros 0-00-1-2-3'), 7.89, t('La pire mise de la roulette : payée 6 pour 1 alors qu’il faudrait 6,6.')],
  ['Craps', 'Pass line', 1.41, t('La mise de base du craps, l’une des moins chères du casino.')],
  ['Craps', 'Don’t pass', 1.36, t('Contre le lanceur : un peu moins chère que la pass line.')],
  ['Craps', t('Odds derrière la pass line'), 0, t('Payée au juste prix : la seule mise du casino sans avantage pour la maison.')],
  ['Craps', t('Place 6 ou 8'), 1.52, t('Payée 7 pour 6 : presque aussi bonne que la pass line.')],
  ['Craps', t('Place 5 ou 9'), 4.00, t('Payée 7 pour 5.')],
  ['Craps', t('Place 4 ou 10'), 6.67, t('Payée 9 pour 5.')],
  ['Craps', t('Field (2 et 12 payés double)'), 5.56, t('Elle a l’air large, mais les 5, 6, 7 et 8 la font perdre.')],
  ['Craps', t('Any 7 (un 7 au prochain lancer)'), 16.67, t('Payée 4 pour 1 alors que la chance est de 1 sur 6 : une des pires du casino.')],
  ['Craps', t('Any craps (2, 3 ou 12)'), 11.11, t('Mise au centre de la table : très chère.')],
  ['Craps', t('Hard 6 ou 8'), 9.09, t('Payée 9 pour 1.')],
  ['Baccarat', t('Banque'), 1.06, t('La meilleure mise du Baccarat, malgré la commission de 5 %.')],
  ['Baccarat', t('Joueur'), 1.24, t('Pas de commission, mais un peu plus chère que la banque.')],
  ['Baccarat', t('Égalité (payée 8 pour 1)'), 14.36, t('Elle paie beaucoup mais arrive trop rarement.')],
  ['Blackjack', t('Avec la stratégie de base'), 0.5, t('Environ 0,5 % selon les règles : c’est le jeu le moins cher si tu joues juste.')],
  ['Blackjack', t('Assurance'), 7.47, t('Avec 6 paquets, sans compter les cartes : à refuser.')],
  ['Three Card Poker', t('Ante et Jouer (Dame-6-4)'), 3.37, t('Avec la règle Dame-6-4.')],
  ['Three Card Poker', 'Pair Plus (1-3-6-30-40)', 7.28, t('La mise annexe : deux fois plus chère que le jeu principal.')],
  ['Ultimate Texas Hold’em', t('Ante et blinde, stratégie optimale'), 2.19, t('Avec la stratégie optimale.')],
];
/** Nom d'une mise au milieu d'une phrase : seule la première lettre baisse (« Dame-6-4 » et « Pair Plus » restent entiers). */
export const betLow = x => (/^\S+ [A-Z]/.test(x) ? x : low(x));
export const betPc = x => x.toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0%';

export function mount(root, setStats) {
  root.innerHTML = `<div class="pk">
    <section class="table" aria-live="polite">
      <div class="zone">${t('Laquelle coûte le moins cher sur la durée ?')}</div>
      <div class="acts n1 betq" id="acts"></div>
    </section>
    <div class="dock" aria-live="polite"><div class="fb" id="fb"></div></div>
    <section class="opts"><div class="box" style="grid-column:1/-1"><h2>${t('Ce que coûte chaque mise')}</h2>
      <p class="small">${t('Pourcentage gardé par le casino en moyenne. Sur 100 $ misés : 1,41 % = 1,41 $ perdu en moyenne.')}</p>
      <table class="pay">${[...BETS].sort((a, b) => a[2] - b[2]).map(x => `<tr><th>${x[0]} · ${x[1]}</th><td>${betPc(x[2])}</td></tr>`).join('')}</table>
      <p class="small">${t('Les machines à sous ne sont pas dans la liste : elles gardent souvent de 5 à 15 %, et on ne peut rien y apprendre.')}</p></div></section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let pair, done;
  const stats = () => setStats([[st.betN ? Math.round((st.betOk || 0) / st.betN * 100) + '\u00a0%' : '–', t('justes')], [st.betStreak || 0, t('série')], [st.betN || 0, t('questions')]]);
  function deal() {
    let a, b;
    do { a = BETS[Math.floor(Math.random() * BETS.length)]; b = BETS[Math.floor(Math.random() * BETS.length)]; } while (a === b || Math.abs(a[2] - b[2]) < .1);
    pair = [a, b]; done = false;
    $('acts').innerHTML = choiceH(pair.map((x, i) => [i, x[0], 'var(--H)', x[1]]));
    $('fb').className = 'fb'; $('fb').innerHTML = '';
  }
  function answer(i) {
    if (done) return; done = true;
    const good = pair[0][2] < pair[1][2] ? 0 : 1, ok = +i === good;
    st.betN = (st.betN || 0) + 1; if (ok) { st.betOk = (st.betOk || 0) + 1; st.betStreak = (st.betStreak || 0) + 1; } else st.betStreak = 0;
    save(); S.add(ok, 'bets'); record(ok, 'dec', 'bets');
    mark($('acts'), good);
    const g = pair[good], o = pair[1 - good];
    $('fb').className = 'fb show ' + (ok ? 'good' : 'bad');
    $('fb').innerHTML = `${verdict(ok, `${g[0]}, ${betLow(g[1])}`, `${o[0]}, ${betLow(o[1])}`, true)}<p><b>${betPc(g[2])}</b> · ${g[3]}</p><p class="small">${t('L’autre : {a}, {b} → {c}.', { a: o[0], b: betLow(o[1]), c: betPc(o[2]) })} ${o[3]}</p>
      <button class="next" id="next">${S.label(t('Question suivante'))}</button>`;
    $('next').onclick = S.next; stats();
  }
  $('acts').addEventListener('click', e => { const x = e.target.closest('button[data-c]'); if (x) answer(x.dataset.c); });
  const off = onKey(e => {
    if (done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!S.ended()) S.next(); }
    else if (!done && (e.key === '1' || e.key === '2')) answer(+e.key - 1);
  });
  const S = set20('bets', root.firstElementChild, deal);
  stats(); S.open();
  return off;
}
