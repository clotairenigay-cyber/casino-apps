// Séries de 20 pour tous les exercices : compteur sur le bouton, puis bilan (score, à retenir, suite logique).
import { SET, getSet, addTo, resetSet } from '../bj/set.js';
import { missLabel } from '../go/label.js';
import { sfx } from '../progress.js';
import { save } from '../state.js';
import { t } from '../i18n.js';

/**
 * id : clé dans st.sets ; box : l'élément racine de l'écran ; deal : question suivante ;
 * more : [lien, texte] proposé quand la série est réussie.
 */
export function set20(id, box, deal, more = ['#go-exam', t('Passer l’examen')]) {
  const bl = document.createElement('div'); bl.className = 'bilan'; box.prepend(bl);
  const full = () => getSet(id).n >= SET;
  function bilan() {
    const s = getSet(id), good = s.ok >= 16, tips = [];
    for (const k of s.m) { if (/^(vp|mach)\|/.test(k)) continue; /* une main n'est pas une règle : elle part en révision */ const l = missLabel(k); if (l && l.tip && !tips.some(x => x.name === l.name)) tips.push(l); }
    const again = ['again', t('Encore {n} questions', { n: SET })], rev = ['#go-review', t('Revoir mes erreurs')];
    const list = good ? [more, again, ...(s.m.length ? [rev] : [])] : s.m.length ? [rev, again] : [again];
    const btn = ([k, n], cls) => (k[0] === '#' ? `<a class="${cls} btnlink" href="${k}" data-end>${n}</a>` : `<button class="${cls}" data-end="again">${n}</button>`);
    bl.innerHTML = `<div class="box big-box"><h2 tabindex="-1">${s.ok} / ${SET}</h2>
      <p>${s.ok >= 18 ? t('Excellent : tu suis presque toujours la bonne stratégie.') : good ? t('Très bien : encore quelques réflexes à fixer.') : t('C’est normal au début : chaque erreur t’apprend une règle.')}</p>
      ${tips.length ? `<h3>${t('À retenir')}</h3><ul class="bmiss">${tips.slice(-3).map(l => `<li><b>${l.name}</b><small>${l.tip}</small></li>`).join('')}</ul>` : ''}
      ${list.map((x, i) => btn(x, i ? 'ghost wide' : 'deal')).join('')}<a class="ghost wide btnlink" href="#accueil" data-end>${t('Retour à l’accueil')}</a></div>`;
    box.classList.add('ended'); scrollTo(0, 0); bl.querySelector('h2').focus({ preventScroll: true });
  }
  bl.addEventListener('click', e => {
    const b = e.target.closest('[data-end]'); if (!b) return;
    resetSet(id); save();
    if (b.dataset.end) { box.classList.remove('ended'); deal(); scrollTo(0, 0); }
  });
  return {
    add: (ok, key) => { addTo(id, null, key, ok); save(); },
    /** Texte du bouton « suivant », avec l'avancement. */
    label: base => `${full() ? t('Voir mon bilan') : base} <small>${getSet(id).n}/${SET}</small>`,
    next: () => { if (full()) { sfx('level'); bilan(); } else deal(); },
    ended: () => box.classList.contains('ended'),
    /** À l'ouverture : série finie puis page quittée, le bilan attend. */
    open: () => { deal(); if (full()) bilan(); },
  };
}
