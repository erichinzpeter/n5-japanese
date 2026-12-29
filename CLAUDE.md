# N5 Japanese App

Vanilla JS PWA — JLPT N5 Karteikarten mit Spaced Repetition. Kein Build-Step, kein Framework.
Hosting: GitHub Pages (push → deploy automatisch)

## Commands

open index.html          # lokal im Browser öffnen (kein Server nötig)
node --test              # Unit- und Datentests
node tools/smoke.mjs # Browser-Durchlauf aller Decks + Offline-Start (braucht playwright-core)
git push origin main     # deployed automatisch via GitHub Pages, sofern die CI besteht

## Dateirollen

- `app.js`       — gesamte App-Logik (~1700 Zeilen, keine Abhängigkeiten)
- `style.css`    — alle Styles; CSS-Variablen stehen ganz oben (~2600 Zeilen)
- `index.html`   — 9 Screens (home, session, done, list, stories, story, concepts, concept-detail, verbforms); kein Templating
- `sw.js`        — Service Worker für PWA-Offline; Cache-Name bei Änderungen bumpen
- `manifest.json`— PWA-Metadaten (Name, Icons, Theme-Color)
- `pos.js`       — posCategory: pos-String → Deck-Kategorie (pure module, `node --test`)
- `conjugate.js` — Konjugationsformen für Verben/Adjektive (pure module, `node --test`)
- `srs.js`       — Spaced-Repetition-Logik (pure module, `node --test`)
- `cloze.js`     — Lückensatz für die Wiedervorlage nach einem Fehler (pure module, `node --test`)
- `drill.js`     — Durchkonjugieren: Felder pro Verb/Adjektiv + Antwortprüfung (pure module, `node --test`)
- `practice.js`  — Durchkonjugieren mit Situation: Formen auswählen, Lückensatz und Auflösung (pure module, `node --test`)
- `data/verbforms.js` — `const VERB_FORMS` (13 Einträge: was jede Verbform ausdrückt)
- `data/situations.js` — `const SITUATIONS` (119 Einträge)
- `compare.js`   — Tipp-Decks Vergleiche + Adjektive im Satz + Verben im Satz: Lücken und Stufen (pure module, `node --test`)
- `dictionary-search.js` — Suche und Reihenfolge im Nachschlage-Wörterbuch (pure module, `node --test`)
- `data/dictionary.js` — `const DICTIONARY` (rund 21.700 Einträge aus JMdict, generiert von `tools/build-dictionary.py`; nur Liste/Suche, nie in Übungen; Quellenangabe CC BY-SA 4.0 muss sichtbar bleiben)
- `data/comparisons.js` — `const COMPARISONS` (40 Einträge)
- `data/adjsentences.js` — `const ADJ_SENTENCES` (40 Einträge)
- `data/verbsentences.js` — `const VERB_SENTENCES` (72 Einträge)
- `figures.js`   — die sechs Figuren der Geschichten und ihre Gäste (`guest: true`) als gezeichnete SVG-Strichmännchen: Figur, Pose, Gesicht, Ansicht, Gegenstand (pure module, `node --test`; in der App am Rundenende und in der Einführung)
- `scenes.js`    — Schauplätze der Geschichten als gezeichnete Manga-Bilder, mit dem Stift aus `figures.js` (pure module, `node --test`)
- `story.js`     — Auszeichnung der Geschichtentexte: Lesungen, antippbare Wörter, tägliches Freischalten der Kapitel, Fallakte, eigener Verdacht, Steckbriefe, Auswertung (pure module, `node --test`)
- `slow-speech.js` — dehnt die Clips der Geschichten bei gleicher Tonhöhe, für den Knopf „Langsam“ (pure module, `node --test`)
- `data/stories.js` — `const STORIES` (1 Geschichte; Format steht im Dateikopf)
- `data/characters.js` — `const CHARACTERS`: Steckbriefe der Figuren aus Bijis Sicht („Bijis Notizbuch“), wachsen mit jedem gelesenen Fall; was wirklich gilt, steht in `tools/neuer-fall.md`
- `data/story-audio.js` — `const STORY_AUDIO`: Clips aus `audio/geschichten/` je Zeile und Namensnennung der Stimmen (erzeugt von `tools/story-audio.py`)
- `tools/story-audio.py` — vertont eine Geschichte mit Aivis (über `uv run`) und prüft die Lesungen; Besetzung in `tools/story-voices.json`
- `tools/neuer-fall.md` — Anleitung und Chronik für neue Geschichten (jeden Sonntag schreibt eine geplante Aufgabe einen Fall)
- `tools/story-shots.mjs` — Kontrollbilder und Lesetext einer Geschichte; `tools/browser.mjs` ist der gemeinsame Unterbau mit `smoke.mjs`
- `tools/subset-font.py` — Schrift um fehlende Zeichen ergänzen; nach neuen Texten mit `--check` prüfen
- `furigana.js`  — Lesung eines Kanji im Beispielsatz per Ausrichtung von Satz und Kana-Zeile (pure module, `node --test`)
- `data/kanji.js`    — const KANJI (170 Einträge)
- `data/vocab.js`    — const VOCAB (1029 Einträge: 433 easy / 596 adv)
- `data/grammar.js`  — const GRAMMAR (63 Einträge)
- `data/basics.js`   — const BASICS (13 Einträge)
- `data/concepts.js` — const CONCEPTS (61 Einträge)

## Architektur & Datenstrukturen

→ [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Konventionen

- CI (`.github/workflows/ci.yml`): Tests, Browser-Durchlauf und bei PRs die Prüfung des Cache-Namens; `pages.yml` deployed nur danach.
- Kein npm, kein Build. Änderungen direkt in den Dateien, im Browser testen.
- `sw.js`: Cache-Name (`n5-vX`) bei jeder inhaltlichen Dateiänderung inkrementieren.
- `index.html`: `<div class="app-version">` bei jedem Feature-Release auf die neue Versionsnummer setzen (SemVer).
- `CHANGELOG.md` bei Features und Fixes aktuell halten.
- `data/*.js` Lesbarkeit > Kompaktheit — lesbare Feldnamen, ein Objekt pro Zeile.
