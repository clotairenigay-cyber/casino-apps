// Captures d'écran pour la fiche du store (Google Play : téléphone portrait, 1080×1920).
// Usage : node tools/store-shots.js [fr|en|es|pt|de] [url]      (défaut : fr, http://localhost:8767/)
// Prérequis : playwright (npm i -g playwright) et un serveur local : python3 -m http.server 8767
// Sortie : store/screenshots/<langue>/01-accueil.png … (8 images)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const LANG = process.argv[2] || 'fr';
const URL_ = (process.argv[3] || 'http://localhost:8767/').replace(/\/?$/, '/');
const OUT = fileURLToPath(new URL(`../store/screenshots/${LANG}/`, import.meta.url));
mkdirSync(OUT, { recursive: true });
const W = 390, H = 693, DSF = 1080 / 390; // → 1080 × 1919
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = new Date().toLocaleDateString('en-CA');

const routes = ['bj-drill', 'bj-real', 'bj-deck', 'bj-tc', 'bj-chart', 'vp-drill', 'vp-play', 'vp-mach', 'vp-strat', 's21-drill', 's21-play', 's21-chart', 'pk-odds', 'pk-pre', 'pk-duel', 'tb-uth', 'tb-tcp', 'tb-bets', 'go-daily', 'go-cours', 'go-review', 'go-learn', 'go-exam', 'go-me', 'pro-dev', 'pro-bank', 'pro-stats'];
const state = () => ({
  ageOk: true, lang: LANG, noTips: 1, learnDone: true, speed: 3, help: true, sound: false, vib: false,
  coach: Object.fromEntries(routes.map(r => [r, 1])),
  xp: 640, dayStreak: 6, dayBest: 6, lastDay: today, bonusDay: today,
  bank: 1240, vpBank: 1000, s21Bank: 1000,
  ok: 214, n: 236, best: 38, streak: 12,
  badges: { first: today },
  hist: Object.fromEntries([...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return [d.toLocaleDateString('en-CA'), [18 + i * 3, 15 + i * 3]]; })),
});

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: LANG });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
await page.goto(URL_);
await page.evaluate(s => { localStorage.setItem('bjtrainer', JSON.stringify(s)); }, state());

async function go(hash, wait = 900) {
  await page.goto(URL_ + '?s=' + Date.now() + '#' + hash);
  await page.addStyleTag({ content: '#toasts,.toast{display:none!important}' });
  await sleep(wait);
}
async function shot(name) {
  await sleep(500);
  await page.screenshot({ path: OUT + name + '.png' });
  console.log(LANG, name);
}
const click = async sel => { const e = await page.$(sel); if (e) { await e.click(); await sleep(450); } return !!e; };

// 1. Accueil
await go('accueil', 1400);
await shot('01-accueil');

// 2. Exercice de blackjack : une bonne réponse, avec l'explication
await go('bj-drill');
{
  const b = await page.$('#acts button:not([disabled])');
  if (b) { await b.click(); await sleep(600); }
}
await shot('02-exercice-blackjack');

// 3. Partie de blackjack
await go('bj-real');
await click('#dealBtn');
for (let k = 0; k < 40; k++) { await sleep(300); if (await page.$('#rActs button:not([disabled])')) break; }
await shot('03-partie-blackjack');

// 4. Video poker : mains tenues, avec le conseil
await go('vp-play');
await click('#go');
await sleep(900);
await shot('04-video-poker');

// 5. Spanish 21
await go('s21-play');
await click('[data-chip="25"]');
await click('#pDeal');
for (let k = 0; k < 40; k++) { await sleep(300); if (await page.$('#pActs:not(.hide) button:not([disabled])')) break; }
await shot('05-spanish-21');

// 6. Défi du jour : première question
await go('go-daily');
await click('#start');
await sleep(500);
{
  const b = await page.$('#acts button:not([disabled])');
  if (b) { await b.click(); await sleep(600); }
}
await shot('06-defi-du-jour');

// 7. Charte de stratégie
await go('bj-chart');
await shot('07-charte');

// 8. Profil : niveau, badges, série
await go('go-me');
await shot('08-profil');

await browser.close();
console.log(errs.length ? 'ERREURS JS : ' + errs.join(' | ') : 'ok, 0 erreur JS');
