"""Checks the example sentences: each word is in the bank (exact text), one sentence per word, all fields, Arabic only."""
import json, re, sys, glob, importlib.util
bank = {e['text'] for e in json.load(open(sys.argv[1]))}
src = open('build_content.py').read()
base = eval(src[src.index('S = ['):src.index('\n]\n', src.index('S = ['))+2][4:])
batches = []
for path in sorted(glob.glob('sentences_b*.py')):
    spec = importlib.util.spec_from_file_location(path[:-3], path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    batches.append((path, m.S))
ARABIC = re.compile(r'^[ء-غف-يً-ْٰ ،؟.!]+$')
seen, problems = {}, []
for name, rows in [('base', base)] + batches:
    for w, t, en, tr, d, dtr in rows:
        if w not in bank: problems.append(f'{name}: word not in bank: {w}')
        if w in seen: problems.append(f'{name}: second sentence for {w} (also {seen[w]})')
        seen[w] = name
        for label, v in (('text', t), ('dialect', d)):
            if not ARABIC.match(v): problems.append(f'{name}: odd characters in {label} of {w}: {v!r}')
            if not re.search(r'[.؟!?]$', v): problems.append(f'{name}: {label} of {w} has no end mark')
        if not (en and tr and dtr): problems.append(f'{name}: missing field for {w}')
print('\n'.join(problems) or 'OK', f'\n{len(seen)} sentences')
