"""Génère data/xref.json : liens croisés entre parties, vidéos, bibliothèque et annuaire.

Usage : python tools/build_xref.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def load(name):
    p = DATA / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def main():
    parties = load("parties.json").get("events", [])
    news = load("news.json").get("items", [])
    library = load("library.json").get("items", [])
    links = load("links.json").get("categories", [])

    party_sites = {}
    for cat in links:
        if cat.get("id") == "parties":
            for l in cat.get("links", []):
                if l.get("name") and l.get("url"):
                    party_sites[l["name"].lower()] = l["url"]

    videos = [i for i in news if i.get("kind") == "video"]
    by_party = {}

    for ev in parties:
        eid = ev.get("id", "")
        name = ev.get("name", "")
        year = (ev.get("start") or "")[:4]
        if not eid or not name:
            continue
        # Slug de série depuis l'URL demoparty.net (/serie/edition)
        parts = [p for p in (ev.get("url") or "").split("/") if p]
        series = parts[-2].replace("-", " ") if len(parts) >= 2 else ""
        base_name = re.sub(r"\s*#?\d{2,4}.*$", "", name).strip()
        keys = {base_name.lower()} if len(base_name) >= 4 else ({series.lower()} if len(series) >= 4 else set())

        site = party_sites.get(base_name.lower()) or party_sites.get(series.lower())
        vids = []
        for v in videos:
            vt = (v.get("title") or "").lower()
            if year and year in vt and any(re.search(r"\b" + re.escape(k) + r"\b", vt) for k in keys):
                vids.append({"title": v["title"], "url": v["url"]})
        libs = []
        for l in library:
            lt = ((l.get("title") or "") + " " + (l.get("fr") or "")).lower()
            if year and year in lt and any(re.search(r"\b" + re.escape(k) + r"\b", lt) for k in keys):
                libs.append({"title": l["title"], "url": l["url"]})

        if site or vids or libs:
            entry = {}
            if site and not ev.get("website"):
                entry["site"] = site
            if vids:
                entry["videos"] = vids[:5]
            if libs:
                entry["library"] = libs[:3]
            if entry:
                by_party[eid] = entry

    out = {"by_party": by_party}
    (DATA / "xref.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"xref.json écrit : {len(by_party)} parties reliées.")


if __name__ == "__main__":
    main()
