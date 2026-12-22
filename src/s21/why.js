// Spanish 21 : la ligne de la charte pour la main jouée, puis une raison propre à cette décision.
// Utilisé par l'exercice, le défi du jour et la révision.
import { UPV, UPN, s21Best } from './strat.js';
import { ACT, ruleBy } from '../bj/strategy.js';
import { t } from '../i18n.js';

/** Chance de dépasser 21 en tirant une carte sur un total dur (paquet espagnol : As à 9, Valet, Dame, Roi). */
export function bust(tot) {
  let n = 0;
  for (let v = 1; v <= 9; v++) if (tot + v > 21) n++;
  return (tot + 10 > 21 ? n + 3 : n) / 12;
}
export const s21Rule = (h, best = s21Best) => ruleBy(i => best(h.t, h.soft, h.n, UPV[i], h.pair));

function reason(h, a, up, best) {
  const u = UPN[UPV.indexOf(up)], p = Math.round(bust(h.t) * 100), weak = up >= 2 && up <= 6;
  if (h.n >= 3 && a === 'H') {
    const two = best(h.t, h.soft, 2, up, null);
    if (two === 'S') return t('Avec 2 cartes, il faudrait rester. Avec {n} cartes, tu es plus près du bonus du 21 à 5 cartes : tirer devient meilleur.', { n: h.n });
    if (two === 'D') return t('Avec 2 cartes, il faudrait doubler. Avec {n} cartes, tirer garde ta chance au bonus du 21 à 5 cartes, que doubler te ferait perdre.', { n: h.n });
  }
  if (a === 'R') return t('En jouant cette main, tu perdrais en moyenne plus de la moitié de ta mise. Abandonner t’en rend la moitié.');
  if (a === 'P') {
    if (h.pair === 1) return t('Deux As ensemble ne font que 12. Séparés, chaque main part de 11.');
    if (h.pair === 8) return t('Deux 8 font 16, la pire main. Séparés, chaque main repart de 8.');
    return t('Deux mains qui partent de {v} valent mieux qu’une seule à {t}.', { v: h.pair, t: h.t });
  }
  if (a === 'D') return t('Contre {u}, c’est toi le favori : tu mets plus d’argent au bon moment.', { u }) + (h.n >= 3 ? ' ' + t('Au Spanish 21, tu peux doubler avec n’importe quel nombre de cartes.') : '');
  if (a === 'S') {
    if (h.soft) return t('{t} est déjà un bon total : une carte de plus le ferait baisser plus souvent que monter.', { t: h.t });
    if (h.t >= 17) return t('Avec {t}, tirer te ferait dépasser environ {p} % du temps.', { t: h.t, p });
    return t('Le croupier montre {u}, une carte faible : il peut dépasser. Toi, tirer te ferait dépasser environ {p} % du temps.', { u, p });
  }
  if (h.soft) return t('L’As peut compter 1 : une carte de plus ne te fait jamais dépasser. Tu peux chercher mieux sans risque immédiat.');
  if (h.t <= 11) return t('Aucune carte ne peut te faire dépasser : tire.') + (h.t >= 9 && h.n === 2 ? ' ' + t('Sans les 10 dans le paquet, doubler rapporte moins ici.') : '');
  if (weak) return t('Sans les 10, tirer ne te fait dépasser qu’environ {p} % du temps, et le croupier dépasse moins souvent aussi : rester ne suffit pas.', { p });
  return t('Le croupier montre {u}, une carte forte : rester sur {t} perdrait trop souvent. Tirer fait dépasser environ {p} % du temps, mais coûte moins cher.', { u, t: h.t, p });
}
/** best : fonction de décision (par défaut les règles choisies par le joueur ; le défi du jour impose H17). */
export function s21Why(h, a, up, label, best = s21Best) {
  return `<b>${t('{h} contre {u} :', { h: label, u: UPN[UPV.indexOf(up)] })}</b> ${s21Rule(h, best)}<br>${reason(h, a, up, best)}`;
}
