// Écarts de stratégie selon le compte réel (sabot de 6 à 8 paquets, indices Hi-Lo de référence).
// Chaque écart : à partir de l'indice (compte réel ≥ idx), on joue `above`, sinon `below`.
import { handValue } from '../bj/cards.js';
import { t } from '../i18n.js';

export const DEVS = [
  { id: 'ins', set: 'I18', label: t('Assurance'), up: 11, ins: true, idx: 3, above: 'I', below: 'N' },
  { id: '16v10', set: 'I18', label: t('16 contre 10'), tot: 16, up: 10, idx: 0, above: 'S', below: 'H' },
  { id: '15v10', set: 'I18', label: t('15 contre 10'), tot: 15, up: 10, idx: 4, above: 'S', below: 'H' },
  { id: 'TTv5', set: 'I18', label: t('10-10 contre 5'), pair: 10, up: 5, idx: 5, above: 'P', below: 'S' },
  { id: 'TTv6', set: 'I18', label: t('10-10 contre 6'), pair: 10, up: 6, idx: 4, above: 'P', below: 'S' },
  { id: '10v10', set: 'I18', label: t('10 contre 10'), tot: 10, up: 10, idx: 4, above: 'D', below: 'H' },
  { id: '12v3', set: 'I18', label: t('12 contre 3'), tot: 12, up: 3, idx: 2, above: 'S', below: 'H' },
  { id: '12v2', set: 'I18', label: t('12 contre 2'), tot: 12, up: 2, idx: 3, above: 'S', below: 'H' },
  { id: '11vA', set: 'I18', label: t('11 contre As'), tot: 11, up: 11, idx: 1, above: 'D', below: 'H' },
  { id: '9v2', set: 'I18', label: t('9 contre 2'), tot: 9, up: 2, idx: 1, above: 'D', below: 'H' },
  { id: '10vA', set: 'I18', label: t('10 contre As'), tot: 10, up: 11, idx: 4, above: 'D', below: 'H' },
  { id: '9v7', set: 'I18', label: t('9 contre 7'), tot: 9, up: 7, idx: 3, above: 'D', below: 'H' },
  { id: '16v9', set: 'I18', label: t('16 contre 9'), tot: 16, up: 9, idx: 5, above: 'S', below: 'H' },
  { id: '13v2', set: 'I18', label: t('13 contre 2'), tot: 13, up: 2, idx: -1, above: 'S', below: 'H' },
  { id: '12v4', set: 'I18', label: t('12 contre 4'), tot: 12, up: 4, idx: 0, above: 'S', below: 'H' },
  { id: '12v5', set: 'I18', label: t('12 contre 5'), tot: 12, up: 5, idx: -2, above: 'S', below: 'H' },
  { id: '12v6', set: 'I18', label: t('12 contre 6'), tot: 12, up: 6, idx: -1, above: 'S', below: 'H' },
  { id: '13v3', set: 'I18', label: t('13 contre 3'), tot: 13, up: 3, idx: -2, above: 'S', below: 'H' },
  { id: '14v10', set: 'Fab 4', label: t('14 contre 10 (abandon)'), tot: 14, up: 10, idx: 3, above: 'R', below: 'H', surr: true },
  { id: '15v10s', set: 'Fab 4', label: t('15 contre 10 (abandon)'), tot: 15, up: 10, idx: 0, above: 'R', below: 'H', surr: true },
  { id: '15v9', set: 'Fab 4', label: t('15 contre 9 (abandon)'), tot: 15, up: 9, idx: 2, above: 'R', below: 'H', surr: true },
  { id: '15vA', set: 'Fab 4', label: t('15 contre As (abandon)'), tot: 15, up: 11, idx: 1, above: 'R', below: 'H', surr: true },
];

export const devAction = (d, tc) => (tc >= d.idx ? d.above : d.below);

/**
 * Écart qui s'applique à une vraie main de la partie, ou null.
 * o = {canD, canP, canR}. Renvoie { a, d } avec l'action à jouer et l'écart.
 */
export function devFor(cards, upV, tc, o) {
  const { t, soft } = handValue(cards);
  for (const d of DEVS) {
    if (d.ins || d.up !== upV) continue;
    if (d.pair) { if (!(o.canP && cards[0].v === 10 && cards[1].v === 10)) continue; }
    else if ((o.canP && cards[0].v !== 5) || soft || t !== d.tot) continue;
    // Avec l'abandon permis, 16 et 15 contre 10 relèvent de l'abandon (stratégie de base et Fab 4).
    if (o.canR && (d.id === '16v10' || d.id === '15v10')) continue;
    if (d.surr && !o.canR) continue;
    let a = devAction(d, tc);
    if (a === 'D' && !o.canD) a = 'H';
    if (a === 'R' && !o.canR) a = 'H';
    return { a, d };
  }
  return null;
}
