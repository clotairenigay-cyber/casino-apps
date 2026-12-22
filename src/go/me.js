// Profil : niveau, objectifs de la semaine, badges, activité des 14 derniers jours, compte.
import { st, save } from '../state.js';
import { levelOf, BADGES, nextBadges, DAY_OK, DAY_XP, today } from '../progress.js';
import { num } from '../ui/util.js';
import { ic } from '../ui/icons.js';
import { loc, t } from '../i18n.js';
import { weeklyCard, bindWeekly } from '../go/weekly.js';
import { accountBox, bindAccount } from '../account.js';

export function mount(root, setStats) {
  const L = levelOf(), got = st.badges || {};
  setStats([[t('Niv. {n}', { n: L.n }), L.name], [(st.dayStreak || 0) + '', t('série de jours')], [Object.keys(got).length + '/' + BADGES.length, t('badges')]]);
  const days = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = today(d); days.push([k, (st.hist || {})[k] || [0, 0], d]); }
  const mx = Math.max(10, ...days.map(x => x[1][1]));
  const played = days.reduce((n, x) => n + x[1][1], 0), nGot = Object.keys(got).length;
  const badge = ([id, b, name, desc], frac) => `<div class="badge${got[id] ? ' got' : ''}"><span aria-hidden="true">${ic(got[id] || frac !== undefined ? b : 'lock')}</span><b>${name}</b><small>${desc}</small>${frac ? `<span class="prog"><i style="width:${Math.round(frac * 100)}%"></i></span>` : ''}</div>`;
  const near = nextBadges(3);
  root.innerHTML = `<div class="me">
    <section class="box lvl"><div class="lvtop"><span class="lvn">${L.n}</span><div><b>${L.name}</b><span class="small">${num(st.xp || 0)} XP · ${L.next ? t('encore {x} pour le niveau {n}', { x: num(L.next - (st.xp || 0)), n: L.n + 1 }) : t('niveau maximum')}</span></div></div>
      <div class="prog"><i style="width:${Math.round(L.frac * 100)}%"></i></div>
      <p class="small">${t('L’XP se gagne en <b>jouant juste</b> : 10 par bonne décision, 15 par compte juste, et un bonus de {x} après {n} bonnes réponses dans la journée.', { x: DAY_XP, n: DAY_OK })}</p></section>
    ${weeklyCard()}
    <section class="box"><h2>${t('Badges')} <small class="cnt2">${nGot}/${BADGES.length}</small></h2>
      ${near.length ? `<h3>${t('Les prochains à ta portée')}</h3><div class="badges three-b">${near.map(([b, f]) => badge(b, f)).join('')}</div>` : ''}
      <details class="more"><summary>${t('Voir les {n} badges', { n: BADGES.length })}</summary><div class="badges">${BADGES.map(b => badge(b)).join('')}</div></details></section>
    <section class="box"><h2>${t('Ces 14 derniers jours')}</h2>
      ${played ? `<div class="bars" role="img" aria-label="${t('Nombre d’exercices par jour')}">${days.map(([, h, d]) => `<div class="bar" title="${t('{d} : {n} réponses, {p} % justes', { d: d.toLocaleDateString(loc()), n: h[1], p: h[1] ? Math.round(h[0] / h[1] * 100) : 0 })}"><i style="height:${h[1] / mx * 100}%"><em style="height:${h[1] ? h[0] / h[1] * 100 : 0}%"></em></i><span>${d.toLocaleDateString(loc(), { weekday: 'narrow' })}</span></div>`).join('')}</div>
      <p class="small">${t('Hauteur = nombre de réponses · partie dorée = réponses justes.')} ${(st.dayBest || 0) > 1 ? t('Meilleure série : {n} jours.', { n: st.dayBest }) : t('Meilleure série : {n} jour.', { n: st.dayBest || 0 })}</p>`
      : `<p class="small">${t('Rien pour l’instant. Réponds à quelques mains : ton activité de chaque jour s’affichera ici.')}</p><a class="ghost wide btnlink" href="#bj-drill">${t('Faire quelques mains')}</a>`}</section>
    ${accountBox()}
  </div>`;
  bindWeekly(root, () => mount(root, setStats));
  // Compte (facultatif) : seule la section « Compte » se redessine quand la connexion change.
  const redraw = () => { const el = root.querySelector('#accBox'); if (el) el.outerHTML = accountBox(); };
  const offAcc = bindAccount(root, redraw);
  let off = () => { offAcc(); window.removeEventListener('btcsync', onSync); };
  const onSync = () => { off(); off = mount(root, setStats); };
  window.addEventListener('btcsync', onSync);
  return () => off();
}
