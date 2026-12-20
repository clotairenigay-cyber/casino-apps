#!/usr/bin/env node
// Génère les vidéos promo verticales (1080×1920, 30 i/s, MP4 H.264) de Beat the Casino.
//   node tools/promo/make.mjs fr                  → toutes les vidéos en français
//   node tools/promo/make.mjs all                 → toutes les langues
//   node tools/promo/make.mjs en --only bj-16-10,vp-paire-valets
//   node tools/promo/make.mjs fr --still 6.5      → une seule image PNG (t = 6,5 s) par vidéo, pour contrôler le dessin
//   --missing : ne refait pas les vidéos déjà terminées
//   options : --jobs 3 (vidéos en parallèle)  --out dossier (défaut : out/promo)
// Rien n'est publié : on écrit seulement des fichiers dans out/promo/<langue>/.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scenarios } from './videos.mjs';
import { LANG, paramsFor, SITE_URL } from './texts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const p of ['playwright', '/opt/node-tools/node_modules/playwright', path.join(ROOT, 'node_modules/playwright')]) {
    try { return require(p); } catch (e) { /* essai suivant */ }
  }
  throw new Error('Playwright introuvable : npm i -D playwright (puis npx playwright install chromium)');
}

// --- arguments ---
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const langArg = args.find(a => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) || 'fr';
const langs = langArg === 'all' ? Object.keys(LANG) : [langArg];
const only = opt('only', '') ? opt('only').split(',') : null;
const still = opt('still', null);
const JOBS = +opt('jobs', 3);
const OUT = path.resolve(ROOT, opt('out', 'out/promo'));
const FPS = 30, W = 1080, H = 1920, FFMPEG = process.env.FFMPEG || 'ffmpeg';

// --- sons : petits bips synthétisés par ffmpeg (aucune musique externe) ---
function makeSfx(TL, file) {
  const parts = []; // [fréquences, début (s), durée (s), volume]
  for (let i = 0; i < 3; i++) parts.push([[i === 2 ? 880 : 660], TL.count + i, 0.16, 0.45]);
  parts.push([[988, 1480], TL.reveal, 1.1, 0.5]);
  parts.push([[1319, 1760], TL.endIn + 0.3, 0.8, 0.35]);
  const inputs = [], filters = [];
  parts.forEach(([fr, at, d, vol], i) => {
    fr.forEach((f, j) => inputs.push('-f', 'lavfi', '-i', `sine=frequency=${f}:duration=${d}:sample_rate=44100`));
  });
  let k = 0; const labels = [];
  parts.forEach(([fr, at, d, vol], i) => {
    const sub = fr.map((_, j) => `[${k + j}:a]`).join('');
    const mix = fr.length > 1 ? `${sub}amix=inputs=${fr.length}:normalize=0` : `${sub}anull`;
    filters.push(`${mix},afade=t=in:d=0.005,afade=t=out:st=${(d * 0.15).toFixed(3)}:d=${(d * 0.85).toFixed(3)},volume=${vol},adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)}[s${i}]`);
    labels.push(`[s${i}]`); k += fr.length;
  });
  filters.push(`${labels.join('')}amix=inputs=${parts.length}:normalize=0,apad,atrim=0:${TL.total},aformat=sample_fmts=fltp:channel_layouts=stereo[out]`);
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filters.join(';'), '-map', '[out]', file]);
}

// --- rendu d'une vidéo ---
async function renderVideo(browser, lang, sc, file, TL) {
  const { params, caption, title } = paramsFor(lang, sc);
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(pathToFileURL(path.join(HERE, 'scene.html')).href);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(p => window.setup(p), params);
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(() => document.fonts.ready);
  const t0 = Date.now();
  if (still !== null) {
    await page.evaluate(t => window.seek(t), +still);
    const png = path.join(OUT, '_stills', `${lang}-${sc.id}-${still}.png`);
    fs.mkdirSync(path.dirname(png), { recursive: true });
    await page.screenshot({ path: png, type: 'png' });
    await ctx.close(); if (errors.length) console.log('  erreurs JS :', errors);
    return { still: png };
  }
  const total = Math.round(TL.total * FPS);
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-i', path.join(OUT, '_cache', 'sfx.wav'),
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '128k', '-t', String(TL.total), '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg code ' + c))); ff.stdin.on('error', () => {}); });
  let buf = null, shots = 0;
  for (let i = 0; i < total; i++) {
    const dirty = await page.evaluate(t => window.seek(t), i / FPS);
    if (dirty || !buf) { buf = await page.screenshot({ type: 'png' }); shots++; }   // image identique à la précédente : on la réutilise
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; await ctx.close();
  if (errors.length) console.log('  erreurs JS :', errors);
  fs.writeFileSync(file.replace(/\.mp4$/, '.txt'), caption + '\n');
  return { caption, title, seconds: (Date.now() - t0) / 1000, shots };
}

const probe = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

async function main() {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  // durée des scènes (même source que la page)
  const tp = await browser.newPage(); await tp.goto(pathToFileURL(path.join(HERE, 'scene.html')).href);
  const TL = await tp.evaluate(() => window.TL); await tp.close();
  fs.mkdirSync(path.join(OUT, '_cache'), { recursive: true });
  if (still === null) makeSfx(TL, path.join(OUT, '_cache', 'sfx.wav'));
  const all = scenarios().filter(s => !only || only.includes(s.id));
  if (!all.length) throw new Error('aucune situation ne correspond à --only');
  for (const lang of langs) {
    const dir = path.join(OUT, lang); fs.mkdirSync(dir, { recursive: true });
    console.log(`\n== ${lang} : ${all.length} vidéo(s) ==`);
    const queue = all.filter(sc => !(args.includes('--missing') && fs.existsSync(path.join(dir, sc.id + '.txt')))); const results = {};
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
      while (queue.length) {
        const sc = queue.shift(); const file = path.join(dir, sc.id + '.mp4');
        const r = await renderVideo(browser, lang, sc, file, TL);
        results[sc.id] = r;
        console.log(r.still ? `  image ${r.still}` : `  ${lang}/${sc.id}.mp4  ${r.seconds.toFixed(1)} s de rendu (${r.shots} captures)`);
      }
    }));
    if (still === null) writeIndex(lang, dir);
  }
  await browser.close();
}

/** index.json : toutes les vidéos présentes dans le dossier de la langue (pour l'outil de publication). */
function writeIndex(lang, dir) {
  const list = [];
  for (const sc of scenarios()) {
    const mp4 = path.join(dir, sc.id + '.mp4'); if (!fs.existsSync(mp4)) continue;
    const { title } = paramsFor(lang, sc);
    const cap = fs.readFileSync(path.join(dir, sc.id + '.txt'), 'utf8').trim();
    list.push({ id: sc.id, file: `${sc.id}.mp4`, captionFile: `${sc.id}.txt`, title, caption: cap, hashtags: cap.match(/#\w+/g) || [], language: lang, game: sc.game, duration: Math.round(probe(mp4) * 100) / 100, width: W, height: H, fps: FPS, bytes: fs.statSync(mp4).size, link: SITE_URL });
  }
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(list, null, 2) + '\n');
  console.log(`  index.json : ${list.length} vidéos`);
}

main().catch(e => { console.error(e); process.exit(1); });
