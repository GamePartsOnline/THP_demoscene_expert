"""Veille des demoparties : lit le calendrier public de demoparty.net
et écrit data/parties.json (journal de bord affiché par journal.html).

Usage : python tools/veille_parties.py
Ne modifie que data/parties.json et img/flags/. Respecte le robots.txt de
demoparty.net (Crawl-delay : 5 secondes entre deux pages). Le flux iCal officiel
(/demoparties.ical) ajoute le site officiel des prochaines parties.
"""
import datetime as dt
import html
import json
import pathlib
import re
import time
import urllib.error
import urllib.request

BASE = "https://www.demoparty.net"
YEARS = [dt.date.today().year, dt.date.today().year + 1]  # année en cours et suivante
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "parties.json"
UA = {"User-Agent": "NextEffect-demoscene-journal/1.0 (veille non commerciale)"}

ROW = re.compile(r'<tr id="([^"]+)" class="event-row[^"]*">(.*?)</tr>', re.S)
DATE = re.compile(r'class="deco-none event-date" title="([^"]+)"')
HREF = re.compile(r'<a href="(/[^"]+)" class="deco-none event-date"')
NAME = re.compile(r'<span class="event-name[^"]*">(.*?)</span>', re.S)
COUNTRY = re.compile(r'circle-flags/([a-z-]+)\.svg"[^>]*title="([^"]+)"')
PLACE = re.compile(r'class="event-place[^"]*">(.*?)</div>', re.S)
PILLS = re.compile(r'status-pill-([a-z-]+)')
ONLINE = re.compile(r'online', re.I)

MONTHS = {m: i for i, m in enumerate(
    ["january", "february", "march", "april", "may", "june", "july",
     "august", "september", "october", "november", "december"], 1)}


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def parse_dates(title, year):
    """'4th - 6th December 2026' ou '30th April - 3rd May 2026' -> (début, fin) ISO."""
    t = re.sub(r"(\d+)(st|nd|rd|th)", r"\1", title.lower())
    parts = [p.strip() for p in t.split("-")]
    end = parts[-1].split()
    end_day, end_month = int(end[0]), MONTHS[end[1]]
    end_year = int(end[2]) if len(end) > 2 else year
    start = parts[0].split()
    start_day = int(start[0])
    start_month = MONTHS[start[1]] if len(start) > 1 else end_month
    start_year = int(start[2]) if len(start) > 2 else end_year
    return (dt.date(start_year, start_month, start_day).isoformat(),
            dt.date(end_year, end_month, end_day).isoformat())


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def parse_row(ev_id, body, year):
    d, h, n = DATE.search(body), HREF.search(body), NAME.search(body)
    if not (d and h and n):
        return None
    try:
        start, end = parse_dates(d.group(1), year)
    except (KeyError, ValueError, IndexError):
        return None
    place = PLACE.search(body)
    country = COUNTRY.search(body)
    # La salle est dans <span class="event-venue"> : on ne garde que la ville
    city = clean(re.sub(r'<span class="event-venue">.*?</span>', "", place.group(1), flags=re.S)) if place else ""
    return {
        "id": ev_id,
        "name": clean(n.group(1)),
        "start": start,
        "end": end,
        "cc": country.group(1).upper() if country else "",  # code pays ISO, traduit à l'affichage
        "country": country.group(2) if country else "",
        "city": city,
        "online": bool(ONLINE.search(city)) or not country,
        "status": sorted(set(PILLS.findall(body)) - {"new", "pill"}),  # online, rescheduled...
        "url": BASE + h.group(1),
    }


FLAGS = OUT.parent.parent / "img" / "flags"
FLAG_SRC = "https://cdn.jsdelivr.net/gh/HatScripts/circle-flags@gh-pages/flags/{}.svg"  # licence MIT


