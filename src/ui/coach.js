// Mini-tutoriels guidés : 2 à 4 bulles la première fois qu'on ouvre un écran.
// Chaque bulle met en valeur un vrai élément de la page (voile léger, l'élément ressort).
// Une seule fois par écran : st.coach['vp-drill'] = 1. resetCoach() les fait revoir.
import { st, save } from '../state.js';
import { t } from '../i18n.js';

/** Étapes par écran : s = sélecteur (ou liste, le premier trouvé), up = ancêtre à entourer, x = texte. */
const STEPS = {
  'vp-drill': () => [
    { s: '#hand', x: t('Voici ta main : touche les cartes à garder (ou les touches 1 à 5).') },
    { s: '.dock #go', x: t('Valide : ta tenue est comparée aux 32 possibles, et chaque erreur est chiffrée.') },
    { s: '#tables', x: t('Change de machine ici : la meilleure tenue dépend de la table de paiement.') },
  ],
  'vp-play': () => [
    { s: '.dock .brow', x: t('Tes crédits fictifs : chaque main coûte 5 crédits.') },
    { s: '.dock #go', x: t('Distribue, touche les cartes à garder, puis tire. L’appli chiffre chaque erreur de tenue.') },
    { s: '#adv', up: 'label', x: t('Besoin d’un coup de main ? Active ceci pour voir la meilleure tenue avant de tirer.') },
  ],
  'vp-mach': () => [
    { s: '#duo', x: t('Deux machines, deux tables de paiement : compare les gains ligne par ligne.') },
    { s: '#duo .mach', x: t('Touche celle qui rend le plus. L’appli te montre ensuite l’écart de retour.') },
  ],
  's21-drill': () => [
    { s: '#dealer', x: t('La carte visible du croupier : c’est elle qui guide ta décision.') },
    { s: '#player', x: t('Ta main. Il n’y a pas de 10 dans le paquet, et la réponse peut changer à partir de 3 cartes.') },
    { s: '#acts', x: t('Choisis ta décision : chaque erreur te montre la règle à retenir.') },
  ],
  's21-play': () => [
    { s: ['.dock .betp', '.dock .bet', '.dock .chips', '#bet', '.betp', '.bets'], x: t('Choisis ta mise en argent fictif, puis distribue.') },
    { s: '.table', x: t('Le croupier en haut, ta main en bas : regarde toujours sa carte visible.') },
    { s: ['.dock .acts:not(.hide)', '.dock'], x: t('Tes décisions se jouent ici. L’appli te corrige à chaque coup.') },
  ],
  's21-chart': () => [
    { s: '#tabs', x: t('Choisis le type de main : totaux durs, mains souples ou paires.') },
    { s: '#tbl', x: t('Ta main à gauche, la carte du croupier en haut : la case donne la décision.') },
    { s: '.chart > p.small', x: t('Un petit chiffre dans une case : à partir de ce nombre de cartes, la décision change.') },
  ],
  'pk-odds': () => [
    { s: '.table', x: t('Le tableau et tes deux cartes : quelle carte compléterait ta main ?') },
    { s: '#acts', x: t('Touche ta réponse. Règle express : outs × 4 au flop, outs × 2 au turn.') },
  ],
  'pk-pre': () => [
    { s: '#seats', x: t('Ta place est en surbrillance : plus tu parles tard, plus tu peux ouvrir de mains.') },
    { s: '#me', x: t('Ta main de départ. Personne n’a relancé avant toi.') },
    { s: '#acts', x: t('Relance ou couche-toi. La grille plus bas montre les mains à ouvrir de chaque place.') },
  ],
  'pk-duel': () => [
    { s: '.table', x: t('Deux mains face à face : elles vont jusqu’à la river, sans miser.') },
    { s: '#acts', x: t('Estime tes chances de gagner et touche le bon pourcentage.') },
  ],
  'tb-uth': () => [
    { s: '#dealer', x: t('Les cartes du croupier restent cachées jusqu’à la fin.') },
    { s: '#board', x: t('Le tableau se dévoile en deux temps : le flop, puis les deux dernières cartes.') },
    { s: '#acts', x: t('Une seule relance par main : 4× avant le flop, 2× au flop ou 1× à la fin. Sinon, checke.') },
  ],
  'tb-tcp': () => [
    { s: '#me', x: t('Tes trois cartes : le nom de ta main est écrit juste en dessous.') },
    { s: '#acts', x: t('Une seule règle : joue dès Dame-6-4 ou mieux, couche-toi en dessous.') },
  ],
  'tb-bets': () => [
    { s: '#acts', x: t('Deux mises : touche celle qui coûte le moins cher sur la durée.') },
    { s: '.opts table.pay', x: t('Le prix de chaque mise : ce que le casino garde en moyenne. Toutes perdent à la longue.') },
  ],
  'bj-real': () => [
    { s: '.shoe', x: t('Le sabot et la défausse : les cartes ne sont brassées qu’à la carte de coupe.') },
    { s: '#rPanel', x: t('Choisis ta mise en argent fictif, puis distribue.') },
    { s: '#oQuiz', up: '.box', x: t('Garde le compte Hi-Lo de tête. L’aide et les questions sur le compte se règlent ici.') },
  ],
  'bj-deck': () => [
    { s: '#stage', x: t('Les cartes défilent ici : +1 pour 2 à 6, 0 pour 7 à 9, −1 pour 10 à As.') },
    { s: '#oSp', x: t('Commence à ton rythme, puis accélère quand tu ne te trompes plus.') },
    { s: '#ctl', x: t('Lance le paquet. À la fin, donne ton compte final.') },
  ],
  'pro-dev': () => [
    { s: '#sets', x: t('Choisis ta liste : tout, Illustrious 18 ou Fab 4.') },
    { s: '#tc', x: t('Le compte réel du moment : c’est lui qui peut changer la bonne décision.') },
    { s: '#acts', x: t('Décide en tenant compte du compte. Le tableau plus bas donne chaque indice.') },
  ],
  'pro-bank': () => [
    { s: '#o-bank', up: '.box', x: t('Règle ta méthode : bankroll, écart de mise, pénétration et temps de jeu.') },
    { s: '#out .kpis', x: t('Le gain espéré et le risque de tout perdre se recalculent à chaque réglage.') },
  ],
};

