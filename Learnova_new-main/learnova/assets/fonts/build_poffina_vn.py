"""Build the project's Vietnamese Poffina derivative; requires fonttools.

Keep Poffina-Regular.ttf unchanged. Original license: Poffina-LICENSE.txt.
"""
from pathlib import Path
import unicodedata
from copy import deepcopy
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parent
font = TTFont(ROOT / "Poffina-Regular.ttf")
glyf = font["glyf"]
cmap = font.getBestCmap().copy()


def bounds(name):
    glyph = glyf[name]
    glyph.recalcBounds(glyf)
    return glyph.xMin, glyph.yMin, glyph.xMax, glyph.yMax


def add(name, pen, advance):
    glyph = pen.glyph()
    glyf[name] = glyph
    glyph.recalcBounds(glyf)
    font["hmtx"].metrics[name] = (advance, glyph.xMin)
    order = font.getGlyphOrder()
    if name not in order:
        font.setGlyphOrder([*order, name])


# The source font accidentally duplicates acute's outline for grave. Mirror it
# so À/È/Ì/Ò/Ù and Vietnamese stacked grave accents lean the correct way.
left, _, right, _ = bounds("acute")
pen = TTGlyphPen(font.getGlyphSet())
pen.addComponent("acute", (-1, 0, 0, 1, left + right, 0))
add("grave", pen, font["hmtx"].metrics["grave"][0])

# The source's lowercase d-stroke has a slanted crossbar. Use the original d
# with a horizontal rounded bar, keeping its basic letter outline unchanged.
_, _, d_right, d_top = bounds("d")
left, right, middle, radius = d_right - 170, d_right + 30, d_top - 100, 25
pen = TTGlyphPen(None)
pen.moveTo((left + radius, middle + radius))
pen.lineTo((right - radius, middle + radius))
pen.qCurveTo((right, middle + radius), (right, middle))
pen.qCurveTo((right, middle - radius), (right - radius, middle - radius))
pen.lineTo((left + radius, middle - radius))
pen.qCurveTo((left, middle - radius), (left, middle))
pen.qCurveTo((left, middle + radius), (left + radius, middle + radius))
pen.closePath()
add("learnova_dbar", pen, right + 20)
pen = TTGlyphPen(font.getGlyphSet())
pen.addComponent("d", (1, 0, 0, 1, 0, 0))
pen.addComponent("learnova_dbar", (1, 0, 0, 1, 0, 0))
add(cmap[0x111], pen, right + 20)

# Logo-style capital N: keep n's rounded arch and stroke thickness, extend stems.
rounded_n = deepcopy(glyf["n"])
for i, (x, y) in enumerate(rounded_n.coordinates):
    rounded_n.coordinates[i] = (x, y + 128 if y > 80 else y)
rounded_n.program.fromBytecode([])  # Original n hints would pull the arch back to x-height.
glyf["N"] = rounded_n
rounded_n.recalcBounds(glyf)
font["hmtx"].metrics["N"] = font["hmtx"].metrics["n"]


# Two Vietnamese marks not supplied by the original font. Rounded outlines
# match Poffina's existing acute/grave/breve marks; no borrowed font glyphs.
pen = TTGlyphPen(None)
pen.moveTo((22, 8))
pen.qCurveTo((17, 29), (39, 48))
pen.qCurveTo((75, 72), (68, 94))
pen.qCurveTo((57, 115), (30, 101))
pen.qCurveTo((6, 86), (0, 109))
pen.qCurveTo((-4, 130), (28, 141))
pen.qCurveTo((76, 158), (109, 123))
pen.qCurveTo((139, 86), (101, 48))
pen.qCurveTo((62, 18), (58, 8))
pen.qCurveTo((44, -5), (22, 8))
pen.closePath()
add("learnova_hookabove", pen, 140)

pen = TTGlyphPen(None)
pen.moveTo((0, 0))
pen.qCurveTo((66, 2), (69, 71))
pen.qCurveTo((69, 97), (89, 95))
pen.qCurveTo((109, 94), (108, 69))
pen.qCurveTo((107, -36), (13, -39))
pen.qCurveTo((-14, -36), (0, 0))
pen.closePath()
add("learnova_horn", pen, 120)

MARKS = {"\u0300": "grave", "\u0301": "acute", "\u0302": "circumflex",
         "\u0303": "tilde", "\u0306": "breve", "\u0309": "learnova_hookabove", "\u0323": "dotaccent"}


