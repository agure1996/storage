import type { Schemas } from '@/shared/api/client';
import { stripHarakat } from '@/shared/lib/arabicScript';

export type PracticeLevel = 'WORDS' | 'SENTENCES';
export type PracticeMode = 'DICTATION' | 'COMPREHENSION' | 'SPEAKING';

/** A word-bank word that has an example sentence, so it can be practised at both levels. */
export interface PoolEntry {
  word: Schemas['WordBankEntry'];
  sentence: Schemas['ExampleSentence'];
}

/** What is asked: the target-language text to hear, say or write, and its meaning. */
export interface PracticeItem {
  entry: PoolEntry;
  text: string;
  translation: string;
  kind: 'word' | 'sentence';
}

/** One word of 2 to 12 plain letters: Latin, or Arabic once the vowel marks are left out. */
function plainEnough(text: string) {
  return /^[a-z]{2,12}$/.test(text) || /^[\u0621-\u064A]{2,12}$/.test(stripHarakat(text));
}

/** Words that can be practised: in the word bank, with a sentence, and plain enough to type (2 to 12 letters). */
export function buildPool(wordBank: Schemas['WordBankEntry'][], sentences: Schemas['ExampleSentence'][]): PoolEntry[] {
  const byWord = new Map(sentences.map((s) => [s.word, s]));
  return wordBank.flatMap((word) => {
    const sentence = byWord.get(word.text);
    return sentence && plainEnough(word.text) ? [{ word, sentence }] : [];
  });
}

interface PickInput {
  pool: PoolEntry[];
  level: PracticeLevel;
  /** Your tracked words without their article ("fiets"), so 40% of items can come from them. */
  myWords: ReadonlySet<string>;
  /** The last 15 asked, so nothing repeats too soon. */
  recent: readonly string[];
  random?: () => number;
}

export const RECENT_LIMIT = 15;

/** The next thing to practise: 40% of the time one of your own words, otherwise any word in the pool. */
export function pickItem({ pool, level, myWords, recent, random = Math.random }: PickInput): PracticeItem | null {
  const fresh = pool.filter((e) => !recent.includes(e.word.text));
  const preferMine = random() < 0.4;
  const mine = preferMine ? fresh.filter((e) => myWords.has(e.word.text)) : [];
  const candidates = mine.length > 0 ? mine : fresh.length > 0 ? fresh : pool;
  const entry = candidates[Math.floor(random() * candidates.length)];
  if (!entry) return null;
  return level === 'WORDS'
    ? { entry, text: entry.word.text, translation: entry.word.translation, kind: 'word' }
    : { entry, text: entry.sentence.text, translation: entry.sentence.translation, kind: 'sentence' };
}

/**
 * Both forms of what is asked, from the word or its sentence: the standard text with its transliteration, and the
 * dialect form (Khaleeji) with its own. The page picks which one to ask (see useMainForm).
 */
export function scriptOf(item: PracticeItem): { text: string; transliteration?: string | null; dialect?: string | null; dialectTransliteration?: string | null } {
  const source = item.kind === 'word' ? item.entry.word : item.entry.sentence;
  return { text: source.text, transliteration: source.transliteration, dialect: source.dialect, dialectTransliteration: source.dialectTransliteration };
}
