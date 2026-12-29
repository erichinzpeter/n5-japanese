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

// Wie storyHtml, dazu jedes gesprochene Wort (words, zusammen der gedruckte Text) in <span class="story-spoken" data-at="Nummer">.
// Reicht ein Wort über den Rand eines antippbaren Worts, bekommt es zwei Spans mit derselben Nummer.
function spokenHtml(markup, words) {
  const owners = words.flatMap((word, i) => Array(word.length).fill(i));
  let at = 0, current = -1, html = '';
  const close = () => { if (current >= 0) html += '</span>'; current = -1; };
  for (const [token, base] of storyHtml(markup).matchAll(/<ruby>(.*?)<rt>.*?<\/ruby>|<[^>]+>|&\w+;|[^]/g)) {
    if (token[0] === '<' && !base) { close(); html += token; continue; }
    if (owners[at] !== current) {
      close();
      current = owners[at];
      html += `<span class="story-spoken" data-at="${current}">`;
    }
    html += token;
    at += base ? base.length : 1;
  }
  close();
  return html;
}

// Alle erklärten Wörter der Geschichte in Lesereihenfolge, jedes einmal
function storyWords(story) {
  const seen = new Map();
  const texts = story.parts.flatMap(p => [p.heading, ...(p.lines || []).map(l => l.jp), p.quiz?.question, p.quiz?.clue?.jp]).filter(Boolean);
  for (const text of texts) {
    for (const [, word, meaning] of text.matchAll(STORY_WORD)) {
      if (meaning && !seen.has(meaning)) seen.set(meaning, { markup: word, word: storyText(word), kana: storyKana(word), meaning });
    }
  }
  return [...seen.values()];
}

const chapterStarts = story => story.parts.flatMap((p, i) => (p.heading ? [i] : []));

// So viele Kapitel sind freigeschaltet: eins am Tag `start` (JJJJ-MM-TT), danach jeden Tag eins mehr.
// Ohne `start` alle. Es zählt der Kalendertag auf dem Gerät.
function openChapters(story, today = new Date()) {
  const total = chapterStarts(story).length;
  if (!story.start) return total;
  const [year, month, day] = story.start.split('-').map(Number);
  const days = (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(year, month - 1, day)) / 86_400_000;
  return Math.max(0, Math.min(total, days + 1));
}

// Bis zur ersten offenen Frage ist die Geschichte zu sehen; danach geht es erst mit der Antwort weiter.
// Noch nicht freigeschaltete Kapitel fehlen ganz.
function visibleParts(story, answers = {}, today = new Date()) {
  const starts = chapterStarts(story);
  const open = openChapters(story, today);
  const end = open < starts.length ? starts[open] : story.parts.length;
  const question = story.parts.findIndex((p, i) => p.quiz && answers[i] === undefined);
  return question < 0 ? end : Math.min(end, question + 1);
}

// Hinweise aus den schon beantworteten Fragen vor Teil `before`, für die Fallakte
const storyClues = (story, answers = {}, before = story.parts.length) => story.parts.slice(0, before)
  .flatMap((p, i) => (p.quiz?.clue && answers[i] !== undefined ? [p.quiz.clue] : []));

// Antwort auf die Verdachtsfrage `id`, sobald sie gegeben ist
function storyGuess(story, answers = {}, id) {
  const index = story.parts.findIndex(p => p.quiz?.id === id);
  return story.parts[index]?.quiz.options[answers[index]];
}

// Steckbriefe, soweit die Fälle dazu schon gelesen sind
const knownCharacters = (characters, isRead) => characters.filter(c => !c.after || isRead(c.after))
  .map(c => ({ ...c, facts: c.facts.filter(f => !f.after || isRead(f.after)) }));

// Der eigene Verdacht zählt nicht mit
function storyScore(story, answers = {}) {
  const quizzes = story.parts.map((p, i) => [p.quiz, i]).filter(([quiz]) => quiz && !quiz.isGuess);
  return { right: quizzes.filter(([quiz, i]) => quiz.options[answers[i]]?.isRight).length, total: quizzes.length };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { storyText, storyKana, storyHtml, spokenHtml, storyWords, chapterStarts, openChapters, visibleParts, storyClues, storyGuess, knownCharacters, storyScore };
}
