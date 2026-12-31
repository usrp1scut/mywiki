"""Build local display-only WOFF2 subsets. No remote fonts or system font dependencies."""
import base64
import io
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
content = (root / 'src/places.mjs').read_text() + (root / 'src/index.html').read_text()
wanted = {ord(c) for c in re.findall(r'[一-鿿]', content)}
sheets = []
for file in sorted((root / '../../src/fonts/noto-serif-sc').glob('*.woff2')):
    font = TTFont(file, recalcTimestamp=False)
    chars = wanted.intersection(font.getBestCmap())
    if not chars:
        continue
    mini = subset.Subsetter()
    mini.populate(unicodes=chars)
    mini.subset(font)
    buf = io.BytesIO()
    font.save(buf)
    encoded = base64.b64encode(buf.getvalue()).decode()
    ranges = ','.join('U+%04X' % n for n in sorted(chars))
    sheets.append("@font-face{font-family:'Noto Serif SC';font-weight:200 900;font-display:swap;"
                  f"src:url(data:font/woff2;base64,{encoded}) format('woff2');unicode-range:{ranges}}}")
    wanted.difference_update(chars)
if wanted:
    raise ValueError('Missing characters: ' + ''.join(map(chr, wanted)))
(root / 'assets/lettering.css').write_text('\n'.join(sheets))
print('Display subsets', len(sheets))
