import { loc, lang } from '../i18n.js';
export const sleep = ms => new Promise(res => setTimeout(res, ms));
const fmt = n => Math.abs(n).toLocaleString(loc(), { maximumFractionDigits: 2 });
export const sgn = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString(loc(), { maximumFractionDigits: 1 });
export const money = n => (n < 0 ? '−' : '') + (lang() === 'en' ? '$' + fmt(n) : fmt(n) + ' $');
export const num = n => n.toLocaleString(loc());
/** Lit un entier tapé, en acceptant le vrai signe moins. */
export const readInt = s => parseInt(String(s).replace('−', '-').replace(',', '.'), 10);
export const readNum = s => parseFloat(String(s).replace('−', '-').replace(',', '.'));

/** Groupe de boutons à choix unique lié à une clé de st. */
export function chips(el, list, get, set) {
  const draw = () => { el.innerHTML = list.map(([v, n]) => `<button class="chip" data-v="${v}" aria-pressed="${get() === v}">${n}</button>`).join(''); };
  draw();
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    set(list.find(x => String(x[0]) === b.dataset.v)[0]); draw();
  });
  return draw;
}

/** Ajoute un écouteur de clavier ; renvoie la fonction pour le retirer. */
export function onKey(fn) {
  const h = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; fn(e); };
  document.addEventListener('keydown', h);
  return () => document.removeEventListener('keydown', h);
}
