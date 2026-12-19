// Pro · Statistiques : erreurs les plus fréquentes, précision par exercice, 30 derniers jours.
import { st, save } from '../state.js';
import { UPL, UP, rule } from '../bj/strategy.js';
import { DEVS } from './devdata.js';
import { today } from '../progress.js';
import { t } from '../i18n.js';

const pct = (ok, n) => (n ? Math.round(ok / n * 100) + ' %' : '–');
function labelOf(key) {
  const [g, a, b] = key.split('|');
  if (g === 'dev') { const d = DEVS.find(x => x.id === a); return d ? t('Écart : {x}', { x: d.label }) : a; }
  if (g === 'bj') {
    const k = a[0], v = +a.slice(1), up = +b, ui = UP.indexOf(up);
    const name = k === 'p' ? (v === 11 ? t('Paire d’As') : t('Paire de {v}', { v })) : k === 's' ? t('As-{v} ({s} souple)', { v, s: 11 + v }) : t('{v} dur', { v });
    return `${t('{name} contre {up}', { name, up: UPL[ui] })}<small>${rule(k, v)}</small>`;
  }
  return key;
}

export function mount(root, setStats) {
  const miss = Object.entries(st.miss || {}).sort((x, y) => y[1] - x[1]).slice(0, 10);
  const days = []; let tot = [0, 0];
  for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const h = (st.hist || {})[today(d)] || [0, 0]; days.push(h); tot[0] += h[0]; tot[1] += h[1]; }
  const active = days.filter(h => h[1]).length;
  setStats([[pct(tot[0], tot[1]), t('précision 30 j')], [tot[1], t('réponses 30 j')], [active, t('jours actifs')]]);
  const rows = [
    [t('Blackjack · exercice'), st.ok, st.n], [t('Blackjack · partie'), st.rOk, st.rDec], [t('Compte en partie'), st.cOk, st.cQ],
    [t('Paquet chronométré'), st.deckOk, st.deckN], [t('Compte réel'), st.tcOk, st.tcN], [t('Écarts (Pro)'), st.devOk, st.devN],
    [t('Video Poker · exercice'), st.vpOk, st.vpN], [t('Choix de machine'), st.vmOk, st.vmN],
  ];
  root.innerHTML = `<div class="me">
    <section class="box"><h2>${t('Tes erreurs les plus fréquentes')}</h2>
      ${miss.length ? `<ol class="miss">${miss.map(([k, n]) => `<li><span>${labelOf(k)}</span><b>${n}×</b></li>`).join('')}</ol>
        <a class="deal btnlink" href="#bj-drill" id="rev">${t('Réviser mes erreurs à l’exercice')}</a>` : `<p class="small">${t('Pas encore d’erreur enregistrée. Joue quelques mains !')}</p>`}</section>
    <section class="box"><h2>${t('Précision par exercice')}</h2>
      <table class="dtab">${rows.map(([n, ok, all]) => `<tr><td>${n}</td><td>${pct(ok || 0, all || 0)}</td><td class="small">${t('{n} rép.', { n: all || 0 })}</td></tr>`).join('')}</table></section>
    <section class="box"><h2>${t('Précision sur 30 jours')}</h2>
      <div class="bars b30" role="img" aria-label="${t('Précision par jour')}">${days.map(h => `<div class="bar"><i style="height:${h[1] ? Math.max(4, h[0] / h[1] * 100) : 0}%;background:${h[1] ? 'var(--gold)' : 'transparent'}"></i></div>`).join('')}</div>
      <p class="small">${t('Une barre par jour, hauteur = % de bonnes réponses. Vise 95 % et plus avant de jouer pour de vrai.')}</p></section>
  </div>`;
  const r = root.querySelector('#rev'); if (r) r.onclick = () => { st.review = true; save(); };
}
