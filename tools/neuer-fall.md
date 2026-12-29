# Einen neuen Fall schreiben

Anleitung für den wöchentlichen Fall in der App (Tab „Geschichten“). Sie gilt für eine Sitzung ohne Vorwissen.
Vorbild in Ton, Aufbau und Markup ist `data/stories.js` (Fall 1). Zuerst lesen: diese Datei samt Chronik unten,
`data/stories.js`, `scenes.js` und die Listen `FIGURES`, `POSES`, `FACES`, `HELD` in `figures.js`.

## Wofür die Geschichten da sind

Eric lernt damit Japanisch (JLPT N5) und möchte sich überraschen lassen. Gewünscht ist: abgefahren, ein Krimi,
wie ein Manga mit mehr Text, und etwas, das wirklich japanisch ist (Kultur, Umgang miteinander).

## Der Fall

- **Biji und Mariko sind ein Detektiv-Duo.** So hat Eric die Serie festgelegt. Wer wer ist, steht unten unter „Figuren“.
- **Der Witz:** Biji merkt nie, dass Mariko die Fälle löst, die Leser immer. Seine Erzählung und das, was man sieht und hört, passen deshalb nicht zusammen: Er lobt
  sich, zieht falsche Schlüsse und hält Marikos Hinweis kurz darauf für seine eigene Idee. Das nie erklären und nie auflösen. Was für das Rätsel zählt (Hinweise,
  Aussagen, Orte, Zeiten), erzählt er trotzdem richtig, nur seine Deutung ist falsch.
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

## Figuren

Verbindlich für jeden Fall, damit niemand plötzlich anders ist. Was eine Figur in einem Fall erlebt oder verrät, kommt danach hier dazu. Alte Einträge bleiben gültig.

| Figur | Wer sie wirklich ist | So redet und handelt sie | Bisher erlebt |
|---|---|---|---|
| **Biji** (Erzähler) | Detektiv, eitel, immer in Eile, tollpatschig. Hält sich für den besten Japans und merkt keinen eigenen Fehler | Laut, mit Ausrufezeichen. わかりました！ kommt kurz nach Marikos Hinweis. Jedes Missgeschick war わざと oder ein Test. Beschuldigt gern den Falschen, notfalls alle | Fall 1: schlief bei der Nachtwache, kippte vor der sprechenden Katze um, fuhr in Toilettenpantoffeln heim und sucht seither einen Schuhdieb |
| **Mariko** | Klug, ruhig, liest viel, hat alles schon dabei. Löst jeden Fall | Kurze Sätze und Fragen, aus denen man die Lösung ableiten kann. Trocken, nie gemein, stellt Biji nicht bloß | Fall 1: überführte Nakayama mit ない und いない, hält das Geheimnis der Katze |
| **Geenen** | Polizeichef (署長), herzlich, gutgläubig, schwärmt für japanische Kultur | Ruft an und gibt den Auftrag, bekommt am Ende Bericht. 「さすがビジーさん！」 Liebt Bad und kalte Milch | Fall 1: feierte mit dreißig Kollegen im Gasthaus Nakayama. Weiß nichts von der Katze |
| **Nakayama** | Wirt eines alten Ryokan in den Bergen, höflich, nervös, streng bei Pantoffeln | Sehr höflich, verschweigt etwas, wenn man nicht genau fragt | Fall 1: wusste, dass die Katze lebt |
| **Yamada** | Antiquitätenhändler mit Baskenmütze, gemütlich, singt gern | Freundlich, sagt die Wahrheit, sieht aber immer verdächtig aus | Fall 1: von Biji zu Unrecht beschuldigt. Hätte die Katze gern gekauft |
| **Die Katze** | Winkekatze, hundert Jahre alt, seit Mitternacht am Leben | Würdevoll, knapp, achtet auf Sitten und bezahlt alles | Fall 1: badete, trank Milch, hebt jetzt die linke Pfote |

In der App stehen die Steckbriefe als „Bijis Notizbuch“ (`data/characters.js`), geschrieben aus Bijis Sicht und deshalb oft falsch gedeutet. **Nach jedem Fall** bekommt jede
wichtige Figur dort einen oder zwei neue Einträge mit `after: 'fall-N'`, neue Gäste einen eigenen Steckbrief. Die Einträge erscheinen erst, wenn der Fall gelesen ist.

## Aufbau

- `id: 'fall-N'`, `number: 'Fall N'`, `start: 'JJJJ-MM-TT'` = der Sonntag, an dem er erscheint. Neue Fälle ans Ende von `STORIES`.
- **Sechs Kapitel** (sechs `heading`): Kapitel 1 am Sonntag ist ein kurzer Auftakt (2 Bilder, 6 bis 10 Zeilen), die Kapitel 2 bis 6
  erscheinen Montag bis Freitag (je 2 bis 4 Bilder, 10 bis 18 Zeilen). Kapitel 1 bis 5 enden mit einem Cliffhanger.
