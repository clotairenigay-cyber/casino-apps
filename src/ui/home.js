import { st, save } from '../state.js';
import { levelOf, bonusReady, claimBonus, BONUS, today, isPro, PRO_FREE } from '../progress.js';
import { num } from './util.js';

const pctOf = (ok, n) => n ? Math.round(ok / n * 100) + ' %' : '–';
const GAMES = [
  { id: 'bj', name: 'Blackjack', line: 'Stratégie de base, comptage Hi-Lo, partie sur sabot réel.', icon: '♠',
    first: 'drill', info: () => `Précision : ${pctOf(st.ok, st.n)} · Banque : ${num(Math.round(st.bank))} $` },
  { id: 'vp', name: 'Vidéo poker', line: 'Jacks or Better, Bonus Poker, Double Bonus et Deuces Wild : tenue parfaite calculée exactement.', icon: '♦',
    first: 'drill', info: () => `Tenues parfaites : ${pctOf(st.vpOk || 0, st.vpN || 0)} · Crédits : ${num(st.vpBank ?? 1000)}` },
  { id: 'pk', name: 'Texas Hold’em', line: 'Outs et cotes du pot, mains à ouvrir selon ta place, duels de mains.', icon: '♣',
    first: 'odds', info: () => `Cotes : ${pctOf(st.oddOk || 0, st.oddN || 0)} · Préflop : ${pctOf(st.preOk || 0, st.preN || 0)}` },
  { id: 'tb', name: 'Jeux de table', line: 'Hold’em contre le croupier, poker à 3 cartes, et le vrai prix des mises de roulette et de craps.', icon: '♥',
    first: 'uth', info: () => `Décisions justes : ${pctOf((st.uthOk || 0) + (st.tcpOk || 0), (st.uthN || 0) + (st.tcpN || 0))}` },
];
const PRO = [
  ['pro-dev', '📈', 'Écarts de comptage', 'Illustrious 18 et Fab 4'],
  ['pro-bank', '🎲', 'Bankroll', 'Gain espéré et risque de ruine'],
  ['pro-stats', '📊', 'Statistiques', 'Tes erreurs les plus fréquentes'],
];

export function mountHome(root) {
  const last = st.lastSec || {}, L = levelOf(), d = today(), daily = (st.dailyLog || {})[d];
  const draw = msg => {
    root.innerHTML = `<div class="home wrap">
    <header class="hhead"><img src="icon.svg" alt="" width="52" height="52"><div><h1>Beat the Casino</h1><p class="sub">Entraîne-toi à jouer parfaitement.</p></div></header>
    <a class="pcard" href="#go-me" aria-label="Mon profil">
      <span class="lvn">${L.n}</span>
      <span class="pmid"><b>${L.name}</b><span class="prog"><i style="width:${Math.round(L.frac * 100)}%"></i></span><small>${num(st.xp || 0)} XP · ${Object.keys(st.badges || {}).length} badge${Object.keys(st.badges || {}).length > 1 ? 's' : ''}</small></span>
      <span class="fire"><b>${st.dayStreak || 0}</b>🔥<small>jour${(st.dayStreak || 0) > 1 ? 's' : ''}</small></span>
    </a>
    ${!st.learnDone ? `<a class="cta learn" href="#go-learn"><span>🎓</span><span><b>Nouveau ? Les bases en 2 minutes</b><small>4 mains guidées, tu apprends en jouant.</small></span></a>` : ''}
    <div class="dayrow">
      <a class="cta${daily ? ' done' : ''}" href="#go-daily"><span>📅</span><span><b>${daily ? 'Défi du jour : ' + daily.score + '/20' : 'Défi du jour'}</b><small>${daily ? 'Reviens demain pour garder ta série.' : '20 mains, les mêmes pour tout le monde.'}</small></span></a>
      <button class="cta bonus${bonusReady() ? '' : ' done'}" id="bonus" ${bonusReady() ? '' : 'disabled'}><span>🎁</span><span><b>${bonusReady() ? 'Bonus du jour' : 'Bonus récupéré'}</b><small>${bonusReady() ? '+' + BONUS + ' $ et ' + BONUS + ' crédits fictifs' : 'Nouveau bonus demain.'}</small></span></button>
    </div>
    ${msg ? `<p class="hint center">${msg}</p>` : ''}
    <h2 class="sect">Jeux</h2>
    <div class="games">
      ${GAMES.map(g => `<a class="game" href="#${g.id}-${last[g.id] || g.first}"><span class="gi" aria-hidden="true">${g.icon}</span><span><b>${g.name}</b><small>${g.line}</small><em>${g.info()}</em></span></a>`).join('')}
    </div>
    <h2 class="sect">Progresser</h2>
    <div class="tiles">
      <a class="tile" href="#go-learn"><span>🎓</span>Apprendre</a><a class="tile" href="#go-exam"><span>🎯</span>Examen</a>
      <a class="tile" href="#go-me"><span>🏅</span>Badges</a><a class="tile" href="#go-daily"><span>📅</span>Défi</a>
    </div>
    <h2 class="sect">Pro <i class="pro">PRO</i></h2>
    <div class="tiles pro3">${PRO.map(([h, ic, n, s]) => `<a class="tile" href="#${h}"><span>${ic}</span>${n}<small>${s}</small></a>`).join('')}</div>
    ${PRO_FREE ? '<p class="small center">Les outils Pro sont gratuits pendant le lancement.</p>' : isPro() ? '' : ''}
    <p class="small center">Argent fictif seulement. Cartes vraiment mélangées, jamais truquées. Le jeu doit rester un divertissement.</p>
  </div>`;
    const b = root.querySelector('#bonus');
    if (b) b.onclick = () => { if (claimBonus()) draw(`🎁 +${BONUS} $ ajoutés à ta banque fictive et +${BONUS} crédits au vidéo poker.`); };
  };
  draw('');
  save();
}
