"""Pre-save native audio for WordNomad: Dutch and Arabic (Standard, Gulf and Egyptian).

Lives in wordnomad-tools; the recordings go to ../wordnomad-audio (one sub-folder per language: nl/, en/, ar/),
which the backend serves at /audio.

Ways to run it (from this folder):

    py generate_audio.py               fetch everything missing, with progress on screen
    py generate_audio.py ar            only Arabic (or: nl, en). Several are fine: py generate_audio.py ar en
    pyw generate_audio.py --background  quiet top-up: a small batch, logged to ../wordnomad-audio/generate.log
                                        (WordNomad.bat and the "at login" task use this)

What gets recorded:
  - phrases.json: the Dutch phrases and English sound-alikes (as before).
  - Arabic: read straight from the course files in ../wordnomad-api/src/main/resources/content/ar-SA/en-GB/.
    Every word, sentence and dialogue line: its "text" (Standard Arabic) with a Saudi voice and its "dialect"
    (Khaleeji) with an Emirati voice. The Egyptian forms in dialects/ar-EG.json get the Egyptian voices.
    Dialogue lines use their speaker's voice (man or woman); everything else the woman's. New Arabic content needs
    no change here: add it to the course files and run this again.

Files that already exist are skipped, so it only fetches what's missing. Ctrl+C is safe.

When Microsoft refuses requests (HTTP 403) several times in a row, the script stops instead of
hammering the service, waits a few hours before trying again, and (at most once a week) updates
the edge-tts package, because an out-of-date edge-tts is the most common cause of constant 403s.
"""
import asyncio, datetime, hashlib, json, os, re, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "wordnomad-audio"))
LOG = os.path.join(OUT, "generate.log")
STATE = os.path.join(OUT, "generate-state.json")

VOICES = {
    "nl-f": "nl-NL-FennaNeural",    # Netherlands Dutch, female
    "nl-c": "nl-NL-ColetteNeural",  # Netherlands Dutch, female
    "nl-m": "nl-NL-MaartenNeural",  # Netherlands Dutch, male
    "en":   "en-GB-SoniaNeural",    # British English, for sound-alike anchors
    "ar-f": "ar-SA-ZariyahNeural",  # Standard Arabic (MSA), female, Saudi voice
    "ar-m": "ar-SA-HamedNeural",    # Standard Arabic (MSA), male, Saudi voice
    "ar-g": "ar-AE-FatimaNeural",   # Gulf (Khaleeji), female, Emirati voice
    "ar-k": "ar-AE-HamdanNeural",   # Gulf (Khaleeji), male, Emirati voice
    "ar-e": "ar-EG-SalmaNeural",    # Egyptian, female
    "ar-s": "ar-EG-ShakirNeural",   # Egyptian, male
}
# Further dialects laid over the Arabic content (dialects/<locale>.json), with their [woman, man] voices.
DIALECT_VOICES = {"ar-EG": ("ar-e", "ar-s")}
ARABIC_CONTENT = os.path.join(HERE, "..", "wordnomad-api", "src", "main", "resources", "content", "ar-SA", "en-GB")
PAUSE = 1.0                  # seconds between requests (gentler than before: fewer 403s)
RETRY_WAIT = [5, 20]         # waits before retrying one phrase
REFUSALS_BEFORE_STOP = 5     # this many 403s in a row = stop for now
COOLDOWN_HOURS = 3           # then don't try again for this long
BACKGROUND_BATCH = 150       # phrases per quiet top-up run
UPGRADE_EVERY_DAYS = 7

BACKGROUND = "--background" in sys.argv
# Optional language filter, e.g. "ar" or "nl en": only those voices' phrases are fetched this run.
ONLY = {a.lower() for a in sys.argv[1:] if not a.startswith("--")}


def say(msg):
    """Print in normal mode; append to generate.log in background mode."""
    if BACKGROUND:
        stamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(f"{stamp}  {msg}\n")
    else:
        print(msg)


