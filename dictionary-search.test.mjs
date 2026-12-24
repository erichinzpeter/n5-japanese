import { test } from 'node:test';
import assert from 'node:assert/strict';
import dict from './dictionary-search.js';

const entry = (word, reading, romaji, ...glosses) => ({ word, reading, romaji, glosses });
const ENTRIES = [
  entry('犬小屋', 'いぬごや', 'inugoya', 'hundehütte'),
  entry('番犬', 'ばんけん', 'banken', 'wachhund'),
  entry('犬', 'いぬ', 'inu', 'hund', 'spion'),
  entry('スパイ', 'スパイ', 'supai', 'spion'),
];
const words = (q, limit = 10) => dict.searchDictionary(ENTRIES, q, q, limit).items.map(e => e.word);

test('deutsche Suche: ganzes Wort vor Wortanfang vor Wortteil', () => {
  assert.deepEqual(words('hund'), ['犬', '犬小屋', '番犬']);
});

test('Hauptbedeutung steht vor Nebenbedeutung', () => {
  assert.deepEqual(words('spion'), ['スパイ', '犬']);
});

test('Romaji trifft nur am Wortanfang', () => {
  assert.deepEqual(words('inu'), ['犬', '犬小屋']);
});

test('Kanji trifft auch mitten im Wort', () => {
  assert.deepEqual(words('犬'), ['犬', '犬小屋', '番犬']);
});

test('limit kürzt die Liste, total zählt alle Treffer', () => {
  const result = dict.searchDictionary(ENTRIES, 'hund', 'hund', 1);
  assert.deepEqual([result.items.length, result.total], [1, 3]);
});

test('leeres Romaji trifft nicht alles', () => {
  assert.equal(dict.searchDictionary(ENTRIES, '-', '', 10).total, 0);
});
