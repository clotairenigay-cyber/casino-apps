// Sauvegarde : Capacitor Preferences dans l'app native (iOS peut vider le stockage web),
// localStorage dans le navigateur. Lecture asynchrone au démarrage, puis cache en mémoire.
const pref = () => {
  const C = window.Capacitor;
  return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Preferences;
};

export async function load(key) {
  let raw = null;
  try {
    const P = pref();
    if (P) raw = (await P.get({ key })).value;
    if (raw == null) raw = localStorage.getItem(key);
  } catch (e) { /* stockage indisponible : on part de zéro */ }
  try { return raw ? JSON.parse(raw) : {}; } catch (e) { return {}; }
}

export function save(key, obj) {
  const raw = JSON.stringify(obj);
  try { localStorage.setItem(key, raw); } catch (e) { /* mode privé */ }
  try { const P = pref(); if (P) P.set({ key, value: raw }); } catch (e) { /* ignoré */ }
}
