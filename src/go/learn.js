// Tutoriel : 4 mains guidées, une phrase à la fois, bouton « Passer » toujours visible.
import { st, save } from '../state.js';
import { cardH, actBtns } from '../bj/render.js';
import { addXp, checkBadges, sfx } from '../progress.js';
import { sleep } from '../ui/util.js';
import { ic } from '../ui/icons.js';
import { t } from '../i18n.js';

const C = (r, s) => ({ r, s, v: r === 'A' ? 11 : isNaN(+r) ? 10 : +r, anim: true });
const total = cs => { let t = 0, a = 0; for (const c of cs) { if (c.hidden) continue; t += c.v; if (c.v === 11) a++; } while (t > 21 && a) { t -= 10; a--; } return t; };

// Chaque étape : cartes du croupier, mains du joueur, phrase, action attendue, et ce qui se passe après.
const STEPS = [
  { tag: t('1/4 · Le but'), d: [C('7', '♣'), { ...C('K', '♦'), hidden: true }], p: [[C('10', '♠'), C('6', '♥')]],
    say: t('Fais plus que le croupier <b>sans dépasser 21</b>. Tu as 16, il montre un 7 : il a sûrement 17. <b>Tire une carte.</b>'), act: 'H',
    then: [{ hit: C('4', '♦'), say: t('20 ! Maintenant <b>reste</b> : une carte de plus te ferait sûrement dépasser.'), act: 'S' },
      { reveal: true, say: t('Le croupier retourne sa carte : 17. Ton 20 gagne.') }] },
  { tag: t('2/4 · Doubler'), d: [C('6', '♠'), { ...C('10', '♥'), hidden: true }], p: [[C('6', '♦'), C('5', '♣')]],
    say: t('11 contre un 6 faible : c’est le meilleur moment pour <b>doubler</b> ta mise (tu reçois une seule carte).'), act: 'D',
    then: [{ hit: C('9', '♥'), auto: true, say: t('20 avec une mise double…') },
      { reveal: true, dealer: [C('8', '♣')], say: t('Le croupier tire et dépasse (24). Tu gagnes le double.') }] },
  { tag: t('3/4 · Séparer'), d: [C('10', '♣'), { ...C('9', '♠'), hidden: true }], p: [[C('8', '♠'), C('8', '♥')]],
    say: t('Deux 8 font 16, la pire main. <b>Sépare-les</b> : tu joues deux mains qui commencent par 8.'), act: 'P',
    then: [{ split: [C('10', '♦'), C('3', '♣')], say: t('Mieux : 18 et 11 au lieu de 16. Retiens : <b>toujours séparer les As et les 8</b>.') }] },
  { tag: t('4/4 · Compter'), count: [C('2', '♠'), C('K', '♥'), C('5', '♦'), C('9', '♣'), C('A', '♠')],
    say: t('Le comptage Hi-Lo : <b>2 à 6 = +1</b>, 7 à 9 = 0, <b>10 à As = −1</b>. Additionne ces 5 cartes.'), ans: 0 },
];

