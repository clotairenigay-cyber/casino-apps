// Objectifs de la semaine : 3 objectifs du lundi au dimanche, choisis de façon déterministe pour chaque semaine.
// La progression se recalcule depuis l'état (st.hist, st.dailyLog, st.revLog, st.rev) ; ce qui ne se recalcule pas
// (compteurs des jeux au début de la semaine, objectifs choisis, récompenses récupérées) est gardé dans st.week.
import { st, save } from '../state.js';
import { addXp, seeded, sfx, buzz, toast, checkBadges } from '../progress.js';
import { dayOf, addDays, reviewsBetween, masteredBetween, ensure } from './rev.js';
import { ic, logo } from '../ui/icons.js';
import { money, num } from '../ui/util.js';
import { t } from '../i18n.js';

/** Compteurs cumulés de chaque jeu (une décision ou une main = 1). */
export const GROUPS = {
  bj: ['n', 'rDec', 'deckN', 'tcN', 'devN'], vp: ['vpN', 'vpHands', 'vmN'], s21: ['s21N', 's21pN'],
  pk: ['oddN', 'preN', 'duelN'], uth: ['uthN'], tcp: ['tcpN'], bets: ['betN'],
};
const count = (S, g) => GROUPS[g].reduce((a, k) => a + (+S[k] || 0), 0);

/** Lundi et dimanche de la semaine d'une date AAAA-MM-JJ. */
export function weekOf(today = dayOf()) {
  const [y, m, d] = today.split('-').map(Number), wd = (new Date(y, m - 1, d, 12).getDay() + 6) % 7;
  const id = addDays(today, -wd);
  return { id, end: addDays(id, 6), left: 6 - wd };
}

/**
 * Objectifs possibles : [id, famille, cible, récompense XP, argent fictif, icône, lien, progression(S, semaine), dispo(S)?].
 * Une seule par famille dans la semaine.
 */
const inWeek = (d, w) => d >= w.id && d <= w.end;
const hist = (S, w, f) => Object.entries(S.hist || {}).reduce((a, [d, h]) => a + (inWeek(d, w) ? f(h) : 0), 0);
const delta = (S, g) => Math.max(0, count(S, g) - ((S.week && S.week.base && S.week.base[g]) || 0));
const hasRev = n => S => Object.keys(ensure(S)).length >= n;
export const POOL = [
  ['ok100', 'ok', 100, 150, 200, 'check', '#bj-drill', (S, w) => hist(S, w, h => h[0])],
  ['ok250', 'ok', 250, 300, 400, 'check', '#bj-drill', (S, w) => hist(S, w, h => h[0])],
  ['daily3', 'daily', 3, 200, 250, 'calendar', '#go-daily', (S, w) => Object.keys(S.dailyLog || {}).filter(d => inWeek(d, w)).length],
  ['daily5', 'daily', 5, 300, 400, 'calendar', '#go-daily', (S, w) => Object.keys(S.dailyLog || {}).filter(d => inWeek(d, w)).length],
  ['perfect', 'daily', 1, 250, 300, 'star', '#go-daily', (S, w) => Object.entries(S.dailyLog || {}).filter(([d, r]) => inWeek(d, w) && r.score >= 18).length],
  ['rev20', 'rev', 20, 200, 250, 'target', '#go-review', (S, w) => reviewsBetween(S, w.id, w.end), hasRev(5)],
  ['rev40', 'rev', 40, 300, 400, 'target', '#go-review', (S, w) => reviewsBetween(S, w.id, w.end), hasRev(10)],
  ['master5', 'rev', 5, 300, 400, 'shield', '#go-review', (S, w) => masteredBetween(S, w.id, w.end), hasRev(8)],
  ['vp50', 'game', 50, 200, 250, 'cards', '#vp-play', S => delta(S, 'vp')],
  ['bj60', 'game', 60, 200, 250, 'spade', '#bj-real', S => delta(S, 'bj')],
  ['s21_30', 'game', 30, 200, 250, 'diamond', '#s21-play', S => delta(S, 's21')],
  ['pk30', 'game', 30, 200, 250, 'club', '#pk-pre', S => delta(S, 'pk') + delta(S, 'uth') + delta(S, 'tcp')],
  ['games3', 'games', 3, 150, 200, 'grid', '#accueil', S => Object.keys(GROUPS).filter(g => delta(S, g) > 0 || (S.week && S.week.seen && S.week.seen[g])).length],
  ['games5', 'games', 5, 300, 400, 'grid', '#accueil', S => Object.keys(GROUPS).filter(g => delta(S, g) > 0 || (S.week && S.week.seen && S.week.seen[g])).length],
  ['days4', 'days', 4, 200, 250, 'flame', '#go-daily', (S, w) => hist(S, w, h => (h[1] > 0 ? 1 : 0))],
  ['days6', 'days', 6, 350, 500, 'flame', '#go-daily', (S, w) => hist(S, w, h => (h[1] > 0 ? 1 : 0))],
];
const BY = Object.fromEntries(POOL.map(p => [p[0], p]));
/** Logo de jeu affiché à la place d'une icône pour les objectifs liés à un jeu. */
const LOGO = { vp50: 'videopoker', bj60: 'blackjack', s21_30: 'spanish21', pk30: 'holdem' };

