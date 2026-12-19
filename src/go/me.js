// Profil : niveau, série, badges, activité des 14 derniers jours, réglages son et vibration.
import { st, save } from '../state.js';
import { levelOf, BADGES, today } from '../progress.js';
import { num } from '../ui/util.js';
import { ic } from '../ui/icons.js';
import { loc, LANGS, lang } from '../i18n.js';

export function mount(root, setStats) {
  const L = levelOf(), got = st.badges || {};
  setStats([['Niv. ' + L.n, L.name], [(st.dayStreak || 0) + '', 'série de jours'], [Object.keys(got).length + '/' + BADGES.length, 'badges']]);
  const days = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = today(d); days.push([k, (st.hist || {})[k] || [0, 0], d]); }
  const mx = Math.max(10, ...days.map(x => x[1][1]));
  root.innerHTML = `<div class="me">
    <section class="box lvl"><div class="lvtop"><span class="lvn">${L.n}</span><div><b>${L.name}</b><span class="small">${num(st.xp || 0)} XP${L.next ? ' · encore ' + num(L.next - (st.xp || 0)) + ' pour le niveau ' + (L.n + 1) : ' · niveau maximum'}</span></div></div>
      <div class="prog"><i style="width:${Math.round(L.frac * 100)}%"></i></div>
      <p class="small">Tu gagnes de l’XP en <b>jouant juste</b>, pas en gagnant de l’argent fictif : 10 par bonne décision, 15 par compte juste, plus les défis et l’examen.</p></section>
    <section class="box"><h2>Ces 14 derniers jours</h2>
      <div class="bars" role="img" aria-label="Nombre d’exercices par jour">${days.map(([k, h, d]) => `<div class="bar" title="${k} : ${h[1]} réponses, ${h[1] ? Math.round(h[0] / h[1] * 100) : 0} % justes"><i style="height:${h[1] / mx * 100}%"><em style="height:${h[1] ? h[0] / h[1] * 100 : 0}%"></em></i><span>${d.toLocaleDateString(loc(), { weekday: 'narrow' })}</span></div>`).join('')}</div>
      <p class="small">Hauteur = nombre de réponses · partie dorée = réponses justes. Meilleure série : ${st.dayBest || 0} jour${(st.dayBest || 0) > 1 ? 's' : ''}.</p></section>
    <section class="box"><h2>Badges</h2><div class="badges">${BADGES.map(([id, b, name, desc]) => `<div class="badge${got[id] ? ' got' : ''}"><span aria-hidden="true">${ic(got[id] ? b : 'lock')}</span><b>${name}</b><small>${desc}</small></div>`).join('')}</div></section>
    <section class="box"><h2>Réglages</h2>
      <label class="tog">${ic('globe')} Langue<select id="lang">${LANGS.map(([k, n]) => `<option value="${k}" ${k === lang() ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="tog">Sons<input type="checkbox" id="snd" ${st.sound !== false ? 'checked' : ''}></label>
      <label class="tog">Vibrations<input type="checkbox" id="hap" ${st.haptic !== false ? 'checked' : ''}></label>
      <button class="reset" id="tips">Revoir les astuces</button></section>
  </div>`;
  root.querySelector('#lang').onchange = e => { st.lang = e.target.value; save(); location.reload(); };
  root.querySelector('#snd').onchange = e => { st.sound = e.target.checked; save(); };
  root.querySelector('#hap').onchange = e => { st.haptic = e.target.checked; save(); };
  root.querySelector('#tips').onclick = e => { st.tips = {}; save(); e.target.textContent = 'Les astuces réapparaîtront.'; };
}