def ensure_flags(codes):
    """Télécharge une seule fois les drapeaux manquants (SVG ronds, hébergés sur le site)."""
    FLAGS.mkdir(parents=True, exist_ok=True)
    if not (FLAGS / "LICENSE").exists():
        (FLAGS / "LICENSE").write_text(fetch("https://cdn.jsdelivr.net/gh/HatScripts/circle-flags/LICENSE"), encoding="utf-8")
    for cc in sorted(codes):
        path = FLAGS / f"{cc}.svg"
        if path.exists() or not re.fullmatch(r"[a-z]{2}(-[a-z]+)?", cc):
            continue
        try:
            svg = fetch(FLAG_SRC.format(cc))
            if svg.lstrip().startswith("<svg") and "<script" not in svg.lower():
                path.write_text(svg, encoding="utf-8")
        except urllib.error.URLError:
            pass  # pas de drapeau : le journal affiche seulement le nom du pays


def add_official_sites(events):
    """Ajoute le site officiel (champ URL du flux iCal) aux parties trouvées, par nom et date."""
    try:
        ical = fetch(BASE + "/demoparties.ical")
    except urllib.error.URLError:
        return
    ical = ical.replace("\r\n", "\n")
    ical = re.sub(r"\n[ \t]", "", ical)  # lignes repliées du format iCal
    by_key = {(e["name"].lower(), e["start"].replace("-", "")): e for e in events.values()}
    for block in ical.split("BEGIN:VEVENT")[1:]:
        name = re.search(r"^SUMMARY:(.+)$", block, re.M)
        start = re.search(r"^DTSTART[^:]*:(\d{8})", block, re.M)
        url = re.search(r"^URL[^:]*:(https?://\S+)$", block, re.M)
        if name and start and url:
            ev = by_key.get((name.group(1).strip().replace("\\,", ",").lower(), start.group(1)))
            if ev:
                ev["website"] = url.group(1).strip()


def main():
    events = {}
    for year in YEARS:
        for num in range(1, 30):  # pages de 30 parties, arrêt à la première page vide
            try:
                rows = ROW.findall(fetch(f"{BASE}/year/{year}?page={num}"))
            except urllib.error.HTTPError as e:
                if e.code == 404:  # au-delà de la dernière page
                    break
                raise
            time.sleep(5)  # Crawl-delay demandé par robots.txt
            if not rows or all(r[0] in events for r in rows):
                break
            for ev_id, body in rows:
                ev = parse_row(ev_id, body, year)
                if ev:
                    events[ev_id] = ev
    # La page d'accueil liste aussi les parties en cours, absentes des pages par année
    this_year = dt.date.today().year
    for ev_id, body in ROW.findall(fetch(BASE + "/")):
        ev = parse_row(ev_id, body, this_year)
        if ev and ev_id not in events:
            events[ev_id] = ev
    add_official_sites(events)
    today = dt.date.today().isoformat()
    min_archive = f"{dt.date.today().year - 1}-01-01"
    old_events = []
    if OUT.exists():
        old_events = json.loads(OUT.read_text(encoding="utf-8")).get("events", [])
        # Garde-fou : ne pas vider les parties à venir si la source renvoie une page vide ou anti-robot
        old_future = sum(1 for e in old_events if e.get("end", "") >= today)
        new_future = sum(1 for e in events.values() if e.get("end", "") >= today)
        if old_future >= 4 and new_future < max(1, old_future // 2):
            raise SystemExit(f"Seulement {new_future} parties à venir (contre {old_future}) : fichier conservé tel quel.")
        # Conserve les parties passées récentes absentes de la nouvelle lecture (passage d'année)
        for ev in old_events:
            if ev["id"] not in events and ev.get("end", "") < today and ev.get("start", "") >= min_archive:
                ev["archived"] = True
                events[ev["id"]] = ev
    ensure_flags({e["cc"].lower() for e in events.values() if e["cc"]})
    data = {
        "source": BASE,
        "checked": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "events": sorted(events.values(), key=lambda e: (e["start"], e["name"])),
    }
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(data['events'])} parties enregistrées dans {OUT}")


if __name__ == "__main__":
    main()
