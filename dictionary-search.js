'use strict';

// Suche im Nachschlage-Wörterbuch. Einträge: { word, reading, romaji, meaning, glosses },
// romaji und glosses sind schon normalisiert (Kleinschreibung, looseRomaji).

// Kleiner ist besser, null heißt kein Treffer.
function rankEntry(entry, q, qLoose) {
  if (entry.word === q || entry.reading === q || (qLoose && entry.romaji === qLoose)) return 0;
  const exactGloss = entry.glosses.indexOf(q);
  if (exactGloss !== -1) return exactGloss === 0 ? 0 : 1;
  if (entry.word.startsWith(q) || entry.reading.startsWith(q)) return 2;
  if (qLoose && entry.romaji.startsWith(qLoose)) return 2;
  if (entry.glosses.some(g => g.startsWith(q))) return 3;
  return entry.word.includes(q) || entry.glosses.some(g => g.includes(q)) ? 4 : null;
}

function searchDictionary(entries, q, qLoose, limit) {
  const hits = [];
  entries.forEach(entry => {
    const rank = rankEntry(entry, q, qLoose);
    if (rank !== null) hits.push({ entry, rank });
  });
  hits.sort((a, b) => a.rank - b.rank || a.entry.reading.length - b.entry.reading.length);
  return { items: hits.slice(0, limit).map(h => h.entry), total: hits.length };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { searchDictionary };
