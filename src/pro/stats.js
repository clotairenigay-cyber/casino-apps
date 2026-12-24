// Pro · Statistiques : erreurs les plus fréquentes, précision par exercice, 30 derniers jours.
import { st } from '../state.js';
import { missLabel } from '../go/label.js';
import { canReview, setFocus } from '../go/rev.js';
import { logo } from '../ui/icons.js';
import { today } from '../progress.js';
import { t } from '../i18n.js';

const pct = (ok, n) => (n ? Math.round(ok / n * 100) + '\u00a0%' : '–');
export function mount(root, setStats) {
  const miss = Object.entries(st.miss || {}).map(([k, n]) => [k, n, missLabel(k)]).filter(x => x[2]).sort((x, y) => y[1] - x[1]).slice(0, 10);
  const days = []; let tot = [0, 0];
  for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const h = (st.hist || {})[today(d)] || [0, 0]; days.push(h); tot[0] += h[0]; tot[1] += h[1]; }
  const active = days.filter(h => h[1]).length;
  setStats([[pct(tot[0], tot[1]), t('précision 30 j')], [tot[1], t('réponses 30 j')], [active, t('jours actifs')]]);
  const rows = [
    [t('Blackjack · exercice'), st.ok, st.n], [t('Blackjack · partie'), st.rOk, st.rDec], [t('Compte en partie'), st.cOk, st.cQ],
    [t('Paquet chronométré'), st.deckOk, st.deckN], [t('Compte réel'), st.tcOk, st.tcN], [t('Écarts (Pro)'), st.devOk, st.devN],
    [t('Video Poker · exercice'), st.vpOk, st.vpN], [t('Choix de machine'), st.vmOk, st.vmN], ['Spanish 21 · ' + t('Exercice'), st.s21Ok, st.s21N], ['Spanish 21 · ' + t('Partie'), st.s21pOk, st.s21pN],
    ['Three Card Poker', st.tcpOk, st.tcpN], ['Ultimate Texas Hold’em', st.uthOk, st.uthN],
    ['Texas Hold’em · ' + t('Cotes'), st.oddOk, st.oddN], ['Texas Hold’em · ' + t('Préflop'), st.preOk, st.preN], ['Texas Hold’em · ' + t('Duels'), st.duelOk, st.duelN],
    [t('Le prix des mises'), st.betOk, st.betN],
  ].filter(r => r[2]);
  root.innerHTML = `<div class="me">
    <section class="box"><h2>${t('Tes erreurs les plus fréquentes')}</h2>
      ${miss.length ? `<p class="small">${t('Touche une ligne pour la rejouer tout de suite.')}</p>
        <ol class="miss">${miss.map(([k, n, l]) => `<li><a href="${canReview(k) ? '#go-review' : '#pk-duel'}" data-k="${k}">${logo(l.logo, 28)}<span><em>${l.game}</em>${l.name}${l.tip ? `<small>${l.tip}</small>` : ''}</span><b aria-label="${t('{n} erreurs', { n })}">${n}×</b></a></li>`).join('')}</ol>
        <a class="deal btnlink" href="#go-review">${t('Revoir mes erreurs')}</a>` : `<p class="small">${t('Pas encore d’erreur enregistrée. Joue quelques mains !')}</p>`}</section>
    <section class="box"><h2>${t('Précision par exercice')}</h2>
      ${rows.length ? '' : `<p class="small">${t('Pas encore de réponse. Joue quelques mains !')}</p>`}<table class="dtab">${rows.map(([n, ok, all]) => `<tr><td>${n}</td><td>${pct(ok || 0, all || 0)}</td><td class="small">${t('{n} rép.', { n: all || 0 })}</td></tr>`).join('')}</table></section>
    <section class="box"><h2>${t('Précision sur 30 jours')}</h2>
      <div class="bars b30" role="img" aria-label="${t('Précision par jour')}">${days.map(h => `<div class="bar"><i style="height:${h[1] ? Math.max(4, h[0] / h[1] * 100) : 0}%;background:${h[1] ? 'var(--gold)' : 'transparent'}"></i></div>`).join('')}</div>
      <p class="small">${t('Une barre par jour, hauteur = % de bonnes réponses. Vise 95 % et plus avant de jouer pour de vrai.')}</p></section>
  </div>`;
  root.addEventListener('click', e => { const a = e.target.closest('[data-k]'); if (a && canReview(a.dataset.k)) setFocus(a.dataset.k); });
}