export function label(id, n) {
  switch (id) {
    case 'ok100': case 'ok250': return t('{n} décisions justes', { n: num(n) });
    case 'daily3': case 'daily5': return t('{n} défis du jour', { n });
    case 'perfect': return t('Un défi du jour à 18 sur 20 ou plus');
    case 'rev20': case 'rev40': return t('{n} révisions', { n });
    case 'master5': return t('Maîtriser {n} situations en révision', { n });
    case 'vp50': return t('{n} mains de Video Poker', { n });
    case 'bj60': return t('{n} décisions au Blackjack', { n });
    case 's21_30': return t('{n} décisions au Spanish 21', { n });
    case 'pk30': return t('{n} décisions au poker', { n });
    case 'games3': case 'games5': return t('Essayer {n} jeux différents', { n });
    default: return t('Jouer {n} jours cette semaine', { n });
  }
}

/** Choix des 3 objectifs d'une semaine : même graine pour tout le monde, une famille chacun. */
export function pick(weekId, S = st) {
  const rnd = seeded('btc-week-' + weekId), pool = POOL.filter(p => !p[8] || p[8](S));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out = [], fam = new Set();
  for (const p of pool) if (!fam.has(p[1]) && out.length < 3) { fam.add(p[1]); out.push(p[0]); }
  return out;
}

/** Ouvre la semaine en cours si besoin (photo des compteurs au début, objectifs figés). Renvoie st.week. */
export function ensureWeek(S = st, today = dayOf()) {
  const w = weekOf(today);
  if (!S.week || S.week.id !== w.id) {
    S.week = { id: w.id, goals: pick(w.id, S), base: Object.fromEntries(Object.keys(GROUPS).map(g => [g, count(S, g)])), seen: {}, claimed: {} };
  }
  return S.week;
}
/** À appeler à chaque réponse (via rev.noteResult) : garde trace des jeux essayés cette semaine. */
export function track(key, S = st, today = dayOf()) {
  const W = ensureWeek(S, today);
  if (key) { const g = key.split('|')[0]; const G = g === 'dev' ? 'bj' : g; if (GROUPS[G]) W.seen[G] = 1; }
}

