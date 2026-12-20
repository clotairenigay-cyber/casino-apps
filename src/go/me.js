// Profil : niveau, série, badges, activité des 14 derniers jours, réglages langue, thème, taille du texte, son et vibration.
import { st, save } from '../state.js';
import { levelOf, BADGES, today } from '../progress.js';
import { num } from '../ui/util.js';
import { ic } from '../ui/icons.js';
import { loc, LANGS, lang, t } from '../i18n.js';
import { applyLook } from '../ui/look.js';
import { resetCoach } from '../ui/coach.js';
import { weeklyCard, bindWeekly } from '../go/weekly.js';
import { isNative, reminderOn, reminderHour, setReminder } from '../native.js';
import { accountBox, inviteHTML, bindAccount } from '../account.js';

export function mount(root, setStats) {
  const L = levelOf(), got = st.badges || {};
  setStats([[t('Niv. {n}', { n: L.n }), L.name], [(st.dayStreak || 0) + '', t('série de jours')], [Object.keys(got).length + '/' + BADGES.length, t('badges')]]);
  const days = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = today(d); days.push([k, (st.hist || {})[k] || [0, 0], d]); }
  const mx = Math.max(10, ...days.map(x => x[1][1]));
  root.innerHTML = `<div class="me">
    ${inviteHTML()}
    <section class="box lvl"><div class="lvtop"><span class="lvn">${L.n}</span><div><b>${L.name}</b><span class="small">${num(st.xp || 0)} XP · ${L.next ? t('encore {x} pour le niveau {n}', { x: num(L.next - (st.xp || 0)), n: L.n + 1 }) : t('niveau maximum')}</span></div></div>
      <div class="prog"><i style="width:${Math.round(L.frac * 100)}%"></i></div>
      <p class="small">${t('Tu gagnes de l’XP en <b>jouant juste</b>, pas en gagnant de l’argent fictif : 10 par bonne décision, 15 par compte juste, plus les défis et l’examen.')}</p></section>
    <section class="box"><h2>${t('Ces 14 derniers jours')}</h2>
      <div class="bars" role="img" aria-label="${t('Nombre d’exercices par jour')}">${days.map(([k, h, d]) => `<div class="bar" title="${t('{d} : {n} réponses, {p} % justes', { d: d.toLocaleDateString(loc()), n: h[1], p: h[1] ? Math.round(h[0] / h[1] * 100) : 0 })}"><i style="height:${h[1] / mx * 100}%"><em style="height:${h[1] ? h[0] / h[1] * 100 : 0}%"></em></i><span>${d.toLocaleDateString(loc(), { weekday: 'narrow' })}</span></div>`).join('')}</div>
      <p class="small">${t('Hauteur = nombre de réponses · partie dorée = réponses justes.')} ${(st.dayBest || 0) > 1 ? t('Meilleure série : {n} jours.', { n: st.dayBest }) : t('Meilleure série : {n} jour.', { n: st.dayBest || 0 })}</p></section>
    ${weeklyCard()}
    <section class="box"><h2>${t('Badges')}</h2><div class="badges">${BADGES.map(([id, b, name, desc]) => `<div class="badge${got[id] ? ' got' : ''}"><span aria-hidden="true">${ic(got[id] ? b : 'lock')}</span><b>${name}</b><small>${desc}</small></div>`).join('')}</div></section>
    ${accountBox()}
    <section class="box"><h2>${t('Réglages')}</h2>
      <label class="tog">${ic('globe')} ${t('Langue')}<select id="lang">${LANGS.map(([k, n]) => `<option value="${k}" ${k === lang() ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="tog">${t('Thème')}<select id="theme">${[['dark', t('Sombre')], ['light', t('Clair')], ['auto', t('Auto (comme le téléphone)')]].map(([k, n]) => `<option value="${k}" ${k === (st.theme || 'dark') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="tog">${t('Taille du texte')}<select id="tsize">${[['n', t('Normale')], ['l', t('Grande')]].map(([k, n]) => `<option value="${k}" ${k === (st.textSize || 'n') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="tog">${t('Sons')}<input type="checkbox" id="snd" ${st.sound !== false ? 'checked' : ''}></label>
      <label class="tog">${t('Vibrations')}<input type="checkbox" id="hap" ${st.haptic !== false ? 'checked' : ''}></label>
      ${isNative() ? `<label class="tog">${t('Rappel quotidien')}<input type="checkbox" id="rem" ${reminderOn() ? 'checked' : ''}></label>
      <label class="tog">${t('Heure du rappel')}<select id="remh">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === reminderHour() ? 'selected' : ''}>${h} h</option>`).join('')}</select></label>
      <p class="small" id="remmsg"></p>` : ''}
      <button class="reset" id="tips">${t('Revoir les astuces')}</button>
      <p class="small center"><a href="privacy.html" target="_blank" rel="noopener">${t('Politique de confidentialité')}</a></p></section>
  </div>`;
  bindWeekly(root, () => mount(root, setStats));
  root.querySelector('#lang').onchange = e => { st.lang = e.target.value; save(); location.reload(); };
  root.querySelector('#theme').onchange = e => { st.theme = e.target.value; save(); applyLook(); };
  root.querySelector('#tsize').onchange = e => { st.textSize = e.target.value; save(); applyLook(); };
  root.querySelector('#snd').onchange = e => { st.sound = e.target.checked; save(); };
  root.querySelector('#hap').onchange = e => { st.haptic = e.target.checked; save(); };
  if (isNative()) {
    const remMsg = ok => { root.querySelector('#remmsg').textContent = ok === false ? t('Notifications refusées : autorise-les dans les réglages du téléphone.') : ''; };
    root.querySelector('#rem').onchange = async e => remMsg(await setReminder(e.target.checked, reminderHour()) === false && e.target.checked ? false : true);
    root.querySelector('#remh').onchange = async e => { root.querySelector('#rem').checked = true; remMsg(await setReminder(true, +e.target.value)); };
  }
  root.querySelector('#tips').onclick = e => { st.tips = {}; resetCoach(); e.target.textContent = t('Les astuces réapparaîtront.'); };
  // Compte (facultatif) : seule la section « Compte » se redessine quand la connexion change.
  const redraw = () => { const el = root.querySelector('#accBox'); if (el) el.outerHTML = accountBox(); if (st.acct) { const i = root.querySelector('#accInv'); if (i) i.remove(); } };
  const offAcc = bindAccount(root, redraw);
  let off = () => { offAcc(); window.removeEventListener('btcsync', onSync); };
  const onSync = () => { off(); off = mount(root, setStats); };
  window.addEventListener('btcsync', onSync);
  return () => off();
}
