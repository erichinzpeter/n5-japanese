# Einen neuen Fall schreiben

Anleitung für den wöchentlichen Fall in der App (Tab „Geschichten“). Sie gilt für eine Sitzung ohne Vorwissen.
Vorbild in Ton, Aufbau und Markup ist `data/stories.js` (Fall 1). Zuerst lesen: diese Datei samt Chronik unten,
`data/stories.js`, `scenes.js` und die Listen `FIGURES`, `POSES`, `FACES`, `HELD` in `figures.js`.

## Wofür die Geschichten da sind

Eric lernt damit Japanisch (JLPT N5) und möchte sich überraschen lassen. Gewünscht ist: abgefahren, ein Krimi,
wie ein Manga mit mehr Text, und etwas, das wirklich japanisch ist (Kultur, Umgang miteinander).

## Der Fall

- **Biji und Mariko sind ein Detektiv-Duo.** So hat Eric die Serie festgelegt:
  - *Biji* erzählt, ist immer in Eile und hält sich für den größten Detektiv. Er ist überzeugt, dass er die ganze Arbeit macht und jeden Fall
    löst. Er ist tollpatschig und merkt auch das nicht.
  - *Mariko* ist klug und ruhig, sieht alles und löst in Wirklichkeit jeden Fall. Sie lässt Biji in seinem Glauben, höchstens mit einer trockenen Bemerkung.
  - *Geenen* ist Polizeichef. Von ihm kommt der Auftrag, am Ende bekommt er Bericht, und Biji streicht das Lob ein.
  - **Der Witz:** Biji merkt es nie, die Leser immer. Seine Erzählung und das, was man sieht und hört, passen deshalb nicht zusammen: Er lobt sich,
    zieht falsche Schlüsse und hält Marikos Hinweis kurz darauf für seine eigene Idee. Das nie erklären und nie auflösen. Was für das Rätsel zählt
    (Hinweise, Aussagen, Orte, Zeiten), erzählt er trotzdem richtig, nur seine Deutung ist falsch.
  - In Fall 1 war Geenen noch Gast im Ryokan. Fall 2 stellt ihn als Chef vor und erklärt das mit einem Satz.
- **Am Ort des Falls** leben andere Leute: Gäste mit gewöhnlichen japanischen Namen (山田さん, 佐藤さん …), höchstens drei pro Fall. Nakayama, Mähner und
  Braun kommen gelegentlich wieder.
- **Der Kern ist japanisch.** Die Lösung hängt an einer Sitte, einem Brauch, einem Fabelwesen oder einer Höflichkeitsform
  und an einem Stück Grammatik oder Wortbedeutung. Beides muss man aus dem Text erschließen können.
- **Rätsel mit fairen Hinweisen.** Mindestens drei Hinweise, jeder steht vor der Auflösung im Text oder Bild. Eine falsche
  Fährte. Keine Hinweise, die im Nichts enden. Zum Schluss ein Witz, der etwas vom Anfang aufgreift.
- **Harmlos.** Keine Gewalt, keine Toten, keine echten Personen, Firmen oder geschützten Figuren. Volksglaube ja.
- **Die Fälle bauen aufeinander auf.** Mindestens ein Rückgriff auf einen früheren Fall und mindestens acht erklärte Wörter
  aus früheren Fällen. Kein Thema, Täter oder Trick aus der Chronik noch einmal.
- **Vom Lehrbuch** (Japanisch im Sauseschritt) stammt nur der Zeichenstil. Keine Texte, Dialoge oder Bilder daraus übernehmen.

## Aufbau

- `id: 'fall-N'`, `number: 'Fall N'`, `start: 'JJJJ-MM-TT'` = der Sonntag, an dem er erscheint. Neue Fälle ans Ende von `STORIES`.
- **Sechs Kapitel** (sechs `heading`): Kapitel 1 am Sonntag ist ein kurzer Auftakt (2 Bilder, 6 bis 10 Zeilen), die Kapitel 2 bis 6
  erscheinen Montag bis Freitag (je 2 bis 4 Bilder, 10 bis 18 Zeilen). Kapitel 1 bis 5 enden mit einem Cliffhanger.
- **Fragen:** in Kapitel 3 oder 4 ein `quiz` „Dein Verdacht“, am Ende des letzten Kapitels drei. Genau eine Antwort stimmt, der Text belegt sie.
  Die falschen sind plausibel. Die richtige steht nicht immer an derselben Stelle.
- **Hintergrund** (`notes`): drei bis fünf kurze, sachlich geprüfte Erklärungen auf Deutsch.
- `teaser`, Titel und die Überschriften verraten die Lösung nicht.

## Sprache

- です/ます, auch in der Erzählung. Kurze Sätze, meist ein Gedanke. Natürliches Japanisch geht vor Schulbuchsätzen.
- **Niveau:** Grammatik aus `data/concepts.js`, Wortschatz überwiegend aus `data/vocab.js`. Fall 1 ist die untere Grenze. Jeder Fall
  darf ein wenig mehr verlangen, durch längere Sätze und mehr Wörter, nicht durch Grammatik weit über N5.
- Jedes Wort außerhalb von N5 bekommt beim ersten Auftreten eine Erklärung `{Wort|Bedeutung}`, gebeugte Formen mit Grundform in Klammern.
  In Antworten der Fragen keine geschweiften Klammern.
- Jedes Kanji hat eine Lesung in Hiragana. Auf Zähler und Sonderlesungen achten (一人, 二十日, 今朝, 何本).
- Mindestens 15 Zeilen verlinken ein Grammatikthema (`concept`), jedes Thema nur einmal, möglichst andere als in den letzten Fällen.
- Prahlerei bleibt höflich und einfach (ぼくは日本で一番いい探偵です。), damit sie zum Niveau passt.
- Deutsch natürlich, aber nah am Satz. Die Zeitform innerhalb einer Szene nicht wechseln.

