// Vocabulaire : les mots de casino utilisés dans chaque jeu, expliqués en une phrase.
import { openSheet } from './sheet.js';
import { t } from '../i18n.js';

const W = {
  hard: [t('Main dure'), t('Un total sans As, ou dont l’As compte 1. Exemple : 10 + 6 = 16 dur.')],
  soft: [t('Main souple'), t('Un As qui compte 11 sans dépasser 21. Exemple : As + 6 = 17 souple. Une carte de plus ne peut pas te faire dépasser.')],
  pair: [t('Paires'), t('Deux cartes de même valeur : tu peux les séparer pour jouer deux mains.')],
  h17: ['H17', t('Le croupier tire encore une carte quand il a 17 avec un As. C’est un peu moins bon pour toi.')],
  surr: [t('Abandon'), t('Tu rends ta main et tu perds seulement la moitié de ta mise.')],
  shoe: [t('Sabot'), t('La boîte qui contient les paquets mélangés, 6 ou 8 en général.')],
  disc: [t('Défausse'), t('Le bac des cartes déjà jouées. Il aide à estimer les paquets restants.')],
  cut: [t('Carte de coupe'), t('Une carte en plastique dans le sabot : quand elle sort, on brasse après la main.')],
  rc: [t('Compte courant'), t('Le total des +1, 0 et −1 de toutes les cartes vues depuis le brassage.')],
  tc: [t('Compte réel'), t('Le compte courant divisé par les paquets restants. Plus il est haut, plus le sabot t’est favorable.')],
  dev: [t('Écart de comptage'), t('Une décision qui change selon le compte réel. L’Illustrious 18 et le Fab 4 sont les listes des plus utiles.')],
  ruin: [t('Risque de ruine'), t('La probabilité de perdre toute ta bankroll, même en jouant bien.')],
  hold: [t('Tenue'), t('Les cartes que tu gardes avant de tirer les autres.')],
  p96: ['9/6', t('Ce que la machine paie pour un full (9) et une couleur (6), par crédit misé. Plus les chiffres sont hauts, mieux c’est.')],
  ret: [t('Taux de retour'), t('La part des mises que la machine rend en moyenne si tu joues parfaitement.')],
  deuce: ['Deuces Wild', t('Une version où chaque 2 remplace n’importe quelle carte.')],
  outs: ['Outs', t('Les cartes restantes qui complètent ta main.')],
  odds: [t('Cotes du pot'), t('Ce que tu dois payer comparé à ce que tu peux gagner.')],
  streets: ['Flop, turn, river', t('Les cartes communes : trois d’abord, puis une, puis la dernière.')],
  btn: [t('Bouton'), t('La meilleure place : tu parles en dernier après le flop.')],
  seats: ['UTG, Hijack, Cutoff', t('Les places à table, de la première à parler à la dernière avant le bouton. Plus tu parles tôt, plus il faut une main forte.')],
  names: ['KTo, Q6s, 97o', t('Une main en abrégé : les deux cartes (A = As, K = Roi, Q = Dame, J = Valet, T = 10), puis s si elles sont de la même couleur, o sinon.')],
  ante: ['Ante', t('La mise de départ, posée avant de voir tes cartes.')],
  check: [t('Checker'), t('Passer sans miser, en restant dans la main.')],
  edge: [t('Avantage du casino'), t('La part de chaque mise que le casino garde en moyenne.')],
};
const BY = {
  bj: ['hard', 'soft', 'pair', 'h17', 'surr', 'shoe', 'disc', 'cut', 'rc', 'tc'],
  s21: ['hard', 'soft', 'pair', 'h17', 'surr', 'shoe', 'cut'],
  vp: ['hold', 'p96', 'ret', 'deuce'],
  pk: ['names', 'seats', 'btn', 'outs', 'odds', 'streets'],
  tb: ['ante', 'check', 'streets', 'names', 'edge'],
  pro: ['rc', 'tc', 'dev', 'ruin', 'h17'],
};
export const hasGloss = g => !!BY[g];
/** Aide d'une page : ce qu'on y fait, puis les mots du jeu. */
export const openGloss = (g, how = '') => openSheet(t('Aide'), `${how ? `<p class="how">${how}</p>` : ''}<h3 class="sect">${t('Les mots à connaître')}</h3><dl class="gloss">${BY[g].map(k => `<div><dt>${W[k][0]}</dt><dd>${W[k][1]}</dd></div>`).join('')}</dl>`);
