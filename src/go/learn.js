// Leçon : 3 mains guidées puis une main sans aide, corrigée comme à l'entraînement. « Passer » reste visible et ne rapporte rien.
import { st, save } from '../state.js';
import { cardH, actBtns } from '../bj/render.js';
import { addXp, checkBadges, sfx } from '../progress.js';
import { sleep, chose } from '../ui/util.js';
import { ic } from '../ui/icons.js';
import { ACT } from '../bj/strategy.js';
import { focusMode } from '../ui/guard.js';
import { t } from '../i18n.js';

const C = (r, s) => ({ r, s, v: r === 'A' ? 11 : isNaN(+r) ? 10 : +r, anim: true });
const total = cs => { let t = 0, a = 0; for (const c of cs) { if (c.hidden) continue; t += c.v; if (c.v === 11) a++; } while (t > 21 && a) { t -= 10; a--; } return t; };

// Chaque étape : cartes du croupier, mains du joueur, phrase, action attendue, et ce qui se passe après.
const STEPS = [
  { tag: t('Le but'), d: [C('7', '♣'), { ...C('K', '♦'), hidden: true }], p: [[C('10', '♠'), C('6', '♥')]],
    say: t('Fais plus que le croupier <b>sans dépasser 21</b>. Tu as 16, il montre un 7. Imagine un 10 sous sa carte cachée : il aurait 17 et tu perdrais. <b>Tire une carte.</b>'), act: 'H',
    then: [{ hit: C('4', '♦'), say: t('20 ! Maintenant <b>reste</b> : une carte de plus te ferait sûrement dépasser.'), act: 'S' },
      { reveal: true, say: t('Le croupier retourne sa carte : 17. Ton 20 gagne.') }] },
  { tag: t('Doubler'), d: [C('6', '♠'), { ...C('10', '♥'), hidden: true }], p: [[C('6', '♦'), C('5', '♣')]],
    say: t('11 contre un 6 faible : c’est le meilleur moment pour <b>doubler</b> ta mise (tu reçois une seule carte).'), act: 'D',
    then: [{ hit: C('9', '♥'), auto: true, say: t('20 avec une mise double…') },
      { reveal: true, dealer: [C('8', '♣')], say: t('Le croupier tire et dépasse (24). Tu gagnes le double.') }] },
  { tag: t('Séparer'), d: [C('10', '♣'), { ...C('9', '♠'), hidden: true }], p: [[C('8', '♠'), C('8', '♥')]],
    say: t('Deux 8 font 16, la pire main. <b>Sépare-les</b> : tu joues deux mains qui commencent par 8.'), act: 'P',
    then: [{ split: [C('10', '♦'), C('3', '♣')], say: t('Mieux : 18 et 11 au lieu de 16. Retiens : <b>toujours séparer les As et les 8</b>.') }] },
  { tag: t('À toi'), free: 'S', d: [C('5', '♦'), { ...C('10', '♣'), hidden: true }], p: [[C('10', '♥'), C('3', '♠')]],
    say: t('Sans aide cette fois : tu as 13, il montre un 5. <b>Que fais-tu ?</b>') },
];

