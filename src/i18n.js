// Traductions. Le français est la langue source : t('Texte en français') renvoie la traduction
// de la langue choisie, ou le français si elle manque. Variables : t('{n} jours', { n: 3 }).
/** Langues proposées. Les noms de jeux (Blackjack, Video Poker…) ne se traduisent jamais. */
export const LANGS = [['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch']];
const LOCALE = { fr: 'fr-CA', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE' };

let cur = 'fr', D = {};
const miss = new Set();
function setLang(l) {
  cur = LOCALE[l] ? l : 'en';
  if (typeof document !== 'undefined') document.documentElement.lang = cur;
}
export const lang = () => cur;
/** Code de langue pour toLocaleString et toLocaleDateString. */
export const loc = () => LOCALE[cur];
export function t(s, v) {
  let r = s;
  if (cur !== 'fr') { if (s in D) r = D[s]; else if (!miss.has(s)) { miss.add(s); if (typeof window !== 'undefined') (window.__miss = window.__miss || []).push(s); } }
  return v ? r.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : r;
}
export function detect() {
  const n = (typeof navigator !== 'undefined' && navigator.language || 'fr').slice(0, 2).toLowerCase();
  return LOCALE[n] ? n : 'en';
}
// La langue est choisie dès le chargement, avant que les autres modules ne construisent leurs textes.
try { setLang(JSON.parse(localStorage.getItem('bjtrainer') || '{}').lang || detect()); } catch (e) { setLang(detect()); }
// Le français n'a besoin de rien. Les autres langues chargent un seul fichier, fabriqué par tools/build-i18n.mjs.
if (cur !== 'fr') { try { D = (await import(`./i18n/lang/${cur}.js`)).default; } catch (e) { cur = 'fr'; if (typeof document !== 'undefined') document.documentElement.lang = 'fr'; } }
