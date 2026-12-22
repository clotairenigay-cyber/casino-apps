// Navigation unique de l'appli : 4 onglets, toujours les mêmes, sur toutes les pages.
import { ic } from './icons.js';
import { t } from '../i18n.js';
import { dueCount } from '../go/rev.js';
import { claimable } from '../go/weekly.js';

/** [id, adresse, icône, nom, sous-pages du groupe « go »]. */
export const TABS = [
  ['home', '#accueil', 'home', t('Accueil'), []],
  ['cours', '#go-cours', 'book', t('Apprendre'), ['cours', 'review', 'exam']],
  ['daily', '#go-daily', 'calendar', t('Défi'), ['daily', 'rank']],
  ['me', '#go-me', 'star', t('Profil'), ['me', 'set']],
];
/** Onglet allumé pour une page. */
export const tabOf = (g, s) => (g !== 'go' ? 'home' : s === 'learn' ? 'cours' : (TABS.find(x => x[4].includes(s)) || TABS[0])[0]);

export function railHTML(cur) {
  const dot = { cours: dueCount(), me: claimable() };
  return `<nav class="rail" aria-label="${t('Menu principal')}"><a class="brand" href="#accueil" aria-label="${t('Accueil')}">BTC</a>
    ${TABS.map(([id, h, i, n]) => `<a href="${h}" class="tab" ${id === cur ? 'aria-current="page"' : ''}>${ic(i)}${n}${dot[id] ? `<i class="dot">${dot[id]}</i>` : ''}</a>`).join('')}</nav>`;
}