export function mount(root, setStats) {
  let k = 0, sub = -1, d = [], p = [], say = '', act = null, busy = false, done = false, cur = 0, fb = null, gain = false;
  const load = () => { const s = STEPS[k]; d = s.d ? s.d.map(c => ({ ...c })) : []; p = s.p ? s.p.map(h => h.map(c => ({ ...c }))) : []; say = s.say; act = s.free ? 'free' : s.act; sub = -1; cur = 0; fb = null; };
  const hand = (cs, on) => `<div class="hand${on ? ' on' : ''}"><div class="cards">${cs.map(c => cardH(c)).join('')}</div><div class="ht">${cs.some(c => c.hidden) ? '&nbsp;' : total(cs)}</div></div>`;

  function render() {
    const s = STEPS[k];
    if (done) {
      root.innerHTML = `<div class="learn lend"><div class="dico">${ic('cap')}</div><h2>${t('Tu connais les bases !')}</h2>${gain ? `<p class="lgain">+100 XP · ${t('Bases acquises')}</p>` : ''}
        <p>${t('Trois réflexes à garder :')}</p>
        <ul class="lrules"><li><b>11</b><span>${t('Double contre une petite carte du croupier.')}</span></li><li><b>8-8</b><span>${t('Sépare toujours les 8 et les As.')}</span></li><li><b>13+</b><span>${t('Reste si le croupier montre de 2 à 6.')}</span></li></ul>
        <a class="deal btnlink" href="#bj-drill">${t('M’entraîner sur 20 mains')}</a><a class="ghost wide btnlink" href="#accueil">${t('Voir tous les jeux')}</a>
        <p class="small">${t('À l’entraînement, l’appli te corrige à chaque main.')}</p></div>`;
      window.scrollTo(0, 0);
      return;
    }
    const bubble = fb ? `<div class="fb show ${fb.ok ? 'good' : 'bad'}" role="status"><h2>${t(fb.ok ? 'Bonne réponse : {a}' : 'Non, il fallait {a}', { a: ACT.S[0].toLowerCase() })}</h2>${fb.ok ? '' : chose(ACT[fb.a][0].toLowerCase())}<p>${say}</p></div>` : `<div class="coach" aria-live="polite">${say}</div>`;
    root.innerHTML = `<div class="learn real">
      <div class="lhead"><div class="lprog"><div class="pbar" aria-hidden="true">${STEPS.map((x, j) => `<i class="${j < k ? 'ok' : j === k ? 'on' : ''}"></i>`).join('')}</div><h1>${s.tag} <small>${t('Main {i} sur {n}', { i: k + 1, n: STEPS.length })}</small></h1></div><button class="ghost skip" id="skip">${t('Passer')}</button></div>
      <section class="table"><div class="zone">${t('Croupier')}</div><div class="hands">${hand(d)}</div><div class="zone" style="margin-top:8px">${t('Toi')}</div><div class="hands">${p.map((h, i) => hand(h, p.length > 1 && i === cur)).join('')}</div></section>
      <div class="dock">${bubble}<div id="lact">${act ? `<div class="acts${act === 'free' ? '' : ' guide'}">${actBtns(a => (a === 'R' ? 'hide' : act === 'free' ? a === 'P' : a !== act))}</div>`
        : `<button class="deal" id="nx">${k + 1 < STEPS.length ? t('Main suivante') : t('Terminer')}</button>`}</div></div></div>`;
    if (act && act !== 'free') root.querySelector(`[data-a="${act}"]`).classList.add('pulse');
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
  /** Dernière main : n'importe quelle réponse, puis la correction et ce qui arrive au croupier. */
  function answer(a) {
    const ok = a === STEPS[k].free;
    fb = { ok, a }; act = null;
    d[1].hidden = false; d[1].anim = true; d.push(C('K', '♠'));
    say = t('Le croupier avait 15 : il doit tirer et dépasse (25). Avec un 5, c’est lui qui prend le risque.');
    sfx(ok ? 'ok' : 'bad'); render();
  }
  function finish() {
    if (!st.learnDone) { st.learnDone = true; addXp(100); gain = true; checkBadges(true); sfx('level'); }
    save(); focusMode(false); done = true; render();
  }
  function next() { k++; if (k >= STEPS.length) finish(); else { load(); render(); } }

  root.addEventListener('click', e => {
    if (e.target.closest('#skip')) { if (!st.learnDone) st.learnSkip = 1; save(); location.hash = 'accueil'; return; }
    if (busy) return;
    const a = e.target.closest('button[data-a]');
    if (a && act === 'free') { answer(a.dataset.a); return; }
    if (a && a.dataset.a === act) { act = null; step(); return; }
    if (e.target.closest('#nx')) next();
  });
  focusMode(true); load(); render();
}
