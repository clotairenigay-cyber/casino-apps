// Toutes les zones de traduction, dans l'ordre (la dernière l'emporte). Sert à fabriquer lang/<langue>.js (tools/build-i18n.mjs) et aux tests ;
// l'appli ne charge que le fichier de sa langue.
import core from './core.js';
import bj from './bj.js';
import vp from './vp.js';
import pk from './pk.js';
import s21 from './s21.js';
import daily from './daily.js';
import s21play from './s21play.js';
import coach from './coach.js';
import look from './look.js';
import home from './home.js';
import review from './review.js';
import cours from './cours.js';
import exam2 from './exam2.js';
import store from './store.js';
import account from './account.js';
import crit from './crit.js';

// Mots partagés par plusieurs parties : une seule traduction pour toute l'appli.
const SAME = {
  en: { 'Valider': 'Confirm', 'Quinte flush': 'Straight flush', 'Quinte flush royale': 'Royal flush', 'Carré': 'Four of a kind', 'Tes erreurs les plus fréquentes': 'Your most common mistakes' },
  es: { 'Valider': 'Confirmar', 'Paire d’As': 'Pareja de ases', 'Compte réel': 'Conteo real', 'Tenue parfaite': 'Retención perfecta', 'justes': 'aciertos', 'Gagné': 'Ganas', 'Perdu': 'Pierdes', 'Non, il fallait {a}': 'No, tocaba {a}' },
  pt: { 'Valider': 'Confirmar', 'Réglages': 'Ajustes', 'Tenue parfaite': 'Jogada perfeita', 'Distribuer': 'Dar cartas', 'Quinte flush': 'Straight flush', 'Quinte flush royale': 'Royal flush', 'justes': 'acertos', 'Paire d’As': 'Par de ases', 'Croupier': 'Dealer', 'Le croupier tire sur 17 souple (H17)': 'O dealer pede no soft 17 (H17)', 'Non, il fallait {a}': 'Não, o certo era {a}', 'Totaux durs': 'Totais hard', '{t} dur': '{t} hard', '{t} souple': '{t} soft' },
  de: { 'Commencer': 'Starten', 'Valider': 'Bestätigen', 'Croupier': 'Dealer', 'Débutant': 'Anfänger', 'Machine': 'Automat', 'Distribuer': 'Austeilen', 'Paire d’As': 'Ass-Paar', 'Paire de {v}': '{v}er-Paar', '{v} dur': 'Harte {v}', '{t} dur': 'Harte {t}', 'Égalité': 'Unentschieden', '18 et +': '18+', 'Le croupier tire sur 17 souple (H17)': 'Der Dealer zieht auf Soft 17 (H17)' },
};
export const AREAS = [home, core, bj, vp, pk, s21, daily, s21play, coach, look, review, cours, exam2, store, account, crit, SAME];
