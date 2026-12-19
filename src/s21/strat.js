// Stratégie de base du Spanish 21 (calculée par tools/s21-strategy.py).
import { S21 } from './data.js';
import { st } from '../state.js';

export const UPV = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
export const UPN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
const tab = () => S21[st.s21s17 ? 's17' : 'h17'];

/** Action ('H','S','D','P','R') pour une main : total, souple, nombre de cartes, carte du croupier (1 = As), paire (valeur) ou null. */
export function s21Best(t, soft, n, up, pair) {
  const T = tab()[up];
  if (pair && n === 2) return T.pair[pair];
  if (t >= 21) return 'S';
  const k = Math.min(6, n);
  if (soft) return t <= 12 ? 'H' : T.soft[t][k];
  return T.hard[Math.max(5, t)][k];
}
/** Pour la charte : action à 2 cartes et nombre de cartes à partir duquel on tire (ou null). */
export function cell(kind, t, up) {
  const T = tab()[up];
  if (kind === 'p') return { a: T.pair[t], from: null };
  const row = (kind === 's' ? T.soft : T.hard)[t];
  let a = row[2], from = null;
  if (a === 'R') { a = row[3]; } // abandon : seulement à 2 cartes ; la suite dépend de la main à 3 cartes
  for (let n = 3; n <= 6; n++) if (row[n] !== a) { from = n; break; }
  return { a: row[2], from, then: from ? row[from] : null };
}
