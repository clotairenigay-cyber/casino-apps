// Stratégie simplifiée : la liste des priorités de tenue, à lire de haut en bas.
import { payH } from './ui.js';
import { st, save } from '../state.js';

const LISTS = {
  job: { table: 'job-9-6', groups: [['Toutes les mains', [
    'Quinte flush royale, quinte flush, carré',
    '4 cartes à la quinte royale',
    'Full, couleur, quinte, brelan',
    '4 cartes à la quinte flush',
    'Deux paires',
    'Paire haute (valets ou mieux)',
    '3 cartes à la quinte royale',
    '4 cartes à la couleur',
    'Paire basse (2 à 10)',
    '4 cartes à une quinte ouverte (ex. 5-6-7-8)',
    '2 hautes cartes de même couleur',
    '3 cartes à la quinte flush',
    'Roi-dame-valet de couleurs différentes : garde les trois',
    '2 hautes cartes de couleurs différentes (s’il y en a plus, garde les 2 plus basses)',
    '10 avec un valet, une dame ou un roi de même couleur',
    'Une seule haute carte',
    'Tout jeter',
  ]]] },
  deuces: { table: 'dw-full', groups: [
    ['Avec quatre 2', ['Les quatre 2']],
    ['Avec trois 2', ['Quinte royale avec joker, quintuple', 'Les trois 2 seuls']],
    ['Avec deux 2', ['Carré ou mieux (quinte royale, quintuple, quinte flush, carré)', '4 cartes à la quinte royale', '4 cartes à la quinte flush avec deux cartes consécutives, 6-7 ou plus', 'Les deux 2 seuls']],
    ['Avec un 2', ['Carré ou mieux', '4 cartes à la quinte royale', 'Full', '4 cartes à la quinte flush avec trois cartes consécutives, 5-6-7 ou plus', 'Brelan', 'Couleur, quinte', '4 cartes à la quinte flush', '3 cartes à la quinte royale', '3 cartes à la quinte flush avec deux cartes consécutives, 6-7 ou plus', 'Le 2 seul']],
    ['Sans 2', ['Quinte royale naturelle', '4 cartes à la quinte royale', 'Quinte flush, carré, full, couleur, brelan, quinte', '4 cartes à la quinte flush', '3 cartes à la quinte royale', 'Une paire (avec deux paires, n’en garde qu’une)', '4 cartes à la couleur', '4 cartes à une quinte ouverte', '3 cartes à la quinte flush', '2 cartes à la quinte royale (dame-valet ou mieux)', 'Tout jeter']],
  ] },
};

export function mount(root, setStats) {
  const g = (st.vpStratGame || 'job');
  root.innerHTML = `<div class="vp strat">
    <div class="chips" id="games" style="margin:12px 0"></div>
    <div class="sgrid"><div id="list"></div><div class="box" id="pay"></div></div>
    <p class="small">Liste simplifiée : à lire de haut en bas, garde la première ligne qui correspond à ta main. Elle est très proche de la stratégie parfaite ; l’Exercice, lui, calcule la tenue exacte et fait foi en cas de doute.</p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  const draw = () => {
    const cur = st.vpStratGame || 'job', L = LISTS[cur];
    $('games').innerHTML = [['job', 'Jacks or Better 9/6'], ['deuces', 'Deuces Wild plein paiement']].map(([k, n]) => `<button class="chip" data-g="${k}" aria-pressed="${k === cur}">${n}</button>`).join('');
    $('list').innerHTML = L.groups.map(([title, items]) => `<div class="box" style="margin-bottom:10px"><h2>${title}</h2><ol class="prio">${items.map(x => `<li>${x}</li>`).join('')}</ol></div>`).join('');
    $('pay').innerHTML = payH(L.table);
  };
  $('games').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; st.vpStratGame = b.dataset.g; save(); draw(); });
  setStats([]); draw();
}
