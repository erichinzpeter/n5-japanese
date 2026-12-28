import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { storyText, storyKana, storyHtml, storyWords, chapterStarts, openChapters, visibleParts, storyScore } = require('./story.js');
const { STORIES } = require('./data/stories.js');
const { SCENES, sceneSvg, catSvg, STORY_GUESTS, STORY_COVERS } = require('./scenes.js');
const { FIGURES } = require('./figures.js');
const { STORY_AUDIO } = require('./data/story-audio.js');
const CONCEPTS = new Function(`${readFileSync(new URL('./data/concepts.js', import.meta.url), 'utf8')};return CONCEPTS`)();

const markup = '{お[客|きゃく]さん|Gast}は[二|ふた]{つ}';

test('Text, Kana und HTML aus der Auszeichnung', () => {
  assert.equal(storyText(markup), 'お客さんは二つ');
  assert.equal(storyKana(markup), 'おきゃくさんはふたつ');
  assert.equal(storyHtml('[猫|ねこ]&'), '<ruby>猫<rt>ねこ</rt></ruby>&amp;');
  const html = storyHtml(markup);
  assert.match(html, /data-word="お客さん" data-kana="おきゃくさん" data-meaning="Gast">お<ruby>客<rt>きゃく<\/rt><\/ruby>さん<\/button>/);
  assert.equal(html.match(/<button/g).length, 1);
});

test('hinter einer offenen Frage bleibt der Rest verborgen', () => {
  const quiz = { options: [{ jp: 'a' }, { jp: 'b', isRight: true }] };
  const story = { parts: [{ lines: [] }, { quiz }, { lines: [] }, { quiz }] };
  assert.equal(visibleParts(story), 2);
  assert.equal(visibleParts(story, { 1: 0 }), 4);
  assert.deepEqual(storyScore(story, { 1: 0, 3: 1 }), { right: 1, total: 2 });
});

test('täglich ein Kapitel, gezählt nach Kalendertagen', () => {
  const quiz = { options: [{ jp: 'a', isRight: true }] };
  const story = { start: '2027-03-27', parts: [{ heading: '1' }, {}, { heading: '2' }, { quiz }, { heading: '3' }, {}] };
  const at = (day, hour = 0) => new Date(2027, 2, day, hour);
  // Der 28. März hat in Mitteleuropa nur 23 Stunden
  assert.deepEqual([at(26, 23), at(27), at(27, 23), at(28), at(29), at(30)].map(d => openChapters(story, d)), [0, 1, 1, 2, 3, 3]);
  assert.equal(openChapters({ parts: story.parts }, at(1)), 3);
  assert.equal(visibleParts(story, {}, at(26)), 0);
  assert.equal(visibleParts(story, {}, at(27)), 2);
  assert.equal(visibleParts(story, {}, at(30)), 4, 'die offene Frage hält auch später auf');
  assert.equal(visibleParts(story, { 3: 0 }, at(28)), 4);
  assert.equal(visibleParts(story, { 3: 0 }, at(29)), 6);
});

test('Geschichten sind eindeutig und in der Reihenfolge ihres Erscheinens', () => {
  const ids = STORIES.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(STORIES.map(s => s.number), STORIES.map((_, i) => `Fall ${i + 1}`));
  const starts = STORIES.slice(1).map(s => s.start);
  assert.deepEqual(starts, [...starts].sort());
});

// Alle Texte einer Geschichte mit einer Ortsangabe für die Fehlermeldung
const textsOf = story => [['Titel', story.title], ...story.notes.map(n => ['Hinweis', n.jp]), ...story.parts.flatMap((p, i) => [
  p.heading && [`Teil ${i}`, p.heading],
  ...(p.lines || []).map(l => [`Teil ${i}`, l.jp]),
  ...(p.quiz ? [p.quiz.question, ...p.quiz.options.map(o => o.jp)].map(t => [`Frage ${i}`, t]) : []),
].filter(Boolean))];

