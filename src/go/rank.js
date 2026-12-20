// Classement entre joueurs (comptes facultatifs) : défi du jour (score puis temps) et XP de la semaine (lundi → dimanche).
// Lecture publique ; il faut un compte pour y figurer. Pour le plaisir : aucun prix, argent fictif.
import { st } from '../state.js';
import { A, enabled, load, esc, aic, bindAccount } from '../account.js';
import { weekOf } from './weekly.js';
import { dayOf } from './rev.js';
import { fmtTime } from './common.js';
import { num } from '../ui/util.js';
import { loc, t } from '../i18n.js';

const TOP = 50;
let tab = 'day';

export function mount(root, setStats) {
  let alive = true, data = null, err = '', loading = true;
  const offB = bindAccount(root, () => { if (alive) get(); });
  const me = () => (A.user && A.state === 'in' ? A.user.uid : null);
  const stats = () => {
    const mine = data && data.mine;
    setStats([[mine ? mine.place + '' : '–', t('ta place')], [data ? num(data.total) : '–', t('joueurs')], [tab === 'day' ? (st.dailyLog && st.dailyLog[dayOf()] ? st.dailyLog[dayOf()].score + '/20' : '–') : num(weekScore()), tab === 'day' ? t('aujourd’hui') : t('XP cette semaine')]]);
  };
  const weekScore = () => { const w = weekOf().id; return st.xpWk && st.xpWk.w === w ? Math.max(0, (st.xp || 0) - st.xpWk.base) : 0; };

  async function get() {
    loading = true; err = ''; render();
    const which = tab;
    try {
      const F = await load();
      const day = dayOf(), w = weekOf().id;
      const col = which === 'day' ? F.collection(F.db, 'daily', day, 'scores') : F.collection(F.db, 'weekly', w, 'xp');
      const field = which === 'day' ? 'k' : 'xp';
      const [snap, total] = await Promise.all([
        F.getDocs(F.query(col, F.orderBy(field, 'desc'), F.limit(TOP))),
        F.getCount(col).then(c => c.data().count).catch(() => 0),
      ]);
      const rows = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
      let mine = null;
      const uid = me();
      if (uid) {
        const i = rows.findIndex(r => r.id === uid);
        if (i >= 0) mine = { place: i + 1, row: rows[i] };
        else {
          const s = await F.getDoc(F.doc(col, uid));
          if (s.exists()) {
            const r = s.data(), above = await F.getCount(F.query(col, F.where(field, '>', r[field])));
            mine = { place: above.data().count + 1, row: Object.assign({ id: uid }, r) };
          }
        }
      }
      if (which === tab) data = { rows, mine, total };
    } catch (e) {
      err = e && e.code === 'off' ? '' : t('Classement indisponible pour le moment (pas de connexion internet ?).');
      data = null;
    }
    loading = false;
    if (alive && which === tab) { render(); stats(); }
  }

  const val = r => (tab === 'day' ? `<b>${r.score}/20</b><small>${fmtTime(r.timeMs)}</small>` : `<b>${num(r.xp)} XP</b>`);
  const row = (r, place) => `<li class="${r.id === me() ? 'me' : ''}"><span class="rk-n">${place}</span><span class="rk-p">${esc(r.pseudo)}${r.id === me() ? ` <em>${t('toi')}</em>` : ''}</span><span class="rk-v">${val(r)}</span></li>`;

  function render() {
    if (!alive) return;
    if (!enabled()) { root.innerHTML = `<div class="rank"><p class="center small">${t('Le classement n’est pas encore disponible.')}</p></div>`; return; }
    const w = weekOf();
    const range = tab === 'day'
      ? new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' })
      : t('du {a} au {b}', { a: dateOf(w.id).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric' }), b: dateOf(w.end).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }) });
    const signed = A.state === 'in' || (!A.user && st.acct);
    let body;
    if (loading && !data) body = `<p class="center small rk-wait">${t('Chargement…')}</p>`;
    else if (err) body = `<p class="center small">${err}</p><button class="ghost wide" id="rkRetry">${t('Réessayer')}</button>`;
    else if (!data || !data.rows.length) body = `<p class="center rk-empty">${tab === 'day' ? t('Personne n’est encore classé aujourd’hui. Sois le premier !') : t('Personne n’est encore classé cette semaine.')}</p>`;
    else {
      const inTop = data.mine && data.mine.place <= data.rows.length;
      body = `<ol class="rk-list">${data.rows.map((r, i) => row(r, i + 1)).join('')}</ol>
        ${data.mine && !inTop ? `<ol class="rk-list rk-mine">${row(data.mine.row, data.mine.place)}</ol>` : ''}`;
    }
    let call = '';
    if (!signed) call = `<div class="rk-cta">${aic('trophy')}<p>${t('Le classement se regarde sans compte. Pour y entrer, crée un compte (gratuit) : seul ton pseudo est visible.')}</p><button class="deal" data-acc="open">${t('Créer un compte pour y entrer')}</button></div>`;
    else if (A.state === 'pseudo') call = `<div class="rk-cta"><button class="deal" data-acc="pseudo">${t('Choisir mon pseudo')}</button></div>`;
    else if (data && !data.mine && !loading && !err) call = tab === 'day'
      ? `<div class="rk-cta">${st.dailyLog && st.dailyLog[dayOf()] ? `<p class="small">${t('Ton score arrive dans quelques secondes.')}</p>` : `<p>${t('Fais le défi du jour pour entrer au classement : seule la première tentative compte.')}</p><a class="deal rk-a" href="#go-daily">${t('Faire le défi du jour')}</a>`}</div>`
      : `<div class="rk-cta"><p class="small">${t('Joue juste pour gagner de l’XP : tu entres au classement de la semaine à la prochaine sauvegarde.')}</p></div>`;
    root.innerHTML = `<div class="rank">
      <div class="rk-tabs" role="tablist">${[['day', t('Défi du jour')], ['week', t('Semaine')]].map(([k, n]) => `<button class="chip" role="tab" data-tab="${k}" aria-selected="${tab === k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>
      <p class="small center rk-range">${range}${tab === 'day' ? ' · ' + t('score, puis le temps le plus court') : ' · ' + t('XP gagné cette semaine')}</p>
      ${call}${body}
      <p class="small center rk-note">${t('Classement pour le plaisir : aucun prix, argent fictif.')}</p></div>`;
    const rb = root.querySelector('#rkRetry'); if (rb) rb.onclick = get;
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === tab) return;
    tab = b.dataset.tab; data = null; get(); stats();
  });
  const onSync = () => { if (alive) get(); };
  window.addEventListener('btcsync', onSync);
  stats(); get();
  // Après un défi tout juste fini, le score part avec un court délai : on rafraîchit une fois.
  const tm = setTimeout(() => { if (alive && tab === 'day' && st.dailyLog && st.dailyLog[dayOf()] && !(data && data.mine)) get(); }, 4000);
  return () => { alive = false; offB(); clearTimeout(tm); window.removeEventListener('btcsync', onSync); };
}
const dateOf = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
