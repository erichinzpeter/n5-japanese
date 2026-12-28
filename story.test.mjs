import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { storyText, storyKana, storyHtml, storyWords, visibleParts, storyScore } = require('./story.js');
const { STORIES } = require('./data/stories.js');
const { SCENES, sceneSvg, catSvg } = require('./scenes.js');
const { FIGURES } = require('./figures.js');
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
      assert.ok(!line.who || line.who === 'cat' || FIGURES[line.who], line.who);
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

test('kein Schauplatz liegt ungenutzt herum, Unbekanntes wird gemeldet', () => {
  const used = new Set(STORIES.flatMap(s => s.parts.map(p => p.scene)));
  assert.deepEqual(Object.keys(SCENES).filter(s => !used.has(s)), []);
  assert.throws(() => sceneSvg({ scene: 'mond' }), /Unbekannter Schauplatz/);
  assert.notEqual(catSvg('left'), catSvg('right'));
});
