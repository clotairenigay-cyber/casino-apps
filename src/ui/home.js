// Accueil : la prochaine étape, le défi du jour, les jeux. Le reste vit dans les onglets Apprendre, Défi et Profil.
import { st, save } from '../state.js';
import { levelOf, today, PRO_FREE } from '../progress.js';
import { num } from './util.js';
import { SET } from '../bj/set.js';
import { ic, logo } from './icons.js';
import { t } from '../i18n.js';
import { inviteHTML, bindAccount } from '../account.js';

const pct = (ok, n) => Math.round((ok || 0) / n * 100) + '\u00a0%';
const right = (ok, n) => (n ? t('Précision : {p}', { p: pct(ok, n) }) : '');
/** info() : ta progression dans ce jeu, ou '' tant que tu n'y as pas joué. */
const GAMES = [
  { id: 'bj', lv: 1, logo: 'blackjack', name: 'Blackjack', first: 'drill', line: t('Approche-toi de 21 sans dépasser.'), info: () => right(st.ok, st.n) },
  { id: 'vp', lv: 1, logo: 'videopoker', name: 'Video Poker', first: 'drill', line: t('Garde les bonnes cartes, change les autres.'), info: () => right(st.vpOk, st.vpN) },
  { id: 'tb', sec: 'tcp', lv: 1, logo: 'threecard', name: 'Three Card Poker', line: t('Trois cartes : jouer ou se coucher.'), info: () => right(st.tcpOk, st.tcpN) },
  { id: 'tb', sec: 'bets', lv: 1, logo: 'bets', name: 'Roulette, Craps, Baccarat', line: t('Trouve les mises qui coûtent le moins.'), info: () => right(st.betOk, st.betN) },
  { id: 's21', lv: 2, logo: 'spanish21', name: 'Spanish 21', first: 'drill', line: t('Le blackjack sans les 10, avec des bonus.'), info: () => right(st.s21Ok, st.s21N) },
  { id: 'tb', sec: 'uth', lv: 2, logo: 'uth', name: 'Ultimate Texas Hold’em', line: t('Relance au bon moment contre le croupier.'), info: () => right(st.uthOk, st.uthN) },
  { id: 'pk', lv: 3, logo: 'holdem', name: 'Texas Hold’em', first: 'odds', line: t('Calcule tes chances, choisis tes mains.'), info: () => right((st.oddOk || 0) + (st.preOk || 0), (st.oddN || 0) + (st.preN || 0)) },
];
const LV = { 1: t('Débutant'), 2: t('Intermédiaire'), 3: t('Avancé') };

/** Parcours guidé : chaque étape a un lien et une condition de réussite. S'entraîner valide aussi la 1re étape. */
const PATH = () => [
  ['#go-learn', 'cap', t('Apprends les bases'), t('4 mains guidées, 2 minutes.'), !!(st.learnDone || st.learnSkip) || (st.n || 0) >= 20],
  ['#bj-drill', 'spade', t('Fais 20 décisions au Blackjack'), t('Une main, une décision : l’appli te corrige tout de suite.'), (st.n || 0) >= 20, [st.n || 0, SET]],
  ['#bj-real', 'cards', t('Joue une vraie partie'), t('Mise en argent fictif sur une vraie table, avec la correction en direct.'), (st.rDec || 0) >= 20, [st.rDec || 0, 20]],
  ['#go-daily', 'calendar', t('Fais ton premier défi du jour'), t('Un échauffement de 12 questions sur tous les jeux, hors classement.'), !!st.warmDone || Object.keys(st.dailyLog || {}).length > 0],
  ['#vp-drill', 'grid', t('Essaie le Video Poker'), t('Choisis les cartes à garder : l’appli calcule la meilleure tenue.'), (st.vpN || 0) >= 10, [st.vpN || 0, 10]],
  ['#go-exam', 'target', t('Réussis l’examen de stratégie'), t('25 décisions au Blackjack, 90 % ou plus pour le diplôme.'), (st.examBest || 0) >= 90],
];

