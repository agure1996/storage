# Arabic course content

Builds `src/main/resources/content/ar-SA/en-GB/` (word bank, sentences, dialogues) from these Python files, so the
Arabic is edited in one readable place and the JSON is never written by hand.

| File | What's in it |
|---|---|
| `build_content.py` | The first 136 words, the first 30 sentences, the 9 dialogues; reads the batches below and writes the JSON |
| `words_b1.py` … `words_b8.py` | More words by theme. Each row: MSA with vowel marks, transliteration, English, Khaleeji form (or `None`), its transliteration |
| `sentences_b1.py` … | Example sentences: the bank word they belong to, MSA, English, transliteration, Khaleeji, its transliteration |
| `check_words.py`, `check_sentences.py` | Checks before building: no duplicates, all fields, Arabic letters only, every sentence's word in the bank |
| `egyptian_words.py`, `egyptian_sentences.py` | Egyptian (Cairo) forms, keyed by the MSA text they go with: words that differ, every sentence, most dialogue lines |
| `build_egyptian.py` | Checks the Egyptian forms against the content and writes `dialects/ar-EG.json` |
| `speech_profiles.py` | How locals talk in Khaleeji and Egyptian (greeting replies, forms of address, reactions, blessings, politeness, loanwords, what to avoid) and the Cairo conversation scenes; writes them into `conversation.json` |

```bash
cd tools/arabic-content
python3 check_words.py
python3 build_content.py ../../src/main/resources/content/ar-SA/en-GB
python3 check_sentences.py ../../src/main/resources/content/ar-SA/en-GB/word-bank.json
python3 build_egyptian.py ../../src/main/resources/content/ar-SA/en-GB
python3 speech_profiles.py ../../src/main/resources/content/ar-SA/en-GB/conversation.json
```

**Dialects.** Khaleeji, the default, is in the content files themselves (the `dialect` fields). Every further dialect
has its own file, `dialects/<locale>.json`, keyed by the MSA text; the API lays it over the content when a page asks
for `?dialect=ar-EG`. A text with no entry is said as in MSA. Change an MSA text and its Egyptian key must change too
(build_egyptian.py and CourseContentFilesTest both catch a key that no longer matches).

Rules the content follows:
- **Khaleeji** means Gulf Arabic as shared between Saudi Arabia and the UAE. A form only one country uses (Emirati
  ج → ي as in يدّ, or ريوق for breakfast) is left out; the field is `None` when the Gulf word is the same as MSA.
- **Standard Arabic letters only.** The g sound of Gulf ق is written ق (transliterated g), not گ, so the on-screen
  keyboard, the crossword and word search can use every word.
- **Egyptian** is Cairo Arabic: ج is said g and ق a glottal stop (transliterated g and ʾ) but both are written as in
  MSA; present-tense verbs take the b- prefix (بَكْتِب, I write).
- New words go at the end of a batch (or in a new batch file) so existing words keep their rank.
- Then run `mvn verify` (CourseContentFilesTest) and `py generate_audio.py ar` to record the new words.
