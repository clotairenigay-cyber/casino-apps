// À importer en premier : force le français (langue source) pour les modules de l'appli,
// car Node 22 expose navigator.language (souvent « en-US ») et les tables en dépendent.
try { Object.defineProperty(globalThis, 'navigator', { value: { language: 'fr' }, configurable: true }); } catch (e) { /* déjà défini */ }
