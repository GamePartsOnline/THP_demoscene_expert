"""Vérification mensuelle des liens de data/links.json et data/library.json.

Effectue une requête HEAD (ou GET léger si 405/403) avec User-Agent poli et pause de 0,5 s.
Écrit data/links-health.json sans échouer sur les pare-feux anti-robots (rapport informatif).
"""
import datetime as dt
import json
import pathlib
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
UA = {"User-Agent": "NextEffect-link-checker/1.0 (verification mensuelle non commerciale)"}


def check_url(url):
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(url, headers=UA, method=method)
            with urllib.request.urlopen(req, timeout=12) as r:
                return r.status, None
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (403, 405, 501):
                continue
            return e.code, str(e.reason)
        except Exception as e:
            return 0, str(e)
    return 0, "Unknown"


def main():
    urls = []
    links = json.loads((DATA / "links.json").read_text(encoding="utf-8"))
    for c in links.get("categories", []):
        for l in c.get("links", []):
            urls.append(("links.json", l.get("name", ""), l.get("url", "")))
    lib = json.loads((DATA / "library.json").read_text(encoding="utf-8"))
    for i in lib.get("items", []):
        urls.append(("library.json", i.get("title", ""), i.get("url", "")))

    broken = []
    for src, name, url in urls:
        if not url.startswith("http"):
            continue
        code, err = check_url(url)
        if code == 0 or code >= 400:
            broken.append({"file": src, "name": name[:80], "url": url, "status": code, "error": err})
        time.sleep(0.5)

    report = {
        "checked": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "total_checked": len(urls),
        "broken_count": len(broken),
        "broken": broken,
    }
    (DATA / "links-health.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(urls)} liens vérifiés, {len(broken)} à contrôler.")


if __name__ == "__main__":
    main()
