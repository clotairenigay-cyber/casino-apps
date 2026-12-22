import { ACT } from './strategy.js';
import { SU, rnd, hilo } from './cards.js';
import { st, save } from '../state.js';
import { t, lang } from '../i18n.js';

export const KEYS = lang() === 'fr' ? { t: 'H', h: 'H', r: 'S', d: 'D', s: 'P', a: 'R' } : { h: 'H', s: 'S', d: 'D', p: 'P', r: 'R' };

/** Carte affichée à partir d'une valeur seule (exercice). */
export function cardV(v) {
  const r = v === 11 ? 'A' : v === 10 ? ['10', 'J', 'Q', 'K'][rnd(4)] : String(v);
  return { r, s: SU[rnd(4)], v, anim: true };
}

const FACE = { A: t('As'), J: t('Valet'), Q: t('Dame'), K: t('Roi') }, SUIT = { '♠': t('pique'), '♥': t('cœur'), '♦': t('carreau'), '♣': t('trèfle') };
/** « Roi de pique » : pour les lecteurs d'écran. */
export const cardName = (r, s) => t('{r} de {s}', { r: FACE[r] || r, s: SUIT[s] });

export function cardH(c, badge = false) {
  if (c.hidden) return `<div class="card back${c.anim ? ' new' : ''}"></div>`;
  const red = c.s === '♥' || c.s === '♦', hv = hilo(c.v);
  const b = badge ? `<em class="hl ${hv > 0 ? 'p' : hv < 0 ? 'm' : 'z'}">${hv > 0 ? '+1' : hv < 0 ? '−1' : '0'}</em>` : '';
  return `<div class="card${red ? ' red' : ''}${c.anim ? ' new' : ''}" role="img" aria-label="${cardName(c.r, c.s)}"><div class="tl" aria-hidden="true">${c.r}<i>${c.s}</i></div><div class="mid" aria-hidden="true">${c.s}</div>${b}</div>`;
}

/** Boutons de décision, tous de même poids (un simple liseré rappelle la couleur de la charte).
 *  off(a) : vrai = grisé pour cette main, 'hide' = interdit par les règles, donc pas affiché. */
export function actBtns(off) {
  return ['H', 'S', 'D', 'P', 'R'].map(a => [a, off(a)]).filter(([, o]) => o !== 'hide')
    .map(([a, o]) => `<button data-a="${a}" style="--a:${ACT[a][2]}" ${o ? 'disabled' : ''}>${ACT[a][0]}<small class="k">${ACT[a][1]}</small></button>`).join('');
}

/** Boîte des règles de table (H17, abandon) + remise à zéro des stats. */
export function rulesBox(el, onChange) {
  el.innerHTML = `<h2>${t('Règles de la table')}</h2>
  <label class="tog">${t('Le croupier tire sur 17 souple (H17)')}<input type="checkbox" data-r="h17" ${st.h17 ? 'checked' : ''}></label>
  <label class="tog">${t('Abandon permis (late surrender)')}<input type="checkbox" data-r="surr" ${st.surr ? 'checked' : ''}></label>
  <p class="small">${t('Toujours supposé : doubler sur 2 cartes et après séparation, le croupier vérifie s’il a un blackjack, blackjack payé 3 pour 2.')} <button class="reset" data-reset>${t('Remettre les stats à zéro')}</button></p>`;
  el.addEventListener('change', e => { const k = e.target.dataset.r; if (k) { st[k] = e.target.checked; save(); onChange && onChange(); } });
  el.addEventListener('click', e => {
    const btn = e.target.closest('[data-reset]');
    if (!btn) return;
    // Confirmation dans la page : les fenêtres système sont bloquées dans certains contextes.
    if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = t('Toucher encore pour tout effacer'); setTimeout(() => { delete btn.dataset.armed; btn.textContent = t('Remettre les stats à zéro'); }, 4000); return; }
    Object.assign(st, { cat: {}, ok: 0, n: 0, streak: 0, best: 0, err: {}, rDec: 0, rOk: 0, cQ: 0, cOk: 0, deckBest: {}, deckN: 0, deckOk: 0, tcN: 0, tcOk: 0, tcStreak: 0, bjSet: null });
    save(); onChange && onChange();
  });
}
