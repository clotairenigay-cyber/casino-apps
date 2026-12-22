// Chaque texte passé à t() dans le code a sa traduction dans les 4 langues.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('../src/', import.meta.url).pathname;
const files = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'i18n' ? [] : files(p)) : p.endsWith('.js') ? [p] : []; });
const areas = readdirSync(join(ROOT, 'i18n')).filter(f => f.endsWith('.js') && f !== 'index.js');
const keys = new Set();
// t('…') ou tr('…') avec une chaîne littérale entre apostrophes
const RE = /\b(?:t|tr)\(\s*'((?:[^'\\]|\\.)*)'/g;
for (const f of files(ROOT)) for (const m of readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').matchAll(RE)) {
  const k = m[1].replace(/\\'/g, "'");
  if (/^[#.\[]|^button|^\w+\[|^pl\.$/.test(k)) continue; // sélecteurs CSS passés à des fonctions nommées t
  keys.add(k);
}

test('toutes les clés traduites', async () => {
  const D = { en: {}, es: {}, pt: {}, de: {} };
  for (const f of areas) {
    const m = (await import(join(ROOT, 'i18n', f))).default;
    for (const l in D) Object.assign(D[l], m[l] || {});
  }
  const missing = [];
  for (const l in D) for (const k of keys) if (!(k in D[l])) missing.push(`${l} : ${k}`);
  assert.ok(keys.size > 500, 'clés trouvées : ' + keys.size);
  assert.deepEqual(missing.slice(0, 30), [], missing.length + ' traductions manquantes');
});
test('les fichiers par langue sont à jour (python3 tools/build-sw.py)', async () => {
  const { AREAS } = await import(join(ROOT, 'i18n/index.js'));
  for (const l of ['en', 'es', 'pt', 'de']) assert.deepEqual((await import(join(ROOT, `i18n/lang/${l}.js`))).default, Object.assign({}, ...AREAS.map(a => a[l] || {})), l);
});
test('mêmes {variables} que le français', async () => {
  const bad = [];
  for (const f of areas) {
    const m = (await import(join(ROOT, 'i18n', f))).default;
    for (const l of ['en', 'es', 'pt', 'de']) for (const [k, v] of Object.entries(m[l] || {})) {
      const a = (k.match(/\{\w+\}/g) || []).sort().join(), b = (String(v).match(/\{\w+\}/g) || []).sort().join();
      if (a !== b) bad.push(`${f} ${l} : ${k}`);
    }
  }
  assert.deepEqual(bad, []);
});
