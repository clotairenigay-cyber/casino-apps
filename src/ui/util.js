import { loc, lang, t } from '../i18n.js';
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
  const h = e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; fn(e); };
  document.addEventListener('keydown', h);
  return () => document.removeEventListener('keydown', h);
}

/** « Tu as choisi : … », sous le titre d'une correction. */
export const chose = name => `<p class="chose">${t('Tu as choisi : {b}', { b: name })}</p>`;

/** Première lettre en minuscule, pour un mot placé dans une phrase (en allemand, les noms gardent leur majuscule). */
export const low = s => (lang() === 'de' ? s : s.charAt(0).toLowerCase() + s.slice(1));
/** Titre d'une correction, le même partout : la bonne réponse, puis ce que la personne a choisi. raw : ne pas toucher à la première lettre. */
export function verdict(ok, good, mine, raw) {
  const f = x => (raw ? x : low(String(x)));
  return `<h2>${ok ? t('Bonne réponse : {a}', { a: f(good) }) : t('Non, il fallait {a}', { a: f(good) })}</h2>${ok ? '' : chose(f(mine))}`;
}

/** Remet la banque fictive au montant de départ (bouton neutre, sans gain mis en avant). */
export const bankBtn = (id = 'bankReset') => `<button class="reset" id="${id}">${t('Remettre la banque à 1 000')}</button>`;
/** Au-dessus de 1 000, le bouton ferait perdre des gains : il demande une seconde touche. */
export function wireBank(btn, get, reset) {
  let tm = 0;
  const calm = () => { clearTimeout(tm); tm = 0; btn.textContent = t('Remettre la banque à 1 000'); };
  btn.addEventListener('click', () => {
    if (get() > 1000 && !tm) { btn.textContent = t('Toucher encore pour confirmer'); tm = setTimeout(calm, 4000); return; }
    calm(); reset();
  });
}

/**
 * Quand une correction s'affiche, fait défiler juste assez pour garder les cartes au-dessus d'elle,
 * puis revient où on était à la main suivante. Renvoie la fonction pour arrêter.
 */
export function watchFb(view) {
  let y0 = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = y => scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
  const look = () => {
    const fb = view.querySelector('.dock .fb.show');
    if (!fb) { if (y0 !== null) { go(y0); y0 = null; } return; }
    if (y0 !== null) return;
    const dk = fb.closest('.dock'), tb = view.querySelector('.table'), rail = document.querySelector('.rail');
    const low = rail && innerWidth < 900 ? rail.getBoundingClientRect().top : innerHeight;
    const over = getComputedStyle(dk).position === 'sticky'
      ? (tb ? tb.getBoundingClientRect().bottom + 6 - dk.getBoundingClientRect().top : 0)
      : dk.getBoundingClientRect().bottom + 8 - low;
    if (over > 1) { y0 = scrollY; go(y0 + over); }
  };
  // Grand texte : la table peut dépasser sous les boutons dès l'arrivée ; on la remonte une fois.
  if (document.documentElement.classList.contains('big')) requestAnimationFrame(() => {
    const dk = view.querySelector('.drill .dock'), tb = view.querySelector('.table');
    if (!dk || !tb || getComputedStyle(dk).position !== 'sticky') return;
    const over = tb.getBoundingClientRect().bottom + 6 - dk.getBoundingClientRect().top;
    if (over > 1 && over < 160) scrollTo(0, scrollY + over);
  });
  const mo = new MutationObserver(look);
  mo.observe(view, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  return () => mo.disconnect();
}
