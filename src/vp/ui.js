import { RANKS, SUITS, CATS, PAYTABLES, tableById, rankOf, suitOf } from './engine.js';
import { loc } from '../i18n.js';

const NAMES = { A: 'As', J: 'Valet', Q: 'Dame', K: 'Roi' };

/** Les 5 cartes, cliquables. held = masque des cartes gardées ; best = masque à souligner. */
export function handH(hand, held, { game, best = -1, anim = false, back = false } = {}) {
  return hand.map((c, i) => {
    if (back) return `<button class="vcard"><div class="card back${anim ? ' new' : ''}"></div><span class="hold">&nbsp;</span></button>`;
    const r = RANKS[rankOf(c)], s = SUITS[suitOf(c)], red = s === '♥' || s === '♦';
    const wild = game === 'deuces' && rankOf(c) === 0;
    const on = held >> i & 1, isBest = best >= 0 && (best >> i & 1);
    return `<button class="vcard${on ? ' on' : ''}${best >= 0 ? (isBest ? ' best' : ' notbest') : ''}" data-i="${i}" aria-pressed="${!!on}" aria-label="${NAMES[r] || r} ${s}${on ? ', gardée' : ''}">
      <div class="card${red ? ' red' : ''}${wild ? ' wild' : ''}${anim ? ' new' : ''}" style="animation-delay:${anim ? i * 60 : 0}ms"><div class="tl">${r}<i>${s}</i></div><div class="mid">${s}</div>${wild ? '<em class="wl">JOKER</em>' : ''}</div>
      <span class="hold">${on ? 'GARDÉE' : '&nbsp;'}</span></button>`;
  }).join('');
}

/** Table de paiement pour une mise de 5 crédits. win = index de catégorie gagnante. */
export function payH(tableId, win = -1) {
  const t = tableById(tableId), cats = CATS[t.game];
  return `<table class="pay"><caption>${t.name} · mise de 5</caption><tbody>${cats.map((n, i) => `<tr class="${i === win ? 'win' : ''}"><th>${n}</th><td>${(t.pay[i] * 5).toLocaleString(loc())}</td></tr>`).join('')}</tbody></table>`;
}

/** Choix de la table de paiement, regroupées par jeu. */
export function tableChips(current) {
  return ['job', 'bonus', 'deuces'].map(g => `<div class="chips" style="margin-bottom:6px">${PAYTABLES.filter(t => t.game === g).map(t => `<button class="chip" data-table="${t.id}" aria-pressed="${t.id === current}">${t.name.replace('Jacks or Better ', 'JoB ').replace('Deuces Wild ', 'DW ')}</button>`).join('')}</div>`).join('');
}

export const fmtEv = x => (x * 5).toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
