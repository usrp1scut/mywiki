"""Generate the garden's self-hosted variable WOFF2 files offline. See README.md."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
output = root / "assets/poetry-fonts"
output.mkdir(exist_ok=True)
source = Path(sys.argv[1])
# notofonts/noto-cjk, Serif2.003, Serif/Variable/TTF/NotoSerifCJKsc-VF.ttf
if sha256(source.read_bytes()).hexdigest() != "dbf8ac0523dc19fa6294c52ce127a81c1b5b43ddc2e0915942bfd50aa58f4c53":
    raise ValueError("Expected Noto Serif CJK SC VF 2.003")

# Keep the map independent of the reading vocabulary, even on a cold visit.
data = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    """import {anthology, scenes, seasons, subjects, volumes} from './src/poetry.mjs'
    console.log(JSON.stringify({anthology, scenes, seasons, subjects, volumes}))"""
], cwd=root))
scenes = json.loads((root / "assets/anthology/poems.json").read_text())["scenes"]
scenes["guanshan"] = json.loads((root / "assets/anthology/guanshan.json").read_text())
scenes["dongli"] = json.loads((root / "assets/anthology/dongli.json").read_text())
ui = (root / "src/poetry.html").read_text() + (root / "src/poetry-tour.js").read_text()
ui += (root / "src/verse-scene.js").read_text()
ui += "".join(data["volumes"]) + "东晋"
for key in ("scenes", "seasons"):
    for scene in data[key].values():
        ui += "".join(scene[:3])
opening = [(p["title"], p["author"], p["content"], p["first"], p["second"]) for p in data["anthology"]]
opening.extend(row[1:6] for row in scenes["guanshan"][:4])
for scene in data["seasons"]:
    opening.extend(row[1:6] for row in scenes[scene][:3])

# Selections may come from a source group that has since been merged.
for rows in scenes.values():
    opening.extend(row[1:6] for row in rows if any(row[4] in lines for lines in data["subjects"].values()))

def characters(text):
    return {c for c in text if ord(c) >= 128}

groups = {
    "garden": characters(ui) | {" "},  # Cí titles use spaces around their middle dot.
    "inscriptions": characters("".join(title + a + b for title, _, _, a, b in opening)),
    "selected": characters("".join(author + body for _, author, body, _, _ in opening)),
}
# Characters unique to a particular scene travel only with its poems.
by_scene = {key: characters("".join("".join(row[1:4]) for row in rows)) for key, rows in scenes.items()}
usage = Counter(c for chars in by_scene.values() for c in chars)
groups["shared"] = {c for c, count in usage.items() if count > 1}
groups.update(by_scene)
# Keep text unique to optional routes, essays and supplements off the first map.
for name, file in [("trails", "src/trails.mjs"), ("guides", "assets/anthology/guides.json"),
                   ("supplement", "assets/anthology/supplement.json")]:
    groups[name] = characters((root / file).read_text())
groups["pastime"] = characters("".join((root / "src" / file).read_text() for file in
                                          ["pastime.mjs", "games.js", "studio.js", "cabinet.mjs"]))
groups["seasons"] = characters("".join((root / "src" / file).read_text() for file in
                                       ["almanac.mjs", "postcard.js", "seasons.js"]))
ranges = {}
covered = set()
for name, chars in groups.items():
    chars = chars - covered
    if not chars:
        continue
    codes = sorted(map(ord, chars))
    with TTFont(source, recalcTimestamp=False) as font:
        options = subset.Options()
        options.layout_features = ["vert", "vrt2"]
        cut = subset.Subsetter(options=options)
        cut.populate(unicodes=codes)
        cut.subset(font)
        font.flavor = "woff2"
        target = output / (name + ".woff2")
        font.save(target)
    with TTFont(target) as check:
        assert "fvar" in check and set(codes) <= set(check.getBestCmap()), name
    ranges[name] = "".join(sorted(chars))
    covered.update(chars)
    print(name, len(chars), target.stat().st_size, flush=True)
(output / "characters.json").write_text(json.dumps(ranges, ensure_ascii=False, indent=2) + "\n")
print("Total characters", len(covered))