- **Die Leser ermitteln mit.** Zwei bis drei Fragen pro Kapitel, 13 bis 16 im ganzen Fall. Jede steht *vor* der Stelle, an der Mariko oder der Text die Antwort gibt.
  Mischen: Aussage prüfen („Verhör“), schließen („Kombiniere“), eine Spur im Bild antippen („Spurensuche“, `scene` und `spot`, mindestens drei pro Fall; die
  Stellen sind unsichtbar, die Spur muss man also im Bild wirklich erkennen), vorhersagen.
  Verweist eine Frage auf ein Bild (「絵を見てください」, „Sieh dir das Bild an“), muss es bei der Frage selbst zu sehen sein: mit `picture: '<scene>'`
  erscheint ein früheres Bild über den Antworten noch einmal. Nie auf ein Bild weiter oben verweisen. Das Gefragte muss darauf klar erkennbar sein.
  Reine Verständnisfragen höchstens eine pro Kapitel. Jede Erklärung nennt den Beleg und das Japanische daran.
- **Fallakte:** Wer eine Frage beantwortet, bekommt mit `clue` einen Hinweis in die Akte, ohne Deutung, die die Lösung verrät.
- **Eigener Verdacht:** in Kapitel 4 eine Frage mit `isGuess` und `id`. Sie zeigt die ganze Akte und wird nicht gewertet. `{ verdict: id }` steht direkt nach der Auflösung,
  jede Antwort hat dafür ihr eigenes `verdict`. Der Verdacht ist die letzte Frage des Kapitels, alle Hinweise stehen davor. Keine Erklärung und kein
  Eintrag der Akte zieht vorher den Schluss.
- Erklärungen erklären die Sprache und den Beleg, nie den Witz.
- Genau eine Antwort stimmt, Text oder Bild belegt sie. Die falschen sind plausibel, die richtige steht nicht immer an derselben Stelle.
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
- Gleicher Filzstift, gleiche Rasterflächen. Alles Gezeichnete muss ohne Text erkennbar sein. Drinnen `indoors: true` (Pantoffeln), auf
  Tatami `indoors: 'tatami'` (Socken). `turn` dreht eine Figur, etwa wenn sie liegt.
- Neue Sprecher in `STORY_GUESTS`, neues Titelbild in `STORY_COVERS`. Menschen bekommen dazu eine eigene Zeichnung in `FIGURES`
  mit `guest: true` (Vorbild `yamada`). `figures.js` sonst nicht ändern; die Figuren bleiben, wie sie sind.

## Stimmen

- Die Besetzung steht in `tools/story-voices.json`, Eric hat sie nach Gehör ausgesucht. Wer dort eine Stimme hat, behält sie. Ein neuer Gast bekommt einen Eintrag
  unter `stimmen` mit einer Stimme aus `frei`, die zu Alter und Art passt und im selben Fall nicht doppelt vorkommt. Gibt es keine, den Gast anders anlegen.
- Nur Stimmen aus dieser Datei: Eric fand viele andere schrecklich, und du kannst sie nicht hören. Schreib deshalb auch nie, dass die Stimmen gut klingen.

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
4. **Vertonung**, wenn der Text feststeht: `uv run tools/story-audio.py fall-N <Ordner außerhalb des Repos>`. Lädt beim ersten Mal rund 5 GB und braucht für einen
   Fall etwa 25 Minuten, also im Hintergrund starten. Es spricht jede Zeile normal und langsam ein (für den Knopf „Langsam“) und trägt ein, wann welches
   Wort beginnt (für die Markierung beim Vorlesen); von Hand ist dafür nichts zu tun. Ein Abbruch schadet nicht, fertige Clips bleiben. Abweichende Lesungen mit `say` an der Zeile beheben,
   allgemeine unter `lesungen`. Danach geänderte Zeilen neu vertonen (gleicher Befehl). Ohne vollständige Vertonung nicht veröffentlichen, sondern den Grund melden.
5. Schrift: `pip install fonttools brotli`, `python3 tools/subset-font.py --check`. Fehlt etwas, die Quelle laden (Adresse im Kopf des Skripts) und ohne `--check` ausführen.
6. `sw.js` Cache-Name, `app-version` in `index.html` (Minor), `CHANGELOG.md`, Anzahl der Geschichten in `CLAUDE.md`, Steckbriefe in `data/characters.js`,
   Tabelle „Figuren“ und Chronik in dieser Datei.
7. `node --test` und `node tools/smoke.mjs` müssen ohne Fehler durchlaufen.

Titel und Beschreibung von Commit, Pull Request und Changelog verraten nichts: nur „Fall N: <deutscher Titel>“ und der Teaser. Eric liest mit.

## Chronik (enthält die Lösungen)

| Fall | Titel | Ort und Figuren | Japanischer Kern | Lösung und Sprachtrick | Zum Wiederaufgreifen |
|---|---|---|---|---|---|
| 1 | Die verschwundene Winkekatze | Eingeschneites Ryokan im Dezember; Biji, Mariko, Wirt Nakayama, Gast Yamada, Katze; Geenen am Telefon | Tsukumogami, Badesitten, Schuhe und Toilettenpantoffeln, Pfoten der maneki-neko | Die Katze ist um Mitternacht hundert geworden und badet. Nakayama sagt いない statt ない. Spuren: keine Fußabdrücke, zwei Milchflaschen, Pantoffel im Flur, zu schwer für einen allein | Die Katze lebt und hebt jetzt die linke Pfote (Gäste); Biji fuhr in Toilettenpantoffeln ab und sucht den „Dieb“ seiner Schuhe; nur Biji, Mariko und Nakayama kennen das Geheimnis; Geenen feiert dort mit dreißig Leuten 忘年会 |
