import { looseArabic } from '@/shared/lib/arabicScript';

/**
 * Marking a typed answer in "English → Dutch" mode. Kind to learners: case and extra spaces don't matter,
 * leaving out the article is fine (we just show it), but the wrong article is pointed out. Arabic is compared without
 * vowel marks or hamza seats on alif, and the dialect form of the word (Khaleeji) counts as right too.
 */
export interface SplitWord {
  /** "de" or "het", or "" when the word has none. */
  article: string;
  word: string;
}

const ARTICLE = /^(de|het) (.+)$/;

/** "het jaar" → { article: "het", word: "jaar" }; "werken (werk / werkt)" → { article: "", word: "werken" }. */
export function splitArticle(text: string): SplitWord {
  const base = text.replace(/\(.*\)/, '').trim().toLowerCase().replace(/\s+/g, ' ');
  const match = ARTICLE.exec(base);
  return match ? { article: match[1] ?? '', word: match[2] ?? '' } : { article: '', word: base };
}

export type Grade =
  | { ok: true; missingArticle: boolean }
  | { ok: false; reason: 'gave-up' | 'wrong-word' | 'wrong-article'; typedWord: string };

export function grade(expected: string, typed: string, alsoRight: (string | null | undefined)[] = []): Grade {
  const want = splitArticle(expected);
  const got = splitArticle(typed);
  if (!typed.trim()) {
    return { ok: false, reason: 'gave-up', typedWord: '' };
  }
  const same = (a: string, b: string) => looseArabic(a) === looseArabic(b);
  if (alsoRight.some((other) => other && same(got.word, splitArticle(other).word))) {
    return { ok: true, missingArticle: false };
  }
  if (!same(got.word, want.word)) {
    return { ok: false, reason: 'wrong-word', typedWord: got.word };
  }
  if (want.article && got.article && got.article !== want.article) {
    return { ok: false, reason: 'wrong-article', typedWord: got.word };
  }
  return { ok: true, missingArticle: Boolean(want.article) && !got.article };
}

/** Letter by letter, which letters were typed right (shared with practice). */
export { letterDiff } from '@/shared/lib/textMatch';
