// Calcule les tenues optimales dans un Worker ; repli sur le fil principal si indisponible.
import { allHolds, tableById } from './engine.js';

let worker = null, seq = 0;
const waiting = new Map();
try {
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = e => { const f = waiting.get(e.data.id); if (f) { waiting.delete(e.data.id); f(e.data.holds); } };
  worker.onerror = () => { worker = null; for (const [, f] of waiting) f(null); waiting.clear(); };
} catch (e) { worker = null; }

/** Promesse des 32 tenues triées pour cette main et cette table. */
export function solve(hand, tableId) {
  if (worker) {
    return new Promise(res => {
      const id = ++seq;
      waiting.set(id, holds => res(holds || allHolds(hand, tableById(tableId))));
      worker.postMessage({ id, hand, tableId });
    });
  }
  return new Promise(res => setTimeout(() => res(allHolds(hand, tableById(tableId))), 0));
}
