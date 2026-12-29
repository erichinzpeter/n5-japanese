# /// script
# requires-python = "==3.11.*"
# dependencies = ["style-bert-vits2==2.5.0", "aivmlib==1.2.2", "torch==2.6.0", "transformers<5", "numpy==1.26.4", "onnx<1.18", "setuptools<81"]
# ///
"""Vertont eine Geschichte mit Stimmmodellen von Aivis (kostenlose japanische Sprach-KI) und schreibt
  audio/geschichten/<hash>.mp3   je Zeile ein Clip in normalem Tempo und einer in langsamem (vorhandene bleiben)
  data/story-audio.js            Clips je Zeile, wann darin welches Wort beginnt, dazu die Namensnennung
Besetzung und Lesungen: tools/story-voices.json; „klang“ ist ein ffmpeg-Filter, etwa für eine dumpfe Aufnahme.

Prüft vorher, ob jede Zeile so gelesen wird wie in data/stories.js. Bei Abweichungen entsteht nichts:
`say` an der Zeile oder „lesungen“ in story-voices.json ergänzen.

Braucht uv, node, ffmpeg, curl und 12 GB Platz; Bibliotheken und Modelle lädt es beim ersten Mal selbst.
Dauert etwa 12 Sekunden je Zeile. Nach einem Abbruch weitermachen: gleicher Befehl.

Usage: uv run tools/story-audio.py <fall-N> <Ordner für die Modelle> [--check]
       --check prüft nur die Lesungen
"""
import difflib
import hashlib
import io
import json
import re
import subprocess
import sys
import warnings
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLIPS = ROOT / "audio" / "geschichten"
MAP = ROOT / "data" / "story-audio.js"
BERT = "ku-nlp/deberta-v2-large-japanese-char-wwm"   # Sprachverständnis, das die Stimmmodelle für die Betonung brauchen
RATE = 44100
SLOWNESS = {"normal": 1.2, "slow": 1.2 / 0.85}   # 1 = Tempo des Modells, größer = langsamer; 85 % hat Eric nach Gehör gewählt
HOP = 512   # so viele Samples dauert eine Einheit der Lautdauern im Modell
LEAD = 0.1   # Sekunden Stille am Anfang jedes Clips

if len(sys.argv) < 3:
    sys.exit(__doc__)
story_id, models = sys.argv[1], Path(sys.argv[2]).resolve()
config = json.loads((ROOT / "tools" / "story-voices.json").read_text("utf-8"))


def node(code):
    return json.loads(subprocess.run(["node", "-p", f"JSON.stringify((() => {{ {code} }})())"], cwd=ROOT, check=True, capture_output=True, text=True).stdout)


lines = node(f"""
  const {{ STORIES }} = require('./data/stories.js'), {{ storyText, storyKana }} = require('./story.js');
  const story = STORIES.find(s => s.id === {json.dumps(story_id)});
  return story ? story.parts.flatMap(p => p.lines || []).map(l => ({{ who: l.who || 'biji', text: l.say || storyText(l.jp), shown: storyText(l.jp), kana: storyKana(l.jp), loud: !!l.loud }})) : [];
""")
if not lines:
    sys.exit(f"Geschichte {story_id} nicht gefunden")
for line in lines:
    line["voice"] = config["stimmen"].get(line["who"]) or sys.exit(f"Keine Stimme für „{line['who']}“ in tools/story-voices.json")
    line["spoken"] = line["text"]
    for word, reading in config["lesungen"].items():
        line["spoken"] = line["spoken"].replace(word, reading)

def download(url, path):
    if path.exists():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    subprocess.run(["curl", "-sSL", "--fail", "--retry", "3", "-o", str(part), url], check=True)
    part.rename(path)


def download_bert(*names):
    for name in names:
        download(f"https://huggingface.co/{BERT}/resolve/main/{name}", models / "bert" / name)


# ===== Lesungen prüfen =====
warnings.filterwarnings("ignore")
from style_bert_vits2.constants import Languages  # noqa: E402  (erst nach der Prüfung der Aufrufe laden, dauert)
from style_bert_vits2.logging import logger  # noqa: E402
from style_bert_vits2.nlp import bert_models, clean_text  # noqa: E402
from style_bert_vits2.nlp.japanese import pyopenjtalk_worker as openjtalk  # noqa: E402
from style_bert_vits2.nlp.japanese.g2p_utils import g2kata_tone  # noqa: E402
from style_bert_vits2.nlp.japanese.normalizer import normalize_text  # noqa: E402

logger.remove()
download_bert("config.json", "tokenizer_config.json", "special_tokens_map.json", "vocab.txt")
bert_models.load_tokenizer(Languages.JP, str(models / "bert"))
VOWELS = {"あ": "あかさたなはまやらわがざだばぱゃぁ", "い": "いきしちにひみりぎじびぴぃ", "う": "うくすつぬふむゆるぐずぶぷゅぅ", "え": "えけせてねへめれげぜでべぺぇ", "お": "おこそとのほもよろごぞどぼぽょぉ"}


