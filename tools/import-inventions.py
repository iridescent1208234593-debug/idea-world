"""Refresh the Inventions Map selection and fetch Wikidata labels, using the standard library."""
import argparse
import csv
from hashlib import sha256
import io
import json
from pathlib import Path
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".playwright/upstream"
DEST = ROOT / "content/open/inventions.json"
SOURCE = ("https://raw.githubusercontent.com/Tristan-Hotham/inventions-map/"
          "8f10eeec485e5df39ac96f91f0b1e164b467c5fa/data/inventions_wikidata.csv")
CATEGORIES = {
    "Communication and computing": "计算与通信", "Tools and materials": "工具与材料",
    "Music, images and play": "音乐影像与游戏", "Instruments and measurement": "仪器与测量",
    "Transport": "交通运输", "Writing, numbers and printing": "文字数学与印刷",
    "Energy and machines": "能源与机械", "Medicine and health": "健康与医疗",
    "Home and everyday life": "家居与生活", "Weapons and war": "军事史",
    "Food and farming": "食物与农业",
}


def fetch(url, filename, refresh=False):
    CACHE.mkdir(exist_ok=True, parents=True)
    f = CACHE / filename
    if f.exists() and not refresh:
        return f.read_bytes()
    for attempt in range(4):
        try:
            request = Request(url, headers={
                "User-Agent": "IdeaWorldAtlas/0.3 (https://github.com/iridescent1208234593-debug/idea-world)"})
            with urlopen(request, timeout=35) as response:
                data = response.read()
            if filename.endswith(".json") and "entities" not in json.loads(data):
                raise ValueError("Unexpected API response")
            f.write_bytes(data)
            time.sleep(1)
            return data
        except (OSError, ValueError):
            if attempt == 3:
                raise
            time.sleep(4 * (attempt + 1))


def run(refresh):
    data = fetch(SOURCE, "inventions.csv")
    print("CSV", sha256(data).hexdigest(), flush=True)
    rows = list(csv.DictReader(io.StringIO(data.decode("utf-8-sig"), newline="")))
    assert len(rows) == len({r["wikidata"] for r in rows}) == 1443
    languages = ["zh-hans", "zh-cn", "zh", "zh-hant"]
    out = []
    for offset in range(0, len(rows), 50):
        batch = rows[offset:offset+50]
        params = urlencode(dict(action="wbgetentities", ids="|".join(r["wikidata"] for r in batch),
                                props="labels|descriptions", languages="|".join(languages), format="json"))
        cache = "wd-" + sha256(params.encode()).hexdigest()[:12] + ".json"
        entities = json.loads(fetch("https://www.wikidata.org/w/api.php?" + params, cache, refresh))["entities"]
        for row in batch:
            q = row["wikidata"]
            entity = entities.get(q, {})
            def field(name):
                labels = entity.get(name, {})
                return next((labels[lang]["value"] for lang in languages if lang in labels), "")
            item = dict(id="wd-"+q.lower(), title=field("labels") or row["name"],
                        category=CATEGORIES[row["category"]], url="https://www.wikidata.org/wiki/"+q)
            if row["name"] != item["title"]:
                item["en"] = row["name"]
            if field("descriptions") and field("descriptions") != item["title"]:
                item["summary"] = field("descriptions")
            if row["year"]:
                item["year"] = int(row["year"])
            item["tags"] = [q] + [v.strip() for v in row["inventors"].split(";") if v.strip()][:8]
            out.append(item)
        print(len(out), "records", flush=True)
    DEST.parent.mkdir(exist_ok=True, parents=True)
    DEST.write_text('{"records":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':'))
                    for x in out) + '\n],"links":[]}\n', encoding="utf-8", newline="\n")
    print(len(out), "records with", sum('en' in x for x in out), "localized titles")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true", help="Refresh the Wikidata API cache")
    run(parser.parse_args().refresh)
