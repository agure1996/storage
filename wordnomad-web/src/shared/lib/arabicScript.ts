/**
 * Small helpers for Arabic script. Arabic is written with consonants and long vowels; the short vowels
 * (and a few other marks, together called harakat or tashkeel) are small signs above or below the letters.
 * Beginners' texts show them; everyday Arabic leaves them out.
 */

/** Short vowels, tanween, shadda, sukun, superscript alef, and the tatweel (stretching) character. */
const HARAKAT = /[ً-ْٰـ]/g;
const ARABIC_LETTER = /[ء-ي]/;

/** The text without vowel marks: "كِتَابٌ" → "كتاب". Everything else is left alone. */
export function stripHarakat(text: string): string {
  return text.replace(HARAKAT, '');
}

/** True when the text contains Arabic letters. */
export function hasArabic(text: string): boolean {
  return ARABIC_LETTER.test(text);
}

/**
 * For comparing answers: no vowel marks, and the hamza forms of alef (أ إ آ) written as plain ا, which learners
 * (and speech recognition) often leave out. "أُرِيدُ" and "اريد" then count as the same word.
 */
export function looseArabic(text: string): string {
  return stripHarakat(text).replace(/[أإآ]/g, 'ا');
}

const TANWEEN = /[\u064B-\u064D]/g; // -an, -un, -in
const SHORT_VOWELS = /[\u064B-\u0650]/g; // tanween and the three short vowels
const TRAILING_MARKS = /[\u064B-\u0652\u0670]*$/;
const ARABIC_WORD = /[\u064B-\u0652\u0670\u0621-\u064A\u0671]+/g;
/** The definite article, with or without a joined و ف ب ك ل in front, or the لل of لِلْ. */
const DEFINITE = /^[\u0648\u0641\u0628\u0643]?(?:\u0627\u0644|\u0627[\u064B-\u0652]*\u0644|\u0644\u0644|\u0644[\u064B-\u0652]*\u0644)/;

/**
 * A short word opening a sentence and cut off by a comma (طب، / يلا، / لا،) is said as part of what follows: alone
 * between two pauses, the voice renders it as a faint crackle ("…هناك؟ طب، الكشري" lost its طب). Dropping that one
 * comma keeps the word in the flow of the phrase.
 */
const SHORT_OPENER = /(^|[.!?؟…—]\s*)([\u064B-\u0652\u0670\u0621-\u064A]{1,6})[،,]\s*/g;

function joinShortOpeners(text: string): string {
  return text.replace(SHORT_OPENER, (match, before: string, word: string) => (stripHarakat(word).length <= 3 ? `${before}${word} ` : match));
}

/**
 * Fully vowelled MSA, made ready to be read aloud the way the course transliterates it and educated speakers say it:
 * without the grammatical case endings. Text-to-speech otherwise reads every case ending and tanween, which sounds
 * stilted, and it garbles tanween: سَيَّارَةٍ came out "sayyārata-tin", جِدًّا "jiddatan".
 * - Tanween is never written: ٌ ٍ are dropped (قَرِيبٌ → qarīb), and so is ً, whose -an the voice adds by itself
 *   where the spelling ends in ا (جِدّا → jiddan, شُكْرا → shukran), as in everyday unvowelled Arabic.
 * - On a final ة every vowel mark goes: قَهْوَةً → qahwa.
 * - A word with the definite article loses its final vowel: السُّوقُ → as-sūq, الْيَوْمَ → al-yawm.
 * - A short word opening a sentence isn't cut off by a comma (see joinShortOpeners).
 * Kept: the endings of other words (أُرِيدُ urīdu, أَنْتَ anta),
 * which can't be dropped without knowing the grammar. Text without vowel marks comes back unchanged.
 * generate_audio.py (wordnomad-tools) applies the same rules, so recordings made ahead of time match.
 */
export function spokenArabic(text: string): string {
  return joinShortOpeners(text).replace(ARABIC_WORD, (word) => {
    const w = word.replace(TANWEEN, '');
    const marks = w.match(TRAILING_MARKS)?.[0] ?? '';
    const stem = w.slice(0, w.length - marks.length);
    if (stem.endsWith('ة') || DEFINITE.test(stem)) return stem + marks.replace(SHORT_VOWELS, '');
    return w;
  });
}