def sound(kana):
    """Klang statt Schreibung: Hiragana, lange Vokale ausgeschrieben, は/へ wie gesprochen"""
    plain = "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in kana)
    plain = re.sub("[^ぁ-んー]", "", plain).translate(str.maketrans("をづぢはへ", "おずじわえ"))
    out = ""
    for c in plain:
        before = next((v for v, all_kana in VOWELS.items() if out and out[-1] in all_kana), "")
        out += before if before and (c == "ー" or c + before in ("うお", "いえ")) else c
    return out


wrong = 0
for line in lines:
    read = sound("".join(kana for kana, _ in g2kata_tone(normalize_text(line["spoken"]))))
    if read != sound(line["kana"]):
        wrong += 1
        print(f"Lesung weicht ab: {line['text']}\n  Text:  {sound(line['kana'])}\n  Clip:  {read}", file=sys.stderr)
print(f"{len(lines)} Zeilen, {wrong} abweichende Lesungen", flush=True)
if wrong or "--check" in sys.argv:
    sys.exit(1 if wrong else 0)

# ===== Wörter =====
def split_words(text):
    """Zerlegt den gedruckten Text in Wörter samt Partikeln, Endungen und Satzzeichen; zusammen ergeben sie wieder den Text"""
    starts, at, before, is_prefix = [0], 0, "", False
    for token in openjtalk.run_frontend(text):
        word, kind, detail = token["string"], token["pos"], token["pos_group1"]
        if not word.strip():
            continue
        at = text.index(word, at)
        if kind == "記号":
            is_attached = detail != "括弧開"
        elif text[:at].rstrip()[-1:] in ("。", "！", "？"):
            is_attached = False   # ですから am Satzanfang gilt sonst als Endung
        else:
            is_attached = (kind in ("助詞", "助動詞") or detail == "接尾" or before == "数" or word == "の"
                           or detail == "非自立" and kind != "名詞")
        if not is_attached and not is_prefix and text[:at].strip("…「 "):
            starts.append(at)
        is_prefix = kind == "接頭詞" or detail == "括弧開"
        before = detail
        at += len(word)
    return [text[a:b] for a, b in zip(starts, [*starts[1:], len(text)])]


