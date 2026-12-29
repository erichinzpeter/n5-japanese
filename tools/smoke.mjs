#!/usr/bin/env node
// Browser-Durchlauf: startet jedes Deck in jedem Modus und die App einmal offline. Findet,
// was die Node-Tests nicht sehen: falsche Script-Reihenfolge, doppelte globale Namen,
// fehlende Dateien, Laufzeitfehler beim Rendern.
//
// Braucht playwright-core oder playwright (über NODE_PATH). BROWSER_CHANNEL=chrome nimmt das
// installierte Chrome.
import { chromium, startServer } from './browser.mjs';

const { server, url } = await startServer();

const problems = [];
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });

// Eigener Context je Prüfung: getrennter localStorage, deshalb können sie parallel laufen.
async function check(name, run) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const state = { where: name };
  const report = text => problems.push(`${state.where}: ${text}`);
  page.setDefaultTimeout(15_000);
  page.on('pageerror', e => report(e.message));
  page.on('response', r => { if (r.status() >= 400) report(`${r.status()} ${r.url()}`); });
  try { return await run({ context, page, state, report }); }
  catch (e) { report(e.message); }
  finally { await context.close(); }
}

async function openHome(page) {
  await page.goto(url);
  await homeReady(page);
}
async function homeReady(page) {
  await page.waitForSelector('#screen-home.active .deck-card');
  // Schneller Start: Splash ist entfernt. Langsamer Start: Er bleibt mit .hidden (transparent) stehen.
  await page.waitForSelector('#splash:not(.hidden)', { state: 'detached' });
}

// Ein Durchgang je Modus bzw. je Satz-Thema; Decks mit nur einem Modus zeigen keine Knöpfe.
async function checkDeck(deck, { page, state, report }) {
  for (let i = 0, count = 1; i < count; i++) {
    state.where = `Deck ${deck}, Auswahl ${i + 1}`;
    await openHome(page);
    await page.click(`.deck-card[data-deck="${deck}"]`);
    const choices = page.locator('#modal-topic-toggle .mode-btn:visible, #modal-mode-toggle .mode-btn:visible');
    count = Math.max(1, await choices.count());
    if (count > 1) await choices.nth(i).click();
    await page.click('#modal-start-btn');
    await page.waitForSelector('#screen-session.active');
    const text = await page.locator('#drill-panel:visible, #card-wrap:visible').first().innerText();
    if (!text.trim()) report('leere Karte');
    // Klicks direkt nach dem Kartenwechsel ignoriert die App (isFreshCard).
    await page.waitForFunction(() => !isFreshCard());
    if (await page.locator('.group-btn:visible').count()) await page.locator('.group-btn').first().click();
    if (await page.locator('.drill-input:visible').count()) {
      await page.click('#drill-btn');
      await page.waitForSelector('#drill-result.wrong');
    }
    rounds++;
  }
}

