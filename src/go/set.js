// Réglages : langue, affichage, sons, chrono, astuces, aide et confidentialité.
import { st, save } from '../state.js';
import { LANGS, lang, t } from '../i18n.js';
import { ic } from '../ui/icons.js';
import { applyLook } from '../ui/look.js';
import { resetCoach } from '../ui/coach.js';
import { isNative, reminderOn, reminderHour, setReminder } from '../native.js';

export function mount(root) {
  const pick = (id, label, list, cur) => `<label class="tog">${label}<select id="${id}">${list.map(([k, n]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const tog = (id, label, on) => `<label class="tog">${label}<input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>`;
  root.innerHTML = `<div class="me">
    <section class="box"><h2>${t('Affichage')}</h2>
      ${pick('lang', ic('globe') + ' ' + t('Langue'), LANGS, lang())}
      ${pick('theme', t('Thème'), [['dark', t('Sombre')], ['light', t('Clair')], ['auto', t('Auto (comme le téléphone)')]], st.theme || 'dark')}
      ${pick('tsize', t('Taille du texte'), [['n', t('Normale')], ['l', t('Grande')]], st.textSize || 'n')}
    </section>
    <section class="box"><h2>${t('Entraînement')}</h2>
      ${tog('snd', t('Sons'), st.sound !== false)}
      ${tog('hap', t('Vibrations'), st.haptic !== false)}
      ${tog('more', t('Plus de temps aux examens (+50 %)'), st.moreTime)}
      ${tog('tips', t('Afficher les astuces'), !st.noTips)}
      <button class="reset" id="again">${t('Revoir les astuces')}</button>
      ${isNative() ? `${tog('rem', t('Rappel quotidien'), reminderOn())}
      ${pick('remh', t('Heure du rappel'), Array.from({ length: 24 }, (_, h) => [h, h + ' h']), reminderHour())}
      <p class="small" id="remmsg"></p>` : ''}
    </section>
    <section class="box"><h2>${t('Besoin d’aide ?')}</h2>
      <p>${t('Si le jeu devient un problème pour toi, parles-en : Jeu : aide et référence, 1 800 461-0140 (Québec).').replace('1 800 461-0140', '1\u00a0800\u00a0461\u20110140')}</p>
      <a class="call" href="tel:+18004610140">${t('Appeler le {n}', { n: '1 800 461-0140' })}</a>
      <a class="call" href="privacy.html" target="_blank" rel="noopener">${t('Politique de confidentialité')}</a>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  $('lang').onchange = e => { st.lang = e.target.value; save(); location.reload(); };
  $('theme').onchange = e => { st.theme = e.target.value; save(); applyLook(); };
  $('tsize').onchange = e => { st.textSize = e.target.value; save(); applyLook(); };
  $('snd').onchange = e => { st.sound = e.target.checked; save(); };
  $('hap').onchange = e => { st.haptic = e.target.checked; save(); };
  $('more').onchange = e => { st.moreTime = e.target.checked; save(); };
  $('tips').onchange = e => { if (e.target.checked) delete st.noTips; else st.noTips = 1; save(); };
  $('again').onclick = e => { resetCoach(); $('tips').checked = true; e.target.textContent = t('Les astuces réapparaîtront.'); };
  if (isNative()) {
    const say = ok => { $('remmsg').textContent = ok ? '' : t('Notifications refusées : autorise-les dans les réglages du téléphone.'); };
    $('rem').onchange = async e => { const on = e.target.checked, r = await setReminder(on, reminderHour()); say(!(on && r === false)); };
    $('remh').onchange = async e => { $('rem').checked = true; say(await setReminder(true, +e.target.value) !== false); };
  }
}
