import { st } from '../state.js';

const pctOf = (ok, n) => n ? Math.round(ok / n * 100) + ' %' : '–';
const GAMES = [
  { id: 'bj', name: 'Blackjack', line: 'Stratégie de base, comptage Hi-Lo, partie sur sabot réel.', icon: '♠',
    first: 'drill', info: () => `Précision : ${pctOf(st.ok, st.n)} · Banque : ${Math.round(st.bank).toLocaleString('fr-CA')} $` },
  { id: 'vp', name: 'Vidéo poker', line: 'Jacks or Better et Deuces Wild : tenue parfaite calculée exactement, choix de la machine.', icon: '♦',
    first: 'drill', info: () => `Tenues parfaites : ${pctOf(st.vpOk || 0, st.vpN || 0)} · Crédits : ${(st.vpBank ?? 1000).toLocaleString('fr-CA')}` },
  { id: 's21', name: 'Spanish 21', off: true, line: 'Blackjack sans les 10, avec ses propres règles et sa charte.', icon: '♣' },
];

export function mountHome(root) {
  const last = st.lastSec || {};
  root.innerHTML = `<div class="home wrap">
    <header class="hhead"><img src="icon.svg" alt="" width="56" height="56"><div><h1>Beat the Casino</h1><p class="sub">Choisis un jeu et entraîne-toi à jouer parfaitement.</p></div></header>
    <div class="games">
      ${GAMES.map(g => !g.off
        ? `<a class="game" href="#${g.id}-${last[g.id] || g.first}"><span class="gi" aria-hidden="true">${g.icon}</span><span><b>${g.name}</b><small>${g.line}</small><em>${g.info()}</em></span></a>`
        : `<div class="game off" aria-disabled="true"><span class="gi" aria-hidden="true">${g.icon}</span><span><b>${g.name} <i class="soon">Bientôt</i></b><small>${g.line}</small></span></div>`).join('')}
    </div>
    <p class="small center">Argent fictif seulement. Le jeu doit rester un divertissement.</p>
  </div>`;
}
