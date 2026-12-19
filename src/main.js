import { st, initState, save } from './state.js';
import { mountHome } from './ui/home.js';
import { mountGate } from './ui/gate.js';
import * as drill from './bj/drill.js';
import * as real from './bj/real.js';
import * as deck from './bj/deck.js';
import * as tc from './bj/tc.js';
import * as chart from './bj/chart.js';
import * as vpDrill from './vp/drill.js';
import * as vpPlay from './vp/play.js';
import * as vpMach from './vp/mach.js';
import * as vpStrat from './vp/strat.js';
import * as goDaily from './go/daily.js';
import * as goLearn from './go/learn.js';
import * as goExam from './go/exam.js';
import * as goMe from './go/me.js';
import * as proDev from './pro/dev.js';
import * as proBank from './pro/bank.js';
import * as proStats from './pro/stats.js';
import * as s21Drill from './s21/drill.js';
import * as s21Chart from './s21/chart.js';
import * as pkOdds from './pk/odds.js';
import * as pkDuel from './pk/duel.js';
import * as pkPre from './pk/pre.js';
import * as tbUth from './tb/uth.js';
import * as tbTcp from './tb/tcp.js';
import * as tbBets from './tb/bets.js';
import { checkBadges } from './progress.js';
import { ic } from './ui/icons.js';

// [clé, onglet, sous-titre, module, icône]
export const GAMES = {
  bj: {
    name: 'Blackjack',
    foot: 'le blackjack reste un jeu de hasard et la stratégie réduit l’avantage du casino sans garantir de gain. N’utilise jamais d’appareil à une vraie table.',
    sections: [
      ['drill', 'Exercice', 'Clique sur la bonne décision. Chaque erreur te montre la règle à retenir.', drill, 'spade'],
      ['real', 'Partie', 'Une vraie table : le sabot n’est brassé qu’à la carte de coupe. Joue selon la charte et compte.', real, 'diamond'],
      ['deck', 'Paquet', 'Les cartes défilent : garde le compte Hi-Lo de tête jusqu’à la fin du paquet.', deck, 'timer'],
      ['tc', 'Compte réel', 'Estime les paquets restants, puis convertis le compte courant en compte réel.', tc, 'divide'],
      ['chart', 'Charte', 'Ligne = ta main, colonne = la carte visible du croupier.', chart, 'grid'],
    ],
  },
  vp: {
    name: 'Video Poker',
    foot: 'même une machine à plus de 100 % connaît de longues séries de pertes : l’avantage ne se voit que sur des centaines de milliers de mains.',
    sections: [
      ['drill', 'Exercice', 'Choisis les cartes à garder. Ta tenue est comparée au calcul exact des 32 possibilités.', vpDrill, 'cards'],
      ['play', 'Partie', 'Joue avec des crédits fictifs. Chaque erreur de tenue est chiffrée.', vpPlay, 'diamond'],
      ['mach', 'Machines', 'Compare deux tables de paiement et choisis celle qui rend le plus.', vpMach, 'scale'],
      ['strat', 'Stratégie', 'La liste des priorités : garde la première ligne qui correspond à ta main.', vpStrat, 'list'],
    ],
  },
  s21: {
    name: 'Spanish 21',
    foot: 'le Spanish 21 se joue sans les 10 : la stratégie change, et elle dépend du nombre de cartes que tu as en main.',
    sections: [
      ['drill', 'Exercice', 'Choisis la bonne décision. Attention : avec 3 cartes ou plus, la réponse peut changer.', s21Drill, 'spade'],
      ['chart', 'Charte', 'La stratégie de base calculée pour ces règles. Ligne = ta main, colonne = la carte du croupier.', s21Chart, 'grid'],
    ],
  },
  pk: {
    name: 'Texas Hold’em',
    foot: 'le poker se joue entre joueurs ; ces exercices t’apprennent les cotes, ils ne garantissent aucun gain.',
    sections: [
      ['odds', 'Cotes', 'Compte tes outs, déduis tes chances, puis décide de payer ou non.', pkOdds, 'percent'],
      ['pre', 'Préflop', 'Relancer ou se coucher selon ta place à la table.', pkPre, 'seat'],
      ['duel', 'Duels', 'Deux mains jusqu’à la river : estime tes chances de gagner.', pkDuel, 'versus'],
    ],
  },
  tb: {
    name: 'Jeux de table',
    foot: 'ces jeux gardent toujours un avantage pour le casino ; la bonne stratégie le réduit au minimum.',
    sections: [
      ['uth', 'Ultimate', 'Contre le croupier : relance au bon moment.', tbUth, 'club', 'Ultimate Texas Hold’em'],
      ['tcp', 'Three Card', 'Jouer ou se coucher : une seule règle à retenir.', tbTcp, 'heart', 'Three Card Poker'],
      ['bets', 'Mises', 'Roulette, craps, baccarat : quelle mise coûte le moins ?', tbBets, 'wheel', 'Le prix des mises'],
    ],
  },
  go: {
    name: 'Progrès',
    foot: 'l’XP se gagne en jouant juste, jamais en misant plus.',
    sections: [
      ['daily', 'Défi', 'Les mêmes 20 mains pour tout le monde aujourd’hui. Une seule tentative compte.', goDaily, 'calendar'],
      ['learn', 'Apprendre', 'Les bases du blackjack en 4 mains guidées.', goLearn, 'cap'],
      ['exam', 'Examen', '30 questions chronométrées pour savoir si tu es prêt.', goExam, 'target'],
      ['me', 'Profil', 'Ton niveau, tes badges et ta régularité.', goMe, 'medal'],
    ],
  },
  pro: {
    name: 'Pro',
    foot: 'le comptage réduit l’avantage du casino, il ne garantit aucun gain à court terme.',
    sections: [
      ['dev', 'Écarts', 'Quand le compte change la bonne décision : Illustrious 18 et Fab 4.', proDev, 'trend'],
      ['bank', 'Bankroll', 'Combien rapporte le comptage, et quel risque de tout perdre.', proBank, 'dice'],
      ['stats', 'Stats', 'Tes erreurs les plus fréquentes et ta progression.', proStats, 'bars'],
    ],
  },
};