const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur = null; // bulle ouverte : { close }

/** Fait revoir tous les tutoriels (bouton « Revoir les tutoriels » du profil). */
export function resetCoach() {
  st.coach = {};
  save();
  if (cur) cur.close(false);
}

/** Lance la visite guidée de l'écran, si elle n'a jamais été vue. */
export function coachFor(game, section) {
  if (cur) cur.close(false);
  const key = `${game}-${section}`, mk = STEPS[key];
  if (!mk || (st.coach && st.coach[key])) return;
  const hash = '#' + key;
  // On laisse l'écran se poser (cartes distribuées, rendu différé) avant d'ouvrir.
  const timer = setTimeout(() => { if (location.hash === hash && cur === pending) open(key, hash, mk()); }, 450);
  const pending = { close() { clearTimeout(timer); if (cur === pending) cur = null; } };
  cur = pending;
}

function find(step) {
  for (const s of [].concat(step.s)) {
    let el = document.querySelector('#view ' + s) || document.querySelector(s);
    if (el && step.up) el = el.closest(step.up) || el;
    if (el && el.isConnected) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
    }
  }
  return null;
}

function open(key, hash, steps) {
  steps = steps.filter(find);
  if (!steps.length) { cur = null; return; } // rien à montrer (écran pas encore prêt) : on réessaiera la prochaine fois
  // L'astuce affichée à l'arrivée est remplacée par la visite.
  document.querySelectorAll('#toasts .toast').forEach(x => x.remove());

  const still = reduce();
  const startY = scrollY, back = document.activeElement;
  const root = document.createElement('div');
  root.className = 'tour' + (still ? ' still' : '');
  root.innerHTML = `<div class="tour-veil"></div><div class="tour-spot"></div>
    <div class="tour-bub" role="dialog" aria-modal="true" aria-label="${t('Visite guidée')}">
      <i class="tour-arr"></i>
      <p class="tour-x" aria-live="polite"></p>
      <div class="tour-row"><span class="tour-n"></span>
        <button type="button" class="tour-skip">${t('Passer')}</button>
        <button type="button" class="tour-go"></button></div>
    </div>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  const spot = $('.tour-spot'), bub = $('.tour-bub'), arr = $('.tour-arr'), go = $('.tour-go'), skip = $('.tour-skip');
  let i = -1, el = null, moveT = 0, side = 'below', ro = null, raf = 0, closed = false;

  const PAD = 6, GAP = 12;
  const limits = () => {
    let T = 8, B = innerHeight - 8;
    const rail = document.querySelector('.rail');
    if (rail) { const r = rail.getBoundingClientRect(); if (r.top > innerHeight / 2) B = Math.min(B, r.top - 8); }
    const dock = document.querySelector('#view .dock');
    // Le dock reste collé en bas : il peut cacher ce qui est au-dessus de lui.
    if (dock && el && !dock.contains(el) && !el.contains(dock) && (dock.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) {
      const d = dock.getBoundingClientRect();
      if (d.bottom >= B - 2) B = Math.min(B, d.top - 4);
    }
    return [T, B];
  };
  const fits = (top, bottom, bh, T, B) =>
    top - PAD >= T && bottom + PAD + GAP + bh <= B ? 'below' : top - PAD - GAP - bh >= T && bottom + PAD <= B ? 'above' : '';

  function place() {
    raf = 0;
    if (closed || !el) return;
    if (!el.isConnected) { el = find(steps[i]); if (!el) return next(); }
    const r = el.getBoundingClientRect(), [T, B] = limits();
    const bw = bub.offsetWidth, bh = bub.offsetHeight;
    Object.assign(spot.style, { top: r.top - PAD + 'px', left: r.left - PAD + 'px', width: r.width + 2 * PAD + 'px', height: r.height + 2 * PAD + 'px' });
    const left = Math.max(12, Math.min(innerWidth - 12 - bw, r.left + r.width / 2 - bw / 2));
    let top = side === 'below' ? r.bottom + PAD + GAP : side === 'above' ? r.top - PAD - GAP - bh : B - bh - 4;
    top = Math.max(T, Math.min(B - bh, top));
    bub.style.left = left + 'px'; bub.style.top = top + 'px';
    arr.className = 'tour-arr ' + side;
    arr.style.left = Math.max(18, Math.min(bw - 18, r.left + r.width / 2 - left)) + 'px';
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(place); };

  function show() {
    const s = steps[i];
    el = find(s);
    if (!el) return next(); // l'élément a disparu entre-temps : on saute l'étape
    $('.tour-x').textContent = s.x;
    const last = !steps.slice(i + 1).some(find);
    go.textContent = last ? t('C’est parti') : t('Suivant');
    const n = steps.length;
    $('.tour-n').textContent = n > 1 ? `${i + 1}/${n}` : '';
    $('.tour-n').setAttribute('aria-label', t('Étape {n} sur {m}', { n: i + 1, m: n }));
    // On fait défiler pour voir l'élément et la bulle ensemble, sans bouger si c'est déjà le cas.
    const r = el.getBoundingClientRect(), [T, B] = limits(), bh = bub.offsetHeight;
    side = fits(r.top, r.bottom, bh, T, B);
    let scrolled = false;
    if (!side) {
      const need = r.height + 2 * PAD + GAP + bh;
      const ty = need <= B - T ? T + (B - T - need) / 2 : T + 4;
      const max = document.documentElement.scrollHeight - innerHeight;
      const y = Math.max(0, Math.min(max, scrollY + r.top - PAD - ty)), dy = y - scrollY;
      side = fits(r.top - dy, r.bottom - dy, bh, T, B) || 'in';
      if (Math.abs(dy) > 1) { scrolled = true; scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' }); }
    }
    // Le halo glisse d'un élément à l'autre seulement sans défilement (sinon il suivrait la page en retard).
    clearTimeout(moveT);
    root.classList.toggle('move', !still && !scrolled && !!spot.dataset.on);
    if (root.classList.contains('move')) moveT = setTimeout(() => root.classList.remove('move'), 250);
    if (ro) ro.disconnect();
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(later); ro.observe(el); }
    spot.dataset.on = 1;
    place();
    if (!still) { bub.classList.remove('in'); void bub.offsetWidth; bub.classList.add('in'); }
    go.focus({ preventScroll: true });
  }
  function next() {
    if (closed) return;
    i++;
    if (i >= steps.length) return close(true);
    show();
  }
  function close(done) {
    if (closed) return;
    closed = true;
    if (done) { st.coach = st.coach || {}; st.coach[key] = 1; save(); }
    if (cur === api) cur = null;
    removeEventListener('keydown', onKey, true);
    removeEventListener('scroll', later, true);
    removeEventListener('resize', later);
    removeEventListener('hashchange', onHash);
    if (ro) ro.disconnect();
    if (raf) cancelAnimationFrame(raf);
    clearTimeout(moveT);
    const onPage = location.hash === hash;
    if (onPage && Math.abs(scrollY - startY) > 1) scrollTo({ top: startY, behavior: still ? 'auto' : 'smooth' });
    if (onPage && back && back.isConnected && back !== document.body) back.focus({ preventScroll: true });
    if (still || !onPage) root.remove();
    else { root.classList.add('out'); setTimeout(() => root.remove(), 180); }
  }
  function onKey(e) {
    // La visite garde le clavier : les touches du jeu (1 à 5, Entrée, espace…) attendent la fin.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (document.activeElement === skip) close(true); else next(); }
    else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === go ? skip : go).focus(); }
  }
  const onHash = () => { if (location.hash !== hash) close(false); };
  const api = { close };
  cur = api;

  go.addEventListener('click', next);
  skip.addEventListener('click', () => close(true));
  $('.tour-veil').addEventListener('click', next); // toucher à côté : bulle suivante
  addEventListener('keydown', onKey, true);
  addEventListener('scroll', later, true);
  addEventListener('resize', later);
  addEventListener('hashchange', onHash);
  next();
}
