import * as store from './storage.js';
import { FIREBASE } from './firebase-config.js';

const KEY = 'bjtrainer'; // même clé que l'artefact d'origine
export const st = {
  ageOk: false,
  view: 'drill', mode: 'all', review: false, h17: false, surr: false,
  ok: 0, n: 0, streak: 0, best: 0, err: {}, cat: {}, tab: 'h',
  decks: 6, bots: 1, speed: 1, help: false, quiz: 0, bank: 1000, rDec: 0, rOk: 0, cQ: 0, cOk: 0,
  deckSpeed: 1, deckAside: 0, deckBest: {}, deckN: 0, deckOk: 0,
  tcN: 0, tcOk: 0, tcStreak: 0,
  lastHl: null, lastSec: {},
  vpTable: 'job-9-6', vpN: 0, vpOk: 0, vpCost: 0, vpStreak: 0, vpErr: [], vpReview: false,
  vpBank: 1000, vpHands: 0, vpPlayCost: 0, vpAdvice: false, vmN: 0, vmOk: 0, vpStratGame: 'job',
};

export async function initState() {
  Object.assign(st, await store.load(KEY));
  // Comptes joueurs (facultatifs) : rien n'est chargé tant que Firebase n'est pas configuré.
  let emu = false; try { emu = !!localStorage.btcEmu; } catch (e) { /* stockage bloqué */ }
  if (FIREBASE || emu) import('./sync.js').then(m => m.boot()).catch(() => {});
}
const hooks = [];
/** Fonction appelée après chaque sauvegarde (synchro du compte dans le nuage). */
export const onSave = f => hooks.push(f);
export const save = () => { st.savedAt = Date.now(); store.save(KEY, st); hooks.forEach(f => f()); };
export const rules = () => ({ h17: st.h17, surr: st.surr });
