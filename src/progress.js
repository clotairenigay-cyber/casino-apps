// Progression : XP et niveaux, série de jours, badges, bonus quotidien, sons, astuces uniques.
import { st, save } from './state.js';
import { ic as icon } from './ui/icons.js';
import { noteResult, missKey } from './go/rev.js';
import { t } from './i18n.js';

/** Date locale AAAA-MM-JJ. */
export const today = (d = new Date()) => d.toLocaleDateString('en-CA');
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };

export const LEVELS = [
  [0, t('Débutant')], [200, t('Apprenti')], [600, t('Joueur')], [1500, t('Régulier')], [3000, t('Compteur')],
  [6000, t('Stratège')], [10000, t('Pro')], [16000, t('Expert')], [25000, t('Maître')], [40000, t('Légende')],
];
export function levelOf(xp = st.xp || 0) {
  let i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const cur = LEVELS[i][0], next = LEVELS[i + 1] ? LEVELS[i + 1][0] : null;
  return { n: i + 1, name: LEVELS[i][1], cur, next, frac: next ? (xp - cur) / (next - cur) : 1 };
}

const sum = o => Object.values(o || {}).reduce((a, h) => a + h[1], 0);
export const BADGES = [
  ['first', 'sparkle', t('Premier pas'), t('Prendre ta première décision'), () => sum(st.hist) > 0],
  ['learn', 'cap', t('Bases acquises'), t('Finir le tutoriel'), () => !!st.learnDone],
  ['d100', 'check', t('Centurion'), t('100 décisions justes à l’exercice'), () => (st.ok || 0) >= 100],
  ['d1000', 'chip', t('Machine'), t('1 000 décisions justes à l’exercice'), () => (st.ok || 0) >= 1000],
  ['s25', 'flame', t('Sans faute'), t('25 bonnes réponses d’affilée'), () => (st.best || 0) >= 25],
  ['s100', 'shield', t('Intouchable'), t('100 bonnes réponses d’affilée'), () => (st.best || 0) >= 100],
  ['day1', 'calendar', t('Défi relevé'), t('Finir un défi du jour'), () => Object.keys(st.dailyLog || {}).length > 0],
  ['dayP', 'star', t('Défi parfait'), t('20 sur 20 à un défi du jour'), () => Object.values(st.dailyLog || {}).some(d => d.score === 20)],
  ['str7', 'calcheck', t('Une semaine'), t('Série de 7 jours'), () => (st.dayBest || 0) >= 7],
  ['str30', 'trophy', t('Un mois'), t('Série de 30 jours'), () => (st.dayBest || 0) >= 30],
  ['deck', 'timer', t('Compteur'), t('Compter un paquet entier sans erreur'), () => (st.deckOk || 0) > 0],
  ['deck30', 'bolt', t('Éclair'), t('Compter un paquet juste en moins de 30 s'), () => Object.values(st.deckBest || {}).some(t => t > 0 && t < 30000)],
  ['tc', 'divide', t('Diviseur'), t('20 comptes réels justes'), () => (st.tcOk || 0) >= 20],
  ['bank', 'coins', t('Gros joueur'), t('Atteindre 2 000 $ fictifs à la table'), () => (st.bankMax || 0) >= 2000],
  ['vp', 'cards', t('Tenue parfaite'), t('50 tenues parfaites au Video Poker'), () => (st.vpOk || 0) >= 50],
  ['royal', 'crown', t('Royale'), t('Obtenir une quinte flush royale'), () => !!st.royal],
  ['exam', 'target', t('Prêt pour le casino'), t('Réussir l’examen de stratégie (90 % ou plus)'), () => (st.examBest || 0) >= 90],
  ['dev', 'trend', t('Compteur avancé'), t('50 écarts de comptage justes'), () => (st.devOk || 0) >= 50],
  ['lvl5', 'medal', t('Compteur confirmé'), t('Atteindre le niveau 5'), () => levelOf().n >= 5],
  ['hist', 'bars', t('Assidu'), t('S’entraîner 1 000 fois en tout'), () => sum(st.hist) >= 1000],
];

/** Avancement (0 à 1) des badges à compteur, pour montrer les plus proches. */
const NEAR = {
  d100: () => (st.ok || 0) / 100, d1000: () => (st.ok || 0) / 1000, s25: () => (st.best || 0) / 25, s100: () => (st.best || 0) / 100,
  str7: () => (st.dayStreak || 0) / 7, str30: () => (st.dayStreak || 0) / 30, tc: () => (st.tcOk || 0) / 20, bank: () => (st.bankMax || 0) / 2000,
  vp: () => (st.vpOk || 0) / 50, exam: () => (st.examBest || 0) / 90, dev: () => (st.devOk || 0) / 50, lvl5: () => (st.xp || 0) / LEVELS[4][0], hist: () => sum(st.hist) / 1000,
};
/** Les n badges à viser maintenant : [badge, avancement]. À égalité, l'ordre de la liste (du plus simple au plus dur). */
export const nextBadges = (n = 3) => BADGES.filter(b => !(st.badges || {})[b[0]])
  .map(b => [b, Math.min(.99, NEAR[b[0]] ? NEAR[b[0]]() : 0)]).sort((a, b) => b[1] - a[1]).slice(0, n);

