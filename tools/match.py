"""Resolve unique exact titles across invention registers, preserving each dated record."""
from collections import defaultdict
import json
from pathlib import Path
import re
import unicodedata

OPEN = Path(__file__).resolve().parents[1] / "content/open"


def norm(s):
    s = unicodedata.normalize("NFKC", s).lower()
    return " ".join(re.sub(r"[–‐‑-]", " ", s).split())


def read(name):
    return json.loads((OPEN / (name + ".json")).read_text(encoding="utf8"))["records"]


def aliases():
    groups = defaultdict(list)
    for name in ["polytech", "human", "inventions", "techtree"]:
        for row in read(name):
            if row.get("catalogueOnly") or row.get("status", "history") != "history":
                continue
            key = norm(row.get("en", row["title"]))
            if len(key) < 4:
                continue
            groups[key].append(row)
    result = {}
    for key, rows in groups.items():
        if len(rows) < 2 or len({r["id"][:2] for r in rows}) != len(rows):
            continue
        dates = [r["year"] for r in rows if "year" in r]
        if dates and max(dates) - min(dates) > 80:
            continue
        target = rows[0]["id"]
        # Identical English glosses may mean different scopes: process vs
        # product, a specific prototype vs a family of devices, etc.
        if target in {
            "pt-bomb", "pt-movable-type-printing", "pt-rotary-kiln", "pt-espresso-machine",
            "pt-hepatitis-b-recombinant-vaccine", "pt-railway-air-brake", "pt-giffard-airship",
            "pt-electromechanical-relay", "pt-basic-oxygen-steelmaking", "pt-lego-brick",
            "pt-autoclave", "pt-polyester-fiber", "pt-vulcanized-rubber", "pt-paper-machine",
            "pt-compact-disc", "pt-laser", "pt-autonomous-driving-lidar", "pt-worldwideweb-browser",
            "pt-wind-turbine-electric", "pt-tunnelling-shield", "pt-vacuum-diode", "pt-sewing-needle"
        }:
            continue
        for record in rows[1:]:
            result[record["id"]] = target
    return result


if __name__ == "__main__":
    result = aliases()
    (OPEN / "matches.json").write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2) + "\n",
                                       encoding="utf-8", newline="\n")
    print(len(result), "aliases for", len(set(result.values())), "multi-source entries")
