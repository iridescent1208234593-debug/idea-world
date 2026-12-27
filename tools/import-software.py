"""Build the scientific software atlas. Only --verify-upstream uses the network."""
import argparse
import concurrent.futures
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content"
OUT = CONTENT / "open/software.json"
SOURCES = ROOT / "tools/software-projects.json"
DOMAINS = set("ecology energy space society knowledge learning math physics life computing engineering arts".split())


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def build(projects):
    originals = [read(CONTENT / f"{file}.json") for file in ("earth", "society")]
    nodes = [n for atlas in originals for n in atlas["nodes"]]
    human = read(CONTENT / "open/human.json")["records"]
    targets = {n["id"] for n in nodes + human} - set(read(CONTENT / "open/matches.json"))
    existing = json.dumps([*originals, read(CONTENT / "research-projects.json")]).lower()
    repos = set(re.findall(r"github\.com/([\w.-]+/[\w.-]+)", existing))
    ids, output = set(), []
    for p in projects:
        package, repo = p["package"], p["repo"]
        slug = "sw-" + re.sub(r"[-_.]+", "-", package)
        aliases = {repo.lower(), p.get("previous", repo).lower()}
        if slug in ids or repos & aliases:
            raise ValueError(f"Duplicate package or repository: {package} ({repo})")
        if not (re.fullmatch(r"[a-z0-9][a-z0-9._-]*", package)
                and re.fullmatch(r"[\w.+-]+", p["version"])
                and re.fullmatch(r"[\da-f]{40}", p["revision"])
                and all(re.fullmatch(r"[\w.-]+/[\w.-]+", a) for a in aliases)
                and p["domain"] in DOMAINS and p["license"]):
            raise ValueError(f"Invalid project metadata: {package}")
        ids.add(slug)
        repos.update(aliases)
        links = [{"id": key, "reason": reason} for key, reason in p["links"]]
        if (not links or len({link["id"] for link in links}) != len(links)
                or any(link["id"] not in targets or not link["reason"].strip() for link in links)):
            raise ValueError(f"Invalid links: {package}: {links}")
        output.append({
            "id": slug, "domain": p["domain"], "title": f"{p['en']} · {p['label']}",
            "en": p["en"], "summary": p["summary"], "question": p["question"], "test": p["test"],
            "tags": ["开源软件", p["tag"], package],
            "url": f"https://github.com/{repo}", "by": repo.split("/")[0] + " 及贡献者",
            "license": p["license"], "citation": f"https://pypi.org/project/{package}/{p['version']}/",
            "links": links,
        })
    return output


def verify(p):
    """Recheck pinned release metadata. Upstream descriptions never enter the atlas."""
    package, version = p["package"], p["version"]
    url = f"https://pypi.org/pypi/{package}/{version}/json"
    with urllib.request.urlopen(url, timeout=25) as response:
        info = json.load(response)["info"]
    urls = list((info.get("project_urls") or {}).values()) + [info.get("home_page")]
    repos = {match[1].removesuffix(".git").lower() for u in urls
             if (match := re.match(r"https://github\.com/([\w.-]+/[\w.-]+)", u or ""))}
    declared = info.get("license_expression")
    if (info["version"] != version or p.get("previous", p["repo"]).lower() not in repos
            or declared and declared != p["license"]):
        raise ValueError(f"Release metadata changed for {package}: {version}, {repos}, {declared}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare against the checked-in atlas file")
    parser.add_argument("--verify-upstream", action="store_true", help="Check pinned PyPI release metadata")
    args = parser.parse_args()
    projects = read(SOURCES)["projects"]
    entries = build(projects)
    if args.verify_upstream:
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(verify, projects))
    serialized = json.dumps(entries, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if OUT.read_text(encoding="utf-8") != serialized:
            raise SystemExit("Stale content/open/software.json. Run python tools/import-software.py")
    else:
        OUT.write_bytes(serialized.encode("utf-8"))
    print(f"{len(entries)} projects, {sum(len(e['links']) for e in entries)} related links")


if __name__ == "__main__":
    main()
