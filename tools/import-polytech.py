"""Rebuild the Polytech Tree index. See docs/sources/polytech.md for attribution."""

import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import quote
from urllib.request import urlopen

REVISION = "51d6e1f5141e8487227dc48871e05032d226d0b4"
REPO = "secwind7/polytech-tree"
SHA256 = {
    "techs.json": "6aa7e6daa99258d76190c57d457bf7bcd5a143ab5470c7478c160e7048cb9ca2",
    "categories.json": "d5c516a35c4068e084443335ac5ec129073ce85e3b846f6303db44f1b69a489e",
    "eras.json": "7bb87bc3f36e136e64393298d07928c344d7d9ce475498ff74e10bef8d7ff644",
}
DEST = Path(__file__).resolve().parents[1] / "content" / "open" / "polytech.json"
# Keep the source's distinction between a chosen sort year and a dated event.
BASIS = {
    "batch_asserted": "编者定年",
    "exact": "上游标为确年",
    "century": "按世纪估年",
    "circa": "约年",
    "decade": "按十年估算",
    "convention_floor": "取时代起点",
    "scholarly_disputed": "定年有争议",
    "range_midpoint": "取区间中点",
}


def read(name, directory):
    if directory is None:
        url = f"https://raw.githubusercontent.com/{REPO}/{REVISION}/data/{name}"
        with urlopen(url, timeout=45) as response:
            raw = response.read()
    else:
        raw = (directory / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA256[name]:
        raise ValueError(f"{name}: expected original bytes at {REVISION}")
    return json.loads(raw)


def identifier(raw):
    if not re.fullmatch(r"[a-z0-9]+(?:_[a-z0-9]+)*", raw):
        raise ValueError(f"Unexpected Polytech identifier: {raw!r}")
    return "pt-" + raw.replace("_", "-")


def source_url(wiki):
    if not wiki:
        return f"https://github.com/{REPO}/blob/{REVISION}/data/techs.json"
    return "https://en.wikipedia.org/wiki/" + quote(wiki.replace(" ", "_"), safe="/:")


def date_label(year):
    return f"公元前{-year}年" if year < 0 else f"{year}年"


def chronology(item):
    basis, span = item["year_basis"], item["year_span"]
    if span:
        dates = "至".join(map(date_label, span))
        return dates + ("（定年有争议）" if basis == "scholarly_disputed" else "")
    year = date_label(item["year"])
    if basis == "circa":
        return "约" + year
    if basis == "exact":
        return year
    return f"{year}（{BASIS[basis]}）"


def convert(techs, categories, eras):
    categories = {c["id"]: c["name"] for c in categories}
    eras = {e["id"]: e["name"] for e in eras}
    ids = {t["id"]: identifier(t["id"]) for t in techs}
    if len(set(ids.values())) != len(techs):
        raise ValueError("Duplicate IDs after normalization")

    records, requires, related = [], [], set()
    for item in techs:
        key = ids[item["id"]]
        if type(item["year"]) is not int or not item["name"] or not item["nameEn"]:
            raise ValueError(f"Missing title or sort year: {key}")
        tags = [eras[item["era"]], item["kind"]]
        tags.extend(item["aliases"])

        # Explicit whitelist. In particular, never include the CC BY-SA desc field.
        records.append({
            "id": key,
            "title": item["name"],
            "en": item["nameEn"],
            "category": categories[item["category"]],
            "year": item["year"],
            "dateLabel": chronology(item),
            "url": source_url(item["wikiEn"]),
            "tags": list(dict.fromkeys(tags)),
        })
        for parent in item["prereqs"]:
            requires.append((key, ids[parent], "requires"))
        for peer in item["related"]:
            related.add(tuple(sorted((key, ids[peer]))))

    # A prerequisite already connects both entries. Retain the stronger directed edge.
    for a, b, _ in requires:
        related.discard(tuple(sorted((a, b))))
    links = requires + [(a, b, "related") for a, b in related]
    if any(a == b for a, b, _ in links) or len(set(links)) != len(links):
        raise ValueError("Self-link or duplicate edge")
    records.sort(key=lambda r: (r["year"], r["id"]))
    return records, sorted(links)


def rows(items):
    return ",\n".join(json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in items)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, help="Local unmodified data/ at the pinned revision")
    parser.add_argument("--check", action="store_true", help="Compare against the checked-in index only")
    args = parser.parse_args()
    records, links = convert(*(read(name, args.data_dir) for name in SHA256))
    output = '{"records":[\n' + rows(records) + '\n],"links":[\n' + rows(links) + '\n]}\n'
    if args.check:
        if not DEST.exists() or DEST.read_text(encoding="utf-8") != output:
            raise SystemExit("Index missing or stale. Rebuild with tools/import-polytech.py")
    else:
        DEST.parent.mkdir(parents=True, exist_ok=True)
        DEST.write_bytes(output.encode("utf-8"))
    print(f"Polytech Tree: {len(records)} records, {len(links)} links")


if __name__ == "__main__":
    main()