/** Objectifs de la semaine avec leur progression. */
export function goals(S = st, today = dayOf()) {
  const W = ensureWeek(S, today), w = weekOf(today);
  return W.goals.filter(id => BY[id]).map(id => {
    const [, , target, xp, chips, icon, href, prog] = BY[id];
    const cur = Math.min(target, prog(S, w));
    return { id, target, cur, done: cur >= target, claimed: !!W.claimed[id], xp, chips, icon, href, label: label(id, target) };
  });
}
/** Récupère la récompense d'un objectif rempli. Renvoie la récompense, ou null. */
export function claim(id, S = st, today = dayOf()) {
  const g = goals(S, today).find(x => x.id === id);
  if (!g || !g.done || g.claimed) return null;
  S.week.claimed[id] = today;
  S.bank = (S.bank ?? 1000) + g.chips; S.vpBank = (S.vpBank ?? 1000) + g.chips;
  return { xp: g.xp, chips: g.chips };
}
/** Nombre d'objectifs remplis dont la récompense attend (pour un badge). */
export const claimable = (S = st, today = dayOf()) => goals(S, today).filter(g => g.done && !g.claimed).length;

/** Carte HTML des objectifs de la semaine (accueil, profil). */
export function weeklyCard(S = st, today = dayOf()) {
  const G = goals(S, today), w = weekOf(today), done = G.filter(g => g.claimed).length;
  const left = w.left === 0 ? t('Dernier jour pour les finir') : w.left === 1 ? t('Encore 1 jour') : t('Encore {n} jours', { n: w.left });
  return `<section class="box wk" aria-label="${t('Objectifs de la semaine')}">
    <div class="wkh"><h2>${t('Objectifs de la semaine')}</h2><span class="small">${done}/${G.length} · ${left}</span></div>
    <ul class="wkl">${G.map(g => {
      const pct = Math.round(g.cur / g.target * 100), pic = LOGO[g.id] ? logo(LOGO[g.id], 30) : ic(g.icon);
      const reward = `+${num(g.xp)} XP · +${money(g.chips)}`;
      const act = g.claimed ? `<span class="wkok">${ic('check')}<span>${t('Récupéré')}</span></span>`
        : g.done ? `<button class="wkc" data-wclaim="${g.id}">${ic('gift')}${t('Récupérer')}</button>`
          : `<a class="wkgo" href="${g.href}" aria-label="${t('Y aller')} : ${g.label}">${t('Y aller')}</a>`;
      return `<li class="wki${g.done ? ' done' : ''}${g.claimed ? ' got' : ''}"><span class="wkp">${pic}</span>
        <span class="wkm"><b>${g.label}</b><span class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${g.target}" aria-valuenow="${g.cur}"><i style="width:${pct}%"></i></span>
        <small>${num(g.cur)} / ${num(g.target)} · ${reward}</small></span>${act}</li>`;
    }).join('')}</ul>
    <p class="small">${t('Les récompenses sont en argent fictif. Nouveaux objectifs chaque lundi.')}</p></section>`;
}
/** Résumé pour une ligne repliée : objectifs remplis, à récupérer, total. */
export function weeklyStatus(S = st, today = dayOf()) {
  const G = goals(S, today);
  return { got: G.filter(g => g.claimed).length, ready: G.filter(g => g.done && !g.claimed).length, total: G.length };
}
/** Branche les boutons « Récupérer » d'une carte affichée dans root ; redraw() redessine l'écran. */
export function bindWeekly(root, redraw) {
  const on = e => {
    const b = e.target.closest('[data-wclaim]');
    if (!b) return;
    const r = claim(b.dataset.wclaim);
    if (!r) return;
    addXp(r.xp); checkBadges(); save(); sfx('chip'); buzz(20);
    toast(`<span class="ti">${ic('gift')}</span><b>${t('Objectif rempli')}</b> +${num(r.xp)} XP · +${money(r.chips)} ${t('fictifs')}`, 3200);
    if (redraw) redraw();
  };
  if (root.__wk) root.removeEventListener('click', root.__wk); // un seul écouteur, même si l'écran est redessiné
  root.__wk = on;
  root.addEventListener('click', on);
  return () => { root.removeEventListener('click', on); if (root.__wk === on) root.__wk = null; };
}
