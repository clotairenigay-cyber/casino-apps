// Feuille d'information (bas de l'écran sur téléphone, centrée sur ordinateur).
import { t } from '../i18n.js';

let cur = null;
export function closeSheet() { if (cur) cur(); }
export function openSheet(title, html) {
  closeSheet();
  const back = document.activeElement, el = document.createElement('div');
  el.className = 'acc-ov';
  el.innerHTML = `<div class="acc-sheet" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="acc-hd"><h2>${title}</h2><button class="ghost" data-x>${t('Fermer')}</button></div>${html}</div>`;
  const key = e => {
    e.stopImmediatePropagation(); // les touches du jeu attendent la fermeture
    if (e.key === 'Escape') closeSheet();
    else if (e.key === 'Tab') { e.preventDefault(); el.querySelector('[data-x]').focus(); }
  };
  cur = () => {
    cur = null; el.remove(); removeEventListener('keydown', key, true); removeEventListener('hashchange', closeSheet);
    if (back && back.isConnected) back.focus({ preventScroll: true });
  };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-x]')) closeSheet(); });
  addEventListener('keydown', key, true); addEventListener('hashchange', closeSheet);
  document.body.appendChild(el);
  el.querySelector('[data-x]').focus({ preventScroll: true });
}
