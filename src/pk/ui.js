import { cardH } from '../bj/render.js';
import { view } from './cards.js';
import { loc } from '../i18n.js';

/** Cartes (nombres 0-51) ; null = carte cachée. */
export const cardsH = (list, anim = false) => list.map(c => c == null ? `<div class="card back${anim ? ' new' : ''}"></div>` : cardH(view(c, anim))).join('');
/** Boutons de choix : [[valeur, libellé, couleur?, petit texte?]]. */
export const choiceH = list => list.map(([v, n, col, sm]) => `<button data-c="${v}" style="background:${col || 'var(--H)'}">${n}${sm ? `<small>${sm}</small>` : ''}</button>`).join('');
/** Marque la bonne réponse et grise les autres. */
export function mark(el, good) {
  el.querySelectorAll('button[data-c]').forEach(b => { b.disabled = true; b.classList.add(b.dataset.c === String(good) ? 'ok' : 'no'); });
}
export const pct = (x, d = 0) => (x * 100).toLocaleString(loc(), { maximumFractionDigits: d, minimumFractionDigits: d }) + ' %';
