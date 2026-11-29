/** The words of a text, without punctuation around them ("Waar werk je?" → Waar, werk, je), to tap and hear one by one. */
export function wordsOf(text: string): string[] {
  return text
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ''))
    .filter(Boolean);
}

export const MAX_SAVED = 50;

/** Adds a phrase to the saved list: newest first, no duplicates, at most 50. */
export function addSaved(saved: string[], phrase: string): string[] {
  const clean = phrase.trim();
  if (!clean) return saved;
  return [clean, ...saved.filter((p) => p !== clean)].slice(0, MAX_SAVED);
}
