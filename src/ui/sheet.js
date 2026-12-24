// Feuille d'information (bas de l'écran sur téléphone, centrée sur ordinateur).
import { layer, unlayer, modal } from './layer.js';
import { t } from '../i18n.js';

let cur = null;
export function closeSheet() { if (cur) cur(); }
export function openSheet(title, html) {
  if (cur) cur(true);
  const el = document.createElement('div');
  el.className = 'acc-ov';
  el.innerHTML = `<div class="acc-sheet" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="acc-hd"><h2>${title}</h2><button class="ghost" data-x>${t('Fermer')}</button></div>${html}</div>`;
  const gone = () => { if (cur) cur(true); }; // Retour ou changement de page
  const key = e => {
    e.stopImmediatePropagation(); // les touches du jeu attendent la fermeture
    if (e.key === 'Escape') closeSheet();
  };
  cur = keep => {
    cur = null; if (!keep) unlayer(); el.remove(); removeEventListener('keydown', key, true); removeEventListener('hashchange', gone);
    free();
  };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-x]')) closeSheet(); });
  document.body.appendChild(el); const free = modal(el); // avant « key », qui bloque les autres écouteurs
  addEventListener('keydown', key, true); addEventListener('hashchange', gone); layer(gone);
  el.querySelector('[data-x]').focus({ preventScroll: true });
}
