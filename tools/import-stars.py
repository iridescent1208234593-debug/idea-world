"""Rebuild the compact J2000 sky from HYG v4.1. See docs/sources/stars.md."""

import argparse
import csv
import hashlib
import io
import json
import math
from collections import Counter
from pathlib import Path
from urllib.request import urlopen

COMMIT = '3bf37f4b2d5460e1278286320d1d62fab9b493c1'
URL = f'https://raw.githubusercontent.com/astronexus/HYG-Database/{COMMIT}/hyg/CURRENT/hygdata_v41.csv'
SHA256 = 'd9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd'
OUTPUT = Path(__file__).resolve().parents[1] / 'content/sky/stars.json'

# Label only specific catalogued components. Keep other names empty.
LABELS = {
    'Sirius': '天狼星', 'Canopus': '老人星', 'Arcturus': '大角星', 'Vega': '织女星',
    'Capella': '五车二', 'Rigel': '参宿七', 'Procyon': '南河三', 'Betelgeuse': '参宿四',
    'Altair': '牛郎星', 'Aldebaran': '毕宿五', 'Antares': '心宿二', 'Spica': '角宿一',
    'Pollux': '北河三', 'Fomalhaut': '北落师门', 'Deneb': '天津四', 'Regulus': '轩辕十四',
    'Polaris': '北极星',
}


def parse_distance(raw):
    """Keep measured catalog distances in pc. HYG uses >= 100000 for dubious parallaxes."""
    try:
        pc = float(raw)
    except (ValueError, TypeError):
        return None
    return pc if 0 < pc < 100000 else None


def source_id(row):
    for field, prefix in (('hip', 'HIP'), ('hd', 'HD'), ('hr', 'HR'), ('id', 'HYG')):
        number = row[field].strip()
        if number:
            if not number.isdecimal() or int(number) <= 0:
                raise ValueError(f"Invalid {prefix} number in HYG row {row['id']}")
            return f'{prefix} {number}'
    raise ValueError('Missing HYG identifier')


def build(data):
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError('Expected the pinned HYG v4.1 CSV. Check file integrity before importing.')
    stars = []
    for row in csv.DictReader(io.StringIO(data.decode('utf-8-sig'))):
        mag = float(row['mag'])
        if row['id'] == '0' or mag > 6.5:  # Exclude the Sun and fainter sources.
            continue
        ra = round(15 * float(row['ra']), 6)
        dec = float(row['dec'])
        bv = float(row['ci']) if row['ci'] else None
        if not (0 <= ra < 360 and -90 <= dec <= 90 and math.isfinite(mag)
                and (bv is None or math.isfinite(bv))):
            raise ValueError(f"Invalid values in HYG row {row['id']}")
        stars.append([ra, dec, mag, bv, LABELS.get(row['proper'], ''),
                      parse_distance(row['dist']), source_id(row)])
    if len({r[6] for r in stars}) != len(stars):
        raise ValueError('Duplicate catalog identifier in the bright-star subset')
    if sorted(r[4] for r in stars if r[4]) != sorted(LABELS.values()):
        raise ValueError('A star label is missing or ambiguous')
    return sorted(stars, key=lambda r: (r[2], r[0], r[1]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--csv', type=Path, help='Read a local copy of the original CSV')
    parser.add_argument('--check', action='store_true', help='Compare against the committed snapshot')
    args = parser.parse_args()
    if args.csv:
        data = args.csv.read_bytes()
    else:
        with urlopen(URL, timeout=120) as response:
            data = response.read()
    stars = build(data)
    lines = [json.dumps(r, ensure_ascii=False, separators=(',', ':'), allow_nan=False) for r in stars]
    text = '[\n' + ',\n'.join(lines) + '\n]\n'
    if args.check:
        if OUTPUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Sky snapshot differs from HYG subset')
    else:
        OUTPUT.parent.mkdir(exist_ok=True, parents=True)
        OUTPUT.write_bytes(text.encode())
    print(len(stars), 'stars,', len(LABELS), 'labels,', sum(r[3] is None for r in stars), 'missing B-V')
    print('Identifiers:', dict(Counter(r[6].split()[0] for r in stars)))
    distances = [r[5] for r in stars if r[5] is not None]
    print(len(distances), 'catalog distances,', len(stars) - len(distances), 'unavailable')
    for radius in (25, 100, 1000):
        print(f'Within {radius} pc: {sum(pc <= radius for pc in distances)}')


if __name__ == '__main__':
    main()