def load_state():
    try:
        with open(STATE, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def save_state(state):
    with open(STATE, "w", encoding="utf-8") as f:
        json.dump(state, f)


def upgrade_edge_tts(state):
    """Update edge-tts at most once a week. Old versions are refused by Microsoft with 403."""
    if time.time() - state.get("upgraded_at", 0) < UPGRADE_EVERY_DAYS * 86400:
        return
    say("Updating edge-tts (an old version is the usual cause of repeated 403s)…")
    result = subprocess.run([sys.executable, "-m", "pip", "install", "--upgrade", "--quiet", "edge-tts"],
                            capture_output=True, text=True)
    say("edge-tts updated." if result.returncode == 0 else "Could not update edge-tts: " + result.stderr.strip()[-200:])
    state["upgraded_at"] = time.time()


try:
    import edge_tts
except ImportError:
    sys.exit("edge-tts is not installed. Run:  py -m pip install edge-tts")


def name_for(voice, text):
    """The file's path inside OUT, e.g. "nl/3fa1….mp3": one folder per language (the part of the voice before "-")."""
    return voice.split("-")[0] + "/" + hashlib.sha1(f"{voice}|{text}".encode("utf-8")).hexdigest()[:16] + ".mp3"


def saved(it):
    p = os.path.join(OUT, name_for(it["voice"], it["text"]))
    return os.path.exists(p) and os.path.getsize(p) > 0


def write_index(items):
    index = {f"{it['voice']}|{it['text']}": name_for(it["voice"], it["text"]) for it in items if saved(it)}
    with open(os.path.join(OUT, "index.js"), "w", encoding="utf-8") as f:
        f.write("window.AUDIO = " + json.dumps(index, ensure_ascii=False, indent=0) + ";\n")
    return len(index)


CASE_TANWEEN = re.compile("[\u064B-\u064D]")
SHORT_VOWELS = re.compile("[\u064B-\u0650]")
TRAILING_MARKS = re.compile("[\u064B-\u0652\u0670]*$")
ARABIC_WORD = re.compile("[\u0621-\u064A\u0671\u064B-\u0652\u0670]+")
DEFINITE = re.compile("^[\u0648\u0641\u0628\u0643]?(?:\u0627\u0644|\u0627[\u064B-\u0652]*\u0644|\u0644\u0644|\u0644[\u064B-\u0652]*\u0644)")


SHORT_OPENER = re.compile("(^|[.!?\u061F\u2026\u2014]\\s*)([\u064B-\u0652\u0670\u0621-\u064A]{1,6})[\u060C,]\\s*")
HARAKAT = re.compile("[\u064B-\u0652\u0670\u0640]")


def join_short_openers(text):
    """A short word opening a sentence and cut off by a comma (tab, yalla, la) is said with what follows: alone between
    two pauses the voice renders it as a faint crackle. Same rule as joinShortOpeners in arabicScript.ts."""
    def opener(m):
        return f"{m.group(1)}{m.group(2)} " if len(HARAKAT.sub("", m.group(2))) <= 3 else m.group(0)
    return SHORT_OPENER.sub(opener, text)


def spoken_arabic(text):
    """Arabic as it is read aloud: without case endings (no tanween at all, so the voice says -an itself, no vowel on
    a final taa marbuta or after the definite article). Keep in step with spokenArabic in wordnomad-web (src/shared/lib/arabicScript.ts):
    the web app looks recordings up by this text."""
    def word(m):
        w = CASE_TANWEEN.sub("", m.group(0))
        marks = TRAILING_MARKS.search(w).group(0)
        stem = w[: len(w) - len(marks)]
        if stem.endswith("\u0629") or DEFINITE.match(stem):
            return stem + SHORT_VOWELS.sub("", marks)
        return w
    return ARABIC_WORD.sub(word, join_short_openers(text))


def arabic_items():
    """Every Arabic text in the course files (see the top of this file)."""
    found = []

    def add(entry, male=False):
        if isinstance(entry.get("text"), str) and entry["text"].strip():
            found.append({"voice": "ar-m" if male else "ar-f", "text": spoken_arabic(entry["text"].strip())})
        if isinstance(entry.get("dialect"), str) and entry["dialect"].strip():
            found.append({"voice": "ar-k" if male else "ar-g", "text": spoken_arabic(entry["dialect"].strip())})

    if not os.path.isdir(ARABIC_CONTENT):
        return []
    male_lines = set()  # dialogue lines said by a man, so their dialect forms get a man's voice too
    for name in sorted(os.listdir(ARABIC_CONTENT)):
        if not name.endswith(".json"):
            continue
        with open(os.path.join(ARABIC_CONTENT, name), encoding="utf-8") as f:
            data = json.load(f)
        for entry in data if isinstance(data, list) else []:
            if "lines" in entry and "speakers" in entry:          # a dialogue: each line in its speaker's voice
                voices = [str(sp.get("voice", "")).upper() for sp in entry["speakers"]]
                for line in entry["lines"]:
                    who = line.get("speaker", 0)
                    male = 0 <= who < len(voices) and voices[who] == "MALE"
                    if male:
                        male_lines.add(line.get("text"))
                    add(line, male=male)
            else:                                                 # a word or a sentence
                add(entry)
    for locale, (woman, man) in DIALECT_VOICES.items():
        path = os.path.join(ARABIC_CONTENT, "dialects", locale + ".json")
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            forms = json.load(f)
        for kind in ("words", "sentences", "lines"):
            for standard, form in forms.get(kind, {}).items():
                found.append({"voice": man if kind == "lines" and standard in male_lines else woman, "text": spoken_arabic(form["text"].strip())})
    unique = {(it["voice"], it["text"]): it for it in found}
    return list(unique.values())


def all_items():
    """Everything there should be a recording for (all languages; the index lists all of them)."""
    with open(os.path.join(HERE, "phrases.json"), encoding="utf-8") as f:
        items = json.load(f)
    return items + arabic_items()


def wanted(it):
    """True when this phrase's language is in this run's filter (or there is no filter)."""
    return not ONLY or it["voice"].split("-")[0] in ONLY


class Refused(Exception):
    pass


async def fetch(text, voice, path):
    """Returns None on success, or a short reason. Raises Refused on a 403."""
    for attempt in range(len(RETRY_WAIT) + 1):
        try:
            await edge_tts.Communicate(text, VOICES[voice]).save(path)
            return None
        except Exception as e:
            if os.path.exists(path) and os.path.getsize(path) == 0:
                os.remove(path)
            if "403" in str(e):
                raise Refused()
            if attempt == len(RETRY_WAIT):
                return "timed out" if "timeout" in str(e).lower() else type(e).__name__
            await asyncio.sleep(RETRY_WAIT[attempt])


async def run(todo):
    new = failed = refusals_in_a_row = 0
    start = time.time()
    for i, it in enumerate(todo, 1):
        path = os.path.join(OUT, name_for(it["voice"], it["text"]))
        os.makedirs(os.path.dirname(path), exist_ok=True)
        try:
            err = await fetch(it["text"], it["voice"], path)
            refusals_in_a_row = 0
        except Refused:
            refusals_in_a_row += 1
            err = "refused (403)"
            if refusals_in_a_row >= REFUSALS_BEFORE_STOP:
                return new, failed, True
        if err:
            failed += 1
            if not BACKGROUND:
                print(f"  skipped {it['text']!r} [{it['voice']}]: {err}")
        else:
            new += 1
        if not BACKGROUND and (i % 50 == 0 or i == len(todo)):
            print(f"  {i}/{len(todo)} done ({(time.time() - start) / 60:.1f} min)")
        await asyncio.sleep(PAUSE)
    return new, failed, False


def main():
    os.makedirs(OUT, exist_ok=True)
    state = load_state()
    if BACKGROUND and time.time() < state.get("cooldown_until", 0):
        return  # Microsoft refused us recently; try again later, quietly

    items = all_items()
    todo = [it for it in items if wanted(it) and not saved(it)]
    if not todo:
        write_index(items)
        if not BACKGROUND:
            print(f"All {len(items)} phrases are already saved.")
        return
    if BACKGROUND:
        todo = todo[:BACKGROUND_BATCH]
    scope = f" ({', '.join(sorted(ONLY))} only)" if ONLY else ""
    say(f"{len(items)} phrases, {len(items) - len([i for i in items if not saved(i)])} saved, fetching {len(todo)} now{scope}.")

    new = failed = 0
    stopped = False
    try:
        new, failed, stopped = asyncio.run(run(todo))
    except KeyboardInterrupt:
        say("Stopped. Progress is saved.")
    finally:
        total = write_index(items)
        if stopped:
            state["cooldown_until"] = time.time() + COOLDOWN_HOURS * 3600
            say(f"Microsoft refused {REFUSALS_BEFORE_STOP} requests in a row, so stopping for {COOLDOWN_HOURS} hours.")
            upgrade_edge_tts(state)
        save_state(state)
        say(f"Saved: {total} of {len(items)}. New this run: {new}. Skipped: {failed}.")
        if not BACKGROUND:
            print("Refresh WordNomad to use the new audio.")


if __name__ == "__main__":
    main()
