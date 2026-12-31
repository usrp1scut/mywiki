"""Build the 1901–2100 civil calendar. Only the numeric table ships to the browser.
Run from experiments/yunyuan with uv run --with lunar-python==1.4.8 python model/almanac.py.
"""
from datetime import date, timedelta
import json
from pathlib import Path
from lunar_python import Lunar

festivals = [(1, 1), (1, 15), (5, 5), (7, 7), (8, 15), (9, 9)]
rows = []
for year in range(1901, 2101):
    def civil(month, day):
        return date.fromisoformat(Lunar.fromYmd(year, month, day).getSolar().toYmd())

    terms = sorted({day.toYmd() for day in Lunar.fromYmd(year, 1, 1).getJieQiTable().values()
                    if day.getYear() == year})
    assert len(terms) == 24
    # The first 24 letters encode the two days in each month, A = 1.
    dates = ''.join(chr(64 + int(t[-2:])) for t in terms)
    special = [civil(1, 1) - timedelta(days=1)] + [civil(m, d) for m, d in festivals]
    rows.append(dates + ''.join('%03x' % (d - date(year, 1, 1)).days for d in special))

target = Path(__file__).resolve().parents[1] / 'assets/almanac.json'
target.write_text(json.dumps(rows, indent=2) + '\n')
print(len(rows), 'years,', target.stat().st_size, 'bytes')
