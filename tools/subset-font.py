#!/usr/bin/env python3
"""Kürzt Noto Sans JP auf den Zeichenvorrat der App (fonts/noto-sans-jp.woff2).

Behält alle bisherigen Zeichen und ergänzt, was in App, Bildern und Lerndaten steht.
Nötig, sobald neue Texte Zeichen enthalten, die der Schrift fehlen: Sie erschienen sonst
in einer fremden Schrift. Das Nachschlage-Wörterbuch bleibt außen vor (zu viele Zeichen).

Quelle: NotoSansJP[wght].ttf aus https://github.com/google/fonts (ofl/notosansjp)
Braucht: pip install fonttools brotli

Usage: python3 tools/subset-font.py <NotoSansJP[wght].ttf> [--check]
       --check meldet nur fehlende Zeichen und braucht keine Quelle
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "fonts" / "noto-sans-jp.woff2"

files = [ROOT / "index.html", ROOT / "app.js", ROOT / "scenes.js", ROOT / "figures.js"]
files += [p for p in (ROOT / "data").glob("*.js") if p.name not in ("dictionary.js", "audio-map.js")]
used = {ord(ch) for p in files for ch in p.read_text("utf-8") if "\u3000" <= ch <= "\u9fff" or "\uff00" <= ch <= "\uffef"}
present = set(TTFont(FONT).getBestCmap())
missing = used - present
print(f"{len(present)} Zeichen vorhanden, fehlend: {''.join(map(chr, sorted(missing))) or 'keine'}")

if "--check" in sys.argv:
    sys.exit(1 if missing else 0)

options = subset.Options(flavor="woff2", layout_features=["ccmp", "liga", "locl", "vert", "vrt2"], notdef_outline=True)
font = subset.load_font(sys.argv[1], options)
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=present | missing)
subsetter.subset(font)
subset.save_font(font, str(FONT), options)
print(f"{len(TTFont(FONT).getBestCmap())} Zeichen, {FONT.stat().st_size / 1024:.0f} KB")
