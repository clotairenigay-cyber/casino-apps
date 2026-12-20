// Diplôme d'examen : image 1080×1350 dessinée dans un canvas (vert tapis, or, logo du jeu),
// partagée par la feuille de partage du téléphone (fichier PNG) ou téléchargée.
import { loc, t } from '../i18n.js';

export const W = 1080, H = 1350;
export const SITE = 'https://clotairenigay-cyber.github.io/casino-apps/';
const GOLD = '#f2c14e', GOLD2 = '#c9952a', INK = '#f3f6f1', MUT = '#b9d3c3';

/** Charge le logo SVG du jeu en image à taille fixe (le SVG n'a qu'un viewBox). */
async function logoImg(id) {
  try {
    const txt = await (await fetch('logos/' + id + '.svg')).text();
    const svg = txt.replace(/<svg\b/, '<svg width="600" height="600"');
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    return img;
  } catch (e) { return null; }
}

async function fonts() {
  try {
    await Promise.all(['700 100px Outfit', '600 60px Outfit', '500 40px Outfit', '500 30px Inter', '600 30px Inter'].map(f => document.fonts.load(f)));
    await document.fonts.ready;
  } catch (e) { /* polices système en secours */ }
}

/** Texte espacé lettre par lettre, centré sur x. */
function spaced(c, s, x, y, gap) {
  const ws = [...s].map(ch => c.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
  let cx = x - tot / 2; const al = c.textAlign; c.textAlign = 'left';
  [...s].forEach((ch, i) => { c.fillText(ch, cx, y); cx += ws[i] + gap; });
  c.textAlign = al;
}
/** Réduit la police jusqu'à ce que le texte tienne dans max. */
function fit(c, s, weight, size, family, max) {
  do c.font = `${weight} ${size}px ${family}`; while (c.measureText(s).width > max && (size -= 2) > 20);
  return size;
}
function diamond(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * .72, y); c.lineTo(x, y + r); c.lineTo(x - r * .72, y); c.closePath(); c.fill(); }
/** Filet doré avec un losange au milieu. */
function rule(c, y, half) {
  const g = c.createLinearGradient(W / 2 - half, 0, W / 2 + half, 0);
  g.addColorStop(0, 'rgba(242,193,78,0)'); g.addColorStop(.5, GOLD); g.addColorStop(1, 'rgba(242,193,78,0)');
  c.fillStyle = g; c.fillRect(W / 2 - half, y - 1.5, half * 2, 3);
  c.fillStyle = GOLD; diamond(c, W / 2, y, 12);
  c.fillStyle = '#0d3423'; diamond(c, W / 2, y, 5);
}
/** Sceau doré dentelé avec le score. */
function seal(c, x, y, r, big, small) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
  c.beginPath();
  const n = 36;
  for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r : r * .93; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  g.addColorStop(0, '#ffe39a'); g.addColorStop(.55, GOLD); g.addColorStop(1, GOLD2);
  c.fillStyle = g; c.fill();
  c.restore();
  c.strokeStyle = 'rgba(16,34,26,.55)'; c.lineWidth = 3;
  c.beginPath(); c.arc(x, y, r * .78, 0, Math.PI * 2); c.stroke();
  c.setLineDash([2, 9]); c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * .7, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#10221a'; c.textAlign = 'center';
  const k = r / 112;
  fit(c, big, 700, Math.round(74 * k), 'Outfit, sans-serif', r * 1.3); c.fillText(big, x, y + 22 * k);
  const lab = small.toUpperCase(); let fs = Math.round(22 * k);
  do c.font = `600 ${fs}px Inter, sans-serif`; while (c.measureText(lab).width + 4 * (lab.length - 1) > r * 1.12 && --fs > 12);
  spaced(c, lab, x, y - 44 * k, 4);
}

/**
 * Dessine le diplôme. d = { logo, title, pct, ok, n, date (ms), name }.
 * Rend le canvas (1080×1350).
 */
