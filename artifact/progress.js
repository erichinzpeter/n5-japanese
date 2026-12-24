'use strict';

// Lernstand zwischen Geräten: packt den SRS-Zustand klein genug für ein Datenbank-Dokument
// (Grenze 256 KiB) und führt zwei Stände zusammen. Pures Modul.

if (typeof module !== 'undefined' && module.exports) {
  const srs = require('../srs.js');
  globalThis.addDays = srs.addDays;
  globalThis.BOX_DAYS = srs.BOX_DAYS;
}

// `due` fehlt absichtlich: Es ergibt sich immer aus `seen` und `box`.
function packProgress(srsState) {
  const cards = {};
  for (const [id, { box, seen }] of Object.entries(srsState.cards)) cards[id] = [box, seen];
  return { v: 1, cards };
}

// Ungültige Einträge fallen weg, damit eine kaputte Quelle keinen Lernstand beschädigt.
function unpackProgress(data) {
  const cards = {};
  const source = data && typeof data.cards === 'object' && data.cards ? data.cards : {};
  for (const [id, entry] of Object.entries(source)) {
    const [box, seen] = Array.isArray(entry) ? entry : [];
    if (!BOX_DAYS[box] || !/^\d{4}-\d{2}-\d{2}$/.test(seen)) continue;
    cards[id] = { box, seen, due: addDays(seen, BOX_DAYS[box]) };
  }
  return { v: 1, cards };
}

// Pro Karte gewinnt die jüngere Bewertung, bei gleichem Tag der erste Stand.
function mergeProgress(first, second) {
  const cards = { ...second.cards };
  for (const [id, entry] of Object.entries(first.cards)) {
    if (!cards[id] || entry.seen >= cards[id].seen) cards[id] = entry;
  }
  return { v: 1, cards };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { packProgress, unpackProgress, mergeProgress };
}
