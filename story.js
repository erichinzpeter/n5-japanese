'use strict';

// Auszeichnung der Geschichtentexte (data/stories.js):
//   [漢字|かんじ]   Lesung über dem Kanji
//   {Wort|Bedeutung} antippbares Wort, darf Lesungen enthalten
// Loaded as a plain <script> (browser globals) and imported in story.test.mjs (Node).

const STORY_RUBY = /\[([^|\]]+)\|([^\]]+)\]/g;
const STORY_WORD = /\{((?:\[[^\]]*\]|[^|{}])+)(?:\|([^}]+))?\}/g;

const escapeStory = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const withoutWords = markup => markup.replace(STORY_WORD, '$1');

// Nur der Text, wie er gedruckt stünde
const storyText = markup => withoutWords(markup).replace(STORY_RUBY, '$1');
// Alles in Kana
const storyKana = markup => withoutWords(markup).replace(STORY_RUBY, '$2');

const rubyHtml = markup => markup.replace(STORY_RUBY, (_, kanji, kana) => `<ruby>${kanji}<rt>${kana}</rt></ruby>`);

function storyHtml(markup) {
  return rubyHtml(escapeStory(markup).replace(STORY_WORD, (_, word, meaning) => (meaning
    ? `<button type="button" class="story-word" data-word="${storyText(word)}" data-kana="${storyKana(word)}" data-meaning="${meaning}">${word}</button>`
    : word)));
}

// Alle erklärten Wörter der Geschichte in Lesereihenfolge, jedes einmal
function storyWords(story) {
  const seen = new Map();
  const texts = story.parts.flatMap(p => [p.heading, ...(p.lines || []).map(l => l.jp), p.quiz?.question]).filter(Boolean);
  for (const text of texts) {
    for (const [, word, meaning] of text.matchAll(STORY_WORD)) {
      if (meaning && !seen.has(meaning)) seen.set(meaning, { markup: word, word: storyText(word), kana: storyKana(word), meaning });
    }
  }
  return [...seen.values()];
}

// Bis zur ersten offenen Frage ist die Geschichte zu sehen; danach geht es erst mit der Antwort weiter
function visibleParts(story, answers = {}) {
  const open = story.parts.findIndex((p, i) => p.quiz && answers[i] === undefined);
  return open < 0 ? story.parts.length : open + 1;
}

function storyScore(story, answers = {}) {
  const quizzes = story.parts.map((p, i) => [p.quiz, i]).filter(([quiz]) => quiz);
  return { right: quizzes.filter(([quiz, i]) => quiz.options[answers[i]]?.isRight).length, total: quizzes.length };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { storyText, storyKana, storyHtml, storyWords, visibleParts, storyScore };
}
