"""Download the photo backgrounds for WordNomad: one photo per course (and per dialect where the place differs),
from Wikimedia Commons' Featured pictures only, as sharp 4K (3840 px wide) JPEGs.

Lives in wordnomad-tools; the photos go to ../wordnomad-web/public/backgrounds/, with credits.json next to them
(each photo's title, who took it, its licence and its page). The web app reads credits.json, shows the photo's credit
in the corner and in Settings -> Appearance.

The slots:
    nl      Dutch: the Netherlands
    ar      Arabic, Gulf (Khaleeji) and MSA: the Gulf
    ar-EG   Arabic, Egyptian: Cairo

Ways to run it (from this folder):

    py get_backgrounds.py              for each slot without a photo, download 4 candidates into
                                       ..\\wordnomad-web\\public\\backgrounds\\candidates\\ to choose from
    py get_backgrounds.py --pick nl 2  use candidate 2 for the Dutch slot (it becomes the background)
    py get_backgrounds.py --more nl    4 more candidates for that slot
    py get_backgrounds.py --list       what each slot has now

Quality rules, so nothing on screen is soft or pixelated:
  - only Commons "Featured pictures": the few thousand photos its reviewers judged the very best, sharpness included;
  - the original must be at least 5000 px wide, so the 3840 px copy is a downscale (crisper), never an upscale;
  - a landscape JPEG photo (4:3 to 21:9) under CC0, public domain, CC BY or CC BY-SA; no maps, plans or drawings.
Commons limits how fast one computer may download: when it says "too many requests", the script waits and tries
again by itself. Ctrl+C is safe.
"""
import html, json, os, re, shutil, sys, time, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "wordnomad-web", "public", "backgrounds"))
CANDIDATES = os.path.join(OUT, "candidates")
CREDITS = os.path.join(OUT, "credits.json")
API = "https://commons.wikimedia.org/w/api.php"
AGENT = "WordNomad/1.0 (personal language-learning app; get_backgrounds.py)"  # Wikimedia asks clients to say who they are
WIDTH = 3840
MIN_ORIGINAL = 5000
FEATURED = "incategory:Featured_pictures_on_Wikimedia_Commons"

# slot -> places to search, best first. Each gives the country or city its course is spoken in.
SLOTS = {
    "nl": ["Kinderdijk windmills", "Amsterdam canal", "Zaanse Schans", "Netherlands tulip field", "Utrecht canal"],
    "ar": ["Sheikh Zayed Grand Mosque", "Dubai Creek", "Al Fahidi", "Liwa Oasis dunes", "Muscat", "Doha"],
    "ar-EG": ["Cairo Nile", "Cairo mosque", "Al-Azhar", "Khan el-Khalili", "Giza pyramids"],
}

FREE = re.compile(r"^(cc0|public domain|pd\b|cc by(-sa)? \d)", re.I)
NOT_A_PHOTO = re.compile(r"\b(map|plan|diagram|drawing|logo|sketch|engraving|painting|svg|chart)\b", re.I)


def fetch(url, timeout=60, tries=6):
    """GET a URL. When Commons says "too many requests" (429) or is busy (503), wait as long as it asks (or 20 s, 40 s,
    80 s ...) and try again, instead of giving up."""
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or attempt == tries - 1:
                raise
            ask = e.headers.get("Retry-After", "")
            wait = min(int(ask) if ask.isdigit() else 20 * 2 ** attempt, 300)
            print(f"    Commons says slow down ({e.code}); waiting {wait} s, then trying again...")
            time.sleep(wait)


def get_json(params):
    return json.loads(fetch(API + "?" + urllib.parse.urlencode({**params, "format": "json", "formatversion": "2"})))


def plain(value):
    """Commons metadata is HTML: keep the words."""
    return html.unescape(re.sub(r"<[^>]+>", "", value or "")).strip()


