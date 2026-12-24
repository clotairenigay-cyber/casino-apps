import { cardH } from '../bj/render.js';
import { view, rk, su, RN, classOf } from './cards.js';
import { loc, t } from '../i18n.js';

/** Cartes (nombres 0-51) ; null = carte cachée. */
export const cardsH = (list, anim = false) => list.map(c => c == null ? `<div class="card back${anim ? ' new' : ''}"></div>` : cardH(view(c, anim))).join('');
/** Boutons de choix : [[valeur, libellé, couleur?, petit texte?]]. */
export const choiceH = list => list.map(([v, n, col, sm]) => `<button data-c="${v}" style="--a:${col || 'transparent'}">${n}${sm ? `<small>${sm}</small>` : ''}</button>`).join('');
/** Marque la bonne réponse et grise les autres. */
export function mark(el, good) {
  el.querySelectorAll('button[data-c]').forEach(b => { b.disabled = true; b.classList.add(b.dataset.c === String(good) ? 'ok' : 'no'); });
}
const face = c => (rk(c) > 8 ? t(RN[rk(c)]) : RN[rk(c)]);
/** Une main de 2 cartes en mots, suivie de son nom de poker : « Roi-10, couleurs différentes (KTo) ». */
export function handWords(h) {
  const [a, b] = rk(h[0]) >= rk(h[1]) ? h : [h[1], h[0]];
  return `${face(a)}-${face(b)}, ${rk(a) === rk(b) ? t('une paire') : su(a) === su(b) ? t('même couleur') : t('couleurs différentes')} (${classOf(...h)})`;
}
/** La même main sans le code : « Roi-10, couleurs différentes ». */
export const handName = h => handWords(h).replace(/ \([^)]*\)$/, '');
export const pct = (x, d = 0) => (x * 100).toLocaleString(loc(), { maximumFractionDigits: d, minimumFractionDigits: d }) + '\u00a0%';
