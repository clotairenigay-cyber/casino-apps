// Icônes maison (traits de 24 × 24) : remplacent les emojis partout dans l'appli.
const F = d => `<path d="${d}" fill="currentColor" stroke="none"/>`;
const P = d => `<path d="${d}"/>`;
const Ci = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}"${fill ? ' fill="currentColor" stroke="none"' : ''}/>`;
const R = (x, y, w, h, rx = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;

export const ICONS = {
  spade: F('M12 2C9 6 4 8.5 4 13a4 4 0 0 0 7 2.6V18l-2 3h6l-2-3v-2.4A4 4 0 0 0 20 13c0-4.5-5-7-8-11z'),
  heart: F('M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z'),
  diamond: F('M12 2l7 10-7 10-7-10z'),
  club: F('M12 3a3.6 3.6 0 0 1 3.4 4.8A3.6 3.6 0 1 1 13 14.2V17l2 4H9l2-4v-2.8a3.6 3.6 0 1 1-2.4-6.4A3.6 3.6 0 0 1 12 3z'),
  timer: Ci(12, 13, 8) + P('M12 13V9M10 2h4M18.5 6.5l1.5-1.5'),
  grid: R(3, 3, 18, 18) + P('M3 9h18M3 15h18M9 3v18M15 3v18'),
  cards: R(3, 5, 11, 15) + P('M14 6.5l4.5 1.2a2 2 0 0 1 1.4 2.4l-2.6 9.7a2 2 0 0 1-2.4 1.4L13 20.6'),
  scale: P('M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z'),
  list: P('M9 6h12M9 12h12M9 18h12') + Ci(4, 6, 1.3, 1) + Ci(4, 12, 1.3, 1) + Ci(4, 18, 1.3, 1),
  percent: P('M19 5L5 19') + Ci(7, 7, 2.5) + Ci(17, 17, 2.5),
  seat: Ci(12, 8, 3.5) + P('M5 20a7 7 0 0 1 14 0'),
  versus: P('M5 5l6 6M5 5h4M5 5v4M19 5l-14 14M19 5h-4M19 5v4M13 13l6 6M3 21l2-2'),
  wheel: Ci(12, 12, 9) + Ci(12, 12, 3) + P('M12 3v6M12 15v6M3 12h6M15 12h6M5.6 5.6l4.3 4.3M14.1 14.1l4.3 4.3M18.4 5.6l-4.3 4.3M9.9 14.1l-4.3 4.3'),
  calendar: R(3, 5, 18, 16) + P('M3 10h18M8 3v4M16 3v4'),
  calcheck: R(3, 5, 18, 16) + P('M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4'),
  cap: P('M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6'),
  target: Ci(12, 12, 9) + Ci(12, 12, 5) + Ci(12, 12, 1.2, 1),
  medal: Ci(12, 15, 6) + P('M7 3h10l-3 6.5h-4zM12 12.5v5'),
  trend: P('M3 17l6-6 4 4 8-8M15 7h6v6'),
  dice: R(4, 4, 16, 16, 3) + Ci(9, 9, 1.4, 1) + Ci(15, 15, 1.4, 1) + Ci(12, 12, 1.4, 1),
  bars: P('M3 21h18M6 17v-5M11 17V7M16 17v-8M21 17V4'),
  flame: P('M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .2 2 1.2 3 2.5 3-1-3 0-6 0-9z'),
  gift: R(3, 8, 18, 4, 1) + R(5, 12, 14, 9, 1) + P('M12 8v13M12 8C10 4 6 4 7 7c.5 1 3 1 5 1zM12 8c2-4 6-4 5-1-.5 1-3 1-5 1z'),
  lock: R(5, 11, 14, 10) + P('M8 11V7a4 4 0 0 1 8 0v4'),
  sparkle: P('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z'),
  check: Ci(12, 12, 9) + P('M8 12l3 3 5-6'),
  chip: Ci(12, 12, 9) + Ci(12, 12, 4.5) + P('M12 3v3M12 18v3M3 12h3M18 12h3'),
  shield: P('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5'),
  star: P('M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z'),
  trophy: P('M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4v4h-4z'),
  bolt: P('M13 2L4 14h7l-1 8 9-12h-7z'),
  divide: P('M5 12h14') + Ci(12, 6.5, 1.6, 1) + Ci(12, 17.5, 1.6, 1),
  coins: P('M4 7c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5'),
  crown: P('M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z'),
  home: P('M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z'),
  back: P('M15 5l-7 7 7 7'),
  help: Ci(12, 12, 9) + P('M9.5 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.1.9-1.1 1.7') + Ci(12, 16.8, .9, 1),
  gear: Ci(12, 12, 3.2) + P('M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2'),
  up: P('M12 19V5M5 12l7-7 7 7'),
  book: P('M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20M8 7h8'),
  globe: Ci(12, 12, 9) + P('M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z'),
};

/** Icône en ligne. cls ajoute une classe (taille, couleur). */
export const ic = (name, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/** Logo d'un jeu (fichier SVG dans logos/). */
export const logo = (id, size = 52) => `<img class="logo" src="logos/${id}.svg" alt="" width="${size}" height="${size}">`;