def ensure(cp):
    if cp in cmap:
        return cmap[cp]
    decomposed = unicodedata.normalize("NFD", chr(cp))
    if len(decomposed) < 2 or ord(decomposed[0]) not in cmap:
        raise ValueError(f"Cannot build U+{cp:04X}")
    base = cmap[ord(decomposed[0])]
    advance = font["hmtx"].metrics[base][0]
    x0, y0, x1, base_top = bounds(base)
    center = (x0 + x1) / 2
    top = base_top
    pen = TTGlyphPen(font.getGlyphSet())
    pen.addComponent(base, (1, 0, 0, 1, 0, 0))
    stacked = sum(mark not in {"\u031b", "\u0323"} for mark in decomposed[1:]) > 1
    for mark in decomposed[1:]:
        if mark == "\u031b":
            name = "learnova_horn"
            pen.addComponent(name, (1, 0, 0, 1, round(x1 - 40), round(base_top - 70)))
            continue
        name = MARKS[mark]
        left, bottom, right, upper = bounds(name)
        scale = 0.75 if stacked else 1
        if mark == "\u0323":
            dx, dy = round(center - (left + right) / 2), round(y0 - 34 - upper)
        elif mark == "\u0309" and cp in {0x1ED4, 0x1ED5}:
            # Place the hook slightly above and to the right of the circumflex.
            hat_left, _, hat_right, _ = bounds("circumflex")
            dx = round(center + 0.75 * (hat_right - hat_left) / 2 + 18 - scale * left)
            dy = round(top + 35 - scale * upper)
        elif mark == "\u0300" and "\u0302" in decomposed:
            hat_left, _, hat_right, _ = bounds("circumflex")
            dx = round(center - 0.75 * (hat_right - hat_left) / 2 - 18 - scale * right)
            dy = round(top + 35 - scale * upper)
        else:
            gap = 20 if stacked else 32
            dx, dy = round(center - scale * (left + right) / 2), round(top + gap - scale * bottom)
            top = scale * upper + dy
        pen.addComponent(name, (scale, 0, 0, scale, dx, dy))
    name = f"uni{cp:04X}"
    add(name, pen, advance)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[cp] = name
    cmap[cp] = name
    return name


required = set(range(0x1EA0, 0x1EFA)) | {0x102, 0x103, 0x128, 0x129, 0x168, 0x169, 0x1A0, 0x1A1, 0x1AF, 0x1B0}
for cp in sorted(required):
    ensure(cp)
for table in font["cmap"].tables:
    if table.isUnicode():
        for cp in required:
            table.cmap[cp] = cmap[cp]

# Accented Vietnamese letters inherit the same kerning as their base letter.
# Keep all original positioning rules; expand coverage and pair records only.
variants = {}
for cp, glyph_name in cmap.items():
    parts = unicodedata.normalize("NFD", chr(cp))
    if len(parts) > 1 and ord(parts[0]) in cmap:
        base_name = cmap[ord(parts[0])]
        if glyph_name != base_name:
            variants.setdefault(base_name, set()).add(glyph_name)
glyph_ids = font.getReverseGlyphMap()
for lookup in font["GPOS"].table.LookupList.Lookup:
    if lookup.LookupType != 2:
        continue
    for table in lookup.SubTable:
        if table.Format == 1:
            pairs = dict(zip(table.Coverage.glyphs, table.PairSet))
            for pair_set in pairs.values():
                records = {record.SecondGlyph: record for record in pair_set.PairValueRecord}
                for record in list(records.values()):
                    for accented in variants.get(record.SecondGlyph, ()):
                        if accented not in records:
                            clone = deepcopy(record)
                            clone.SecondGlyph = accented
                            records[accented] = clone
                pair_set.PairValueRecord = sorted(records.values(), key=lambda r: glyph_ids[r.SecondGlyph])
                pair_set.PairValueCount = len(records)
            for base_name, accented_names in variants.items():
                if base_name in pairs:
                    for accented in accented_names:
                        pairs.setdefault(accented, deepcopy(pairs[base_name]))
            table.Coverage.glyphs = sorted(pairs, key=glyph_ids.get)
            table.PairSet = [pairs[name] for name in table.Coverage.glyphs]
            table.PairSetCount = len(table.PairSet)
        elif table.Format == 2:
            coverage = set(table.Coverage.glyphs)
            for base_name, accented_names in variants.items():
                if base_name in coverage:
                    coverage.update(accented_names)
                for classes in [table.ClassDef1.classDefs, table.ClassDef2.classDefs]:
                    if base_name in classes:
                        for accented in accented_names:
                            classes.setdefault(accented, classes[base_name])
            table.Coverage.glyphs = sorted(coverage, key=glyph_ids.get)

family = "Learnova Poffina VN"
for record in font["name"].names:
    value = {1: family, 2: "Regular", 3: "Learnova-PoffinaVN-1.0", 4: family + " Regular",
             6: "LearnovaPoffinaVN-Regular", 16: family, 17: "Regular"}.get(record.nameID)
    if value:
        record.string = value.encode(record.getEncoding())
if "DSIG" in font:
    del font["DSIG"]
# Keep stacked accents inside font metrics on Windows as well as in browsers.
for name in font.getGlyphOrder():
    glyf[name].recalcBounds(glyf)
ascent = max(getattr(glyph, "yMax", 0) for glyph in glyf.glyphs.values())
descent = -min(getattr(glyph, "yMin", 0) for glyph in glyf.glyphs.values())
font["OS/2"].usWinAscent = max(font["OS/2"].usWinAscent, ascent)
font["OS/2"].usWinDescent = max(font["OS/2"].usWinDescent, descent)
font["hhea"].ascent = max(font["hhea"].ascent, ascent)
font["OS/2"].recalcUnicodeRanges(font)
font.save(ROOT / "Poffina-Vietnamese-Regular.ttf")
print(f"Built Vietnamese font: {len(required)} codepoints verified")
