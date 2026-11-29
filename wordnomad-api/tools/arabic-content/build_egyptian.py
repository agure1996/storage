"""Writes dialects/ar-EG.json: the Egyptian forms laid over the Arabic course (see DialectForms in the API).

    python3 build_egyptian.py ../../src/main/resources/content/ar-SA/en-GB

Checks every key against the content it belongs to, so a typo or an edited MSA text fails here, not silently in the app.
"""
import json
import os
import re
import sys

from egyptian_sentences import LINES, SENTENCES
from egyptian_words import WORDS

ARABIC = re.compile(r'[؀-ۿ]')
PERSIAN = re.compile(r'[گچپژ]')


def forms(rows, known, what):
    out = {}
    for msa, egyptian, translit in rows:
        problems = []
        if msa not in known:
            problems.append('not in the ' + what)
        if msa in out:
            problems.append('listed twice')
        if egyptian == msa:
            problems.append('same as MSA: leave it out')
        if not ARABIC.search(egyptian) or PERSIAN.search(egyptian):
            problems.append('Egyptian must be in standard Arabic letters')
        if not translit or ARABIC.search(translit):
            problems.append('transliteration must be Latin letters')
        if problems:
            sys.exit(f'{what}: {msa}: ' + '; '.join(problems))
        out[msa] = {'text': egyptian, 'transliteration': translit}
    return out


def main(content):
    def read(name):
        with open(os.path.join(content, name), encoding='utf-8') as f:
            return json.load(f)

    words = {w['text'] for w in read('word-bank.json')}
    sentences = [s['text'] for s in read('sentences.json')]
    lines = {line['text'] for d in read('dialogues.json') for line in d['lines']}
    result = {
        'words': forms(WORDS, words, 'word bank'),
        'sentences': forms(SENTENCES, set(sentences), 'sentences'),
        'lines': forms(LINES, lines, 'dialogue lines'),
    }
    missing = [s for s in sentences if s not in result['sentences']]
    if missing:
        sys.exit(f'{len(missing)} sentences have no Egyptian form, e.g. {missing[0]}')
    os.makedirs(os.path.join(content, 'dialects'), exist_ok=True)
    with open(os.path.join(content, 'dialects', 'ar-EG.json'), 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f"ar-EG: {len(result['words'])} words, {len(result['sentences'])} sentences, {len(result['lines'])} lines")


if __name__ == '__main__':
    main(sys.argv[1])