let rounds = 0;
try {
  const decks = await check('Start', async ({ page }) => {
    await openHome(page);
    return page.locator('.deck-card').evaluateAll(els => els.map(el => el.dataset.deck));
  }) || [];
  if (!decks.length) problems.push('Start: keine Decks gefunden');

  const queue = decks.map(deck => () => check(deck, ctx => checkDeck(deck, ctx)));
  // Verben: Gruppe bestimmen, Situation lösen, Übersicht und zurück in dieselbe Runde
  for (const scope of ['situation', 'all']) queue.push(() => check(`Verben, Umfang ${scope}`, async ({ page, report }) => {
    await openHome(page);
    await page.click('.deck-card[data-deck="verben"]');
    await page.click('[data-mode="drill"]');
    await page.click(`[data-scope="${scope}"]`);
    await page.click('#modal-start-btn');
    await page.waitForFunction(() => !isFreshCard());
    if (await page.locator('.drill-input:visible').count()) report('Felder vor der Gruppe sichtbar');
    await page.keyboard.press(String(await page.evaluate(() => state.session[0].forms.group)));
    const answers = await page.evaluate(() => state.session[0].forms.fields.map(f => f.reading.split('／')[0]));
    if (scope === 'situation' && answers.length !== 3) report(`${answers.length} Formen statt 3`);
    const inputs = page.locator('.drill-input');
    if (await inputs.first().inputValue()) report('Ziffer im ersten Feld');
    for (let i = 0; i < answers.length; i++) await page.fill(`.drill-input[data-idx="${i}"]`, answers[i]);
    await page.click('#drill-btn');
    const result = await page.locator('#drill-result').innerText();
    if (result !== `${answers.length + 1} / ${answers.length + 1} richtig`) report(result);
    const saved = await page.evaluate(() => Object.keys(loadSRS().cards).length);
    if (saved !== answers.length + 1) report(`${saved} Einträge im Lernstand`);
    await page.click('#drill-panel .verbforms-link');
    await page.locator('.verbform .verbforms-link').first().click();
    await page.waitForSelector('#screen-concept-detail.active');
    if (await page.locator('#tabbar').isVisible()) report('Leiste während der Runde sichtbar');
    await page.goBack();
    await page.waitForSelector('#screen-verbforms.active');
    await page.goBack();
    await page.waitForSelector('#screen-session.active');
    await page.waitForFunction(() => Date.now() - state.drillCheckedAt > 500);
    await page.click('#drill-btn');
    if (await page.evaluate(() => state.graduated.size) !== 1) report('richtige Karte nicht gezählt');
  }));
  queue.push(() => check('Alle Verbformen', async ({ page, report }) => {
    await openHome(page);
    await page.click('[data-nav="concepts"]');
    await page.click('.verbforms-entry');
    if (await page.locator('.verbform').count() !== 13) report('nicht 13 Formen');
    if (await page.locator('.verbform-row').count() !== 39) report('nicht drei Gruppen je Form');
    await page.selectOption('#verbforms-select', '帰る');
    if (!(await page.locator('#verbforms-content').innerText()).includes('帰りませんでした')) report('Formen von 帰る fehlen');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) report('Seite breiter als der Bildschirm');
    await page.click('#verbforms-back-btn');
    await page.waitForSelector('#screen-concepts.active');
  }));
  queue.push(() => check('Offline', async ({ context, page }) => {
    await openHome(page);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    await homeReady(page);
    await page.click('.deck-card[data-deck="kanji"]');
    await page.click('#modal-start-btn');
    await page.waitForSelector('#screen-session.active');
  }));
  // Kapitel erscheinen täglich: am dritten Tag sind drei zu sehen, am vierten steht der Punkt wieder am Tab
  queue.push(() => check('Freischalten', async ({ page, report }) => {
    const expect = (isOk, text) => { if (!isOk) report(text); };
    const open = async day => {
      await page.clock.setFixedTime(new Date(2027, 0, day, 7));
      await openHome(page);
      await page.evaluate(() => { STORIES[0].start = '2027-01-03'; updateStoryBadge(); });
      return page.locator('#stories-badge').isVisible();
    };
    const badge = [await open(2)];
    await page.click('[data-nav="stories"]');
    expect(!await page.locator('#stories-content [data-story="fall-1"]').count(), 'vor dem Start sichtbar');
    badge.push(await open(5));
    await page.click('#home-story');
    while (await page.locator('.story-option:enabled').count()) await page.locator('.story-option:enabled').first().click();
    expect(await page.locator('.story-chapter').count() === 3, 'nicht drei Kapitel am dritten Tag');
    expect((await page.locator('.story-next').innerText()).includes('Kapitel 4'), 'Hinweis auf morgen fehlt');
    badge.push(await open(5), await open(6));
    expect(badge.join() === 'false,true,false,true', `Punkt am Tab: ${badge}`);
    await page.click('[data-nav="stories"]');
    expect((await page.locator('#stories-content [data-story="fall-1"]').innerText()).includes('Kapitel 4 von 6 wartet'), 'neues Kapitel nicht angekündigt');
    await page.click('#stories-content [data-story="fall-1"]');
    const top = await page.locator('.story-chapter').nth(3).evaluate(e => e.getBoundingClientRect().top);
    expect(top > 60 && top < 200, `neues Kapitel nicht im Blick (${top})`);
  }));
  // Clips laufen nacheinander, danach auch offline; ein fehlender Clip fällt auf die Gerätestimme zurück
  queue.push(() => check('Vorlesen', async ({ context, page, report }) => {
    await page.addInitScript(() => {
      window.played = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (when) {
        played.push(this.buffer.duration);
        this.playbackRate.value = 16;
        start.call(this, when, 0.06);
      };
      speechSynthesis.speak = u => played.push(u.text);
    });
    await openHome(page);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.click('[data-nav="stories"]');
    await page.click('#stories-content [data-story="fall-1"]');
    if (!(await page.locator('#story-credits').innerText()).startsWith('Stimmen: ')) report('Namensnennung der Stimmen fehlt');
    await page.click('#story-play-btn');
    await page.waitForFunction(() => played.length >= 4);
    if (await page.locator('.story-line.is-spoken').count() !== 1) report('nicht genau eine Zeile markiert');
    await page.waitForFunction(() => document.querySelector('.is-spoken .story-spoken.is-now'));
    if (await page.evaluate(() => new Set([...document.querySelectorAll('.is-now')].map(el => el.dataset.at)).size) > 1) report('mehr als ein Wort markiert');
    await page.click('#story-play-btn');
    await page.waitForTimeout(400);
    const stopped = await page.evaluate(() => played.length);
    await page.waitForTimeout(600);
    if (await page.evaluate(() => played.length) !== stopped) report('läuft nach Stopp weiter');
    if (await page.locator('.is-now').count()) report('Wort nach Stopp noch markiert');
    const listen = async () => {
      await page.evaluate(() => { played.length = 0; });
      await page.locator('[data-clip]').first().click();
      await page.waitForFunction(() => played.length === 1);
      return page.evaluate(() => played[0]);
    };
    const normal = await listen();
    await page.click('#story-slow-btn');
    const slower = await listen() / normal;
    if (slower < 1.08 || slower > 1.3) report(`Langsam dauert das ${slower}-Fache`);
    await context.setOffline(true);
    await page.evaluate(() => { played.length = 0; clipBuffers.clear(); });
    await page.locator('[data-clip]').first().click();
    await page.waitForFunction(() => played.length === 1);
    await page.locator('[data-clip]').last().click();   // noch nie gehört
    await page.waitForFunction(() => played.length === 2);
    const kinds = await page.evaluate(() => played.map(p => typeof p).join());
    if (kinds !== 'number,string') report(`offline: ${kinds}`);
  }));
  queue.push(() => check('Geschichten', async ({ page, state, report }) => {
    await page.clock.setFixedTime(new Date(2099, 0, 1));   // alle Kapitel offen
    await openHome(page);
    for (const id of await page.evaluate(() => STORIES.map(s => s.id))) {
      state.where = `Geschichte ${id}`;
      const card = page.locator(`#stories-content [data-story="${id}"]`);
      await page.click('[data-nav="stories"]');
      await card.click();
      await page.locator('.story-word').first().click();
      const gloss = await page.locator('#story-gloss').boundingBox();
      if (!gloss || gloss.y < 0 || gloss.y + gloss.height > 844) report('Worterklärung nicht auf dem Bildschirm');
      await page.click('#story-gloss-close');
      // Spurensuche: jede Stelle im Bild ist groß genug zum Tippen, die richtige gilt
      while (await page.locator('.story-option:enabled').count()) {
        if (await page.locator('.story-end').count()) report('Ende vor der letzten Antwort sichtbar');
        for (const spot of await page.locator('.story-spot:enabled').all()) if ((await spot.boundingBox()).width < 44) report('Stelle im Bild zu klein');
        const right = await page.evaluate(() => {
          const { quiz, option } = document.querySelector('.story-option:enabled').dataset;
          return `[data-quiz="${quiz}"][data-option="${Math.max(option, openStory.parts[quiz].quiz.options.findIndex(o => o.isRight))}"]`;
        });
        await page.click(right);
      }
      if (!/(\d+) von \1 Fragen richtig/.test(await page.locator('.story-end-score').innerText())) report('richtige Antworten nicht gezählt');
      // Aus der Grammatikerklärung zurück an dieselbe Stelle
      const concept = page.locator('.story-line .story-concept').last();
      await concept.evaluate(el => el.scrollIntoView({ block: 'center' }));   // sonst scrollt der Klick selbst noch einmal
      const before = await page.evaluate(() => scrollY);
      await concept.click();
      await page.waitForSelector('#screen-concept-detail.active');
      await page.goBack();
      await page.waitForSelector('#screen-story.active');
      if (Math.abs(await page.evaluate(() => scrollY) - before) > 5) report('Leseposition verloren');
      // Das Vorlesen läuft über die Auflösung des Verdachts hinweg weiter
      const last = page.locator('.story-panel:has(+ .story-verdict) .story-line').last();
      if (await last.count()) {
        await last.evaluate(el => scrollTo(0, el.getBoundingClientRect().top + scrollY - document.querySelector('.story-header').getBoundingClientRect().bottom - 2));
        await page.click('#story-play-btn');
        await page.waitForFunction(() => document.querySelector('.story-verdict').compareDocumentPosition(document.querySelector('.is-spoken') || document.body) & 4, null, { timeout: 15000 })
          .catch(() => report('Vorlesen endet an der Auflösung'));
        await page.click('#story-play-btn');
      }
      await page.click('#story-home-btn');
      if (!(await card.innerText()).includes('Gelesen')) report('nicht als gelesen vermerkt');
      const missing = await page.evaluate(storyId => CHARACTERS.filter(c => c.after === storyId).length && !document.querySelectorAll('.profile').length, id);
      if (missing) report('Steckbriefe fehlen');
    }
  }));
  queue.push(() => check('Rundenende', async ({ page, report }) => {
    await openHome(page);
    const names = new Set();
    for (let i = 0; i < 60 && names.size < 6; i++) {
      names.add(await page.evaluate(n => {
        state.stats = { nochmal: n % 2, richtig: 10 };
        renderDone();
        return document.querySelector('#done-figure figcaption').textContent;
      }, i));
      if (!await page.locator('#done-figure svg path').count()) report('Figur fehlt');
    }
    if (names.size < 6) report(`nur ${names.size} Figuren gesehen`);
  }));
  const worker = async () => { while (queue.length) await queue.shift()(); };
  await Promise.all(Array.from({ length: 3 }, worker));
  console.log(`${decks.length} Decks, ${rounds} Runden, Offline-Start`);
} finally {
  await browser.close();
  server.close();
}
if (problems.length) {
  console.error('Probleme:\n  ' + [...new Set(problems)].join('\n  '));
  process.exit(1);
}
console.log('Keine Fehler');