def candidates(slot, skip):
    """Featured pictures for a slot that pass the quality rules, best first, leaving out those in `skip`."""
    seen = set(skip)
    for query in SLOTS[slot]:
        data = get_json({
            "action": "query", "generator": "search", "gsrsearch": f"{query} {FEATURED} filetype:bitmap",
            "gsrnamespace": 6, "gsrlimit": 30, "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata", "iiurlwidth": WIDTH,
            "iiextmetadatafilter": "LicenseShortName|LicenseUrl|Artist|ObjectName",
        })
        for page in sorted(data.get("query", {}).get("pages", []), key=lambda p: p.get("index", 0)):
            title = page["title"]
            info = (page.get("imageinfo") or [{}])[0]
            meta = info.get("extmetadata", {})
            licence = plain(meta.get("LicenseShortName", {}).get("value"))
            w, h = info.get("width", 0), info.get("height", 1)
            if title in seen or info.get("mime") != "image/jpeg" or w < MIN_ORIGINAL or not (1.3 <= w / h <= 2.4):
                continue
            if not FREE.match(licence) or NOT_A_PHOTO.search(title):
                continue
            seen.add(title)
            yield {
                "page": title, "url": info.get("thumburl") or info["url"], "original": f"{w}x{h}",
                "title": plain(meta.get("ObjectName", {}).get("value")) or re.sub(r"^File:|\.\w+$", "", title),
                "artist": plain(meta.get("Artist", {}).get("value")) or "Unknown",
                "licence": licence, "licenceUrl": meta.get("LicenseUrl", {}).get("value"), "source": info.get("descriptionurl"),
            }
        time.sleep(1)


def load(path, empty):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, ValueError):
        return empty


def save(path, value):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, indent=2)


def fetch_candidates(slot, credits, count=4):
    """Downloads `count` new candidates for a slot into candidates/, numbered after any already there."""
    os.makedirs(CANDIDATES, exist_ok=True)
    have = credits.setdefault("candidates", {}).setdefault(slot, [])
    got = 0
    for c in candidates(slot, [x["page"] for x in have]):
        n = len(have) + 1
        file = f"{slot}-{n}.jpg"
        data = fetch(c["url"], timeout=120)
        with open(os.path.join(CANDIDATES, file), "wb") as f:
            f.write(data)
        have.append({**c, "file": file})
        save(CREDITS, credits)
        print(f"  {slot:6} {n}. {c['title'][:56]}  ({c['original']} original, {c['licence']})")
        got += 1
        if got == count:
            break
        time.sleep(3)  # be gentle with Commons
    if got == 0:
        print(f"  {slot:6} no more Featured pictures pass the quality rules")


def pick(slot, n, credits):
    options = credits.get("candidates", {}).get(slot, [])
    if not 1 <= n <= len(options):
        print(f"{slot} has {len(options)} candidate(s); run without --pick first.")
        return
    c = options[n - 1]
    shutil.copyfile(os.path.join(CANDIDATES, c["file"]), os.path.join(OUT, f"{slot}.jpg"))
    credits["slots"][slot] = {k: c[k] for k in ("page", "title", "artist", "licence", "licenceUrl", "source")} | {"file": f"{slot}.jpg"}
    save(CREDITS, credits)
    print(f"  {slot} is now: {c['title']} ({c['artist']}, {c['licence']}). Reload WordNomad to see it.")


def main(args):
    os.makedirs(OUT, exist_ok=True)
    credits = load(CREDITS, {"slots": {}})
    # Only course slots now: older per-scene photos are left on disk but no longer used.
    credits["slots"] = {k: v for k, v in credits.get("slots", {}).items() if k in SLOTS}

    if "--list" in args:
        for slot in SLOTS:
            p = credits["slots"].get(slot)
            n = len(credits.get("candidates", {}).get(slot, []))
            print(f"  {slot:6} {p['title'] + ' (' + p['artist'] + ')' if p else '(none chosen)'}  · {n} candidate(s)")
        return
    if "--pick" in args:
        i = args.index("--pick")
        if len(args) < i + 3 or args[i + 1] not in SLOTS or not args[i + 2].isdigit():
            print("Usage: py get_backgrounds.py --pick <" + "|".join(SLOTS) + "> <number>")
            return
        pick(args[i + 1], int(args[i + 2]), credits)
        return
    if "--more" in args:
        slot = args[args.index("--more") + 1] if len(args) > args.index("--more") + 1 else ""
        if slot not in SLOTS:
            print("Which slot? One of: " + ", ".join(SLOTS))
            return
        fetch_candidates(slot, credits)
        return

    save(CREDITS, credits)
    # Every slot gets candidates once, even one that already has a photo: that photo stays until you --pick.
    todo = [s for s in SLOTS if not credits.get("candidates", {}).get(s)]
    print(f"Downloading candidates for {', '.join(todo) or 'nothing (all slots have candidates)'} into {CANDIDATES}")
    for slot in todo:
        try:
            fetch_candidates(slot, credits)
        except Exception as e:  # one slot's trouble shouldn't stop the rest
            print(f"  {slot:6} failed: {e}")
    print("Done. Look at the candidates, then: py get_backgrounds.py --pick <slot> <number>")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except KeyboardInterrupt:
        print("\nStopped. Run it again to carry on.")
