import { LANGS, lang, t } from '../i18n.js';
import { st, save } from '../state.js';

export function mountGate(root, onOk) {
  root.innerHTML = `<div class="gate"><div class="gbox">
    <img src="icon.svg" alt="" width="64" height="64">
    <h1>Beat the Casino</h1>
    <p>${t('Un entraîneur pour apprendre la stratégie de base et le comptage de cartes.')}</p>
    <ul>
      <li>${t('Tout se joue avec de l’<b>argent fictif</b>. Rien ne se gagne ni ne s’échange.')}</li>
      <li>${t('La stratégie et le comptage réduisent l’avantage du casino, mais ne garantissent aucun gain.')}</li>
      <li>${t('À une vraie table, laisse ton téléphone dans ta poche : s’en servir pour compter est interdit, parfois illégal.')}</li>
    </ul>
    <div class="langs" role="group" aria-label="Langue / Language">${LANGS.map(([k, n]) => `<button class="chip" data-l="${k}" aria-pressed="${k === lang()}">${n}</button>`).join('')}</div>
    <button class="deal" id="gOk">${t('J’ai 18 ans ou plus · Commencer')}</button>
    <p class="small">${t('Besoin d’en parler ? Jeu : aide et référence, 1 800 461-0140 (Québec).').replace('1 800 461-0140', '1\u00a0800\u00a0461\u20110140')}</p>
  </div></div>`;
  root.querySelector('#gOk').addEventListener('click', onOk);
  root.querySelector('.langs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b && b.dataset.l !== lang()) { st.lang = b.dataset.l; save(); location.reload(); } });
}
