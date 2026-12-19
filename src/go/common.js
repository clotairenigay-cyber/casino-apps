// Outils partagés par le défi du jour et l'examen : mains de stratégie tirées d'un générateur donné.
import { UP, UPL, ACT, best, rule } from '../bj/strategy.js';
import { t } from '../i18n.js';

const pickW = (w, rnd) => { let s = 0; for (const k in w) s += w[k]; let x = rnd() * s; for (const k in w) { x -= w[k]; if (x < 0) return +k; } return +Object.keys(w)[0]; };
const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10, 11];

/** Une situation de stratégie : type (h dur, s souple, p paire), valeur, carte du croupier. */
export function stratQ(rnd) {
  const t = ['h', 'h', 's', 'p'][Math.floor(rnd() * 4)];
  let v;
  if (t === 'h') v = pickW({ 8: 1, 9: 3, 10: 3, 11: 3, 12: 4, 13: 3, 14: 3, 15: 4, 16: 5, 17: 1 }, rnd);
  else if (t === 's') v = 2 + Math.floor(rnd() * 8);
  else v = 2 + Math.floor(rnd() * 10);
  const up = UPS[Math.floor(rnd() * UPS.length)];
  let cards;
  if (t === 'p') cards = [v, v];
  else if (t === 's') cards = [11, v];
  else { const o = []; for (let a = 2; a <= 10; a++) { const b = v - a; if (b > a && b <= 10) o.push([a, b]); } cards = o[Math.floor(rnd() * o.length)]; }
  return { t, v, up, ui: UP.indexOf(up), cards };
}
export const stratLabel = q => q.t === 'p' ? (q.v === 11 ? t('Paire d’As') : t('Paire de {v}', { v: q.v })) : q.t === 's' ? t('As-{v} ({n} souple)', { v: q.v, n: 11 + q.v }) : t('{v} dur', { v: q.v });
/** Règles fixes et égales pour tous : croupier reste sur 17 souple, pas d'abandon. */
export const FIXED = {};
export const answerOf = q => best(q.t, q.v, q.ui, FIXED);
export const explain = q => `<b>${t('{h} contre {u} :', { h: stratLabel(q), u: UPL[q.ui] })}</b> ${rule(q.t, q.v, FIXED)}`;
export const actName = a => ACT[a][0];

export const fmtTime = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/** Partage le texte (feuille de partage du téléphone, sinon presse-papiers). */
export async function share(text) {
  try { if (navigator.share) { await navigator.share({ text }); return t('Partagé.'); } } catch (e) { return ''; }
  try { await navigator.clipboard.writeText(text); return t('Copié : colle-le où tu veux.'); } catch (e) { return text; }
}
