// Mains à ouvrir (relancer) quand personne n'a relancé avant toi, table de 6 joueurs.
// Fourchettes simplifiées pour apprendre, pas une solution exacte.
import { RS } from './cards.js';
import { t } from '../i18n.js';

export const POS = [
  ['utg', 'UTG', t('Premier à parler : 5 joueurs derrière toi, joue serré.')],
  ['hj', 'Hijack', t('4 joueurs derrière toi.')],
  ['co', 'Cutoff', t('Juste avant le bouton : tu peux ouvrir plus large.')],
  ['btn', t('Bouton'), t('Tu parles en dernier après le flop : la meilleure place, ouvre large.')],
  ['sb', t('Petite blinde'), t('Seule la grosse blinde reste : ouvre assez large, mais tu joueras hors de position.')],
];
const RAW = {
  utg: '55+ A9s+ A5s KTs+ QTs+ JTs T9s AJo+ KQo',
  hj: '33+ A7s+ A5s A4s K9s+ Q9s+ J9s+ T9s 98s ATo+ KJo+',
  co: '22+ A2s+ K7s+ Q9s+ J9s+ T8s+ 98s 87s 76s A9o+ KTo+ QTo+ JTo',
  btn: '22+ A2s+ K2s+ Q5s+ J7s+ T7s+ 96s+ 86s+ 75s+ 65s 54s A2o+ K8o+ Q9o+ J9o+ T9o',
  sb: '22+ A2s+ K4s+ Q7s+ J8s+ T8s+ 97s+ 87s 76s 65s A4o+ K9o+ QTo+ JTo',
};
const ri = c => RS.indexOf(c);
function parse(str) {
  const set = new Set();
  for (const t of str.split(' ')) {
    const plus = t.endsWith('+'), x = ri(t[0]), y = ri(t[1]), k = t[2] && t[2] !== '+' ? t[2] : '';
    if (x === y) { for (let r = x; r <= (plus ? 12 : x); r++) set.add(RS[r] + RS[r]); continue; }
    for (let r = y; r <= (plus ? x - 1 : y); r++) set.add(RS[x] + RS[r] + k);
  }
  return set;
}
const SETS = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, parse(v)]));
export const inRange = (pos, cls) => SETS[pos].has(cls);
/** Toutes les mains de départ, dans l'ordre de la grille 13 × 13. */
export function grid() {
  const out = [];
  for (let i = 12; i >= 0; i--) for (let j = 12; j >= 0; j--) out.push(i === j ? RS[i] + RS[j] : i > j ? RS[i] + RS[j] + 's' : RS[j] + RS[i] + 'o');
  return out;
}
/** Part des mains (en combinaisons) ouvertes depuis cette place. */
export function share(pos) {
  let n = 0; for (const c of SETS[pos]) n += c.length === 2 ? 6 : c[2] === 's' ? 4 : 12;
  return n / 1326;
}
