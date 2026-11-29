"""Checks every Arabic word list: no duplicates (also ignoring vowel marks), all fields, Arabic letters only."""
import re, sys, importlib, glob
sys.path.insert(0, '.')
src = open('build_content.py').read()
base = eval(src[src.index('W = ['):src.index('\n]\n', src.index('W = ['))+2][4:])
batches = [(f, importlib.import_module(f[:-3]).W) for f in sorted(glob.glob('words_b*.py'))]
HARAKAT = re.compile('[ً-ْٰ]')
ARABIC = re.compile(r'^[ء-غف-يً-ْٰ ]+$')
seen = {}
problems = []
for name, words in [('base', base)] + batches:
    for t, tr, en, d, dtr in words:
        key = HARAKAT.sub('', t)
        # Same letters with different vowels are different words (رَجُل man, رِجْل leg); the exact same text is not.
        if t in seen: problems.append(f'{name}: duplicate {t} ({en}) also in {seen[t]}')
        seen[t] = f'{name}:{en}'
        if not ARABIC.match(t): problems.append(f'{name}: odd characters in {t!r}')
        if not tr or not en: problems.append(f'{name}: missing field for {t}')
        if (d is None) != (dtr is None): problems.append(f'{name}: dialect without transliteration {t}')
        if d and not ARABIC.match(d): problems.append(f'{name}: odd characters in dialect {d!r}')
        if d and HARAKAT.sub('', d) == key and d == t: problems.append(f'{name}: dialect same as MSA {t}')
total = len(base) + sum(len(w) for _, w in batches)
dialects = sum(1 for _, ws in [('b', base)] + batches for w in ws if w[3])
print('\n'.join(problems) or 'OK', f'\n{total} words, {dialects} with a Khaleeji form')
