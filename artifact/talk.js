'use strict';

// Gesprächslogik ohne DOM: Situationen, Niveau, Anweisung an Claude und das Lesen der Antwort.

const TALK_TOPICS = {
  interview:  { kanji: '面', name: 'Interview',   role: 'Du führst ein freundliches Interview und lernst die Person kennen. Frag nacheinander nach Name, Herkunft, Arbeit, Familie, Hobbys, Tagesablauf und Plänen. Geh kurz auf jede Antwort ein, bevor du weiterfragst.' },
  frei:       { kanji: '話', name: 'Plaudern',    role: 'Du plauderst mit der Person über den Alltag: Wetter, Essen, Wochenende, Freunde. Folge ihren Themen.' },
  restaurant: { kanji: '食', name: 'Restaurant',  role: 'Du bedienst in einem japanischen Restaurant. Die Person ist Gast: Platz, Bestellung, Nachfragen, Bezahlen.' },
  einkaufen:  { kanji: '買', name: 'Einkaufen',   role: 'Du arbeitest in einem Laden in Tokio. Die Person möchte etwas kaufen: Größe, Farbe, Preis, Bezahlen.' },
  weg:        { kanji: '道', name: 'Weg fragen',  role: 'Du triffst die Person am Bahnhof. Sie sucht einen Ort: Richtungen, Züge, Entfernung, Dauer.' },
  hotel:      { kanji: '宿', name: 'Hotel',       role: 'Du arbeitest an der Rezeption eines Hotels. Die Person checkt ein: Name, Nächte, Zimmer, Frühstück.' },
};

const LEARNED_MIN = 40;    // darunter trägt der eigene Wortschatz kein Gespräch
const KNOWN_LIMIT = 300;   // die Liste geht bei jeder Antwort mit und kostet Abo-Limit
const WEAK_LIMIT = 15;
const HISTORY_TURNS = 20;

// Box 2 oder höher in irgendeiner Abfrageform heißt: mindestens einmal gewusst.
function learnedWords(vocab, srsState) {
  const best = new Map();
  for (const [cardId, { box, seen }] of Object.entries(srsState.cards)) {
    const id = cardId.split('-')[0];
    const prev = best.get(id);
    best.set(id, { box: Math.max(box, prev?.box || 0), seen: seen > (prev?.seen || '') ? seen : prev.seen });
  }
  const practiced = vocab
    .filter(v => best.has(v.id))
    .map(v => ({ word: v.word, ...best.get(v.id) }))
    .sort((a, b) => (a.seen < b.seen ? 1 : a.seen > b.seen ? -1 : 0));
  return {
    known: practiced.filter(p => p.box >= 2).map(p => p.word),
    weak: practiced.filter(p => p.box === 1).map(p => p.word),
  };
}

function levelRule(level, vocab, learned) {
  if (level === 'learned') {
    return `Benutze nur diese Wörter, die die Person schon kennt, dazu Partikeln, Zahlen, Eigennamen und Fragewörter: ${learned.known.slice(0, KNOWN_LIMIT).join('、')}`;
  }
  if (level === 'basic') {
    return `Benutze nur ganz einfache Sätze im Präsens oder in der Vergangenheit und möglichst nur diese Wörter: ${vocab.filter(v => v.level === 'easy').map(v => v.word).join('、')}`;
  }
  return 'Benutze den Wortschatz und die Grammatik von JLPT N5, nichts darüber.';
}

function talkInstructions({ topic, level }, vocab, grammar, learned) {
  const weak = learned.weak.slice(0, WEAK_LIMIT);
  return `Du bist Gesprächspartner für eine Person, die Japanisch lernt (JLPT N5, Muttersprache Deutsch).

Rolle: ${TALK_TOPICS[topic].role}

Niveau: ${levelRule(level, vocab, learned)}
Erlaubte Grammatik: ${grammar.map(g => g.pattern).join(' / ')}
${weak.length ? `Diese Wörter sitzen noch nicht. Bau ab und zu eines ein, wenn es passt: ${weak.join('、')}\n` : ''}
Regeln:
- Sprich höflich (です/ます). Höchstens zwei kurze Sätze und höchstens eine Frage pro Antwort. Bleib in der Rolle.
- Die Eingaben kommen oft aus einer Spracherkennung. Falsche Kanji, Kana statt Kanji und fehlende Satzzeichen sind keine Fehler. Ergibt etwas keinen Sinn, frag freundlich nach.
- Schreibt die Person Deutsch oder Romaji, antworte trotzdem auf Japanisch und zeig unter FEHLER, wie man es auf Japanisch sagt.
- FEHLER nennt nur echte Fehler der letzten Eingabe: erst der richtige japanische Satz, dann ein kurzer Grund auf Deutsch. Sonst steht dort nur ein Minus.

Antworte immer in genau diesen fünf Zeilen, ohne Markdown:
JP: deine Antwort auf Japanisch
KANA: dieselbe Antwort nur in Hiragana und Katakana
DE: deutsche Übersetzung
FEHLER: Korrektur oder -
TIPP: eine mögliche Antwort der Person auf Japanisch | dieselbe in Kana | auf Deutsch`;
}

// turns beginnt mit Claude und wechselt sich ab. Gekürzt wird paarweise, damit der
// Verlauf nach der Anweisung wieder mit Claude beginnt.
function talkMessages(instructions, turns) {
  const excess = Math.max(0, turns.length - HISTORY_TURNS);
  return [
    { role: 'user', content: `${instructions}\n\nBeginne jetzt das Gespräch.` },
    ...turns.slice(excess + (excess % 2)),
  ];
}

// Liest auch halbfertige Antworten während des Streamens.
function parseReply(text) {
  const fields = {};
  let label = null;
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*(JP|KANA|DE|FEHLER|TIPP)\s*[::]\s*(.*)$/);
    if (match) {
      label = match[1];
      fields[label] = match[2].trim();
    } else if (label && line.trim()) {
      fields[label] += ` ${line.trim()}`;
    }
  }
  const [tipJp = '', tipKana = '', tipDe = ''] = (fields.TIPP || '').split(/[||]/).map(s => s.trim());
  const fix = (fields.FEHLER || '').replace(/\s*[||]\s*/g, ' ');
  return {
    jp: fields.JP || '',
    kana: fields.KANA || '',
    de: fields.DE || '',
    fix: /^[-–—ー−]?$/.test(fix) ? '' : fix,
    tip: { jp: tipJp, kana: tipKana, de: tipDe },
    isJpDone: 'KANA' in fields,
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TALK_TOPICS, LEARNED_MIN, HISTORY_TURNS, learnedWords, talkInstructions, talkMessages, parseReply };
}
