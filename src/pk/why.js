// Texas Hold'em avant le flop : pourquoi relancer ou se coucher, selon la place (exercice, défi, examen, révision).
import { handName } from './ui.js';
import { POS, inRange } from './ranges.js';
import { classOf } from './cards.js';
import { t } from '../i18n.js';

export function preWhy(pos, h) {
  const cls = classOf(...h), n = handName(h), from = POS.find(x => inRange(x[0], cls)), ok = inRange(pos, cls);
  if (!from) return t('{h} : trop faible, même au bouton.', { h: n });
  if (pos === 'sb') return ok ? t('{h} : assez forte pour relancer en petite blinde, même si tu joueras hors de position.', { h: n })
    : t('{h} : au bouton oui, mais pas en petite blinde. Tu jouerais hors de position après le flop.', { h: n });
  return ok ? t('{h} : on relance dès la place « {p} ».', { h: n, p: from[1] }) : t('{h} : trop tôt ici. On relance seulement à partir de la place « {p} ».', { h: n, p: from[1] });
}
