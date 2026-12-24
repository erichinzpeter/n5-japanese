"""Baut data/dictionary.js aus JMdict: häufige Wörter mit deutscher Übersetzung.

Quelle: https://github.com/scriptin/jmdict-simplified/releases (jmdict-ger, jmdict-eng-common)
Aufruf: python3 tools/build-dictionary.py <jmdict-ger.json> <jmdict-eng-common.json>
"""
import json
import re
import sys
from pathlib import Path

MAX_SENSES = 3
MAX_GLOSSES = 3
HIDDEN_MISC = {"vulg", "X", "derog"}
# Derbe Nebenbedeutungen (猫, 息子) braucht hier niemand; als Hauptbedeutung bleiben sie stehen.
CRUDE = re.compile("Geschlechtsverkehr|Geschlechtsorgan|Penis|Vagina|Koitus|Bordell")
PERSON = re.compile(r"\d{3,4}\??\s*[-–]\s*\d{3,4}\)")  # „Umberto Eco (…; 1932-2016)“ bei エコ
# Nur Klassen, die conjugate.js richtig beugt. Ausnahmen (問う, くださる, 持っていく) bleiben ohne Formentabelle.
POS = {
    "v1": "Verb (Ichidan)", "vs-i": "Verb (する-Verb)", "vk": "Verb (unregelmäßig)",
    "adj-i": "i-Adjektiv", "adj-na": "na-Adjektiv",
    **{f"v5{c}": f"Verb (Godan, {kana})" for c, kana in
       {"u": "う", "k": "く", "g": "ぐ", "s": "す", "t": "つ", "n": "ぬ", "b": "ぶ", "m": "む", "r": "る"}.items()},
}


def pick_forms(entry):
    kana = next((k for k in entry["kana"] if k["common"]), entry["kana"][0])
    kanji = next((k["text"] for k in entry["kanji"] if k["common"]), None)
    if not kanji or "uk" in entry["sense"][0]["misc"]:
        return kana["text"], kana["text"]
    for k in sorted(entry["kana"], key=lambda k: not k["common"]):
        if "*" in k["appliesToKanji"] or kanji in k["appliesToKanji"]:
            return kanji, k["text"]
    return kanji, kana["text"]


def to_meaning(senses):
    parts, seen = [], set()
    for sense in senses:
        glosses = [g["text"] for g in sense["gloss"] if g["text"] not in seen and not PERSON.search(g["text"])][:MAX_GLOSSES]
        seen.update(glosses)
        if glosses and not (parts and CRUDE.search(" ".join(glosses))):
            parts.append(", ".join(glosses))
    return "; ".join(parts[:MAX_SENSES])


def main(german_path, common_path):
    german = {w["id"]: w for w in json.loads(Path(german_path).read_text("utf-8"))["words"]}
    rows, seen = [], set()
    for entry in json.loads(Path(common_path).read_text("utf-8"))["words"]:
        if entry["id"] not in german or all(HIDDEN_MISC & set(s["misc"]) for s in entry["sense"]):
            continue
        word, reading = pick_forms(entry)
        meaning = to_meaning(german[entry["id"]]["sense"])
        if not meaning or (word, reading) in seen:
            continue
        seen.add((word, reading))
        tags = entry["sense"][0]["partOfSpeech"]
        pos = next((POS[t] for t in tags if t in POS), None)
        rows.append([word, reading, meaning] + ([pos] if pos else []))
    lines = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    out = Path(__file__).resolve().parent.parent / "data" / "dictionary.js"
    out.write_text(
        "// Generiert von tools/build-dictionary.py, nicht von Hand ändern. Nur Nachschlagen, nie in Übungen.\n"
        "// Quelle: JMdict, © Electronic Dictionary Research and Development Group (edrdg.org), CC BY-SA 4.0.\n"
        "// [Wort, Lesung, Bedeutung, Wortart nur bei beugbaren Wörtern]\n"
        f"const DICTIONARY = [\n{lines}\n];\n", "utf-8")
    print(len(rows), "Wörter,", out.stat().st_size, "Bytes")


main(*sys.argv[1:])