export async function drawDiploma(d) {
  await fonts();
  const img = await logoImg(d.logo);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';

  // Tapis : dégradé, motif en losanges très léger, vignette
  let g = c.createRadialGradient(W / 2, H * .38, 80, W / 2, H / 2, H * .8);
  g.addColorStop(0, '#1a5c3c'); g.addColorStop(.55, '#11402b'); g.addColorStop(1, '#07231a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = .05; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
  for (let k = -H; k < W + H; k += 54) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + H, H); c.stroke(); c.beginPath(); c.moveTo(k, H); c.lineTo(k + H, 0); c.stroke(); }
  c.restore();
  // grain du feutre (tirage fixe : toujours la même image)
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 2600; i++) c.fillRect(rnd() * W, rnd() * H, 2, 2);
  c.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 2600; i++) c.fillRect(rnd() * W, rnd() * H, 2, 2);

  // Cadre doré double, losanges aux coins
  g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ffe08a'); g.addColorStop(.5, GOLD2); g.addColorStop(1, '#ffd36b');
  c.strokeStyle = g; c.lineWidth = 7; c.strokeRect(40, 40, W - 80, H - 80);
  c.lineWidth = 2; c.strokeRect(60, 60, W - 120, H - 120);
  c.fillStyle = GOLD; for (const [x, y] of [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]]) diamond(c, x, y, 16);
  c.fillStyle = '#0d3423'; for (const [x, y] of [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]]) diamond(c, x, y, 6);

  // En-tête
  c.fillStyle = GOLD; c.font = '600 32px Outfit, sans-serif'; spaced(c, 'BEAT THE CASINO', W / 2, 150, 9);
  const dip = t('Diplôme').toUpperCase();
  g = c.createLinearGradient(0, 180, 0, 300); g.addColorStop(0, '#ffe7a3'); g.addColorStop(.6, GOLD); g.addColorStop(1, GOLD2);
  c.fillStyle = g; const ds = fit(c, dip, 700, 132, 'Outfit, sans-serif', 860);
  c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 18; c.shadowOffsetY = 6; spaced(c, dip, W / 2, 290, ds * .06); c.restore();
  rule(c, 340, 300);

  const name = (d.name || '').trim();
  // positions verticales : avec ou sans nom
  const L = name ? { logo: 474, lr: 100, title: 702, sub: 754, by: 822, seal: 1034, sr: 100, line: 1182 } : { logo: 500, lr: 116, title: 738, sub: 792, seal: 968, sr: 112, line: 1136 };
  // Logo du jeu (carré arrondi entier) dans un cadre doré
  const ly = L.logo, lr = L.lr, x0 = W / 2 - lr, y0 = ly - lr, sz = lr * 2, rad = sz * 22 / 96;
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  c.save(); c.shadowColor = 'rgba(242,193,78,.5)'; c.shadowBlur = 60;
  c.fillStyle = '#0d3423'; rr(x0 - 14, y0 - 14, sz + 28, sz + 28, rad + 12); c.fill(); c.restore();
  c.strokeStyle = GOLD; c.lineWidth = 5; rr(x0 - 14, y0 - 14, sz + 28, sz + 28, rad + 12); c.stroke();
  if (img) {
    c.save(); rr(x0, y0, sz, sz, rad); c.clip();
    c.drawImage(img, x0, y0, sz, sz); c.restore();
  }

  // Jeu
  c.fillStyle = INK; fit(c, d.title, 700, 76, 'Outfit, sans-serif', 860); c.fillText(d.title, W / 2, L.title);
  c.fillStyle = MUT; fit(c, t('Examen de stratégie réussi'), 500, 34, 'Inter, sans-serif', 860); c.fillText(t('Examen de stratégie réussi'), W / 2, L.sub);

  // Nom (facultatif)
  if (name) {
    c.fillStyle = MUT; c.font = '500 28px Inter, sans-serif'; c.fillText(t('décerné à'), W / 2, L.by);
    c.fillStyle = GOLD; fit(c, name, 600, 68, 'Outfit, sans-serif', 820); c.fillText(name, W / 2, L.by + 74);
  }

  // Sceau du score
  const pct = (d.pct / 100).toLocaleString(loc(), { style: 'percent' });
  seal(c, W / 2, L.seal, L.sr, pct, t('Score'));
  c.fillStyle = INK; c.font = '500 30px Inter, sans-serif';
  const date = new Date(d.date).toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' });
  const line = t('{a} / {b} bonnes réponses', { a: d.ok, b: d.n }) + '  ·  ' + date;
  fit(c, line, 500, 30, 'Inter, sans-serif', 860); c.fillText(line, W / 2, L.line);

  // Pied : mention et adresse
  c.fillStyle = MUT; c.font = '500 24px Inter, sans-serif'; c.fillText(t('argent fictif · entraînement'), W / 2, 1234);
  c.fillStyle = GOLD; c.font = '600 25px Inter, sans-serif'; c.fillText(SITE.replace(/^https:\/\/|\/$/g, ''), W / 2, 1268);
  return cv;
}

export const toBlob = cv => new Promise(res => cv.toBlob(res, 'image/png'));

/** Partage le fichier PNG si le téléphone sait le faire, sinon télécharge l'image. Renvoie un message. */
export async function shareDiploma(blob, fname, text) {
  const file = new File([blob], fname, { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text, title: 'Beat the Casino' });
      return t('Partagé.');
    }
  } catch (e) { if (e && e.name === 'AbortError') return ''; }
  download(blob, fname);
  try { await navigator.clipboard.writeText(text); return t('Image téléchargée. Le texte est copié : colle-le avec l’image.'); } catch (e) { return t('Image téléchargée.'); }
}
export function download(blob, fname) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export const canShareFiles = () => {
  try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] })); } catch (e) { return false; }
};
