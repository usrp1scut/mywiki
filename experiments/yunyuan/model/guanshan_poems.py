"""Twelve additions for the pass, from the same pinned anthology as poems.json."""
import json
from pathlib import Path
import subprocess
import sys

src = Path(sys.argv[1])
assets = Path(__file__).resolve().parents[1] / 'assets/anthology'
revision = json.loads((assets/'poems.json').read_text())['revision']
assert subprocess.check_output(['git','-C',src,'rev-parse','HEAD'],text=True).strip() == revision

# File, zero-based offset, inscription. Keep the edition's punctuation and variants.
selection = [
    ('poet.tang.6000',28,'大漠孤烟直'),
    ('poet.tang.6000',832,'秦时明月汉时关'),
    ('poet.tang.6000',828,'青海长云暗雪山'),
    ('poet.tang.6000',178,'孰知不向边庭苦'),
    ('poet.tang.20000',822,'黑云压城城欲摧'),
    ('ci.song.0',42,'塞下秋来风景异'),
    ('poet.song.130000',720,'夜阑卧听风吹雨'),
    ('poet.song.170000',507,'暖风薰得游人醉'),
    ('ci.song.3000',321,'何处望神州'),
    ('ci.song.11000',174,'青山遮不住'),
    ('ci.song.11000',531,'壮岁旌旗拥万夫'),
    ('ci.song.1000',573,'持节云中'),
]
rows = []
for name, index, first in selection:
    file = name+'.json'
    ci = name.startswith('ci.')
    kind = '宋词' if ci else '唐诗' if '.tang.' in name else '宋诗'
    original = json.loads((src/('宋词' if ci else '全唐诗')/file).read_text())[index]
    title = original['rhythmic' if ci else 'title']
    rows.append([kind,' '.join(title.split()),original['author'],'\n'.join(original['paragraphs']),first,'',file,index])

swift = 'import Foundation;while let line=readLine(){print(line.applyingTransform(StringTransform("Traditional-Simplified"),reverse:false)!)}'
result = subprocess.run(['swift','-module-cache-path','/private/tmp/wiki-verse-swift','-e',swift],
                        input=json.dumps(rows,ensure_ascii=False),text=True,stdout=subprocess.PIPE,check=True)
rows = json.loads(result.stdout)
for row in rows:
    row[3] = row[3].replace('聴','听')
    verse = row[3].replace('\n','').split(row[4],1)
    if len(verse)!=2:raise ValueError(row)
    row[5] = verse[1][1:].split('。')[0].split('，')[0]
    assert row[5] and verse[1][0] in '，。'
(assets/'guanshan.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
