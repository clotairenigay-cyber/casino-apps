import { st, save } from '../state.js';
import { levelOf, bonusReady, claimBonus, BONUS, today, isPro, PRO_FREE } from '../progress.js';
import { num } from './util.js';
import { ic, logo } from './icons.js';
import { t } from '../i18n.js';

const pctOf = (ok, n) => n ? Math.round(ok / n * 100) + ' %' : '–';
const GAMES = [
  { id: 'bj', logo: 'blackjack', name: 'Blackjack', line: t('Stratégie de base, comptage Hi-Lo, partie sur sabot réel.'),
    first: 'drill', info: () => t('Précision : {p} · Banque : {b} $', { p: pctOf(st.ok, st.n), b: num(Math.round(st.bank)) }) },
  { id: 'vp', logo: 'videopoker', name: 'Video Poker', line: t('Jacks or Better, Bonus Poker, Double Bonus et Deuces Wild : tenue parfaite calculée exactement.'),
    first: 'drill', info: () => t('Tenues parfaites : {p} · Crédits : {c}', { p: pctOf(st.vpOk || 0, st.vpN || 0), c: num(st.vpBank ?? 1000) }) },
  { id: 's21', logo: 'spanish21', name: 'Spanish 21', line: t('Le blackjack sans les 10 : le 21 gagne toujours, bonus pour 5 cartes et plus.'),
    first: 'drill', info: () => t('Précision : {p}', { p: pctOf(st.s21Ok || 0, st.s21N || 0) }) },
  { id: 'pk', logo: 'holdem', name: 'Texas Hold’em', line: t('Outs et cotes du pot, mains à ouvrir selon ta place, duels de mains.'),
    first: 'odds', info: () => t('Cotes : {a} · Préflop : {b}', { a: pctOf(st.oddOk || 0, st.oddN || 0), b: pctOf(st.preOk || 0, st.preN || 0) }) },
  { id: 'tb', sec: 'uth', logo: 'uth', name: 'Ultimate Texas Hold’em', line: t('Contre le croupier : relance 4×, 2× ou 1× au bon moment.'),
    info: () => t('Décisions justes : {p} · Banque : {b} $', { p: pctOf(st.uthOk || 0, st.uthN || 0), b: num(Math.round(st.uthBank ?? 1000)) }) },
  { id: 'tb', sec: 'tcp', logo: 'threecard', name: 'Three Card Poker', line: t('Jouer ou se coucher : la règle Dame-6-4 et les paiements.'),
    info: () => t('Décisions justes : {p} · Banque : {b} $', { p: pctOf(st.tcpOk || 0, st.tcpN || 0), b: num(Math.round(st.tcpBank ?? 1000)) }) },
  { id: 'tb', sec: 'bets', logo: 'bets', name: 'Roulette, Craps, Baccarat', line: t('Le vrai prix de chaque mise : apprends lesquelles coûtent le moins.'),
    info: () => t('Réponses justes : {p}', { p: pctOf(st.betOk || 0, st.betN || 0) }) },
];
const PRO = [
  ['pro-dev', 'trend', t('Écarts de comptage'), t('Illustrious 18 et Fab 4')],
  ['pro-bank', 'dice', t('Bankroll'), t('Gain espéré et risque de ruine')],
  ['pro-stats', 'bars', t('Statistiques'), t('Tes erreurs les plus fréquentes')],
];

export function mountHome(root) {
  const last = st.lastSec || {}, L = levelOf(), d = today(), daily = (st.dailyLog || {})[d], nb = Object.keys(st.badges || {}).length;
  const draw = msg => {
    root.innerHTML = `<div class="home wrap">
    <header class="hhead"><img src="icon.svg" alt="" width="52" height="52"><div><h1>Beat the Casino</h1><p class="sub">${t('Entraîne-toi à jouer parfaitement.')}</p></div></header>
    <a class="pcard" href="#go-me" aria-label="${t('Mon profil')}">
      <span class="lvn">${L.n}</span>
      <span class="pmid"><b>${L.name}</b><span class="prog"><i style="width:${Math.round(L.frac * 100)}%"></i></span><small>${num(st.xp || 0)} XP · ${nb > 1 ? t('{n} badges', { n: nb }) : t('{n} badge', { n: nb })}</small></span>
      <span class="fire"><b>${st.dayStreak || 0}</b>${ic('flame', 'fl')}<small>${(st.dayStreak || 0) > 1 ? t('jours') : t('jour')}</small></span>
    </a>
    ${!st.learnDone ? `<a class="cta learn" href="#go-learn"><span>${ic('cap')}</span><span><b>${t('Nouveau ? Les bases en 2 minutes')}</b><small>${t('4 mains guidées, tu apprends en jouant.')}</small></span></a>` : ''}
    <div class="dayrow">
      <a class="cta${daily ? ' done' : ''}" href="#go-daily"><span>${ic('calendar')}</span><span><b>${daily ? t('Défi du jour : {s}/20', { s: daily.score }) : t('Défi du jour')}</b><small>${daily ? t('Reviens demain pour garder ta série.') : t('20 questions sur tous les jeux, les mêmes pour tout le monde.')}</small></span></a>
      <button class="cta bonus${bonusReady() ? '' : ' done'}" id="bonus" ${bonusReady() ? '' : 'disabled'}><span>${ic('gift')}</span><span><b>${bonusReady() ? t('Bonus du jour') : t('Bonus récupéré')}</b><small>${bonusReady() ? t('+{n} $ et {n} crédits fictifs', { n: BONUS }) : t('Nouveau bonus demain.')}</small></span></button>
    </div>
    ${msg ? `<p class="hint center">${msg}</p>` : ''}
    <h2 class="sect">${t('Jeux')}</h2>
    <div class="games">
      ${GAMES.map(g => `<a class="game" href="#${g.id}-${g.sec || last[g.id] || g.first}">${logo(g.logo)}<span><b>${g.name}</b><small>${g.line}</small><em>${g.info()}</em></span></a>`).join('')}
    </div>
    <h2 class="sect">${t('Progresser')}</h2>
    <div class="tiles">
      <a class="tile" href="#go-learn">${ic('cap')}${t('Apprendre')}</a><a class="tile" href="#go-exam">${ic('target')}${t('Examen')}</a>
      <a class="tile" href="#go-me">${ic('medal')}${t('Badges')}</a><a class="tile" href="#go-daily">${ic('calendar')}${t('Défi')}</a>
    </div>
    <h2 class="sect">Pro <i class="pro">PRO</i></h2>
    <div class="tiles pro3">${PRO.map(([h, i, n, s]) => `<a class="tile" href="#${h}">${ic(i)}${n}<small>${s}</small></a>`).join('')}</div>
    ${PRO_FREE ? `<p class="small center">${t('Les outils Pro sont gratuits pendant le lancement.')}</p>` : isPro() ? '' : ''}
    <p class="small center">${t('Argent fictif seulement. Cartes vraiment mélangées, jamais truquées. Le jeu doit rester un divertissement.')}</p>
  </div>`;
    const b = root.querySelector('#bonus');
    if (b) b.onclick = () => { if (claimBonus()) draw(t('+{n} $ ajoutés à ta banque fictive et +{n} crédits au vidéo poker.', { n: BONUS })); };
  };
  draw('');
  save();
}
