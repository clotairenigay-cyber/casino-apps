// Bouton Retour du téléphone : il ferme la fenêtre ouverte au lieu de quitter la page.
let cb = null, on = false;
const back = () => { if (cb) { const f = cb; cb = null; f(); } };
/** À l'ouverture : fn sera appelée si la personne fait Retour. */
export function layer(fn) {
  if (!on) { on = true; addEventListener('popstate', back); }
  if (!cb) history.pushState({ layer: 1 }, '');
  cb = fn;
}
/**
 * Fenêtre ouverte : la page derrière ne défile plus, n'est plus lue ni atteinte au clavier, et Tab tourne dans la fenêtre.
 * Renvoie la fonction de fermeture, qui rend le focus au bouton d'où l'on vient.
 */
export function modal(box) {
  const back = document.activeElement, app = document.getElementById('app'), html = document.documentElement;
  const tab = e => {
    if (e.key !== 'Tab') return;
    const l = [...box.querySelectorAll('a[href],button,input,select,textarea,summary')].filter(x => !x.disabled && x.checkVisibility());
    if (!l.length) { e.preventDefault(); return; }
    const i = l.indexOf(document.activeElement);
    if (i < 0 || (e.shiftKey ? i === 0 : i === l.length - 1)) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
  };
  const drag = e => { if (e.target === box && e.cancelable) e.preventDefault(); };
  app.inert = true; html.classList.add('lock'); addEventListener('keydown', tab, true); box.addEventListener('touchmove', drag, { passive: false });
  return () => {
    app.inert = false; html.classList.remove('lock'); removeEventListener('keydown', tab, true);
    // l'écran a pu être redessiné pendant ce temps : on revient au même bouton, sinon au titre de la page
    let to = back && back !== document.body && back.isConnected ? back : null;
    if (!to && back && back.dataset && back.dataset.acc) to = document.querySelector(`#app [data-acc="${back.dataset.acc}"]`);
    const land = x => { x = x || document.querySelector('#app h1'); if (!x) return; if (x.tagName === 'H1') x.tabIndex = -1; x.focus({ preventScroll: true }); };
    land(to);
    // l'écran peut se redessiner juste après (compte qui répond) et perdre le bouton
    setTimeout(() => { if (document.activeElement === document.body && !app.inert) land(back && back.dataset && back.dataset.acc ? document.querySelector(`#app [data-acc="${back.dataset.acc}"]`) : null); }, 300);
  };
}
/** À la fermeture par un bouton. */
export function unlayer() { if (cb) { cb = null; if (history.state && history.state.layer) history.back(); } }
