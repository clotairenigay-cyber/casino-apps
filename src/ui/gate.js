// Entrée : une vraie main à jouer tout de suite (la 1re de la leçon), puis l'âge et les mentions.
import { LANGS, lang, t } from '../i18n.js';
import { st, save } from '../state.js';
import { cardH } from '../bj/render.js';

const C = (r, s) => cardH({ r, s, v: r === 'A' ? 11 : +r });

/** onOk(first) : first = vrai pour commencer par la leçon, faux pour aller à l'accueil. */
export function mountGate(root, onOk) {
  root.innerHTML = `<main class="gate"><div class="gin">
    <header class="gtop"><img src="icon.svg" alt="" width="36" height="36"><b>Beat the Casino</b>
      <select id="gLang" aria-label="Langue / Language">${LANGS.map(([k, n]) => `<option value="${k}" ${k === lang() ? 'selected' : ''}>${n}</option>`).join('')}</select></header>
    <section class="table gfelt">
      <div class="zone">${t('Croupier')}</div><div class="cards">${C('7', '♣')}<div class="card back"></div></div>
      <div class="zone">${t('Toi')} <b>16</b></div><div class="cards">${C('10', '♠')}${C('6', '♥')}</div>
    </section>
    <h1>${t('Tu fais quoi avec 16 ?')}</h1>
    <p>${t('Apprends la bonne décision à chaque main : tu joues, l’appli te corrige.')}</p>
    <div class="gact">
      <p class="gage">${t('En continuant, tu confirmes avoir <b>18 ans ou plus</b>.')}</p>
      <button class="deal" id="gOk">${t('Jouer ma première main')}</button>
      <button class="ghost wide" id="gSkip">${t('Je connais déjà les bases')}</button>
      <p class="small">${t('<b>Argent fictif</b> seulement : rien ne se gagne ni ne s’échange. La stratégie réduit les pertes, elle ne garantit pas de gagner.')}</p>
      <p class="small">${t('Besoin d’en parler ? Jeu : aide et référence, 1 800 461-0140 (Québec).').replace('1 800 461-0140', '1\u00a0800\u00a0461\u20110140')}</p>
    </div>
  </div></main>`;
  root.querySelector('#gOk').addEventListener('click', () => onOk(true));
  root.querySelector('#gSkip').addEventListener('click', () => onOk(false));
  root.querySelector('#gLang').addEventListener('change', e => { st.lang = e.target.value; save(); location.reload(); });
}
