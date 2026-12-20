// Image « feature graphic » du Google Play : 1024 × 500.
// Usage : node tools/feature-graphic.js [fr|en|es|pt|de ...]    → store/feature-graphic-<langue>.png
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const TEXT = {
  fr: ['Entraîne-toi à jouer parfaitement', 'Blackjack · Video Poker · Spanish 21 · Poker', 'Argent fictif · 18+'],
  en: ['Learn to play perfectly', 'Blackjack · Video Poker · Spanish 21 · Poker', 'Play money · 18+'],
  es: ['Aprende a jugar a la perfección', 'Blackjack · Video Poker · Spanish 21 · Poker', 'Dinero ficticio · +18'],
  pt: ['Aprenda a jogar com perfeição', 'Blackjack · Video Poker · Spanish 21 · Poker', 'Dinheiro fictício · 18+'],
  de: ['Lerne perfekt zu spielen', 'Blackjack · Video Poker · Spanish 21 · Poker', 'Spielgeld · ab 18'],
};
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['fr', 'en'];
// about:blank ne peut pas lire file:// : polices et logos sont intégrés en data:
const font = p => 'data:font/woff2;base64,' + readFileSync(ROOT + p).toString('base64');
const logo = n => 'data:image/svg+xml;base64,' + Buffer.from(readFileSync(ROOT + `logos/${n}.svg`, 'utf8').replace(/<svg\b/, '<svg width="400" height="400"')).toString('base64');
const browser = await chromium.launch();
for (const l of langs) {
  const [h, sub, tag] = TEXT[l];
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Outfit;font-weight:700;src:url(${font('fonts/outfit-latin-700-normal.woff2')})}
@font-face{font-family:Outfit;font-weight:500;src:url(${font('fonts/outfit-latin-500-normal.woff2')})}
@font-face{font-family:Inter;font-weight:500;src:url(${font('fonts/inter-latin-500-normal.woff2')})}
*{box-sizing:border-box;margin:0}
body{width:1024px;height:500px;overflow:hidden;position:relative;color:#f3f6f1;font-family:Inter,sans-serif;
 background:radial-gradient(ellipse at 28% 20%,#1b7349 0,#11402b 45%,#0b2e1f 100%)}
.ring{position:absolute;right:-120px;top:-60px;width:620px;height:620px;border-radius:50%;border:10px dashed rgba(242,193,78,.35)}
.txt{position:absolute;left:64px;top:92px;width:520px}
.name{font:700 22px Outfit;letter-spacing:.22em;text-transform:uppercase;color:#f2c14e}
h1{font:700 62px/1.04 Outfit;margin:14px 0 22px}
.sub{font:500 21px/1.4 Inter;color:#b9d3c3}
.tag{position:absolute;left:64px;bottom:48px;font:500 18px Inter;color:#0b2e1f;background:#f2c14e;border-radius:999px;padding:8px 20px}
.logos{position:absolute;right:46px;top:70px;width:400px;height:360px}
.logos img{position:absolute;width:176px;height:176px;border-radius:38px;box-shadow:0 14px 30px rgba(0,0,0,.45)}
</style></head><body><div class="ring"></div>
<div class="txt"><div class="name">Beat the Casino</div><h1>${h}</h1><div class="sub">${sub}</div></div>
<div class="tag">${tag}</div>
<div class="logos">
<img src="${logo('blackjack')}" style="left:0;top:20px;transform:rotate(-7deg)">
<img src="${logo('videopoker')}" style="left:200px;top:0;transform:rotate(5deg)">
<img src="${logo('spanish21')}" style="left:36px;top:190px;transform:rotate(4deg)">
<img src="${logo('holdem')}" style="left:224px;top:184px;transform:rotate(-5deg)">
</div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: ROOT + `store/feature-graphic-${l}.png` });
  console.log('store/feature-graphic-' + l + '.png');
}
await browser.close();
