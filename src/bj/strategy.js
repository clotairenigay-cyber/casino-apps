// Stratégie de base, sabot de 4 à 8 paquets, croupier vérifie le blackjack.
import { handValue } from './cards.js';
import { t as tr, lang } from '../i18n.js';

export const UP = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const UPL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
export const HARD = { 8: 'HHHHHHHHHH', 9: 'HDDDDHHHHH', 10: 'DDDDDDDDHH', 11: 'DDDDDDDDDH', 12: 'HHSSSHHHHH', 13: 'SSSSSHHHHH', 14: 'SSSSSHHHHH', 15: 'SSSSSHHHRH', 16: 'SSSSSHHRRR', 17: 'SSSSSSSSSS', 18: 'SSSSSSSSSS' };
export const SOFT = { 2: 'HHHDDHHHHH', 3: 'HHHDDHHHHH', 4: 'HHDDDHHHHH', 5: 'HHDDDHHHHH', 6: 'HDDDDHHHHH', 7: 'SddddSSHHH', 8: 'SSSSSSSSSS', 9: 'SSSSSSSSSS' };
export const PAIR = { 2: 'PPPPPPHHHH', 3: 'PPPPPPHHHH', 4: 'HHHPPHHHHH', 5: 'DDDDDDDDHH', 6: 'PPPPPHHHHH', 7: 'PPPPPPHHHH', 8: 'PPPPPPPPPP', 9: 'PPPPPSPPSS', 10: 'SSSSSSSSSS', 11: 'PPPPPPPPPP' };
// Différences quand le croupier tire sur 17 souple : [index de la carte visible, code]
const H17 = { h11: [9, 'D'], h15: [9, 'R'], h17: [9, 'r'], s7: [0, 'd'], s8: [4, 'd'], p8: [9, 'p'] };
const FR = lang() === 'fr';
export const ACT = { H: [tr('Tirer'), FR ? 'T' : 'H', 'var(--H)'], S: [tr('Rester'), FR ? 'R' : 'S', 'var(--S)'], D: [tr('Doubler'), 'D', 'var(--D)'], P: [tr('Séparer'), FR ? 'S' : 'P', 'var(--P)'], R: [tr('Abandonner'), FR ? 'A' : 'R', 'var(--R)'] };

/** Code brut de la charte. Minuscules : d = doubler sinon rester, r = abandonner sinon rester, p = abandonner sinon séparer. */
export function code(t, v, ui, rules = {}) {
  let c;
  if (t === 'h') c = v >= 18 ? 'S' : HARD[Math.min(18, Math.max(8, v))][ui];
  else c = (t === 's' ? SOFT : PAIR)[v][ui];
  const o = H17[t + v];
  if (rules.h17 && o && o[0] === ui) c = o[1];
  return c;
}

export function resolve(c, canD = true, canR = false) {
  if (c === 'D') return canD ? 'D' : 'H';
  if (c === 'd') return canD ? 'D' : 'S';
  if (c === 'R') return canR ? 'R' : 'H';
  if (c === 'r') return canR ? 'R' : 'S';
  if (c === 'p') return canR ? 'R' : 'P';
  return c;
}

export const best = (t, v, ui, rules = {}) => resolve(code(t, v, ui, rules), true, !!rules.surr);

/** Meilleure action pour une main réelle. o = {canD, canP, canR}. */
export function bestFor(cards, upV, o, rules = {}) {
  const ui = UP.indexOf(upV);
  const { t, soft } = handValue(cards);
  let raw, lab;
  if (o.canP) { raw = code('p', cards[0].v, ui, rules); lab = cards[0].v === 11 ? tr('Paire d’As') : tr('Paire de {v}', { v: cards[0].v }); }
  else if (t >= 21) { raw = 'S'; lab = t + ''; }
  else if (soft && t >= 13) { raw = code('s', t - 11, ui, rules); lab = tr('{t} souple', { t }); }
  else if (soft) { raw = 'H'; lab = tr('{t} souple', { t }); }
  else { raw = t <= 8 ? 'H' : code('h', t, ui, rules); lab = tr('{t} dur', { t }); }
  return { a: resolve(raw, o.canD, o.canR), lab: tr('{h} contre {u}', { h: lab, u: UPL[ui] }) };
}

function rangeTxt(list) {
  const out = []; let i = 0;
  while (i < list.length) { let j = i; while (j + 1 < list.length && list[j + 1] === list[j] + 1) j++; out.push(j > i ? UPL[list[i]] + '–' + UPL[list[j]] : UPL[list[i]]); i = j + 1; }
  return out.join(', ');
}

/** Règle en une phrase : byUp(i) donne l'action contre la carte du croupier n° i (2 à 10, puis As). */
export function ruleBy(byUp) {
  const g = {};
  UP.forEach((u, i) => { const a = byUp(i); (g[a] = g[a] || []).push(i); });
  const ks = Object.keys(g);
  if (ks.length === 1) return tr('{a} contre tout.', { a: ACT[ks[0]][0] });
  return ks.map(a => tr('{a} contre {r}', { a: ACT[a][0], r: rangeTxt(g[a]) })).join(' · ') + '.';
}
/** Règle en une phrase pour une ligne de la charte. */
export const rule = (t, v, rules = {}) => ruleBy(i => best(t, v, i, rules));