/* ---------- Sons et vibrations ---------- */
let ac = null;
function tone(freq, dur, type = 'sine', vol = .06, delay = 0) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* audio indisponible */ }
}
export function sfx(kind) {
  if (st.sound === false) return;
  if (kind === 'card') tone(1800, .04, 'triangle', .03);
  else if (kind === 'ok') { tone(660, .09); tone(990, .12, 'sine', .06, .07); }
  else if (kind === 'bad') tone(180, .18, 'square', .03);
  else if (kind === 'level') [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .06, i * .09));
  else if (kind === 'chip') tone(1200, .05, 'triangle', .04);
}
export function buzz(ms = 30) { if (st.haptic !== false && navigator.vibrate) navigator.vibrate(ms); }

/* ---------- Bulles d'information ---------- */
export function toast(html, ms = 2600, party = false) {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  queue.push([html, ms, party]); if (!showing && !held()) show(box);
}
/** Pendant un défi ou un examen, les bulles attendent la fin : elles cachaient la question et le chrono. */
const held = () => document.documentElement.classList.contains('focus');
let showing = false;
if (typeof document !== 'undefined') document.addEventListener('focusoff', () => { const box = document.getElementById('toasts'); if (box && queue.length && !showing) show(box); });
/** Une seule bulle à la fois : les suivantes attendent leur tour, un peu plus vite. */
const queue = [];
function show(box) {
  showing = true;
  const [html, ms, party] = queue[0], el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = html; box.appendChild(el);
  if (party) celebrate(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); queue.shift(); showing = false; if (queue.length && !held()) show(box); }, 220); }, queue.length > 1 ? Math.min(ms, 2200) : ms);
}
/** Petit éclat de particules dorées autour d'une bulle (niveau, badge). Purement visuel, < 900 ms. */
function celebrate(el) {
  if (!el || !el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const w = el.offsetWidth / 2 + 6, h = el.offsetHeight / 2 + 4, n = 14;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.className = 'spark'; p.setAttribute('aria-hidden', 'true');
    const a = (i / n) * Math.PI * 2 + Math.random() * .4, r = 1 + Math.random() * .35;
    const x = Math.cos(a) * w * r, y = Math.sin(a) * h * r + 6, s = .6 + Math.random() * .6;
    el.appendChild(p);
    p.animate([
      { transform: 'translate(0,0) scale(.4)', opacity: 0 },
      { transform: `translate(${x * .7}px,${y * .7}px) scale(${s})`, opacity: 1, offset: .35 },
      { transform: `translate(${x}px,${y + 10}px) scale(${s * .5})`, opacity: 0 },
    ], { duration: 650 + Math.random() * 200, delay: 120 + Math.random() * 40, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' }).onfinish = () => p.remove();
  }
}
/** Astuce montrée une seule fois, au moment où elle sert. */
export function tipOnce(id, text) {
  st.tips = st.tips || {};
  if (st.noTips || st.tips[id]) return;
  st.tips[id] = 1; save();
  toast(`<b>${t('Astuce')}</b> ${text}`, 5000);
}

export const DAY_OK = 10, DAY_XP = 50;

/* ---------- Activité, série, XP, badges ---------- */
function touchDay() {
  const d = today();
  if (st.lastDay === d) return;
  st.dayStreak = st.lastDay === yesterday() ? (st.dayStreak || 0) + 1 : 1;
  st.dayBest = Math.max(st.dayBest || 0, st.dayStreak);
  st.lastDay = d;
}
/** Débloque les badges mérités. quiet : sans bulle ni son (au démarrage de l'appli). */
export function checkBadges(quiet) {
  st.badges = st.badges || {};
  for (const [id, ic, name, , test] of BADGES) {
    if (!st.badges[id] && test()) { st.badges[id] = today(); if (quiet) continue; toast(`<span class="ti">${icon(ic)}</span><b>${t('Badge débloqué')}</b> ${name}`, 3200, true); sfx('level'); }
  }
}
export function addXp(n) {
  const before = levelOf().n;
  st.xp = (st.xp || 0) + n;
  const L = levelOf();
  if (L.n > before) { toast(`<span class="ti">${icon('up')}</span><b>${t('Niveau {n}', { n: L.n })}</b> ${L.name}`, 3200, true); sfx('level'); buzz(60); }
}
/**
 * À appeler à chaque réponse de l'utilisateur.
 * kind sert à pondérer l'XP : décision 10, comptage 15, examen et défi gérés à part.
 */
export function record(ok, kind = 'dec', key) {
  touchDay();
  st.hist = st.hist || {};
  const d = today(), h = st.hist[d] || (st.hist[d] = [0, 0]);
  h[1]++; if (ok) h[0]++;
  const days = Object.keys(st.hist).sort();
  while (days.length > 90) delete st.hist[days.shift()];
  if (!ok && key) { const k = missKey(key); st.miss = st.miss || {}; st.miss[k] = (st.miss[k] || 0) + 1; }
  noteResult(ok, key);
  if (ok) addXp(kind === 'count' ? 15 : 10);
  // Bonus du jour : gagné en jouant juste, une fois par jour.
  if (ok && h[0] >= DAY_OK && st.bonusDay !== d) { st.bonusDay = d; addXp(DAY_XP); toast(`<span class="ti">${icon('gift')}</span><b>${t('Bonus du jour')}</b> ${t('{n} bonnes réponses : +{x} XP', { n: DAY_OK, x: DAY_XP })}`, 3200); }
  sfx(ok ? 'ok' : 'bad'); if (!ok) buzz(30);
  st.bankMax = Math.max(st.bankMax || 0, st.bank || 0);
  checkBadges(); save();
}

/* ---------- Générateur pseudo-aléatoire à graine (défi du jour identique pour tous) ---------- */
export function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/** Le contenu Pro est débloqué tant que les paiements ne sont pas en place. */
export const PRO_FREE = true;
export const isPro = () => PRO_FREE || !!st.pro;
