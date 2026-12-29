import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import practice from './practice.js';
import drill from './drill.js';
import srs from './srs.js';

const load = (file, name) =>
  new Function(readFileSync(new URL(file, import.meta.url), 'utf8') + `; return ${name};`)();
const SITUATIONS = load('./data/situations.js', 'SITUATIONS');
const VERB_FORMS = load('./data/verbforms.js', 'VERB_FORMS');
const CONCEPTS = load('./data/concepts.js', 'CONCEPTS');
const VERBS = [...load('./data/vocab.js', 'VOCAB'), ...load('./data/basics.js', 'BASICS')]
  .filter(v => drill.drillForms(v)?.kind === 'verb');

const TODAY = '2026-12-29';
const keys = (known, own = [], names = ['a', 'b', 'c', 'd']) =>
  practice.pickPracticeFields(names.map(key => ({ key })), f => known[f.key], f => own.includes(f.key), TODAY, () => 0).map(f => f.key);

test('pickPracticeFields: fällige zuerst, schwächste vorn, dann neue', () => {
  assert.deepEqual(keys({ b: { box: 3, due: TODAY }, d: { box: 1, due: '2026-12-01' } }), ['d', 'b', 'a']);
});

test('pickPracticeFields: neue mit eigener Situation vorn, höchstens drei', () => {
  assert.deepEqual(keys({}, ['c', 'd']), ['c', 'd', 'a']);
});

test('pickPracticeFields: nichts fällig oder neu → die nächste fällige Form', () => {
  assert.deepEqual(keys({ a: { box: 3, due: '2027-01-05' }, b: { box: 3, due: '2027-01-02' } }, [], ['a', 'b']), ['b']);
});

test('situationGap und situationFull', () => {
  assert.equal(practice.situationGap('昨日は何も{飲みませんでした}。'), '昨日は何も＿＿＿。');
  assert.equal(practice.situationFull('昨日は何も{飲みませんでした}。'), '昨日は何も飲みませんでした。');
});

test('Situationen: Verb, Form und Lücke passen zur Konjugation', () => {
  assert.equal(new Set(SITUATIONS.map(s => s.id)).size, SITUATIONS.length);
  assert.equal(new Set(SITUATIONS.map(s => s.verb + s.key)).size, SITUATIONS.length, 'Verb und Form doppelt');
  for (const s of SITUATIONS) {
    const verb = VERBS.find(v => v.word === s.verb);
    assert.ok(verb, `${s.id}: ${s.verb} fehlt im Wortschatz`);
    const field = drill.drillForms(verb).fields.find(f => f.key === s.key);
    assert.ok(field, `${s.id}: ${s.key}`);
    assert.deepEqual(s.jp.match(/\{[^}]*\}/g), [`{${field.word}}`], s.id);
    assert.deepEqual(s.reading.match(/\{[^}]*\}/g), [`{${field.reading}}`], s.id);
    assert.ok(s.situation && s.de, s.id);
    assert.doesNotMatch(practice.situationFull(s.reading), /[一-龯]/, `${s.id}: Kanji in der Lesung`);
  }
});

test('Situationen: mindestens acht pro Form und alle drei Gruppen', () => {
  for (const { key } of VERB_FORMS.filter(f => f.key !== 'dict')) {
    const own = SITUATIONS.filter(s => s.key === key);
    assert.ok(own.length >= 8, `${key}: ${own.length}`);
    const groups = new Set(own.map(s => drill.drillForms(VERBS.find(v => v.word === s.verb)).group));
    assert.equal(groups.size, 3, `${key}: Gruppen ${[...groups]}`);
  }
});

test('Verbformen: jedes Feld ist erklärt, Themen existieren', () => {
  const described = new Set(VERB_FORMS.map(f => f.key));
  for (const v of VERBS) for (const f of drill.drillForms(v).fields) assert.ok(described.has(f.key), f.key);
  for (const f of VERB_FORMS) {
    assert.ok(f.label && f.says && f.example && f.register && (f.cue || f.key === 'dict'), f.key);
    if (f.concept) assert.ok(CONCEPTS.some(c => c.id === f.concept), f.concept);
  }
});

test('pickPracticeFields: ein Platz bleibt für eine neue Form', () => {
  const due = { box: 2, due: TODAY };
  assert.deepEqual(keys({ a: due, b: due, c: due }), ['a', 'b', 'd']);
  assert.deepEqual(keys({ a: due, b: due, c: due, d: due }), ['a', 'b', 'c']);
});

test('pickPracticeFields: wer alles richtig hat, sieht mit der Zeit alle Formen', () => {
  const fields = drill.drillForms(VERBS.find(v => v.word === '飲む')).fields;
  const state = { v: 1, cards: {} };
  let today = TODAY;
  for (let day = 0; day < 120; day++, today = srs.addDays(today, 1)) {
    const entries = Object.values(state.cards);
    if (entries.length && !entries.some(e => e.due <= today)) continue;
    practice.pickPracticeFields(fields, f => state.cards[f.key], () => true, today)
      .forEach(f => srs.rate(state, f.key, true, today));
  }
  assert.equal(Object.keys(state.cards).length, fields.length);
});

test('practiceFields: Wunsch, Vorschlag und Pflicht nur bei willentlichen Verben oder eigener Situation', () => {
  const UNWILLED = load('./data/verbforms.js', 'UNWILLED_VERBS');
  for (const word of UNWILLED) assert.ok(VERBS.some(v => v.word === word), `${word} fehlt im Wortschatz`);
  const willed = (word, situations = SITUATIONS) => {
    const verb = VERBS.find(v => v.word === word);
    return practice.practiceFields(verb, drill.drillForms(verb).fields, situations, UNWILLED)
      .map(f => f.key).filter(key => practice.WILLED_KEYS.includes(key));
  };
  for (const word of ['死ぬ', '降る', '混む', '増える', '届く']) assert.deepEqual(willed(word), [], word);
  assert.deepEqual(willed('飲む'), practice.WILLED_KEYS);
  assert.deepEqual(willed('降る', [{ verb: '降る', key: 'tai' }]), ['tai']);
});
