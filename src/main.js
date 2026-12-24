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
import * as goReview from './go/review.js';
import * as goCours from './go/cours.js';
import * as goRank from './go/rank.js';
import * as goSet from './go/set.js';
import * as proDev from './pro/dev.js';
import * as proBank from './pro/bank.js';
import * as proStats from './pro/stats.js';
import * as s21Drill from './s21/drill.js';
import * as s21Chart from './s21/chart.js';
import * as s21Play from './s21/play.js';
import { coachFor } from './ui/coach.js';
import { applyLook } from './ui/look.js';
import * as pkOdds from './pk/odds.js';
import * as pkDuel from './pk/duel.js';
import * as pkPre from './pk/pre.js';
import * as tbUth from './tb/uth.js';
import * as tbTcp from './tb/tcp.js';
import * as tbBets from './tb/bets.js';
import { checkBadges } from './progress.js';
import { initNative } from './native.js';
import { ic } from './ui/icons.js';
import { TABS, tabOf, railHTML } from './ui/nav.js';
import { hasGloss, openGloss } from './ui/gloss.js';
import { guard, focusMode } from './ui/guard.js';
import { watchFb } from './ui/util.js';
import { dueCount } from './go/rev.js';
import { t } from './i18n.js';

// [clé, onglet, sous-titre, module, icône]
export const GAMES = {
  bj: {
    name: 'Blackjack',
    foot: t('le blackjack reste un jeu de hasard et la stratégie réduit l’avantage du casino sans garantir de gain. N’utilise jamais d’appareil à une vraie table.'),
    sections: [
      ['drill', t('Exercice'), t('Clique sur la bonne décision. Chaque erreur te montre la règle à retenir.'), drill, 'spade'],
      ['real', t('Partie'), t('Une vraie table : le sabot n’est brassé qu’à la carte de coupe. Joue selon la charte et compte.'), real, 'diamond'],
      ['deck', t('Paquet'), t('Les cartes défilent : garde le compte Hi-Lo de tête jusqu’à la fin du paquet.'), deck, 'timer'],
      ['tc', t('Compte réel'), t('Estime les paquets restants, puis convertis le compte courant en compte réel.'), tc, 'divide'],
      ['chart', t('Charte'), t('Ligne = ta main, colonne = la carte visible du croupier.'), chart, 'grid'],
    ],
  },
  vp: {
    name: 'Video Poker',
    foot: t('même une machine à plus de 100 % connaît de longues séries de pertes : l’avantage ne se voit que sur des centaines de milliers de mains.'),
    sections: [
      ['drill', t('Exercice'), t('Choisis les cartes à garder. Ta tenue est comparée au calcul exact des 32 possibilités.'), vpDrill, 'cards'],
      ['play', t('Partie'), t('Joue avec des crédits fictifs. Chaque erreur de tenue est chiffrée.'), vpPlay, 'diamond'],
      ['mach', t('Machines'), t('Compare deux tables de paiement et choisis celle qui rend le plus.'), vpMach, 'scale'],
      ['strat', t('Stratégie'), t('La liste des priorités : garde la première ligne qui correspond à ta main.'), vpStrat, 'list'],
    ],
  },
  s21: {
    name: 'Spanish 21',
    foot: t('le Spanish 21 se joue sans les 10 : la stratégie change, et elle dépend du nombre de cartes que tu as en main.'),
    sections: [
      ['drill', t('Exercice'), t('Choisis la bonne décision. Attention : avec 3 cartes ou plus, la réponse peut changer.'), s21Drill, 'spade'],
      ['play', t('Partie'), t('Une vraie table de Spanish 21 avec ses bonus. L’appli te corrige à chaque décision.'), s21Play, 'diamond'],
      ['chart', t('Charte'), t('La stratégie de base calculée pour ces règles. Ligne = ta main, colonne = la carte du croupier.'), s21Chart, 'grid'],
    ],
  },
  pk: {
    name: 'Texas Hold’em',
    foot: t('le poker se joue entre joueurs ; ces exercices t’apprennent les cotes, ils ne garantissent aucun gain.'),
    sections: [
      ['odds', t('Cotes'), t('Compte tes outs, déduis tes chances, puis décide de payer ou non.'), pkOdds, 'percent'],
      ['pre', t('Préflop'), t('Relancer ou se coucher selon ta place à la table.'), pkPre, 'seat'],
      ['duel', t('Duels'), t('Deux mains jusqu’à la river : estime tes chances de gagner.'), pkDuel, 'versus'],
    ],
  },
  tb: {
    name: t('Jeux de table'),
    foot: t('ces jeux gardent toujours un avantage pour le casino ; la bonne stratégie le réduit au minimum.'),
    sections: [
      ['uth', 'Ultimate', t('Contre le croupier : relance au bon moment.'), tbUth, 'club', 'Ultimate Texas Hold’em'],
      ['tcp', 'Three Card', t('Jouer ou se coucher : une seule règle à retenir.'), tbTcp, 'heart', 'Three Card Poker'],
      ['bets', t('Mises'), t('Roulette, craps, baccarat : quelle mise coûte le moins ?'), tbBets, 'wheel', t('Le prix des mises')],
    ],
  },
  go: {
    name: t('Progrès'),
    foot: t('l’XP se gagne en jouant juste, jamais en misant plus.'),
    sections: [
      ['daily', t('Défi'), t('20 questions sur tous les jeux, les mêmes pour tout le monde aujourd’hui. Une seule tentative compte.'), goDaily, 'calendar'],
      ['cours', t('Cours'), t('De courtes leçons pour chaque jeu, avant de t’entraîner.'), goCours, 'book'],
      ['review', t('Révision'), t('Les mains où tu te trompes reviennent jusqu’à ce que tu les maîtrises.'), goReview, 'target'],
      ['learn', t('Les bases'), t('Les bases du blackjack en 4 mains guidées.'), goLearn, 'cap', null, true],
      ['exam', t('Examen'), t('Un examen par jeu, chronométré, avec un diplôme à partager.'), goExam, 'medal'],
      ['set', t('Réglages'), t('Langue, affichage, sons et aide.'), goSet, 'gear'],
      ['rank', t('Classement'), t('Les meilleurs joueurs du défi du jour et de la semaine.'), goRank, 'trophy', null, true],
      ['me', t('Profil'), t('Ton niveau, tes badges et ta régularité.'), goMe, 'star'],
    ],
  },
  pro: {
    name: 'Pro',
    foot: t('le comptage réduit l’avantage du casino, il ne garantit aucun gain à court terme.'),
    sections: [
      ['dev', t('Écarts'), t('Quand le compte change la bonne décision : Illustrious 18 et Fab 4.'), proDev, 'trend'],
      ['bank', t('Bankroll'), t('Combien rapporte le comptage, et quel risque de tout perdre.'), proBank, 'dice'],
      ['stats', t('Stats'), t('Tes erreurs les plus fréquentes et ta progression.'), proStats, 'bars'],
    ],
  },
};

