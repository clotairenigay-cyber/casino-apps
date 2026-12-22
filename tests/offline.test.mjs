// Mode hors ligne : un seul fichier manquant dans la liste de sw.js empêche toute l'installation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const root = new URL('../', import.meta.url), sw = readFileSync(new URL('sw.js', root), 'utf8');
const files = [...sw.match(/const FILES=\[(.*?)\];/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');

test('chaque fichier hors ligne est dans le dépôt, donc en ligne', () => {
  const git = new Set(execSync('git ls-files -co --exclude-standard', { cwd: root, encoding: 'utf8' }).split('\n'));
  assert.ok(files.length > 60);
  assert.deepEqual(files.filter(f => !git.has(f) || !existsSync(new URL(f, root))), []);
});
test('chaque module chargé au démarrage est disponible hors ligne', () => {
  const html = readFileSync(new URL('index.html', root), 'utf8');
  const need = [...html.matchAll(/(?:href|src)="((?:src|styles|fonts)\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(need.length > 60);
  assert.deepEqual(need.filter(f => !files.includes(f)), []);
});
