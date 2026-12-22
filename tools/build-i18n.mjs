// Fabrique src/i18n/lang/<langue>.js à partir des zones de src/i18n/. Lancé par tools/build-sw.py.
import { mkdirSync, writeFileSync } from 'node:fs';
import { AREAS } from '../src/i18n/index.js';
const dir = new URL('../src/i18n/lang/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const l of ['en', 'es', 'pt', 'de']) {
  const D = Object.assign({}, ...AREAS.map(a => a[l] || {}));
  writeFileSync(new URL(l + '.js', dir), '// Fabriqué par tools/build-i18n.mjs : ne pas modifier ici.\nexport default ' + JSON.stringify(D, null, 0).replace(/","/g, '",\n"') + ';\n');
}
