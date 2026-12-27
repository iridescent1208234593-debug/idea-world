"""Rebuild the selected CC0 repository index with Python 3.10+."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

SOURCE = 'https://www.re3data.org/export/re3data-repositories-2026-12.zip'
SHA256 = 'aa31933037b884e78b354c52d1e3442a23925c11080fe2769630509bd04cf17a'
OUT = Path(__file__).resolve().parents[1] / 'content/open/re3data.json'
MODES = {'open': '开放', 'restricted': '限制访问', 'embargoed': '延迟开放', 'closed': '关闭访问'}
# Local navigation crosswalk, not an official OpenAlex classification.
MAPPING = """
111 arts 12 古代文明
112 arts 12 历史学
113 arts 12 艺术与媒介
114 learning 12 语言学
115 learning 12 文学
116 arts 12 文化人类学与宗教
117 arts 12 神学
118 arts 12 哲学
121 learning 33 教育研究
122 society 32 心理学
123 society 33 社会科学
124 society 20 经济学
125 society 33 法学
312 energy 25 固体与表面
313 physics 16 物理化学
316 energy 25 聚合物研究
321 physics 31 凝聚态物理
322 physics 31 统计物理与复杂系统
323 physics 31 光学与原子物理
325 space 31 天体物理与天文学
331 math 26 数学
341 space 19 大气海洋与气候
342 space 19 地质与古生物
343 space 19 地球物理与测地
344 space 19 矿物岩石与地球化学
345 space 19 地理学
346 ecology 23 水科学
411 engineering 22 生产技术
412 engineering 22 力学与机械工程
422 energy 21 流体力学与热能
431 energy 25 材料工程
432 energy 25 材料科学
441 engineering 22 系统工程
442 computing 22 电气与信息技术
443 computing 17 计算机科学
451 engineering 22 建筑与土木工程
11 arts 12 人文学
12 society 33 社会与行为科学
32 physics 31 物理学
33 math 26 数学
34 space 19 地球科学
41 engineering 22 机械与工业工程
43 energy 25 材料科学与工程
44 computing 17 计算机与信息系统
45 engineering 22 建筑与土木工程
1 society 33 人文与社会科学
4 engineering 22 工程科学
"""
FIELDS = {k: (domain, int(field), label) for line in MAPPING.strip().splitlines()
          for k, domain, field, label in [line.split()]}


def clean(text):
    return ' '.join((text or '').split())


def collect(data):
    rows, seen = [], set()
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for name in sorted(z.namelist()):
            repo = ET.fromstring(z.read(name))[0]
            for elem in repo.iter():
                elem.tag = elem.tag.split('}')[-1]
            modes = {e.text for e in repo.findall('.//dataAccessType')}
            if 'open' not in modes or repo.find('endDate') is not None:
                continue
            assert modes <= MODES.keys()
            rid = repo.findtext('identifiers/re3data')
            assert rid == 'r3d' + Path(name).stem
            title = clean(repo.findtext('repositoryName'))
            subjects = [(e.findtext('subjectId'), clean(e.findtext('subjectName')))
                        for e in repo.findall('subject')]
            if any(k.startswith('2') or k.startswith(('311', '314', '315', '324', '421')) for k, _ in subjects):
                continue
            if re.search(r'crypt|malware|exploit|bioinform|genom|microb|protein|pathogen|virus|virolo|nuclear', title, re.I):
                continue
            # Prefer the most specific mapped code and keep source order on ties.
            candidates = [k for k, _ in subjects if k in FIELDS]
            if not candidates or not title or title.casefold() in seen:
                continue
            domain, field, label = FIELDS[max(candidates, key=len)]
            tags = list(dict.fromkeys(s for k, s in subjects if k in FIELDS and s))[:6]
            rows.append([int(rid[3:]), title, domain, field, label, tags,
                         [v for k, v in MODES.items() if k in modes]])
            seen.add(title.casefold())
    return rows


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--archive', type=Path)
    args = parser.parse_args()
    raw = args.archive.read_bytes() if args.archive else urllib.request.urlopen(SOURCE, timeout=120).read()
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError('Archive differs from the reviewed snapshot.')
    rows = collect(raw)
    OUT.write_text('[\n' + ',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':'))
                                      for row in rows) + '\n]\n', encoding='utf-8', newline='\n')
    print('re3data', len(rows))
