// Thème (auto, sombre, clair) et taille du texte (normale, grande).
// Les couleurs du thème clair et la taille du texte sont dans styles/look.css.
import { st } from '../state.js';

const BAR = { dark: '#0b2e1f', light: '#f4f1e8' };
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;
let wired = false;

/** Thème réellement affiché : 'auto' suit le réglage du téléphone. */
export const shownTheme = () => {
  const th = st.theme || 'auto';
  return th === 'auto' ? (mq && mq.matches ? 'light' : 'dark') : th;
};

/** Applique st.theme ('auto'|'dark'|'light') et st.textSize ('n'|'l'), sans recharger. */
export function applyLook() {
  const html = document.documentElement, th = shownTheme();
  html.classList.toggle('light', th === 'light');
  html.classList.toggle('big', st.textSize === 'l');
  html.style.colorScheme = th;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
  meta.content = BAR[th];
  if (wired) return;
  wired = true;
  // Le téléphone change de thème (le soir, par exemple) : on suit si le réglage est sur Auto.
  if (mq) (mq.addEventListener ? mq.addEventListener('change', applyLook) : mq.addListener(applyLook));
  // Pas d'animation pour les réponses au clavier, répétées des centaines de fois.
  addEventListener('keydown', e => { if (!e.repeat && !e.metaKey && !e.ctrlKey) html.classList.add('kbd'); }, true);
  addEventListener('pointerdown', () => html.classList.remove('kbd'), true);
  // Cascade des jeux de l'accueil : à la première ouverture seulement.
  html.classList.add('intro');
  setTimeout(() => html.classList.remove('intro'), 1400);
}