const app = document.getElementById('app');
let unmount = null;

export function setStats(list) {
  const el = document.getElementById('stats');
  if (el) el.innerHTML = list.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
}

function shell(gk, cur) {
  const G = GAMES[gk], [, title, sub, , , full] = G.sections.find(x => x[0] === cur);
  app.innerHTML = `<div class="shell">
    <nav class="rail" aria-label="Sections : ${G.name}">
      <a class="brand" href="#accueil" aria-label="Accueil">BTC</a>
      ${G.sections.map(([k, n, , , i]) => `<a href="#${gk}-${k}" class="tab" ${k === cur ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>`).join('')}
    </nav>
    <div class="page">
      <header class="hdr"><div class="wrap">
        <div class="top">
          <div><a class="back" href="#accueil">← Jeux</a><h1>${full || G.name + ' · ' + title}</h1><p class="sub">${sub}</p></div>
          <div class="stats" id="stats"></div>
        </div>
      </div></header>
      <main class="wrap" id="view"></main>
      <footer class="wrap foot">Argent fictif seulement. Pour s’entraîner : ${G.foot}</footer>
    </div>
  </div>`;
}

function route() {
  if (unmount) { unmount(); unmount = null; }
  window.scrollTo(0, 0);
  if (!st.ageOk) { unmount = mountGate(app, () => { st.ageOk = true; save(); route(); }); return; }
  const m = location.hash.match(/^#(\w+)-(\w+)$/);
  const sec = m && GAMES[m[1]] && GAMES[m[1]].sections.find(x => x[0] === m[2]);
  if (!sec) { unmount = mountHome(app); return; }
  st.lastSec = st.lastSec || {}; st.lastSec[m[1]] = m[2]; save();
  shell(m[1], sec[0]);
  unmount = sec[3].mount(document.getElementById('view'), setStats) || null;
}

await initState();
checkBadges();
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const hadSW = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