for (const story of STORIES) {
  test(`${story.id}: jedes Kanji hat eine Lesung, keine Klammer bleibt übrig`, () => {
    for (const [where, text] of textsOf(story)) {
      assert.doesNotMatch(storyKana(text), /[㐀-鿿]/, `${where}: ${text}`);
      assert.doesNotMatch(storyText(text), /[[\]{}|]/, `${where}: ${text}`);
      for (const [, kana] of text.matchAll(/\|([^\]}]+)\]/g)) assert.match(kana, /^[ぁ-ん]+$/, `${where}: ${kana}`);
    }
  });

  test(`${story.id}: Sprecher, Grammatikthemen und Übersetzungen stimmen`, () => {
    const known = new Set(CONCEPTS.map(c => c.id));
    const linked = [];
    for (const line of story.parts.flatMap(p => p.lines || [])) {
      assert.ok(!line.who || STORY_GUESTS[line.who] || FIGURES[line.who], line.who);
      assert.ok(line.de, line.jp);
      if (line.concept) { assert.ok(known.has(line.concept), line.concept); linked.push(line.concept); }
    }
    assert.equal(new Set(linked).size, linked.length, 'Grammatikthema doppelt verlinkt');
    for (const { quiz } of story.parts.filter(p => p.quiz)) {
      assert.equal(quiz.options.filter(o => o.isRight).length, 1, quiz.question);
      // Antworten sind Knöpfe, ein antippbares Wort darin zerrisse sie
      for (const o of quiz.options) assert.doesNotMatch(o.jp, /\{/, o.jp);
      assert.ok(!quiz.concept || known.has(quiz.concept), quiz.concept);
    }
    assert.ok(storyWords(story).length > 20);
    assert.ok(STORY_COVERS[story.cover], `Titelbild ${story.cover}`);
  });

  test(`${story.id}: Kapitel sind vollständig und erscheinen an sechs Tagen`, () => {
    const starts = chapterStarts(story);
    assert.equal(starts[0], 0);
    starts.forEach((from, i) => assert.ok(story.parts.slice(from, starts[i + 1]).some(p => p.scene), `Kapitel ${i + 1} ohne Bild`));
    if (story === STORIES[0]) return;   // Fall 1 erschien am Stück
    assert.match(story.start, /^\d{4}-\d\d-\d\d$/);
    assert.equal(starts.length, 6, 'Auftakt am Sonntag, dann Montag bis Freitag');
  });

  // Wie storyClip in app.js: Eine geänderte Zeile braucht einen neuen Clip (tools/story-audio.mjs)
  test(`${story.id}: jede Zeile ist eingesprochen`, () => {
    const { credits, clips } = STORY_AUDIO[story.id];
    const keys = story.parts.flatMap(p => p.lines || []).map(l => `${l.who || 'biji'}|${l.tone || ''}|${l.say || storyText(l.jp)}`);
    assert.deepEqual([...new Set(keys)].sort(), Object.keys(clips).sort());
    assert.ok(credits.length && credits.every(c => c.startsWith('VOICEVOX:')));
  });

  test(`${story.id}: jedes Bild lässt sich zeichnen`, () => {
    for (const part of story.parts.filter(p => p.scene)) {
      const svg = sceneSvg(part);
      assert.doesNotMatch(svg, /NaN|undefined|null|Infinity/, part.scene);
      assert.equal((svg.match(/<g[ >]/g) || []).length, (svg.match(/<\/g>/g) || []).length, part.scene);
      assert.equal(sceneSvg(part), svg, part.scene);
    }
  });
}

test('alle Clips der Geschichten sind da, keiner liegt ungenutzt herum', () => {
  const dir = new URL('./audio/geschichten/', import.meta.url);
  assert.ok(existsSync(dir));
  assert.deepEqual(readdirSync(dir).sort(), [...new Set(Object.values(STORY_AUDIO).flatMap(s => Object.values(s.clips)))].sort());
});

test('kein Schauplatz liegt ungenutzt herum, Unbekanntes wird gemeldet', () => {
  const used = new Set(STORIES.flatMap(s => s.parts.map(p => p.scene)));
  assert.deepEqual(Object.keys(SCENES).filter(s => !used.has(s)), []);
  assert.throws(() => sceneSvg({ scene: 'mond' }), /Unbekannter Schauplatz/);
  assert.notEqual(catSvg('left'), catSvg('right'));
});
