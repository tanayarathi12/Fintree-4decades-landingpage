"""The empty space each letter of Archivo 800 carries on its left and right, in ems, at eight widths.
Every character of that font file is in it, so it is only needed again if the file changes:  pip install fonttools brotli && python scripts/bearings.py"""
import json, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.boundsPen import BoundsPen

root = os.path.join(os.path.dirname(__file__), '..')
widths = [62, 71, 80, 89, 98, 107, 116, 125]
font_file = os.path.join(root, 'public/fonts/archivo-latin.woff2')
known = TTFont(font_file).getBestCmap()
text = [chr(c) for c in [*range(33, 127), *range(161, 256), *map(ord, '–—‘’“”…')] if c in known and chr(c) != '|' and not chr(c).isspace()]
out = {'widths': widths, 'left': {c: [] for c in text}, 'right': {c: [] for c in text}}
for w in widths:
    font = instancer.instantiateVariableFont(TTFont(font_file), {'wght': 800, 'wdth': w})
    glyphs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm
    for c in text:
        name = cmap[ord(c)]; pen = BoundsPen(glyphs); glyphs[name].draw(pen); x0, _, x1, _ = pen.bounds or (0, 0, 0, 0)
        out['left'][c].append(round(x0 / upm, 4)); out['right'][c].append(round((font['hmtx'][name][0] - x1) / upm, 4))
json.dump(out, open(os.path.join(root, 'scripts/bearings.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(text), 'letters')
