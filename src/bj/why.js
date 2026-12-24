// Blackjack : la règle de la main jouée, puis une raison propre à cette décision.
// Une seule source pour l'exercice, la partie, le défi, l'examen et la révision.
import { UP, UPL, best, code, rule } from './strategy.js';
import { t } from '../i18n.js';

/** Chance de dépasser 21 en tirant une carte sur un total dur (paquet normal : 4 valeurs sur 13 comptent 10). */
export function bust(tot) {
  let n = 0;
  for (let v = 1; v <= 9; v++) if (tot + v > 21) n++;
  return (tot + 10 > 21 ? n + 4 : n) / 13;
}
/** Nom d'une situation { t : h dur, s souple, p paire ; v }. */
export const bjLabel = q => (q.t === 'p' ? (q.v === 11 ? t('Paire d’As') : t('Paire de {v}', { v: q.v })) : q.t === 's' ? t('As-{v} ({n} souple)', { v: q.v, n: 11 + q.v }) : t('{v} dur', { v: q.v }));

/** Raison, vraie pour cette main et cette bonne réponse a. q = { t, v, up }. */
export function bjReason(q, a, rules = {}) {
  const ui = UP.indexOf(q.up), u = UPL[ui], soft = q.t === 's', pair = q.t === 'p';
  const tot = soft ? 11 + q.v : pair ? (q.v === 11 ? 12 : 2 * q.v) : q.v, p = Math.round(bust(tot) * 100);
  const raw = soft && q.v < 2 ? 'H' : code(q.t, q.v, ui, rules), out = [];
  if (a === 'R') return t('En jouant cette main, tu perdrais en moyenne plus de la moitié de ta mise. Abandonner t’en rend la moitié.');
  if (a === 'P') out.push(q.v === 11 ? t('Deux As ensemble ne font que 12. Séparés, chaque main part de 11.') : q.v === 8 ? t('Deux 8 font 16, la pire main. Séparés, chaque main repart de 8.') : t('Deux mains qui partent de {v} valent mieux qu’une seule à {t}.', { v: q.v, t: tot }));
  else {
    if (a === 'D') out.push(t('Contre {u}, c’est toi le favori : tu mets plus d’argent au bon moment.', { u }) + (raw === 'd' ? ' ' + t('Si tu ne peux pas doubler (3 cartes ou plus), reste.') : ''));
    else if (a === 'S') {
      if (soft) out.push(t('{t} est déjà un bon total : une carte de plus le ferait baisser plus souvent que monter.', { t: tot }));
      else if (tot >= 17) out.push(t('Avec {t}, tirer te ferait dépasser environ {p} % du temps.', { t: tot, p }));
      else out.push(t('Le croupier montre {u}, une carte faible : il peut dépasser. Toi, tirer te ferait dépasser environ {p} % du temps.', { u, p }));
    } else if (soft) out.push((q.v === 7 ? t('Contre {u}, 18 perd plus souvent qu’il ne gagne.', { u }) + ' ' : '') + t('L’As peut compter 1 : une carte de plus ne te fait jamais dépasser. Tu peux chercher mieux sans risque immédiat.'));
    else if (tot <= 11) out.push(t('Aucune carte ne peut te faire dépasser : tire.') + (tot >= 9 && raw !== 'D' ? ' ' + t('Doubler rapporterait moins ici : tu ne recevrais qu’une seule carte.') : ''));
    else if (q.up <= 6) out.push(t('Contre {u}, le croupier ne dépasse pas assez souvent pour rester sur {t}. Seul un 10 ou une figure te fait dépasser (environ {p} %).', { u, t: tot, p }));
    else out.push(t('Le croupier montre {u}, une carte forte : rester sur {t} perdrait trop souvent. Tirer fait dépasser environ {p} % du temps, mais coûte moins cher.', { u, t: tot, p }));
    if (pair) out.push(t('Séparer donnerait deux mains qui partent de {v} : ici, ça rapporte moins.', { v: q.v }));
  }
  if (!rules.surr && /[Rrp]/.test(raw)) out.push(t('Si l’abandon était permis, il faudrait abandonner ici.'));
  return out.join(' ');
}
/** « 16 dur contre 10 : règle » puis la raison. */
export function bjWhy(q, a, rules = {}) {
  return `<b>${t('{h} contre {u} :', { h: bjLabel(q), u: UPL[UP.indexOf(q.up)] })}</b> ${rule(q.t, q.v, rules)}<br>${bjReason(q, a, rules)}`;
}
/** Situation { t, v, up } d'une main de la table. */
export const handQ = (cards, soft, tot, up, canP) => (canP ? { t: 'p', v: cards[0].v, up } : soft ? { t: 's', v: tot - 11, up } : { t: 'h', v: tot, up });
/** Clé de révision, ou null si la même main rejouée avec 2 cartes aurait une autre réponse (doublement ou abandon impossible, écart au compte). */
export function bjKey(q, a, rules = {}) {
  if (q.t === 's' && (q.v < 2 || q.v > 9) || q.t === 'h' && (q.v < 5 || q.v > 20)) return null;
  return best(q.t, q.v, UP.indexOf(q.up), rules) === a ? `bj|${q.t}${q.v}|${q.up}` : null;
}
