'use strict';

// Leitner spaced-repetition scheduler. Pure logic + thin localStorage wrappers.
// Loaded as a plain <script> (browser globals) and imported in srs.test.mjs (Node).

const SRS_KEY = 'n5_srs';
const BOX_DAYS = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };
const MAX_BOX = 5;
const NEW_PER_ROUND = 10;

// ===== DATE HELPERS (local date, day granularity) =====
function pad2(n) { return String(n).padStart(2, '0'); }

function ymd(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function todayStr() {
  return ymd(new Date());
}

function addDays(isoStr, n) {
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d); // local midnight, no UTC drift
  dt.setDate(dt.getDate() + n);
  return ymd(dt);
}

// ISO date strings compare lexically, so string <= is a valid date comparison.
function isDueOn(entry, today) {
  return !!entry && entry.due <= today;
}

// ===== CORE: rate one card =====
// Absent entry is treated as a Box 1 baseline, then this rating is applied.
function rate(state, id, knewIt, today) {
  const cur = state.cards[id];
  let box = cur ? cur.box : 1;
  box = knewIt ? Math.min(MAX_BOX, box + 1) : Math.max(1, box - 1);
  state.cards[id] = { box, seen: today, due: addDays(today, BOX_DAYS[box]) };
  return state;
}

// ===== SELECTION: build one round =====
// Local helper (NOT named `shuffle` — app.js already declares a global `shuffle`
// and both files share one script scope).
function shuffleQueue(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// deckCards: [{ id, ... }] candidates. srsState: loadSRS() result.
// Due cards first (weakest-first), then new cards capped at NEW_PER_ROUND,
// then not-yet-due reviews pulled forward, and finally extra new cards past the
// cap — so the round reaches the size the user picked.
// entryOf: liefert den SRS-Eintrag einer Karte (null = neu). Standard ist der Eintrag
// unter card.id; der Drill fasst stattdessen mehrere Einträge pro Wort zusammen.
function buildQueue(deckCards, srsState, today, roundSize, entryOf = card => srsState.cards[card.id]) {
  const due = [];
  const fresh = [];
  const later = [];
  for (const card of deckCards) {
    const entry = entryOf(card);
    if (!entry) fresh.push(card);
    else if (isDueOn(entry, today)) due.push({ card, entry });
    else later.push({ card, entry });
  }
  due.sort((a, b) =>
    a.entry.box - b.entry.box ||
    (a.entry.due < b.entry.due ? -1 : a.entry.due > b.entry.due ? 1 : 0)
  );
  const queue = due.slice(0, roundSize).map(d => d.card);
  let slots = roundSize - queue.length;

  const freshShuffled = shuffleQueue(fresh);
  let freshTaken = 0;
  if (slots > 0 && freshShuffled.length > 0) {
    freshTaken = Math.min(slots, NEW_PER_ROUND, freshShuffled.length);
    queue.push(...freshShuffled.slice(0, freshTaken));
    slots -= freshTaken;
  }
  if (queue.length > 0 && slots > 0 && later.length > 0) {
    // Pull the reviews due soonest forward instead of adding more new cards.
    // Skip cards already practiced today: resurfacing them makes each round feel
    // like a rerun of the last one. An empty queue stays empty (done for today).
    const pool = later.filter(l => l.entry.seen !== today);
    pool.sort((a, b) => (a.entry.due < b.entry.due ? -1 : a.entry.due > b.entry.due ? 1 : 0));
    const pulled = pool.slice(0, slots).map(l => l.card);
    queue.push(...pulled);
    slots -= pulled.length;
  }
  if (queue.length > 0 && slots > 0 && freshTaken < freshShuffled.length) {
    // Due cards and reviews couldn't fill the picked size (typically a fresh
    // deck). Top up past the new-card cap so the round honors the chosen size.
    queue.push(...freshShuffled.slice(freshTaken, freshTaken + slots));
  }
  return queue;
}

// Durchkonjugieren: ein Wort trägt einen SRS-Eintrag pro Form (card.srsIds). Für die
// Auswahl wird daraus ein Eintrag: fällig, sobald eine Form fällig ist, mit der Box der
// schwächsten fälligen Form. Eine Form ohne Eintrag neben bewerteten (später
// hinzugekommenes Feld) zählt als fällig in Box 1. Ausnahme sind Gruppe und ます-Form:
// Sie kamen für alle Verben gleichzeitig dazu und machen allein kein Verb fällig. Mit Situation
// (card.isSituational) gilt das für jede neue Form: Dort kommen pro Runde nur wenige dazu.
const DRILL_LATE_ID = /-drill-(group|masu)$/;

function drillEntry(card, srsState, today) {
  // Neu ist ein Wort, solange keine der gewählten Formen geübt wurde; die Gruppe allein zählt nicht.
  if (!card.srsIds.some(id => srsState.cards[id] && !id.endsWith('-drill-group'))) return null;
  const known = card.srsIds.filter(id => srsState.cards[id] || !(card.isSituational || DRILL_LATE_ID.test(id))).map(id => srsState.cards[id]);
  const entries = known.map(e => e || { box: 1, seen: '', due: today });
  const due = entries.filter(e => isDueOn(e, today));
  const pool = due.length ? due : entries;
  return {
    box: Math.min(...pool.map(e => e.box)),
    due: pool.map(e => e.due).sort()[0],
    seen: entries.map(e => e.seen).sort().pop(),
  };
}

function buildDrillQueue(cards, srsState, today, roundSize) {
  return buildQueue(cards, srsState, today, roundSize, card => drillEntry(card, srsState, today));
}

// ===== STORAGE (browser-only, never throws) =====
function loadSRS() {
  try {
    if (typeof localStorage === 'undefined') return { v: 1, cards: {} };
    const raw = localStorage.getItem(SRS_KEY);
    if (!raw) return { v: 1, cards: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.cards !== 'object') {
      return { v: 1, cards: {} };
    }
    return parsed;
  } catch (e) {
    return { v: 1, cards: {} };
  }
}

function saveSRS(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SRS_KEY, JSON.stringify(state));
    }
  } catch (e) {
    // quota exceeded / private mode — ignore; app degrades to random rounds
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SRS_KEY, BOX_DAYS, MAX_BOX, NEW_PER_ROUND,
    todayStr, addDays, isDueOn, rate, buildQueue, buildDrillQueue, loadSRS, saveSRS,
  };
}
