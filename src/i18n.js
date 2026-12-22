// Traductions. Le français est la langue source : t('Texte en français') renvoie la traduction
// de la langue choisie, ou le français si elle manque. Variables : t('{n} jours', { n: 3 }).
import core from './i18n/core.js';
import bj from './i18n/bj.js';
import vp from './i18n/vp.js';
import pk from './i18n/pk.js';
import s21 from './i18n/s21.js';
import daily from './i18n/daily.js';
import s21play from './i18n/s21play.js';
import coach from './i18n/coach.js';
import look from './i18n/look.js';
import home from './i18n/home.js';
import review from './i18n/review.js';
import cours from './i18n/cours.js';
import exam2 from './i18n/exam2.js';
import store from './i18n/store.js';
import account from './i18n/account.js';
import crit from './i18n/crit.js';

// Mots partagés par plusieurs parties : une seule traduction pour toute l'appli.
const SAME = {
  en: { 'Valider': 'Confirm', 'Quinte flush': 'Straight flush', 'Quinte flush royale': 'Royal flush', 'Carré': 'Four of a kind', 'Tes erreurs les plus fréquentes': 'Your most common mistakes' },
  es: { 'Valider': 'Confirmar', 'Paire d’As': 'Pareja de ases', 'Compte réel': 'Conteo real', 'Tenue parfaite': 'Retención perfecta', 'justes': 'aciertos', 'Gagné': 'Ganas', 'Perdu': 'Pierdes', 'Non, il fallait {a}': 'No, tocaba {a}' },
  pt: { 'Valider': 'Confirmar', 'Réglages': 'Ajustes', 'Tenue parfaite': 'Jogada perfeita', 'Distribuer': 'Dar cartas', 'Quinte flush': 'Straight flush', 'Quinte flush royale': 'Royal flush', 'justes': 'acertos', 'Paire d’As': 'Par de ases', 'Croupier': 'Dealer', 'Le croupier tire sur 17 souple (H17)': 'O dealer pede no soft 17 (H17)', 'Non, il fallait {a}': 'Não, o certo era {a}', 'Totaux durs': 'Totais hard', '{t} dur': '{t} hard', '{t} souple': '{t} soft' },
  de: { 'Commencer': 'Starten', 'Valider': 'Bestätigen', 'Croupier': 'Dealer', 'Débutant': 'Anfänger', 'Machine': 'Automat', 'Distribuer': 'Austeilen', 'Paire d’As': 'Ass-Paar', 'Paire de {v}': '{v}er-Paar', '{v} dur': 'Harte {v}', '{t} dur': 'Harte {t}', 'Égalité': 'Unentschieden', '18 et +': '18+', 'Le croupier tire sur 17 souple (H17)': 'Der Dealer zieht auf Soft 17 (H17)' },
};
const AREAS = [home, core, bj, vp, pk, s21, daily, s21play, coach, look, review, cours, exam2, store, account, crit, SAME];
/** Langues proposées. Les noms de jeux (Blackjack, Video Poker…) ne se traduisent jamais. */
export const LANGS = [['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch']];
const LOCALE = { fr: 'fr-CA', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE' };

let cur = 'fr', D = {};
const miss = new Set();
export function setLang(l) {
  cur = LOCALE[l] ? l : 'en';
  D = {}; for (const a of AREAS) Object.assign(D, a[cur] || {});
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
