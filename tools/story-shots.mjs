#!/usr/bin/env node
// Kontrollbilder einer Geschichte: alle Szenen auf einem Bogen, jedes Kapitel wie auf dem Handy,
// dazu der ganze Text zum Gegenlesen (Japanisch, Kana, Deutsch, erklärte Wörter, Fragen).
//
// Usage: node tools/story-shots.mjs <fall-N> <Zielordner>
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { chromium, startServer } from './browser.mjs';

const require = createRequire(import.meta.url);
const { STORIES } = require('../data/stories.js');
const { storyText, storyKana, storyWords, chapterStarts } = require('../story.js');

const [id, out] = process.argv.slice(2);
const story = STORIES.find(s => s.id === id);
if (!story || !out) { console.error('Usage: node tools/story-shots.mjs <fall-N> <Zielordner>'); process.exit(1); }
await mkdir(out, { recursive: true });

// ===== Text =====
const both = markup => `${storyText(markup)}\n   Kana: ${storyKana(markup)}`;
const text = [`${both(story.title)}\n   DE: ${story.titleDe}\n   Teaser: ${story.teaser}`];
for (const part of story.parts) {
  if (part.heading) text.push(`\n## ${both(part.heading)}\n   DE: ${part.de}`);
  if (part.scene) text.push(`\n[Bild ${part.scene}: ${(part.cast || []).map(c => c.id).join(', ')}${part.sound ? `, Geräusch ${part.sound}` : ''}]`);
  for (const l of part.lines || []) text.push(`${l.who || 'Erzähler'}: ${both(l.jp)}\n   DE: ${l.de}${l.concept ? `\n   Grammatik: ${l.concept}` : ''}`);
  if (part.verdict) text.push(`\n[Hier löst sich der Verdacht auf, je nach Antwort]`);
  if (part.quiz) {
    const { question, questionDe, options, explanation, clue, scene, picture } = part.quiz;
    text.push(`\nFRAGE ${both(question)}\n   DE: ${questionDe}`, ...options.map(o => ` ${o.isRight ? '(richtig)' : '-'} ${both(o.jp)}`), `   Erklärung: ${explanation || options.map(o => `${storyText(o.jp)} → ${o.verdict}`).join(" | ")}`, ...(scene ? [`   (Spurensuche im Bild ${scene})`] : []), ...(picture ? [`   (zeigt noch einmal das Bild ${picture})`] : []), ...(clue ? [`   Fallakte: ${both(clue.jp)}\n   DE: ${clue.de}`] : []));
  }
}
text.push('\n## Hintergrund', ...story.notes.map(n => `${storyText(n.jp)}: ${n.de}`));
text.push('\n## Erklärte Wörter', ...storyWords(story).map(w => `${w.word} (${w.kana}): ${w.meaning}`));
await writeFile(join(out, 'text.txt'), text.join('\n'));

// ===== Bilder =====
const { server, url } = await startServer();
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const openStoryPage = async width => {
  const context = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(2099, 0, 1));   // alle Kapitel offen
  await page.goto(url);
  return page;
};
const sheet = async () => {
  const page = await openStoryPage(1500);
  await page.evaluate(storyId => {
    const parts = STORIES.find(s => s.id === storyId).parts.filter(p => p.scene);
    document.body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;background:#888">${parts.map(p => sceneSvg(p)).join('')}</div>`;
  }, id);
  await page.screenshot({ path: join(out, 'szenen.png'), fullPage: true });
};
const chapters = async () => {
  const page = await openStoryPage(390);
  await page.evaluate(storyId => {
    const { parts } = STORIES.find(s => s.id === storyId);
    saveStoryProgress(storyId, { answers: Object.fromEntries(parts.flatMap((p, i) => (p.quiz ? [[i, p.quiz.options.findIndex(o => o.isRight)]] : []))) });
    document.getElementById('splash')?.remove();
    showStory(storyId);
  }, id);
  await page.addStyleTag({ content: '.screen{animation:none!important}.story-header,.story-title{display:none!important}' });
  for (let i = 0; i < chapterStarts(story).length; i++) {
    // Nur ein Kapitel stehen lassen: Sehr hohe Seiten schneidet Chromium ab
    await page.evaluate(n => {
      let chapter = -1;
      for (const el of document.getElementById('story-content').children) {
        if (el.matches('.story-chapter')) chapter++;
        el.style.display = chapter === n ? '' : 'none';
      }
    }, i);
    await page.screenshot({ path: join(out, `kapitel-${i + 1}.png`), fullPage: true });
  }
};
try { await Promise.all([sheet(), chapters()]); }
finally { await browser.close(); server.close(); }
console.log(`${out}: text.txt, szenen.png, kapitel-1.png bis kapitel-${chapterStarts(story).length}.png`);
