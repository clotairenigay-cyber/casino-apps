// Bouton Retour du téléphone : il ferme la fenêtre ouverte au lieu de quitter la page.
let cb = null, on = false;
const back = () => { if (cb) { const f = cb; cb = null; f(); } };
/** À l'ouverture : fn sera appelée si la personne fait Retour. */
export function layer(fn) {
  if (!on) { on = true; addEventListener('popstate', back); }
  if (!cb) history.pushState({ layer: 1 }, '');
  cb = fn;
}
/** À la fermeture par un bouton. */
export function unlayer() { if (cb) { cb = null; if (history.state && history.state.layer) history.back(); } }
