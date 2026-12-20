// Fonctions de l'appli native (Capacitor) : rappel quotidien par notification locale.
// Sur le web (PWA) rien n'est fait. Pas d'import npm : on passe par window.Capacitor.Plugins.
import { st, save } from './state.js';
import { t } from './i18n.js';

const ID = 4101;
const CHANNEL = 'daily';
const plugin = () => {
  const C = window.Capacitor;
  return C && C.isNativePlatform && C.isNativePlatform() ? (C.Plugins && C.Plugins.LocalNotifications) || null : null;
};
export const isNative = () => !!plugin();
const clampHour = h => { h = Math.round(Number(h)); return h >= 0 && h <= 23 ? h : 19; };
/** Heure du rappel (0 à 23), 19 par défaut. */
export const reminderHour = () => clampHour(st.remindHour == null ? 19 : st.remindHour);
/** Rappel actif ? (oui par défaut tant que le joueur ne l'a pas coupé.) */
export const reminderOn = () => st.remind !== false;

async function allowed(P) {
  try {
    let r = await P.checkPermissions();
    if (r.display === 'prompt' || r.display === 'prompt-with-rationale') r = await P.requestPermissions();
    return r.display === 'granted';
  } catch (e) { return false; }
}

async function schedule() {
  const P = plugin();
  if (!P) return false;
  try { await P.cancel({ notifications: [{ id: ID }] }); } catch (e) { /* rien à annuler */ }
  if (!reminderOn()) return false;
  if (!(await allowed(P))) return false;
  try { await P.createChannel({ id: CHANNEL, name: t('Rappel quotidien'), importance: 3 }); } catch (e) { /* iOS : pas de canal */ }
  const n = st.dayStreak || 0;
  const body = n > 1
    ? t('Ta série de {n} jours t’attend : 2 minutes pour la garder', { n })
    : t('2 minutes d’entraînement aujourd’hui pour lancer ta série');
  try {
    await P.schedule({ notifications: [{
      id: ID, title: 'Beat the Casino', body, channelId: CHANNEL,
      schedule: { on: { hour: reminderHour(), minute: 0 }, allowWhileIdle: true },
    }] });
    return true;
  } catch (e) { return false; }
}

/** À appeler à chaque ouverture : replanifie le rappel avec la série du jour. */
export async function initNative() {
  if (!plugin()) return;
  await schedule();
}

/** Active ou coupe le rappel, avec l'heure choisie (0 à 23). Renvoie true si le rappel est programmé. */
export async function setReminder(on, hour) {
  st.remind = !!on;
  if (hour != null) st.remindHour = clampHour(hour);
  save();
  return schedule();
}
