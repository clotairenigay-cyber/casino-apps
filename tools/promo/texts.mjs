// Textes des vidéos, par langue. Pour ajouter une langue : copier le bloc « en » et traduire.
// Les noms de jeux ne se traduisent jamais (Blackjack, Video Poker, Spanish 21, Three Card Poker…).
const URL_TXT = 'clotairenigay-cyber.github.io/casino-apps';
export const SITE_URL = 'https://clotairenigay-cyber.github.io/casino-apps/';

export const LOCALES = { fr: 'fr-FR', en: 'en-US' };
const num = (lang, x, max = 2) => x.toLocaleString(LOCALES[lang], { minimumFractionDigits: 0, maximumFractionDigits: max });

const GAMES = { // logo = fichier de logos/
  bj: { logo: 'blackjack', name: 'Blackjack' }, s21: { logo: 'spanish21', name: 'Spanish 21' }, vp: { logo: 'videopoker', name: 'Video Poker' },
  tcp: { logo: 'threecard', name: 'Three Card Poker' }, uth: { logo: 'uth', name: 'Ultimate Texas Hold’em' },
};
const TAGS = {
  fr: { bj: '#blackjack #strategie #apprendre #cartes #maths', s21: '#spanish21 #blackjack #strategie #cartes #apprendre', vp: '#videopoker #poker #strategie #probabilites #apprendre', tcp: '#threecardpoker #poker #strategie #cartes #apprendre', uth: '#texasholdem #poker #strategie #apprendre #cartes', bets: '#probabilites #maths #apprendre #cartes #strategie', myth: '#mythes #probabilites #maths #apprendre #strategie' },
  en: { bj: '#blackjack #strategy #learn #cardgames #math', s21: '#spanish21 #blackjack #strategy #cardgames #learn', vp: '#videopoker #poker #strategy #probability #learn', tcp: '#threecardpoker #poker #strategy #cardgames #learn', uth: '#texasholdem #poker #strategy #learn #cardgames', bets: '#probability #math #learn #cardgames #strategy', myth: '#myths #probability #math #learn #strategy' },
};

