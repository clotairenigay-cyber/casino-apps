import { RANKS, SUITS, CATS, PAYTABLES, tableById, rankOf, suitOf } from './engine.js';
import { loc, t } from '../i18n.js';

const NAMES = { A: t('As'), J: t('Valet'), Q: t('Dame'), K: t('Roi') };

/** Nom affiché d'une table : les noms anglais restent tels quels, seuls les deux noms en partie français se traduisent. */
export const tName = tb => (tb.id === 'dw-full' || tb.id === 'dw-nsud' ? t(tb.name) : tb.name);

/** Décrit une tenue en mots : « Garder K♠ Q♠ » ou « Tout jeter ». */
export function holdText(hand, mask) {
  const k = []; for (let i = 0; i < 5; i++) if (mask >> i & 1) k.push(RANKS[hand[i] >> 2] + SUITS[hand[i] & 3]);
  return k.length ? (k.length === 5 ? t('Tout garder') : t('Garder {c}', { c: k.join(' ') })) : t('Tout jeter');
}

/** Les 5 cartes, cliquables. held = masque des cartes gardées ; best = masque à souligner. */
export function handH(hand, held, { game, best = -1, anim = false, back = false } = {}) {
  return hand.map((c, i) => {
    if (back) return `<button class="vcard"><div class="card back${anim ? ' new' : ''}"></div><span class="hold">&nbsp;</span></button>`;
    const r = RANKS[rankOf(c)], s = SUITS[suitOf(c)], red = s === '♥' || s === '♦';
    const wild = game === 'deuces' && rankOf(c) === 0;
    const on = held >> i & 1, isBest = best >= 0 && (best >> i & 1);
    return `<button class="vcard${on ? ' on' : ''}${best >= 0 ? (isBest ? ' best' : ' notbest') : ''}" data-i="${i}" aria-pressed="${!!on}" aria-label="${on ? t('{c}, gardée', { c: `${NAMES[r] || r} ${s}` }) : `${NAMES[r] || r} ${s}`}">
      <div class="card${red ? ' red' : ''}${wild ? ' wild' : ''}${anim ? ' new' : ''}" style="animation-delay:${anim ? i * 60 : 0}ms"><div class="tl">${r}<i>${s}</i></div><div class="mid">${s}</div>${wild ? `<em class="wl">${t('JOKER')}</em>` : ''}</div>
      <span class="hold">${on ? t('GARDÉE') : '&nbsp;'}</span></button>`;
  }).join('');
}

/** Table de paiement pour une mise de 5 crédits. win = index de catégorie gagnante. */
export function payH(tableId, win = -1) {
  const tb = tableById(tableId), cats = CATS[tb.game];
  return `<table class="pay"><caption>${t('{name} · mise de 5', { name: tName(tb) })}</caption><tbody>${cats.map((n, i) => `<tr class="${i === win ? 'win' : ''}"><th>${t(n)}</th><td>${(tb.pay[i] * 5).toLocaleString(loc())}</td></tr>`).join('')}</tbody></table>`;
}

/** Une machine jugée en deux mots, par rapport aux autres du même jeu. */
const verdict = tb => {
  const best = Math.max(...PAYTABLES.filter(x => x.game === tb.game).map(x => x.ret));
  return tb.ret === best ? t('la meilleure') : tb.ret < 98 ? t('à éviter') : t('correcte');
};
/** Choix de la machine, regroupées par jeu. */
export function tableChips(current) {
  return [['job', 'Jacks or Better'], ['bonus', 'Bonus Poker'], ['deuces', 'Deuces Wild']].map(([g, n]) => `<h3>${n}</h3><div class="chips">${PAYTABLES.filter(tb => tb.game === g).map(tb => `<button class="chip mch" data-table="${tb.id}" aria-pressed="${tb.id === current}">${tName(tb).replace('Jacks or Better ', '').replace('Deuces Wild ', '')}<small>${verdict(tb)}</small></button>`).join('')}</div>`).join('');
}

export const fmtEv = x => (x * 5).toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