const app = document.getElementById('app');
let unmount = null;

/** Bandeau de chiffres : caché tant qu'il n'y a que des tirets et des zéros. */
export function setStats(list) {
  const el = document.getElementById('stats');
  if (!el) return;
  // Première série de chiffres vide : le bandeau reste caché jusqu'à la prochaine visite, sinon il pousse les cartes en pleine partie.
  const empty = el.dataset.off || list.every(([v]) => /^(–|0|0\/\d+)?$/.test(String(v)));
  if (empty) el.dataset.off = 1;
  el.innerHTML = empty ? '' : list.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
}

function shell(gk, cur) {
  const G = GAMES[gk], [, title, sub, , , full] = G.sections.find(x => x[0] === cur), tab = tabOf(gk, cur);
  // Jeux : les sections du jeu. Pages de l'appli : les sous-pages de l'onglet. Jeux de table : chaque jeu est une page à part.
  const keys = gk === 'go' ? (cur === 'learn' ? [] : TABS.find(x => x[0] === tab)[4]) : gk === 'tb' ? [] : G.sections.map(x => x[0]);
  const subs = keys.map(k => G.sections.find(x => x[0] === k));
  const h1 = full || (gk === 'go' ? title : G.name);
  app.innerHTML = `<div class="shell">${railHTML(tab)}
    <div class="page">
      <header class="hdr"><div class="wrap">
        <div class="htop">${gk !== 'go' || cur === 'learn' ? `<a class="back" href="#accueil" aria-label="${t('Retour à l’accueil')}">${ic('back')}</a>` : ''}<h1>${h1}</h1>
          ${hasGloss(gk) ? `<button class="help" id="gloss" aria-label="${t('Aide')}">${ic('help')}</button>` : ''}</div>
        ${subs.length > 1 ? `<nav class="subnav" aria-label="${t('Sections : {g}', { g: h1 })}">${subs.map(([k, n]) => `<a href="#${gk}-${k}" ${k === cur ? 'aria-current="page"' : ''}>${n}${k === 'review' && dueCount() ? ` <i class="dot">${dueCount()}</i>` : ''}</a>`).join('')}</nav>` : ''}
        <div class="top"><p class="sub">${sub}</p><div class="stats" id="stats"></div></div>
      </div></header>
      <main class="wrap" id="view"></main>
      <footer class="wrap foot">${t('Argent fictif seulement. Pour s’entraîner : {f}', { f: G.foot })}</footer>
    </div>
  </div>`;
  const g = document.getElementById('gloss'); if (g) g.onclick = () => openGloss(gk, sub);
  const on = app.querySelector('.subnav [aria-current]');
  if (on) { const n = on.parentElement; n.scrollLeft = on.offsetLeft - (n.clientWidth - on.offsetWidth) / 2; }
}

