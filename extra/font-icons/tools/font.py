"""Compile the hand-edited SVG paths. Called by build.mjs with the output folder."""
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1])
icons = json.loads((ROOT / "icons.json").read_text(encoding="utf-8"))["icons"]
cmap = {int(row["hex"], 16): row["id"] for row in icons}
order = [".notdef", *cmap.values()]
glyphs, metrics = {}, {}

def draw(name):
    pen = TTGlyphPen(None)
    if name == ".notdef":
        parse_path("M100 -80V720H680V-80Z M160 -20H620V660H160Z", pen)
    else:
        root = ET.parse(ROOT / "src" / "svg" / (name + ".svg")).getroot()
        box = list(map(float, re.split(r"[, ]+", root.attrib["viewBox"].strip())))
        if len(box) != 4 or box[2] <= 0 or box[2] != box[3]:
            raise ValueError(f"{name}: expected a square SVG viewBox")
        x, y, width, _ = box
        s = 1024 / width
        transform = (s, 0, 0, -s, -x*s, 832+y*s)
        outline = TransformPen(Cu2QuPen(pen, max_err=0.75), transform)
        for element in root.iter():
            tag = element.tag.split("}")[-1]
            if tag not in ("svg","title","desc","path") or "transform" in element.attrib:
                raise ValueError(f"{name}: convert shapes to paths and flatten transforms")
            if tag == "path":
                if (element.get("stroke", "none") != "none" or element.get("fill") == "none"
                    or element.get("fill-rule","nonzero") != "nonzero" or "style" in element.attrib):
                    raise ValueError(f"{name}: use filled, nonzero paths with no strokes or styles")
                parse_path(element.attrib["d"], outline)
    g = pen.glyph()
    g.recalcBounds(glyphs)
    if not (g.numberOfContours > 0 and 0 <= g.xMin < g.xMax <= 1024 and -192 <= g.yMin < g.yMax <= 832):
        raise ValueError(f"{name}: blank or out-of-bounds outline")
    return g

for name in order:
    g = draw(name)
    glyphs[name] = g
    metrics[name] = (1024, g.xMin)
fb = FontBuilder(1024, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=832, descent=-192, lineGap=0)
fb.setupNameTable(dict(familyName="GameIcons", styleName="Regular",
                       uniqueFontIdentifier=f"GameIcons-{len(cmap)}-{icons[-1]['hex']}",
                       fullName="GameIcons Regular", psName="GameIcons-Regular", version="Version 2.000"))
fb.setupOS2(sTypoAscender=832, sTypoDescender=-192, sTypoLineGap=0, usWinAscent=832,
            usWinDescent=192, fsType=0, fsSelection=0xc0, version=4)
fb.setupPost()
fb.setupMaxp()
fb.font["head"].fontRevision = 2.0
# Stable OpenType timestamps keep repeated builds reproducible.
fb.font.recalcTimestamp = False
fb.font["head"].created = fb.font["head"].modified = 3786912000
for flavor in ("woff","woff2"):
    fb.font.flavor = flavor
    target = OUT / ("GameIcons." + flavor)
    fb.font.save(target)
    with TTFont(target) as font:
        if font.getBestCmap() != cmap or font.getGlyphOrder() != order:
            raise ValueError(f"{flavor} has an unexpected cmap or glyph order")
        for glyph in order:
            if font["hmtx"][glyph] != metrics[glyph] or list(font["glyf"][glyph].coordinates) != list(glyphs[glyph].coordinates):
                raise ValueError(f"{flavor} failed round-trip for {glyph}")
