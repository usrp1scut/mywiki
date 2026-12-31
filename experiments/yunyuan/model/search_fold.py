"""Build an offline, single-character lookup for traditional Chinese search using ICU."""
from pathlib import Path
import json, subprocess, sys

# Fold the query and the index alike (e.g. both 裏 and 裡). Never alter displayed verse.
def fold(chars):
    result = subprocess.check_output([sys.argv[1] if len(sys.argv)>1 else 'uconv','-x','Traditional-Simplified'],
                                     input='\n'.join(chars),text=True).splitlines()
    assert len(chars) == len(result)
    return result

root = Path(__file__).resolve().parents[1]
chars = ''.join(chr(n) for n in range(0x3400,0xa000))
matches = [(original,simple) for original,simple in zip(chars,fold(chars)) if original!=simple and len(simple)==1]
out = [''.join(row) for row in zip(*matches)]
(root/'assets/anthology/search-fold.json').write_text(json.dumps(out,ensure_ascii=False)+'\n')