let shown = '';
function route() {
  // Examen en cours : on reste sur la page et l'examen se met en pause au lieu d'être perdu.
  if (guard.fn && location.hash !== shown) { history.pushState(null, '', shown); guard.fn(); return; }
  if (unmount) { unmount(); unmount = null; }
  guard.fn = null; focusMode(false);
  shown = location.hash;
  window.scrollTo(0, 0);
  if (!st.ageOk) { unmount = mountGate(app, first => {
    st.ageOk = true; if (!first) st.learnSkip = 1; save();
    if (first && location.hash !== '#go-learn') location.hash = 'go-learn'; else route();
  }); return; }
  const m = location.hash.match(/^#(\w+)-(\w+)$/);
  const sec = m && GAMES[m[1]] && GAMES[m[1]].sections.find(x => x[0] === m[2]);
  if (!sec) {
    app.innerHTML = `<div class="shell">${railHTML('home')}<div class="page" id="homeView"></div></div>`;
    unmount = mountHome(document.getElementById('homeView')); return;
  }
  st.lastSec = st.lastSec || {}; st.lastSec[m[1]] = m[2]; save();
  shell(m[1], sec[0]);
  const view = document.getElementById('view'), off = sec[3].mount(view, setStats), offFb = watchFb(view);
  unmount = () => { offFb(); if (off) off(); };
  coachFor(m[1], m[2]);
}

/* Double toucher : un second appui dans les 300 ms répondrait à la question suivante sans l'avoir lue. */
let lastTap = -1e9;
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('.acts button, .next, .deal')) return;
  if (e.timeStamp - lastTap < 300) { e.preventDefault(); e.stopPropagation(); return; }
  lastTap = e.timeStamp;
}, true);
/* Clavier et lecteur d'écran : le bouton utilisé disparaît souvent après la réponse ; le focus va à la suite au lieu de retomber en haut de page. */
const refocus = () => setTimeout(() => {
  const a = document.activeElement, view = document.getElementById('view');
  if (!view || (a && a !== document.body && a.checkVisibility())) return;
  const nx = view.querySelector('.dock .next'), tb = view.querySelector('.table');
  const to = nx && nx.checkVisibility() ? nx : tb;
  if (to) { if (to === tb) tb.tabIndex = -1; to.focus({ preventScroll: true }); }
}, 80);
document.addEventListener('click', e => { if (!e.detail) refocus(); });
document.addEventListener('keyup', e => { if (e.key.length === 1 || e.key === 'Enter') refocus(); });

await initState();
applyLook();
checkBadges(true);
window.addEventListener('hashchange', route);
route();
initNative();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const hadSW = !!navigator.serviceWorker.controller;
  // Nouvelle version installée : on recharge tout de suite si la personne n'a encore rien touché,
  // sinon seulement quand elle quitte l'écran, pour ne jamais couper une main en cours.
  let reloaded = false, ready = false, used = false;
  const swap = () => { if (hadSW && ready && !reloaded && !guard.fn && (!used || document.hidden)) { reloaded = true; location.reload(); } };
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { used = true; }, { once: true, capture: true });
  navigator.serviceWorker.addEventListener('controllerchange', () => { ready = true; swap(); });
  document.addEventListener('visibilitychange', swap);
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
