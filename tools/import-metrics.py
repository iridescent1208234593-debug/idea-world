"""Import the World Bank's WLD aggregate. See docs/sources/metrics.md."""

import argparse
import hashlib
import json
import math
from pathlib import Path
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'content/open/metrics.json'
API = 'https://api.worldbank.org/v2'
TERMS = 'https://www.worldbank.org/ext/en/legal/terms-conditions/datasets'
# Includes provider attribution, license, caveats, unit and definition.
REVIEWED_META = '3ee36cb61c5a0a9b862a89fe35788f04d0ca7f8aef4d810a123a69efd543b5a1'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def fetch(endpoint):
    with urlopen(f'{API}/{endpoint}format=json&per_page=5000', timeout=90) as response:
        return json.load(response)


def source(codes, cache):
    metadata, values = {}, {}
    if cache:
        for code in codes:
            metadata[code] = read(cache / f'{code}.json')
            values[code] = read(cache / f'{code}-series.json')
        return metadata, values

    for start in range(0, len(codes), 8):
        batch = codes[start:start + 8]
        keys = ';'.join(batch)
        meta = fetch(f'sources/2/series/{keys}/metadata?')
        header, rows = fetch(f'country/WLD/indicator/{keys}?source=2&')
        if header['pages'] != 1 or len(rows) != header['total']:
            raise ValueError(f'Incomplete response for {keys}')
        for variable in meta['source'][0]['concept'][0]['variable']:
            metadata[variable['id']] = {a['id']: a['value'] for a in variable['metatype']}
        for code in batch:
            values[code] = [header, [r for r in rows if r['indicator']['id'] == code]]
    return metadata, values


def observations(code, rows):
    years, series = set(), []
    for row in rows:
        year, value = int(row['date']), row['value']
        if (row['countryiso3code'] != 'WLD' or row['indicator']['id'] != code
                or year in years or len(row['date']) != 4):
            raise ValueError(f'Unexpected observation for {code} in {year}')
        years.add(year)
        if value is None:
            continue
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError(f'Invalid number for {code} in {year}')
        series.append([year, value])
    if len(series) < 2:
        raise ValueError(f'Too few values for {code}')
    return sorted(series)


def build(catalog, cache):
    codes = [item['code'] for item in catalog]
    if len(set(codes)) != len(codes):
        raise ValueError('Duplicate World Bank code')
    meta, values = source(codes, cache)
    digest = hashlib.sha256(json.dumps(meta, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    if digest != REVIEWED_META:
        raise ValueError(f'Review metadata, units and reuse conditions before updating REVIEWED_META to {digest}')
    versions = {header['lastupdated'] for header, _ in values.values()}
    if len(versions) != 1:
        raise ValueError(f'Mixed WDI releases: {versions}')
    print('WDI lastupdated:', versions.pop())
    result = []
    for item in catalog:
        code = item['code']
        m = meta[code]
        if (m['License_Type'] != 'CC BY-4.0' or m['Periodicity'] != 'Annual'
                or m['Dataset'] != 'WB_WDI' or not item['links']):
            raise ValueError(f'Check source and links for {code}')
        result.append({
            'id': 'wb-' + code.lower().replace('.', '-'),
            'domain': item['domain'], 'title': item['title'], 'en': m['IndicatorName'],
            'summary': item['summary'], 'question': item['question'], 'test': item['test'],
            'tags': ['世界银行', 'WDI', '世界汇总', code],
            'url': 'https://data.worldbank.org/indicator/' + code,
            'by': 'The World Bank · World Development Indicators · ' + item['provider'],
            'license': 'CC BY 4.0 · 另见世行数据条款', 'citation': TERMS,
            'links': item['links'], 'unit': item['unit'],
            'series': observations(code, values[code][1]),
        })
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, help='Read saved API responses instead of downloading')
    parser.add_argument('--check', action='store_true', help='Verify without overwriting the snapshot')
    args = parser.parse_args()
    records = build(read(ROOT / 'tools/metrics-catalog.json'), args.cache)
    print(len(records), 'indicators,', sum(len(r['series']) for r in records), 'observations')
    if args.check:
        if read(TARGET) != records:
            raise SystemExit('Snapshot differs from the selected source')
    else:
        text = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
                           for r in records)
        TARGET.write_bytes(('[\n' + text + '\n]\n').encode())


if __name__ == '__main__':
    main()