export function mount(root, setStats) {
  setStats([[st.learnDone ? '✓' : '–', t('tutoriel')], [STEPS.length, t('étapes')], [t('2 min'), t('durée')]]);
  let k = 0, sub = -1, d = [], p = [], say = '', act = null, busy = false, done = false, cur = 0;
  const load = () => { const s = STEPS[k]; d = s.d ? s.d.map(c => ({ ...c })) : []; p = s.p ? s.p.map(h => h.map(c => ({ ...c }))) : []; say = s.say; act = s.act || null; sub = -1; cur = 0; };
  const hand = (cs, on) => `<div class="hand${on ? ' on' : ''}"><div class="cards">${cs.map(c => cardH(c)).join('')}</div><div class="ht">${cs.some(c => c.hidden) ? '&nbsp;' : total(cs)}</div></div>`;

  function render() {
    const s = STEPS[k];
    if (done) {
      root.innerHTML = `<div class="learn center"><div class="box big-box"><div class="dico">${ic('cap')}</div><h2>${t('Tu connais les bases !')}</h2>
        <p>${t('La suite se joue à l’entraînement : l’appli te corrige à chaque main.')}</p>
        <a class="deal btnlink" href="#bj-drill">${t('Commencer l’exercice')}</a><a class="ghost wide btnlink" href="#go-daily">${t('Faire le défi du jour')}</a></div></div>`;
      return;
    }
    const isCount = !!s.count;
    root.innerHTML = `<div class="learn real">
      <div class="lhead"><span class="tag">${s.tag}</span><button class="ghost skip" id="skip">${t('Passer')}</button></div>
      <section class="table">
        ${isCount ? `<div class="zone">${t('Cartes vues')}</div><div class="hands"><div class="hand"><div class="cards">${s.count.map(c => cardH(c)).join('')}</div></div></div>`
          : `<div class="zone">${t('Croupier')}</div><div class="hands">${hand(d)}</div><div class="zone" style="margin-top:8px">${t('Toi')}</div><div class="hands">${p.map((h, i) => hand(h, p.length > 1 && i === cur)).join('')}</div>`}
      </section>
      <div class="coach" aria-live="polite">${say}</div>
      <div class="dock">${isCount
        ? `<div class="acts three">${[-1, 0, 1].map(v => `<button class="cnt-b" data-c="${v}">${v > 0 ? '+1' : v < 0 ? '−1' : '0'}</button>`).join('')}</div>`
        : act ? `<div class="acts guide">${actBtns(a => a !== act)}</div>` : `<button class="deal" id="nx">${k + 1 < STEPS.length ? t('Main suivante') : t('Terminer')}</button>`}</div></div>`;
    if (act) root.querySelector(`[data-a="${act}"]`).classList.add('pulse');
  }
  async function step() {
    const s = STEPS[k]; busy = true;
    while (++sub < s.then.length) {
      const t = s.then[sub];
      if (t.hit) { p[cur].push({ ...t.hit }); sfx('card'); }
      if (t.split) { const [a, b] = p[0]; p = [[a, { ...t.split[0] }], [b, { ...t.split[1] }]]; sfx('card'); }
      if (t.reveal) { d[1].hidden = false; d[1].anim = true; (t.dealer || []).forEach(c => d.push({ ...c })); sfx('card'); }
      say = t.say; act = t.act || null; render();
      if (!t.auto) break;
      await sleep(900);
    }
    if (sub >= s.then.length - 1 && !act) sfx('ok');
    busy = false;
  }
  function finish() {
    if (!st.learnDone) { st.learnDone = true; addXp(100); }
    checkBadges(); save(); done = true; render();
  }
  function next() { k++; if (k >= STEPS.length) finish(); else { load(); render(); } }

  root.addEventListener('click', e => {
    if (e.target.closest('#skip')) { finish(); return; }
    if (busy) return;
    const a = e.target.closest('button[data-a]');
    if (a && a.dataset.a === act) { act = null; step(); return; }
    const c = e.target.closest('[data-c]');
    if (c) {
      const ok = +c.dataset.c === STEPS[k].ans;
      say = ok ? t('✓ Exact : +1 −1 +1 0 −1 = <b>0</b>. Au casino, tu gardes ce total en tête pendant tout le sabot.') : t('Presque : +1 (le 2) −1 (le K) +1 (le 5) 0 (le 9) −1 (l’As) = <b>0</b>.');
      sfx(ok ? 'ok' : 'bad');
      act = null;
      root.querySelector('.coach').innerHTML = say;
      root.querySelector('.dock').innerHTML = `<button class="deal" id="nx">${t('Terminer')}</button>`;
      return;
    }
    if (e.target.closest('#nx')) next();
  });
  load(); render();
}