def word_starts(line, durations, cut):
    """Sekunde im Clip, in der jedes Wort beginnt. durations: Dauer je Laut, cut: vorn weggeschnittene Samples"""
    normal, phones, _, phones_per_char = clean_text(line["spoken"], Languages.JP)[:4]
    if len(phones_per_char) != len(normal) + 2 or len(durations) != 2 * len(phones) + 1:
        raise RuntimeError(f"Laute passen nicht zum Text: {line['text']}")
    ends = np.cumsum(durations) * HOP / RATE
    # Gedruckter und gesprochener Text weichen ab (say, lesungen, Satzzeichen): Zeichen einander zuordnen
    place = {}
    for _, a, a_end, b, b_end in difflib.SequenceMatcher(None, line["shown"], normal, autojunk=False).get_opcodes():
        place.update({i: b + (i - a) * (b_end - b) // (a_end - a) for i in range(a, a_end)})
    starts, at = [], 0
    for word in line["words"]:
        before = sum(phones_per_char[:place[at] + 1])   # +1 für den stummen Anfang; zwischen den Lauten liegen Pausen
        starts.append(round(max(0, float(ends[2 * before]) - cut / RATE + LEAD), 2))
        at += len(word)
    return starts


# ===== Clips =====
CLIPS.mkdir(parents=True, exist_ok=True)
audio = node("return require('./data/story-audio.js').STORY_AUDIO;") if MAP.exists() else {}
CACHE = models / "zeiten.json"   # Zeitmarken fertiger Clips, damit ein Abbruch nicht schadet
times = json.loads(CACHE.read_text("utf-8")) if CACHE.exists() else {}
for clip in (clip for story in audio.values() for clip in story["clips"].values() if "words" in clip):
    for tempo in SLOWNESS:
        times.setdefault(clip[tempo]["file"], {"words": clip["words"], "starts": clip[tempo]["starts"]})
todo = {}
for line in lines:
    line["words"] = split_words(line["shown"])
    line["files"] = {}
    for tempo, slowness in SLOWNESS.items():
        recipe = [line["voice"]["modell"], line["voice"]["stil"], round(slowness, 3), line["spoken"], line["loud"], *filter(None, [line["voice"].get("klang")])]
        file = line["files"][tempo] = hashlib.sha1(json.dumps(recipe, ensure_ascii=False).encode()).hexdigest()[:12] + ".mp3"
        if not (CLIPS / file).exists() or times.get(file, {}).get("words") != line["words"]:
            todo[file] = (line, slowness)


def load_voice(uuid):
    path = models / f"{uuid}.safetensors"
    download(f"https://api.aivis-project.com/v1/aivm-models/{uuid}/download?model_type=AIVM", path)
    with open(path, "rb") as f:
        meta = aivmlib.read_aivm_metadata(f)
    voice = TTSModel(path, HyperParameters.model_validate(meta.hyper_parameters.model_dump()), np.load(io.BytesIO(meta.style_vectors)), "cpu")
    voice.load()
    # Das Modell gibt die Lautdauern nicht heraus: beim Durchreichen mitlesen
    net = next(part for part in vars(voice).values() if isinstance(part, torch.nn.Module))
    infer = net.infer

    def infer_and_note(*args, **kwargs):
        result = infer(*args, **kwargs)
        voice.durations = result[1][0, 0].sum(0).numpy()
        return result

    net.infer = infer_and_note
    return voice


def ffmpeg(samples, filters, *output):
    return subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-af", filters, *output, "-"], input=samples.astype(np.float32).tobytes(), check=True, capture_output=True).stdout


def finish(samples, is_loud):
    """Stille am Rand kürzen und alle Stimmen gleich laut machen; einzelne Spitzen fängt der Limiter ab. Dazu, wie viel vorn wegfiel"""
    spoken = np.flatnonzero(np.abs(samples) > 0.01)
    if len(spoken) < RATE / 20:
        raise RuntimeError("Clip ist stumm")
    cut = max(0, spoken[0] - RATE // 50)
    samples = np.concatenate([np.zeros(int(RATE * LEAD)), samples[cut:spoken[-1] + RATE // 20], np.zeros(int(RATE * 0.4))])
    level = np.sqrt(np.mean(samples[np.abs(samples) > 0.01] ** 2))
    return samples * (0.17 if is_loud else 0.13) / level, cut


if todo:
    import aivmlib
    import numpy as np
    import torch
    from style_bert_vits2.models.hyper_parameters import HyperParameters
    from style_bert_vits2.tts_model import TTSModel

    download_bert("model.safetensors")
    bert_models.load_model(Languages.JP, str(models / "bert"))
    # Stimme für Stimme, damit immer nur ein Modell im Speicher liegt
    for uuid in dict.fromkeys(line["voice"]["modell"] for line, _ in todo.values()):
        voice = load_voice(uuid)
        for file, (line, slowness) in todo.items():
            if line["voice"]["modell"] != uuid:
                continue
            torch.manual_seed(1)
            _, pcm = voice.infer(line["spoken"], style=line["voice"]["stil"], length=slowness)
            samples = pcm / 32768
            if line["voice"].get("klang"):
                samples = np.frombuffer(ffmpeg(samples, line["voice"]["klang"], "-f", "f32le"), np.float32)
            samples, cut = finish(samples, line["loud"])
            (CLIPS / file).write_bytes(ffmpeg(samples, "alimiter=limit=0.9:level=false", "-q:a", "3", "-f", "mp3"))
            times[file] = {"words": line["words"], "starts": word_starts(line, voice.durations, cut)}
            CACHE.write_text(json.dumps(times, ensure_ascii=False), "utf-8")
            print(f"  {line['who']}: {line['text']}", flush=True)

# ===== Verzeichnis =====
audio[story_id] = {"credits": list(dict.fromkeys(line["voice"]["credit"] for line in lines)), "clips": {
    f"{line['who']}|{line['text']}": {"words": line["words"], **{tempo: {"file": file, "starts": times[file]["starts"]} for tempo, file in line["files"].items()}}
    for line in lines}}


def as_js(value):
    return json.dumps(value, ensure_ascii=False)


stories = ",\n".join(f" {as_js(key)}: {{\n  \"credits\": {as_js(story['credits'])},\n  \"clips\": {{\n" + ",\n".join(f"   {as_js(line)}: {as_js(clip)}" for line, clip in story["clips"].items()) + "\n  }\n }" for key, story in audio.items())
MAP.write_text(f"""// Erzeugt von tools/story-audio.py: Clips aus audio/geschichten/ je Geschichte, Schlüssel = Sprecher|Text.
// words = die Zeile in Wörter zerlegt, starts = Sekunde im Clip, in der jedes davon beginnt (normal und slow = Knopf „Langsam“).
// Die Namensnennung (credits) verlangen die Regeln mancher Stimmen; sie steht unter jeder Geschichte.
const STORY_AUDIO = {{
{stories}
}};

if (typeof module !== 'undefined' && module.exports) module.exports = {{ STORY_AUDIO }};
""", "utf-8")
used = {clip[tempo]["file"] for story in audio.values() for clip in story["clips"].values() for tempo in SLOWNESS}
unused = [path for path in CLIPS.iterdir() if path.name not in used]
for path in unused:
    path.unlink()
print(f"{len(todo)} Clips erzeugt, {2 * len(lines) - len(todo)} übernommen, {len(unused)} alte entfernt")
