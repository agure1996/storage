/**
 * Comparing what someone typed or said with what was expected. Forgiving about case, punctuation and spacing;
 * strict about letters. Used by practice, pronunciation and listening.
 */
import { looseArabic } from './arabicScript';

/**
 * Lowercase, punctuation to spaces, single spaces. "Hoe gaat 't?" → "hoe gaat t".
 * Arabic: vowel marks are ignored and أ إ آ count as ا (see looseArabic), and Arabic punctuation (، ؟ ؛) is punctuation.
 */
export function normalise(text: string): string {
  return looseArabic(text.normalize('NFC'))
    .toLowerCase()
    .replace(/[.,!?;:"“”'’()¿¡…،؟؛-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Edit distance: how many letters must be added, removed or changed to turn one text into the other. */
export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}

/** 1 for the same text, 0 for nothing in common, after normalising both. */
export function similarity(a: string, b: string): number {
  const x = normalise(a);
  const y = normalise(b);
  if (!x && !y) return 1;
  return 1 - editDistance(x, y) / Math.max(x.length, y.length);
}

/**
 * The accepted English answers for a meaning like "to work / to function (a machine)":
 * split on "/", ",", ";" and " or ", without brackets or a leading to/the/a/an.
 */
export function meaningOptions(meaning: string): string[] {
  return meaning
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .split(/[/,;]| or /)
    .map((s) => s.replace(/^\s*(to|the|a|an)\s+/, '').replace(/[.!?]/g, '').trim())
    .filter(Boolean);
}

/** Whether a typed English answer matches a word's meaning (small typos allowed). */
export function meaningMatches(meaning: string, answer: string): boolean {
  const typed = normalise(answer).replace(/^(to|the|a|an) /, '');
  if (!typed) return false;
  return meaningOptions(meaning).some((option) => option === typed || similarity(option, typed) >= 0.85);
}

/** Letter by letter, which letters of the expected word were typed right. Only meaningful for equal lengths. */
export function letterDiff(expected: string, typed: string): { letter: string; right: boolean }[] {
  return [...expected].map((letter, i) => ({ letter, right: typed[i] === letter }));
}

/** Each expected word, and whether the answer has it in the same place. */
export function wordDiff(expected: string, answer: string): { word: string; right: boolean }[] {
  const got = normalise(answer).split(' ');
  return expected.split(' ').map((word, i) => ({ word, right: normalise(word) === (got[i] ?? '') }));
}

export interface SpeechScore {
  /** What the recogniser heard that is closest to the target. */
  heard: string;
  /** 0 to 100. */
  percent: number;
  /** The target's words, each marked heard or missed. */
  words: { word: string; heard: boolean }[];
}

/**
 * Scores a spoken attempt. Speech recognisers return several guesses; the closest one counts.
 * A word counts as heard if it appears anywhere in that guess (longer words may be slightly off).
 */
export function scoreSpeech(target: string, guesses: string[]): SpeechScore {
  let heard = guesses[0] ?? '';
  let best = -1;
  for (const guess of guesses) {
    const s = similarity(target, guess);
    if (s > best) {
      best = s;
      heard = guess;
    }
  }
  const heardWords = normalise(heard).split(' ');
  const words = target.split(/\s+/).map((word) => {
    const key = normalise(word);
    return { word, heard: !key || heardWords.some((h) => h === key || (key.length > 3 && similarity(h, key) >= 0.75)) };
  });
  return { heard, percent: Math.round(Math.max(0, best) * 100), words };
}
