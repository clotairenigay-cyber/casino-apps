// Stratégie simplifiée : la liste des priorités de tenue, à lire de haut en bas.
import { payH } from './ui.js';
import { st, save } from '../state.js';
import { t } from '../i18n.js';

const LISTS = {
  job: { table: 'job-9-6', groups: [[t('Toutes les mains'), [
    t('Quinte flush royale, quinte flush, carré'),
    t('4 cartes à la quinte royale'),
    t('Full, couleur, quinte, brelan'),
    t('4 cartes à la quinte flush'),
    t('Deux paires'),
    t('Paire haute (valets ou mieux)'),
    t('3 cartes à la quinte royale'),
    t('4 cartes à la couleur'),
    t('Paire basse (2 à 10)'),
    t('4 cartes à une quinte ouverte (ex. 5-6-7-8)'),
    t('2 hautes cartes de même couleur'),
    t('3 cartes à la quinte flush'),
    t('Roi-dame-valet de couleurs différentes : garde les trois'),
    t('2 hautes cartes de couleurs différentes (s’il y en a plus, garde les 2 plus basses)'),
    t('10 avec un valet, une dame ou un roi de même couleur'),
    t('Une seule haute carte'),
    t('Tout jeter'),
  ]]] },
  deuces: { table: 'dw-full', groups: [
    [t('Avec quatre 2'), [t('Les quatre 2')]],
    [t('Avec trois 2'), [t('Quinte royale avec joker, quintuple'), t('Les trois 2 seuls')]],
    [t('Avec deux 2'), [t('Carré ou mieux (quinte royale, quintuple, quinte flush, carré)'), t('4 cartes à la quinte royale'), t('4 cartes à la quinte flush avec deux cartes consécutives, 6-7 ou plus'), t('Les deux 2 seuls')]],
    [t('Avec un 2'), [t('Carré ou mieux'), t('4 cartes à la quinte royale'), t('Full'), t('4 cartes à la quinte flush avec trois cartes consécutives, 5-6-7 ou plus'), t('Brelan'), t('Couleur, quinte'), t('4 cartes à la quinte flush'), t('3 cartes à la quinte royale'), t('3 cartes à la quinte flush avec deux cartes consécutives, 6-7 ou plus'), t('Le 2 seul')]],
    [t('Sans 2'), [t('Quinte royale naturelle'), t('4 cartes à la quinte royale'), t('Quinte flush, carré, full, couleur, brelan, quinte'), t('4 cartes à la quinte flush'), t('3 cartes à la quinte royale'), t('Une paire (avec deux paires, n’en garde qu’une)'), t('4 cartes à la couleur'), t('4 cartes à une quinte ouverte'), t('3 cartes à la quinte flush'), t('2 cartes à la quinte royale (dame-valet ou mieux)'), t('Tout jeter')]],
  ] },
};

export function mount(root, setStats) {
  const g = (st.vpStratGame || 'job');
  root.innerHTML = `<div class="vp strat">
    <div class="chips" id="games" style="margin:12px 0"></div>
    <div class="sgrid"><div id="list"></div><div class="box" id="pay"></div></div>
    <p class="small">${t('Liste simplifiée : à lire de haut en bas, garde la première ligne qui correspond à ta main. Elle est très proche de la stratégie parfaite ; l’Exercice, lui, calcule la tenue exacte et fait foi en cas de doute.')}</p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  const draw = () => {
    const cur = st.vpStratGame || 'job', L = LISTS[cur];
    $('games').innerHTML = [['job', 'Jacks or Better 9/6'], ['deuces', t('Deuces Wild plein paiement')]].map(([k, n]) => `<button class="chip" data-g="${k}" aria-pressed="${k === cur}">${n}</button>`).join('');
    $('list').innerHTML = L.groups.map(([title, items]) => `<div class="box" style="margin-bottom:10px"><h2>${title}</h2><ol class="prio">${items.map(x => `<li>${x}</li>`).join('')}</ol></div>`).join('');
    $('pay').innerHTML = payH(L.table);
  };
  $('games').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; st.vpStratGame = b.dataset.g; save(); draw(); });
  setStats([]); draw();
}