## Bilder

- Neue Schauplätze in `SCENES` (`scenes.js`), 12 bis 18 Bilder pro Fall, Wiederverwendung erlaubt. Manga: Nahaufnahme, Weite,
  Dunkelheit mit Lichtkegel, Tempolinien, Geräusch (`sound`) wechseln.
- Gleicher Filzstift, gleiche Rasterflächen. Alles Gezeichnete muss ohne Text erkennbar sein. Drinnen `indoors: true` (keine Straßenschuhe).
- Neue Sprecher in `STORY_GUESTS`, neues Titelbild in `STORY_COVERS`. `figures.js` nur ergänzen; die sechs Figuren bleiben, wie sie sind.

## Stimmen

- Die Besetzung steht in `tools/story-voices.json`. Biji, Mariko und Geenen behalten ihre Stimme immer. Ein neuer Gast bekommt einen Eintrag unter `stimmen`
  mit einer Stimme aus `frei`, die zu Alter und Art passt und im selben Fall nicht doppelt vorkommt. Wer wiederkommt, klingt wie beim ersten Mal.
- `tone` an einer Zeile wechselt die Tonlage, soweit die Figur sie hat, etwa Mariko `genervt`, wenn Biji sich lobt, oder Geenen `feurig`. Sparsam, etwa jede achte Zeile.
- Andere Stimmen als die aus der Datei nur, wenn ihre Regeln (`policy.md` im VOICEVOX-Paket) die Nutzung mit Namensnennung erlauben.
- Du kannst die Clips nicht hören. Verlass dich auf die Lesungsprüfung des Werkzeugs und schreib in den Bericht nie, dass die Stimmen gut klingen.

## Ablauf

1. Plan im Notizordner: Lösung, Hinweise und wo sie stehen, Kapitel mit Cliffhanger, Bilder.
2. Text und Bilder. Danach `node tools/story-shots.mjs fall-N <Notizordner>`: Szenenbogen und jedes Kapitel ansehen und nachbessern, bis nichts
   abgeschnitten, verdeckt oder unklar ist.
3. **Zwei Prüfungen durch frische Agenten**, die nur ihr Material bekommen und nicht deine Einschätzung:
   - *Lektorat:* `text.txt`. Muttersprachliches Lektorat und N5-Lehrkraft: jede Zeile auf Natürlichkeit, Lesungen, Übersetzung, Erklärungen, Kultur,
     Niveau, Logik und eindeutige Antworten. Ergebnis je Fund: Fehler, Verbesserung oder optional, mit Vorschlag.
   - *Leser und Bildprüfung:* `szenen.png`, `kapitel-*.png` und `text.txt`. Passt jedes Bild zum Text, ist es erkennbar, trägt der Cliffhanger, geht der Fall auf,
     ist er spannend und witzig? Vergleich mit Fall 1.
   - *Rollen:* beide sollen auch sagen, ob Biji sich als Held fühlt, Mariko erkennbar die Lösung findet und beides ohne Erklärung komisch ist.
   Alle Fehler beheben und die sinnvollen Verbesserungen übernehmen. Nach Fehlern im Lektorat das korrigierte `text.txt` noch einmal lesen lassen, bis keiner mehr gemeldet wird.
4. **Vertonung**, wenn der Text feststeht: `node tools/story-audio.mjs fall-N <Ordner außerhalb des Repos>`. Lädt beim ersten Mal VOICEVOX (2 GB) und braucht gut
   zwei Minuten, also im Hintergrund starten; ein Abbruch schadet nicht, fertige Clips bleiben. Abweichende Lesungen mit `say` an der Zeile beheben, allgemeine
   unter `lesungen`. Danach geänderte Zeilen neu vertonen (gleicher Befehl). Ohne vollständige Vertonung nicht veröffentlichen, sondern den Grund melden.
5. Schrift: `pip install fonttools brotli`, `python3 tools/subset-font.py --check`. Fehlt etwas, die Quelle laden (Adresse im Kopf des Skripts) und ohne `--check` ausführen.
6. `sw.js` Cache-Name, `app-version` in `index.html` (Minor), `CHANGELOG.md`, Anzahl der Geschichten in `CLAUDE.md`, Chronik unten.
7. `node --test` und `node tools/smoke.mjs` müssen ohne Fehler durchlaufen.

Titel und Beschreibung von Commit, Pull Request und Changelog verraten nichts: nur „Fall N: <deutscher Titel>“ und der Teaser. Eric liest mit.

## Chronik (enthält die Lösungen)

| Fall | Titel | Ort und Figuren | Japanischer Kern | Lösung und Sprachtrick | Zum Wiederaufgreifen |
|---|---|---|---|---|---|
| 1 | Die verschwundene Winkekatze | Eingeschneites Ryokan im Dezember; Biji, Mariko, Geenen, Wirt Nakayama, Katze | Tsukumogami, Badesitten, Schuhe und Toilettenpantoffeln, Pfoten der maneki-neko | Die Katze ist um Mitternacht hundert geworden und badet. Nakayama sagt いない statt ない. Spuren: keine Fußabdrücke, zwei Milchflaschen, Pantoffel im Flur | Die Katze lebt und hebt jetzt die linke Pfote (Gäste); Biji fuhr in Toilettenpantoffeln ab; nur Biji, Mariko und Nakayama kennen das Geheimnis; Bijis Besprechung |