export const LANG = {
  fr: {
    ui: { hold: 'GARDER', tagline: 'Entraîne-toi gratuitement', urlText: URL_TXT, disclaimer: 'Argent fictif · entraînement', motto: 'Joue mieux, perds moins', perHundred: 'de perte moyenne', myth: 'Mythe', dealer: 'Croupier', you: 'Toi', flop: 'Flop' },
    act: { H: 'Tirer', S: 'Rester', D: 'Doubler', P: 'Séparer', play: 'Jouer', fold: 'Se coucher', raise4: 'Relancer 4×', raise2: 'Miser 2×', check: 'Checker', yes: 'Vrai', no: 'Faux' },
    cta: `Entraîne-toi gratuitement, en argent fictif : ${SITE_URL}\nÉducatif : la stratégie réduit les pertes, elle ne garantit pas de gagner.`,
    bj: { note: 'Sabot de 4 à 8 paquets · sans abandon', q: 'Tu ferais quoi <em>ici</em> ?' },
    bets: { gameHdr: 'Coût des mises', q: 'Laquelle coûte le <em>moins</em> cher ?', names: {
      roulAm: ['Roulette américaine', 'Rouge / noir'], roulEu: ['Roulette européenne', 'Rouge / noir'], pass: ['Craps', 'Pass line'], field: ['Craps', 'Field'],
      banque: ['Baccarat', 'Banque'], bjBase: ['Blackjack', 'Stratégie de base'], pairPlus: ['Three Card Poker', 'Pair Plus'], tcpAnte: ['Three Card Poker', 'Ante + Jouer'] } },
    myth: { gameHdr: 'Mythes du casino', q: 'Mythe ou <em>vérité</em> ?' },
    v: {
      'bj-16-10': { sit: '16 contre 10', exp: 'Contre un 10, le 16 perd souvent, mais tirer perd un peu moins que rester.', hook: '16 contre 10 au blackjack : tu tires ou tu restes ?' },
      'bj-8-8-as': { sit: 'Paire de 8 contre As', exp: 'Deux 8 font 16, la pire main. Séparés, chaque 8 repart avec de meilleures chances.', hook: 'Paire de 8 contre un As au blackjack : tu fais quoi ?' },
      'bj-as-7-9': { sit: 'As-7 contre 9', exp: 'As-7 fait 18, mais ça ne suffit pas contre un 9. Avec un As, tirer ne te fait pas dépasser 21.', hook: 'As-7 contre un 9 : tu restes sur 18 ?' },
      'bj-11-6': { sit: '11 contre 6', exp: 'Avec 11, une carte à 10 te donne 21. Et le croupier à 6 dépasse souvent : double ta mise.', hook: '11 contre 6 au blackjack : la meilleure occasion de doubler ?' },
      'bj-12-3': { sit: '12 contre 3', exp: 'Surprenant : contre un 3, on tire avec 12. On ne reste avec 12 que contre un 4, 5 ou 6.', hook: '12 contre un 3 au blackjack : tu restes ou tu tires ?' },
      'bj-10-10-6': { sit: 'Deux 10 contre 6', exp: '20 est presque imbattable. Séparer deux 10, c’est casser une très bonne main.', hook: 'Deux 10 contre un 6 : tu sépares ?' },
      's21-11-10': { sit: '11 contre 10', note: 'Spanish 21 : sans les cartes 10 du paquet', q: 'Tu ferais quoi <em>ici</em> ?', exp: 'Ici, tirer bat doubler : sans les 10 dans le paquet, un 11 vaut moins qu’au blackjack.', hook: 'Spanish 21 : 11 contre 10, tu doubles ? La réponse change du blackjack.' },
      'vp-quinte-flush': { sit: 'Jacks or Better', note: 'Table 9/6', q: 'Quelles cartes tu <em>gardes</em> ?', title: 'Garde les 4 piques', exp: 'Quatre cartes à une quinte flush valent plus qu’une simple paire de 9.', hook: 'Video Poker : une paire de 9 ou 4 piques ? Quelles cartes tu gardes ?' },
      'vp-paire-valets': { sit: 'Jacks or Better', note: 'Table 9/6', q: 'Quelles cartes tu <em>gardes</em> ?', title: 'Garde la paire de valets', exp: 'Une paire de valets paie déjà. Elle vaut plus que trois hautes cartes de même couleur.', hook: 'Video Poker : paire de valets ou A-K-Q de cœur ? Tu gardes quoi ?' },
      'vp-quinte-royale-3': { sit: 'Jacks or Better', note: 'Table 9/6', q: 'Quelles cartes tu <em>gardes</em> ?', title: 'Garde Dame-Valet-10', exp: 'Trois cartes à la quinte royale valent plus qu’une quinte ouverte à quatre cartes.', hook: 'Video Poker : 4 cartes à la quinte ou 3 à la quinte royale ?' },
      'tcp-q64': { sit: 'Dame-6-4', q: 'Tu <em>joues</em> ou tu te couches ?', exp: 'Dame-6-4 est la limite : de cette main vers le haut, on joue.', hook: 'Three Card Poker : Dame-6-4, tu joues ou tu te couches ?' },
      'tcp-q63': { sit: 'Dame-6-3', q: 'Tu <em>joues</em> ou tu te couches ?', exp: 'Dame-6-3 est juste sous la limite. Il faut au moins Dame-6-4 pour jouer.', hook: 'Three Card Poker : Dame-6-3, tu joues ? Un seul chiffre change tout.' },
      'uth-pre-k7': { sit: 'Roi-7, couleurs différentes', note: 'Avant le flop', q: 'Tu relances <em>4×</em> ou tu checks ?', exp: 'Un Roi avec un 5 ou mieux : on relance 4×, même de couleurs différentes.', hook: 'Ultimate Texas Hold’em : Roi-7 de couleurs différentes, tu relances 4× ?' },
      'uth-pre-22': { sit: 'Paire de 2', note: 'Avant le flop', q: 'Tu relances <em>4×</em> ou tu checks ?', exp: 'On relance 4× avec les paires de 3 et plus, mais pas avec la paire de 2.', hook: 'Ultimate Texas Hold’em : une paire de 2, tu relances 4× ?' },
      'uth-flop-paire': { sit: 'As-6 · flop 6-K-2', note: 'Au flop', q: 'Tu mises <em>2×</em> ou tu checks ?', exp: 'Ton 6 forme une paire avec le flop : une paire « cachée » se mise 2×.', hook: 'Ultimate Texas Hold’em : tu as As-6, le flop montre un 6. Tu mises 2× ?' },
      'bets-baccarat': { exp: n => `À la banque du Baccarat, le casino garde en moyenne ${n.banque} %, contre ${n.roulAm} % à la roulette américaine.`, hook: 'Roulette américaine, craps ou baccarat : laquelle coûte le moins cher ?' },
      'bets-blackjack': { exp: n => `Le blackjack bien joué : environ ${n.bjBase} % pour le casino. Le field au craps en garde ${n.field} %.`, hook: 'Roulette, craps ou blackjack : quelle mise coûte le moins cher ?' },
      'bets-tcp': { exp: n => `Ante + Jouer garde ${n.tcpAnte} % en moyenne, le Pair Plus ${n.pairPlus} % : plus du double.`, hook: 'Three Card Poker ou roulette : laquelle de ces mises coûte le moins cher ?' },
      'myth-assurance': { st: '« Prendre l’assurance au blackjack, c’est une bonne idée. »', exp: n => `L’assurance coûte environ ${n.ins} % de la mise assurée en moyenne. La stratégie de base la refuse toujours.`, hook: 'Mythe ou vérité : l’assurance au blackjack, c’est une bonne idée ?' },
      'myth-rouge': { st: '« Après 5 rouges de suite, le noir est dû. »', exp: () => 'La roulette n’a pas de mémoire. À chaque tour, le rouge garde 18 chances sur 37 (roulette européenne).', hook: 'Mythe ou vérité : après 5 rouges de suite, le noir est « dû » ?' },
      'myth-strategie': { st: '« Connaître la stratégie de base garantit de gagner. »', exp: n => `Elle réduit l’avantage du casino à environ ${n.base} %, mais ne garantit jamais de gagner. Elle te fait perdre moins.`, hook: 'Mythe ou vérité : la stratégie de base garantit de gagner ?' },
    },
  },
  en: {
    ui: { hold: 'HOLD', tagline: 'Train for free', urlText: URL_TXT, disclaimer: 'Play money · training only', motto: 'Play smarter, lose less', perHundred: 'average loss', myth: 'Myth', dealer: 'Dealer', you: 'You', flop: 'Flop' },
    act: { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split', play: 'Play', fold: 'Fold', raise4: 'Raise 4×', raise2: 'Bet 2×', check: 'Check', yes: 'True', no: 'False' },
    cta: `Train for free, with play money: ${SITE_URL}\nEducational: strategy reduces losses, it does not guarantee a win.`,
    bj: { note: '4 to 8 decks · no surrender', q: 'What would you do <em>here</em>?' },
    bets: { gameHdr: 'Cost of bets', q: 'Which one costs the <em>least</em>?', names: {
      roulAm: ['American roulette', 'Red / black'], roulEu: ['European roulette', 'Red / black'], pass: ['Craps', 'Pass line'], field: ['Craps', 'Field'],
      banque: ['Baccarat', 'Banker'], bjBase: ['Blackjack', 'Basic strategy'], pairPlus: ['Three Card Poker', 'Pair Plus'], tcpAnte: ['Three Card Poker', 'Ante + Play'] } },
    myth: { gameHdr: 'Casino myths', q: 'Myth or <em>truth</em>?' },
    v: {
      'bj-16-10': { sit: '16 vs 10', exp: 'Against a 10, 16 loses often, but hitting loses a bit less than standing.', hook: '16 against a 10 in blackjack: hit or stand?' },
      'bj-8-8-as': { sit: 'Pair of 8s vs Ace', exp: 'Two 8s make 16, the worst hand. Split, each 8 starts with better chances.', hook: 'A pair of 8s against an Ace in blackjack: what do you do?' },
      'bj-as-7-9': { sit: 'Ace-7 vs 9', exp: 'Ace-7 is 18, but that is not enough against a 9. With an Ace, hitting can’t bust you.', hook: 'Ace-7 against a 9: do you stand on 18?' },
      'bj-11-6': { sit: '11 vs 6', exp: 'With 11, any 10 makes 21. And a dealer on 6 busts often: double your bet.', hook: '11 against a 6 in blackjack: the best time to double?' },
      'bj-12-3': { sit: '12 vs 3', exp: 'Surprising: against a 3, you hit 12. You only stand on 12 against a 4, 5 or 6.', hook: '12 against a 3 in blackjack: hit or stand?' },
      'bj-10-10-6': { sit: 'Two 10s vs 6', exp: '20 is almost unbeatable. Splitting two 10s breaks a very strong hand.', hook: 'Two 10s against a 6: do you split?' },
      's21-11-10': { sit: '11 vs 10', note: 'Spanish 21: no 10-cards in the deck', q: 'What would you do <em>here</em>?', exp: 'Here, hitting beats doubling: without the 10s in the deck, an 11 is worth less than in blackjack.', hook: 'Spanish 21: 11 against a 10, do you double? The answer differs from blackjack.' },
      'vp-quinte-flush': { sit: 'Jacks or Better', note: '9/6 table', q: 'Which cards do you <em>hold</em>?', title: 'Hold the 4 spades', exp: 'Four cards to a straight flush beat a simple pair of 9s.', hook: 'Video Poker: a pair of 9s or 4 spades? Which cards do you hold?' },
      'vp-paire-valets': { sit: 'Jacks or Better', note: '9/6 table', q: 'Which cards do you <em>hold</em>?', title: 'Hold the pair of jacks', exp: 'A pair of jacks already pays. It beats three high cards of the same suit.', hook: 'Video Poker: a pair of jacks or A-K-Q of hearts? What do you hold?' },
      'vp-quinte-royale-3': { sit: 'Jacks or Better', note: '9/6 table', q: 'Which cards do you <em>hold</em>?', title: 'Hold Q-J-10', exp: 'Three cards to a royal flush beat an open-ended four-card straight.', hook: 'Video Poker: 4 to a straight or 3 to a royal flush?' },
      'tcp-q64': { sit: 'Queen-6-4', q: 'Do you <em>play</em> or fold?', exp: 'Queen-6-4 is the line: from this hand up, you play.', hook: 'Three Card Poker: Queen-6-4, do you play or fold?' },
      'tcp-q63': { sit: 'Queen-6-3', q: 'Do you <em>play</em> or fold?', exp: 'Queen-6-3 is just below the line. You need at least Queen-6-4 to play.', hook: 'Three Card Poker: Queen-6-3, do you play? One digit changes everything.' },
      'uth-pre-k7': { sit: 'King-7 offsuit', note: 'Before the flop', q: 'Raise <em>4×</em> or check?', exp: 'A King with a 5 or better: raise 4×, even offsuit.', hook: 'Ultimate Texas Hold’em: King-7 offsuit, do you raise 4×?' },
      'uth-pre-22': { sit: 'Pair of 2s', note: 'Before the flop', q: 'Raise <em>4×</em> or check?', exp: 'You raise 4× with pairs of 3s and up, but not with a pair of 2s.', hook: 'Ultimate Texas Hold’em: a pair of 2s, do you raise 4×?' },
      'uth-flop-paire': { sit: 'Ace-6 · flop 6-K-2', note: 'On the flop', q: 'Bet <em>2×</em> or check?', exp: 'Your 6 pairs with the flop: a “hidden” pair is a 2× bet.', hook: 'Ultimate Texas Hold’em: you hold Ace-6 and the flop has a 6. Bet 2×?' },
      'bets-baccarat': { exp: n => `On the Baccarat banker bet, the house keeps ${n.banque}% on average, against ${n.roulAm}% on American roulette.`, hook: 'American roulette, craps or baccarat: which bet costs the least?' },
      'bets-blackjack': { exp: n => `Well-played blackjack: about ${n.bjBase}% for the house. The craps field keeps ${n.field}%.`, hook: 'Roulette, craps or blackjack: which bet costs the least?' },
      'bets-tcp': { exp: n => `Ante + Play keeps ${n.tcpAnte}% on average, Pair Plus ${n.pairPlus}%: more than double.`, hook: 'Three Card Poker or roulette: which of these bets costs the least?' },
      'myth-assurance': { st: '“Taking insurance in blackjack is a good idea.”', exp: n => `Insurance costs about ${n.ins}% of the insured bet on average. Basic strategy always declines it.`, hook: 'Myth or truth: is insurance in blackjack a good idea?' },
      'myth-rouge': { st: '“After 5 reds in a row, black is due.”', exp: () => 'Roulette has no memory. Every spin, red keeps 18 chances out of 37 (European roulette).', hook: 'Myth or truth: after 5 reds in a row, black is “due”?' },
      'myth-strategie': { st: '“Knowing basic strategy guarantees a win.”', exp: n => `It cuts the casino’s edge to about ${n.base}%, but never guarantees a win. It helps you lose less.`, hook: 'Myth or truth: does basic strategy guarantee a win?' },
    },
  },
};

/** Paramètres de la scène + légende pour une situation (voir videos.mjs) dans une langue. */
export function paramsFor(lang, sc) {
  const L = LANG[lang]; if (!L) throw new Error('langue inconnue : ' + lang);
  const V = L.v[sc.id]; if (!V) throw new Error('textes manquants pour ' + sc.id + ' en ' + lang);
  const ui = L.ui, act = L.act;
  const p = { lang, locale: LOCALES[lang], ui, kind: sc.kind };
  const lab = { dealer: ui.dealer, you: ui.you, flop: ui.flop };
  const colors = { H: '#ece7dc', S: '#f2c14e', D: '#5aaaf2', P: '#b994f2', play: '#f2c14e', fold: '#f07465', raise4: '#f2c14e', raise2: '#f2c14e', check: '#ece7dc', yes: '#7fd6a2', no: '#f07465' };
  let tagKey = sc.game, title;
  if (sc.kind === 'cards') {
    p.game = GAMES[sc.game];
    p.question = V.q || L.bj.q;
    p.situation = V.sit; p.note = V.note || (sc.game === 'bj' ? L.bj.note : null);
    p.cardW = sc.cardW;
    p.rows = sc.rows.map(r => ({ label: sc.rows.length > 1 ? lab[r.key] : null, cards: r.cards }));
    if (sc.choices) p.choices = sc.choices.map(k => ({ label: act[k], color: colors[k], correct: k === sc.answer }));
    if (sc.game === 'vp') { p.answerTitle = V.title; }
    else p.answerTitle = act[sc.answer];
    p.explain = V.exp;
    title = V.sit;
  } else if (sc.kind === 'bets') {
    p.game = { logo: 'bets', name: L.bets.gameHdr };
    p.question = L.bets.q;
    p.options = sc.options.map(o => ({ game: L.bets.names[o.key][0], bet: L.bets.names[o.key][1], pct: o.pct, win: o.win }));
    const n = {}; sc.options.forEach(o => { n[o.key] = num(lang, o.pct); });
    const w = L.bets.names[sc.answer];
    p.answerTitle = `${w[0]} · ${w[1]}`;
    p.explain = V.exp(n); title = L.bets.gameHdr;
    tagKey = 'bets';
  } else if (sc.kind === 'myth') {
    p.game = { logo: 'bets', name: L.myth.gameHdr };
    p.question = L.myth.q; p.statement = V.st;
    p.choices = sc.choices.map(k => ({ label: act[k], color: colors[k], correct: k === sc.answer }));
    p.answerTitle = act[sc.answer];
    const n = {}; for (const [k, v] of Object.entries(sc.nums)) n[k] = num(lang, v);
    p.explain = V.exp(n); title = V.st.replace(/[«»“”]/g, '').trim();
    tagKey = 'myth';
  }
  const caption = `${V.hook}\n${L.cta}\n\n${TAGS[lang][tagKey]}`;
  return { params: p, caption, title };
}
