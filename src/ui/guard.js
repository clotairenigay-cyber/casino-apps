// Garde de sortie : pendant un examen, quitter la page demande d'abord confirmation.
export const guard = { fn: null };
/** Mode concentré : cache la navigation, l'en-tête et le pied de page. */
export const focusMode = on => { document.documentElement.classList.toggle('focus', !!on); if (!on) document.dispatchEvent(new Event('focusoff')); };
