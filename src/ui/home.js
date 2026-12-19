import { st, save } from '../state.js';
import { levelOf, bonusReady, claimBonus, BONUS, today, isPro, PRO_FREE } from '../progress.js';
import { num } from './util.js';
import { ic, logo } from './icons.js';

const pctOf = (ok, n) => n ? Math.round(ok / n * 100) + ' %' : '–';
const GAMES = [
  { id: 'bj', logo: 'blackjack', name: 'Blackjack', line: 'Stratégie de base, comptage Hi-Lo, partie sur sabot réel.',
    first: 'drill', info: () => `Précision : ${pctOf(st.ok, st.n)} · Banque : ${num(Math.round(st.bank))} $` },
  { id: 'vp', logo: 'videopoker', name: 'Video Poker', line: 'Jacks or Better, Bonus Poker, Double Bonus et Deuces Wild : tenue parfaite calculée exactement.',
    first: 'drill', info: () => `Tenues parfaites : ${pctOf(st.vpOk || 0, st.vpN || 0)} · Crédits : ${num(st.vpBank ?? 1000)}` },
  { id: 's21', logo: 'spanish21', name: 'Spanish 21', line: 'Le blackjack sans les 10 : le 21 gagne toujours, bonus pour 5 cartes et plus.',
    first: 'drill', info: () => `Précision : ${pctOf(st.s21Ok || 0, st.s21N || 0)}` },
  { id: 'pk', logo: 'holdem', name: 'Texas Hold’em', line: 'Outs et cotes du pot, mains à ouvrir selon ta place, duels de mains.',
    first: 'odds', info: () => `Cotes : ${pctOf(st.oddOk || 0, st.oddN || 0)} · Préflop : ${pctOf(st.preOk || 0, st.preN || 0)}` },
  { id: 'tb', sec: 'uth', logo: 'uth', name: 'Ultimate Texas Hold’em', line: 'Contre le croupier : relance 4×, 2× ou 1× au bon moment.',
    info: () => `Décisions justes : ${pctOf(st.uthOk || 0, st.uthN || 0)} · Banque : ${num(Math.round(st.uthBank ?? 1000))} $` },
  { id: 'tb', sec: 'tcp', logo: 'threecard', name: 'Three Card Poker', line: 'Jouer ou se coucher : la règle Dame-6-4 et les paiements.',
    info: () => `Décisions justes : ${pctOf(st.tcpOk || 0, st.tcpN || 0)} · Banque : ${num(Math.round(st.tcpBank ?? 1000))} $` },
  { id: 'tb', sec: 'bets', logo: 'bets', name: 'Roulette, Craps, Baccarat', line: 'Le vrai prix de chaque mise : apprends lesquelles coûtent le moins.',
    info: () => `Réponses justes : ${pctOf(st.betOk || 0, st.betN || 0)}` },
];
const PRO = [
  ['pro-dev', 'trend', 'Écarts de comptage', 'Illustrious 18 et Fab 4'],
  ['pro-bank', 'dice', 'Bankroll', 'Gain espéré et risque de ruine'],
  ['pro-stats', 'bars', 'Statistiques', 'Tes erreurs les plus fréquentes'],
];

export function mountHome(root) {
  const last = st.lastSec || {}, L = levelOf(), d = today(), daily = (st.dailyLog || {})[d];
  const draw = msg => {
    root.innerHTML = `<div class="home wrap">
    <header class="hhead"><img src="icon.svg" alt="" width="52" height="52"><div><h1>Beat the Casino</h1><p class="sub">Entraîne-toi à jouer parfaitement.</p></div></header>
    <a class="pcard" href="#go-me" aria-label="Mon profil">
      <span class="lvn">${L.n}</span>
      <span class="pmid"><b>${L.name}</b><span class="prog"><i style="width:${Math.round(L.frac * 100)}%"></i></span><small>${num(st.xp || 0)} XP · ${Object.keys(st.badges || {}).length} badge${Object.keys(st.badges || {}).length > 1 ? 's' : ''}</small></span>
      <span class="fire"><b>${st.dayStreak || 0}</b>${ic('flame', 'fl')}<small>jour${(st.dayStreak || 0) > 1 ? 's' : ''}</small></span>
    </a>
    ${!st.learnDone ? `<a class="cta learn" href="#go-learn"><span>${ic('cap')}</span><span><b>Nouveau ? Les bases en 2 minutes</b><small>4 mains guidées, tu apprends en jouant.</small></span></a>` : ''}
    <div class="dayrow">
      <a class="cta${daily ? ' done' : ''}" href="#go-daily"><span>${ic('calendar')}</span><span><b>${daily ? 'Défi du jour : ' + daily.score + '/20' : 'Défi du jour'}</b><small>${daily ? 'Reviens demain pour garder ta série.' : '20 mains, les mêmes pour tout le monde.'}</small></span></a>
      <button class="cta bonus${bonusReady() ? '' : ' done'}" id="bonus" ${bonusReady() ? '' : 'disabled'}><span>${ic('gift')}</span><span><b>${bonusReady() ? 'Bonus du jour' : 'Bonus récupéré'}</b><small>${bonusReady() ? '+' + BONUS + ' $ et ' + BONUS + ' crédits fictifs' : 'Nouveau bonus demain.'}</small></span></button>
    </div>
    ${msg ? `<p class="hint center">${msg}</p>` : ''}
    <h2 class="sect">Jeux</h2>
    <div class="games">
      ${GAMES.map(g => `<a class="game" href="#${g.id}-${g.sec || last[g.id] || g.first}">${logo(g.logo)}<span><b>${g.name}</b><small>${g.line}</small><em>${g.info()}</em></span></a>`).join('')}
    </div>
    <h2 class="sect">Progresser</h2>
    <div class="tiles">
      <a class="tile" href="#go-learn">${ic('cap')}Apprendre</a><a class="tile" href="#go-exam">${ic('target')}Examen</a>
      <a class="tile" href="#go-me">${ic('medal')}Badges</a><a class="tile" href="#go-daily">${ic('calendar')}Défi</a>
    </div>
    <h2 class="sect">Pro <i class="pro">PRO</i></h2>
    <div class="tiles pro3">${PRO.map(([h, i, n, s]) => `<a class="tile" href="#${h}">${ic(i)}${n}<small>${s}</small></a>`).join('')}</div>
    ${PRO_FREE ? '<p class="small center">Les outils Pro sont gratuits pendant le lancement.</p>' : isPro() ? '' : ''}
    <p class="small center">Argent fictif seulement. Cartes vraiment mélangées, jamais truquées. Le jeu doit rester un divertissement.</p>
  </div>`;
    const b = root.querySelector('#bonus');
    if (b) b.onclick = () => { if (claimBonus()) draw(`+${BONUS} $ ajoutés à ta banque fictive et +${BONUS} crédits au vidéo poker.`); };
  };
  draw('');
  save();
}
