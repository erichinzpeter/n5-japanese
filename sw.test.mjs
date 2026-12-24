import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// cache.addAll verwirft alles, sobald eine Datei fehlt — dann gibt es kein Offline.
test('every precached asset exists', () => {
  const source = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  const assets = source.match(/const ASSETS = \[([\s\S]*?)\]/)[1].match(/'[^']+'/g).map(s => s.slice(1, -1));
  const missing = assets.filter(path => !existsSync(new URL(path, import.meta.url)));
  assert.deepEqual(missing, []);
});
