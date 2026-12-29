#!/usr/bin/env node
// Schlägt fehl, wenn sich eine vorab gecachte Datei gegenüber <base> geändert hat, der
// Cache-Name in sw.js aber nicht: Installierte Apps behielten sonst Bilder, Schriften und
// das Wörterbuch in der alten Fassung.
//
// Usage: node tools/check-cache-bump.mjs origin/main
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const base = process.argv[2] || 'origin/main';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const cacheName = source => source.match(/const CACHE = '([^']+)'/)[1];

const sw = readFileSync('sw.js', 'utf8');
const assets = new Set(sw.match(/const ASSETS = \[([\s\S]*?)\]/)[1].match(/'[^']+'/g).map(s => s.slice(3, -1)));
const changed = git('-c', 'core.quotepath=off', 'diff', '--name-only', base).split('\n')
  .filter(file => file && (file === 'sw.js' || assets.has(file)));
const before = cacheName(git('show', `${base}:sw.js`));
const now = cacheName(sw);

if (changed.length && before === now) {
  console.error(`Cache-Name ist noch ${now}, aber geändert wurden:\n  ${changed.join('\n  ')}\nBitte CACHE in sw.js erhöhen.`);
  process.exit(1);
}
console.log(changed.length ? `${before} → ${now}, ${changed.length} gecachte Dateien geändert` : 'Keine gecachte Datei geändert');
