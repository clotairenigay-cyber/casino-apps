// Compte réel : estimer les paquets restants à partir de la défausse, puis diviser.
import { betUnits } from './cards.js';
import { st, save } from '../state.js';
import { sgn, num, readNum, readInt, chips, onKey } from '../ui/util.js';
import { record, sfx, tipOnce } from '../progress.js';

const half = x => Math.round(x * 2) / 2;

export function mount(root, setStats) {
  root.innerHTML = `<div class="tcx">
    <section class="table" aria-live="polite" id="stage"></section>
    <div class="dock" id="ctl"></div>
    <section class="opts">
      <div class="box"><h2>Réglages</h2><h3>Paquets dans le sabot</h3><div class="chips" id="oDecks"></div>
        <label class="tog">Afficher les repères de paquets sur la défausse<input type="checkbox" id="ticks" ${st.tcTicks !== false ? 'checked' : ''}></label></div>
      <div class="box"><h2>La méthode</h2><p class="small" style="margin-top:0">Au casino, tu vois la défausse, pas le sabot. Estime les paquets déjà joués au demi-paquet près, soustrais du total, puis divise le compte courant par ce qui reste. Arrondis vers le bas pour décider de ta mise.</p></div>
    </section>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let Q;

  const stats = () => setStats([[st.tcN ? Math.round(st.tcOk / st.tcN * 100) + ' %' : '–', 'justes'], [st.tcStreak || 0, 'série'], [st.tcN, 'questions']]);

  function next() {
    const D = st.decks;
    const played = 0.5 + Math.random() * (D - 1.25); // en paquets
    let rc = 0; while (!rc) rc = Math.round((Math.random() * 2 - 1) * 14);
    const left = half(D - played) || 0.5;
    Q = { D, played, rc, left, step: 1, val: D, res: '', ok: null };
    render();
  }

  function tray() {
    const H = 180, ticks = st.tcTicks !== false;
    let t = ''; if (ticks) for (let i = 1; i < Q.D; i++) t += `<span class="tk" style="bottom:${(i / Q.D * 100).toFixed(1)}%"></span>`;
    return `<div class="pile">
      <figure><div class="tray" style="height:${H}px"><i style="height:${(Q.played / Q.D * 100).toFixed(1)}%"></i>${t}</div><figcaption>Défausse<br>(sabot de ${Q.D})</figcaption></figure>
      <div><div class="small">Compte courant</div><div class="big">${sgn(Q.rc)}</div></div>
    </div>`;
  }

  function render() {
    const s1 = Q.step === 1;
    const done = !!Q.res;
    $('stage').innerHTML = `${tray()}
      <div class="label" style="font-size:18px">${s1 ? 'Combien de paquets restent dans le sabot ?' : 'Quel est le compte réel ?'}</div>
      ${s1 ? '<p class="small">Au demi-paquet près.</p>' : `<p class="small">${sgn(Q.rc)} ÷ ${num(Q.left)} paquets. Arrondis vers le bas (vers zéro aussi accepté).</p>`}
      <div class="step"><button data-q="-1" aria-label="Moins" ${done ? 'disabled' : ''}>−</button><input id="tIn" inputmode="decimal" value="${s1 ? num(Q.val) : Q.val}" aria-label="Ta réponse" ${done ? 'disabled' : ''}><button data-q="1" aria-label="Plus" ${done ? 'disabled' : ''}>+</button></div>
      ${Q.err ? `<div class="qr bad">${Q.err}</div>` : ''}${Q.res ? `<div class="qr ${Q.ok ? 'good' : 'bad'}">${Q.res}</div>` : ''}`;
    $('ctl').innerHTML = `<button class="deal" id="go">${!done ? 'Valider' : s1 ? 'Question suivante' : 'Nouvelle situation'}</button>`;
  }

  function go() {
    if (Q.res) { if (Q.step === 1) { Q = { ...Q, step: 2, val: 0, res: '', ok: null }; render(); } else next(); return; }
    const raw = $('tIn').value;
    if (Q.step === 1) {
      const v = readNum(raw);
      if (isNaN(v)) { Q.err = 'Entre un nombre d’abord.'; render(); return; }
      const real = Q.D - Q.played;
      Q.val = v; Q.ok = Math.abs(v - real) <= 0.5; Q.err = '';
      Q.res = (Q.ok ? '✓ Bien vu. ' : '✗ ') + `Il reste environ ${num(Math.round(real * 10) / 10)} paquets ; on retient ${num(Q.left)}.`;
    } else {
      const v = readInt(raw);
      if (isNaN(v)) { Q.err = 'Entre un nombre d’abord.'; render(); return; }
      const tc = Q.rc / Q.left, okv = [Math.floor(tc), Math.trunc(tc)];
      Q.val = v; Q.ok = okv.includes(v); Q.err = '';
      const u = betUnits(Math.floor(tc));
      Q.res = (Q.ok ? '✓ ' : '✗ ') + `${sgn(Q.rc)} ÷ ${num(Q.left)} = ${sgn(Math.round(tc * 100) / 100)}, donc ${sgn(Math.floor(tc))}. Mise : ${u} unité${u > 1 ? 's' : ''}.`;
    }
    st.tcN++; if (Q.ok) { st.tcOk++; st.tcStreak = (st.tcStreak || 0) + 1; } else st.tcStreak = 0;
    record(Q.ok, 'count');
    save(); stats(); render();
  }

  root.addEventListener('click', e => {
    if (e.target.closest('#go')) go();
    const q = e.target.closest('[data-q]');
    if (q && !Q.res) {
      const step = Q.step === 1 ? 0.5 : 1, i = $('tIn');
      const v = (Q.step === 1 ? readNum(i.value) : readInt(i.value)) || 0;
      Q.val = Math.max(Q.step === 1 ? 0.5 : -99, v + step * (+q.dataset.q)); i.value = Q.step === 1 ? num(Q.val) : Q.val;
    }
  });
  chips($('oDecks'), [[6, '6 paquets'], [8, '8 paquets']], () => st.decks, v => { st.decks = v; save(); next(); });
  $('ticks').addEventListener('change', e => { st.tcTicks = e.target.checked; save(); render(); });
  const offKey = onKey(e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  stats(); next();
  return offKey;
}
