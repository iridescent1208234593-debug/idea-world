"""Pinned public history of knowledge and prize datasets. Python >= 3.10, no dependencies."""
import csv
import hashlib
import io
import json
from collections import defaultdict
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".playwright/upstream"
OPEN = ROOT / "content/open"
HISTORY = "Enkerli/KnowledgeEcosystems/a6d69c5f12b59fdb0161c56d86da18530d3c4b3a"
PRIZES = "datasets/nobel-prizes/46e70bfcfeba0f8768f6e7a1df7155f39d9893ce"
FIELDS = {
    "Chemistry": ("chemistry", "化学奖"), "Physics": ("physics", "物理学奖"),
    "Literature": ("literature", "文学奖"), "Economic Sciences": ("economic-sciences", "经济学奖"),
    "Physiology or Medicine": ("medicine", "生理学或医学奖"), "Peace": ("peace", "和平奖")
}
TRACKS = {"Disciplines": "学科演变", "Institutions": "学术机构", "Knowledge Regimes": "知识传播与制度"}


def verified(url, name, sha):
    CACHE.mkdir(exist_ok=True, parents=True)
    path = CACHE / name
    if not path.exists():
        data = urlopen("https://raw.githubusercontent.com/" + url, timeout=35).read()
        path.write_bytes(data)
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != sha:
        raise ValueError("Unexpected source file " + name)
    return data.decode("utf-8-sig")


def write(name, records, links):
    def lines(rows):
        return ",\n".join(json.dumps(v, ensure_ascii=False, separators=(",", ":")) for v in rows)
    text = '{"records":[\n' + lines(records) + '\n],"links":[\n' + lines(links) + '\n]}\n'
    (OPEN / (name + ".json")).write_text(text, encoding="utf-8", newline="\n")
    print(name, len(records), len(links))


def awards():
    data = verified(PRIZES + "/data/nobel-awards.csv", "nobel-awards.csv",
                    "80a2f3458e5d04d6e7c466f51f2018fa81a2b7a1d0774a162426b830b1f6cb93")
    by_event = defaultdict(list)
    for row in csv.DictReader(io.StringIO(data, newline="")):
        by_event[row["year"], row["category"]].append(row)
    out = []
    for (year, field), rows in by_event.items():
        slug, category = FIELDS[field]
        names = [row["name"] for row in rows]
        reasons = defaultdict(list)
        for row in rows:
            reasons[row["motivation"]].append(row["name"])
        title = ("瑞典央行经济学奖" if slug == "economic-sciences" else "诺贝尔" + category)
        out.append(dict(id=f"np-{slug}-{year}", title=year + " 年" + title, category=category,
                        year=int(year), dateLabel=year + " 年（授奖）", tags=names,
                        url=f"https://www.nobelprize.org/prizes/{slug}/{year}/summary/",
                        summary="\n".join("、".join(winners) + " · " + reason
                                          for reason, winners in reasons.items())))
    assert len(out) == 639 and sum(len(n["tags"]) for n in out) == 1036
    write("awards", out, [])


def knowledge():
    data = json.loads(verified(HISTORY + "/data.json", "ecosystems.json",
                      "93008ba2573af47956c2ed7bb25e82f3778e1f2e0070d33edd042f1e3b3c1e06"))
    translations = json.loads((OPEN / "knowledge-zh.json").read_text(encoding="utf-8-sig"))
    assert set(translations) == {item["id"] for item in data} and all(translations.values())
    records, pairs = [], set()
    original = (CACHE / 'ecosystems.json').read_text(encoding='utf-8')
    repo, rev = HISTORY.rsplit('/', 1)
    for row in data:
        code = row["id"]
        # GitHub line addresses refer to the pinned JSON. The data may contain a number of dates.
        line = original[:original.index('"id": "' + code + '"')].count("\n") + 1
        url = "https://github.com/" + repo + "/blob/" + rev + "/data.json#L" + str(line)
        tags = [row["category"], row["region"], *row.get("tags", [])]
        records.append(dict(id="ke-"+code, title=translations[code], en=row["title"],
                           category=TRACKS[row["track"]], url=url, year=row["start"],
                           summary=("" if row["description"].startswith(("Canonical", "Proposed", "Seeded", "Reconstructed"))
                                    else row["description"]), tags=list(dict.fromkeys(t for t in tags if t))))
        for other in row["links"]:
            if code != other:
                pairs.add(tuple(sorted(["ke-"+code, "ke-"+other])) + ("related",))
    write("knowledge", records, sorted(pairs))


if __name__ == "__main__":
    awards()
    knowledge()
