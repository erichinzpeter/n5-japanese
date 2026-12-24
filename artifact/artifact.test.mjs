import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { packProgress, unpackProgress, mergeProgress } = require('./progress.js');
const { HISTORY_TURNS, learnedWords, talkMessages, parseReply } = require('./talk.js');

const card = (box, seen, due) => ({ box, seen, due });
const REPLY = 'JP: お名前は何ですか。\nKANA: おなまえはなんですか。\nDE: Wie heißen Sie?\nFEHLER: -\nTIPP: エリックです。 | エリックです。 | Ich bin Eric.';

test('packing and unpacking keeps box, date and due date', () => {
  const srsState = { v: 1, cards: { 'v001-fwd': card(3, '2026-12-30', '2027-01-03') } };
  assert.deepEqual(unpackProgress(packProgress(srsState)), srsState);
});

test('invalid entries are dropped', () => {
  assert.deepEqual(unpackProgress({ cards: { a: [9, '2026-12-24'], b: [2, 'gestern'], c: null } }).cards, {});
});

test('missing progress becomes an empty state', () => {
  assert.deepEqual(unpackProgress(null), { v: 1, cards: {} });
});

test('merge keeps the more recent rating per card', () => {
  const old = { cards: { x: card(4, '2026-12-01', '2026-12-08'), y: card(2, '2026-12-20', '2026-12-22') } };
  const recent = { cards: { x: card(1, '2026-12-10', '2026-12-11') } };
  assert.deepEqual(mergeProgress(old, recent).cards, { x: recent.cards.x, y: old.cards.y });
});

test('a word counts as known once any card form reached box 2', () => {
  const vocab = [{ id: 'v1', word: '水' }, { id: 'v2', word: '駅' }, { id: 'v3', word: '山' }];
  const cards = { 'v1-fwd': card(1, '2026-12-01'), 'v1-rev': card(2, '2026-12-02'), 'v2-fwd': card(1, '2026-12-01') };
  assert.deepEqual(learnedWords(vocab, { cards }), { known: ['水'], weak: ['駅'] });
});

test('a full reply is split into its parts', () => {
  assert.deepEqual(parseReply(REPLY), {
    jp: 'お名前は何ですか。', kana: 'おなまえはなんですか。', de: 'Wie heißen Sie?', fix: '',
    tip: { jp: 'エリックです。', kana: 'エリックです。', de: 'Ich bin Eric.' }, isJpDone: true,
  });
});

test('a half streamed reply is not ready to be spoken', () => {
  assert.equal(parseReply('JP: お名前は').isJpDone, false);
});

test('a correction is kept', () => {
  assert.equal(parseReply('JP: はい。\nFEHLER: 水を飲みます。 Objekt mit を.').fix, '水を飲みます。 Objekt mit を.');
});

test('shortened history still starts with Claude after the instructions', () => {
  const turns = Array.from({ length: HISTORY_TURNS + 3 }, (_, i) => ({ role: i % 2 ? 'user' : 'assistant', content: `${i}` }));
  assert.equal(talkMessages('x', turns)[1].role, 'assistant');
});

test('a separator inside the correction is removed', () => {
  assert.equal(parseReply('FEHLER: ドイツから来ました。 | Herkunft steht mit から.').fix, 'ドイツから来ました。 Herkunft steht mit から.');
});
