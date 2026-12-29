'use strict';

// Durchkonjugieren mit Situation: wählt pro Verb wenige Formen aus und baut zu jeder die
// Aufgabe (Situation, Lückensatz) und die Auflösung (ganzer Satz).
// Loaded as a plain <script> (browser globals) and imported in practice.test.mjs (Node).

const PRACTICE_FIELDS = 3;

// Formen, die eine willentliche Handlung voraussetzen: 降りましょう („lass uns regnen“) ergibt keinen Sinn.
const WILLED_KEYS = ['tai', 'mashou', 'nakereba'];

// Mit Situation: was sich für das Verb sinnvoll fragen lässt. Eine eigene Situation geht immer.
function practiceFields(item, fields, situations, unwilledVerbs) {
  return fields.filter(f => !WILLED_KEYS.includes(f.key) || !unwilledVerbs.includes(item.word) || findSituation(situations, item, f.key));
}

// Fällige Formen zuerst (schwächste Box vorn), dann neue, solche mit eigener Situation vorn.
// Ein Platz bleibt für eine neue Form: Zusammen gelernte Formen werden auch zusammen fällig
// und ließen sonst nie eine neue durch.
// Ist nichts fällig oder neu, kommt die Form dran, die als Nächstes fällig wird.
// entryOf: SRS-Eintrag eines Felds, hasSituation: gibt es eine eigene Situation?
function pickPracticeFields(fields, entryOf, hasSituation, today, random = Math.random) {
  const ranked = fields.map(field => ({ field, entry: entryOf(field), order: random() }));
  const due = ranked.filter(r => r.entry && r.entry.due <= today)
    .sort((a, b) => a.entry.box - b.entry.box || a.order - b.order);
  const fresh = ranked.filter(r => !r.entry)
    .sort((a, b) => hasSituation(b.field) - hasSituation(a.field) || a.order - b.order);
  const picked = [...due.slice(0, PRACTICE_FIELDS - (fresh.length ? 1 : 0)), ...fresh].slice(0, PRACTICE_FIELDS);
  if (picked.length) return picked.map(r => r.field);
  return ranked.sort((a, b) => (a.entry.due < b.entry.due ? -1 : a.entry.due > b.entry.due ? 1 : 0)).slice(0, 1).map(r => r.field);
}

function findSituation(situations, item, key) {
  return situations.find(s => s.verb === item.word && s.key === key) || null;
}

// {…} → Lücke (Aufgabe) bzw. ohne Klammern (Auflösung)
const situationGap = text => text.replace(/\{[^}]*\}/, '＿＿＿');
const situationFull = text => text.replace(/[{}]/g, '');

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PRACTICE_FIELDS, WILLED_KEYS, practiceFields, pickPracticeFields, findSituation, situationGap, situationFull };
}
