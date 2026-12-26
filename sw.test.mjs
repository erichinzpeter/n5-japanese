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

test('every script, stylesheet and banner the page loads is precached', () => {
  const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
  const sw = read('./sw.js'), html = read('./index.html'), css = read('./style.css');
  const used = [
    ...[...html.matchAll(/<script src="([^"]+)"|<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1] || m[2]),
    ...[...css.matchAll(/url\('([^')]+)'\)/g)].map(m => m[1]),
  ];
  assert.ok(used.length > 15);
  assert.deepEqual(used.filter(file => !sw.includes(`'./${file}'`)), []);
});

test('app version has a changelog entry', () => {
  const version = readFileSync(new URL('./index.html', import.meta.url), 'utf8').match(/app-version">v([\d.]+)</)[1];
  const newest = readFileSync(new URL('./CHANGELOG.md', import.meta.url), 'utf8').match(/^## \[(\d[\d.]*)\]/m)[1];
  assert.equal(version, newest);
});

test('every audio clip in the map exists', () => {
  const files = [...readFileSync(new URL('./data/audio-map.js', import.meta.url), 'utf8').matchAll(/":"([^"]+\.mp3)"/g)].map(m => m[1]);
  assert.ok(files.length > 2000);
  assert.deepEqual(files.filter(f => !existsSync(new URL(`./audio/${f}`, import.meta.url))), []);
});