function pathCard() {
  const P = PATH(), done = P.filter(p => p[4]).length, i = P.findIndex(p => !p[4]);
  if (i < 0) return `<a class="path fin" href="#pro-stats"><span class="pico">${ic('trophy')}</span><span><b>${t('Parcours terminé, bravo !')}</b><small>${t('Continue avec tes erreurs les plus fréquentes pour viser le sans-faute.')}</small></span></a>`;
  const [h, icn, name, why, , prog] = P[i];
  return `<section class="path">
    <div class="phead"><h2>${t('Ton parcours')}</h2><small>${t('Étape {n} sur {m}', { n: i + 1, m: P.length })}</small></div>
    <div class="pbar">${P.map(p => `<i class="${p[4] ? 'ok' : ''}"></i>`).join('')}</div>
    <a class="pnext" href="${h}"><span class="pico">${ic(icn)}</span><span><b>${name}</b><small>${prog && prog[0] ? t('{n} sur {m} faites. Continue !', { n: prog[0], m: prog[1] }) : why}</small></span><em>${done ? t('Continuer') : t('Commencer')}</em></a>
    ${h === '#bj-real' && st.n && (st.ok || 0) / st.n < .6 ? `<a class="phint" href="#bj-drill">${ic('target', 'sm')} ${t('Tu es à {p} de bonnes réponses. Refais 20 mains d’abord, ce sera plus facile.', { p: pct(st.ok, st.n) })}</a>` : ''}
    <details><summary>${t('Voir toutes les étapes')}</summary><ol>${P.map(([h2, , n2, , ok], k) => `<li class="${ok ? 'ok' : k === i ? 'cur' : ''}"><a href="${h2}">${ok ? ic('check', 'sm') : `<span class="num">${k + 1}</span>`}${n2}</a></li>`).join('')}</ol></details>
  </section>`;
}

const PRO = [
  ['pro-dev', 'trend', t('Écarts de comptage')],
  ['pro-bank', 'dice', t('Bankroll')],
  ['pro-stats', 'bars', t('Statistiques')],
];
/** Les outils avancés arrivent quand ils servent : niveau 3, diplôme de stratégie, ou déjà utilisés. */
const proOpen = () => levelOf().n >= 3 || (st.examBest || 0) >= 90 || (st.devN || 0) > 0;

export function mountHome(root) {
  const last = st.lastSec || {};
  const draw = () => {
    const L = levelOf(), xp = st.xp || 0, streak = st.dayStreak || 0, daily = (st.dailyLog || {})[today()];
    const fresh = (st.n || 0) < 20 && !Object.keys(st.dailyLog || {}).length; // au début, une seule chose à faire en haut : l'étape du parcours
    const cta = `<a class="cta${daily ? ' done' : ''}" href="#go-daily"><span>${ic('calendar')}</span><span><b>${daily ? t('Défi du jour : {s}/20', { s: daily.score }) : t('Défi du jour')}</b><small>${daily ? t('Reviens demain pour garder ta série.') : t('20 questions, les mêmes pour tout le monde.')}</small></span></a>`;
    root.innerHTML = `<div class="home wrap">
    <header class="hhead"><img src="icon.svg" alt="" width="44" height="44"><div><h1>Beat the Casino</h1><p class="sub">${t('Entraîne-toi à jouer parfaitement.')}</p></div></header>
    ${xp ? `<a class="hstat" href="#go-me"><b>${t('Niveau {n}', { n: L.n })}</b><span>${num(xp)} XP</span>${streak ? `<span>${ic('flame', 'fl')} ${streak > 1 ? t('{n} jours', { n: streak }) : t('{n} jour', { n: streak })}</span>` : ''}</a>` : ''}
    ${pathCard()}
    ${fresh ? '' : cta}
    <h2 class="sect">${t('Jeux')}</h2>
    ${(st.n || 0) < 20 ? `<p class="small gintro">${t('Pas sûr ? Commence par le Blackjack : ses règles servent dans presque tous les autres jeux.')}</p>` : ''}
    <div class="games">
      ${GAMES.map(g => { const p = g.info(); return `<a class="game" href="#${g.id}-${g.sec || last[g.id] || g.first}">${logo(g.logo)}<span><b>${g.name}</b><small>${g.line}</small><small><i class="lvt l${g.lv}">${LV[g.lv]}</i>${p ? ' · ' + p : ''}</small></span></a>`; }).join('')}
    </div>
    ${fresh ? cta : ''}
    ${xp >= 200 ? inviteHTML() : ''}
    ${proOpen() ? `<h2 class="sect">${t('Aller plus loin')} <i class="pro">PRO</i></h2>
    <div class="tiles pro3">${PRO.map(([h, i, n]) => `<a class="tile" href="#${h}">${ic(i)}${n}</a>`).join('')}</div>
    ${PRO_FREE ? `<p class="small center">${t('Les outils Pro sont gratuits pendant le lancement.')}</p>` : ''}` : ''}
    <p class="small center">${t('Argent fictif seulement. Cartes vraiment mélangées, jamais truquées. La stratégie réduit les pertes, elle ne garantit pas de gagner.')}</p>
  </div>`;
    bindAccount(root, draw);
  };
  draw();
  save();
}
