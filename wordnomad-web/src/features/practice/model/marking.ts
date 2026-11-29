import { editDistance, meaningMatches, normalise, similarity } from '@/shared/lib/textMatch';
import type { PracticeItem } from './practiceItem';

export type DictationMark = { result: 'right' } | { result: 'almost'; lettersOff: number } | { result: 'wrong' } | { result: 'gave-up' };

/** Dictation: exact after normalising; one letter off for a word (two for a sentence) is "almost" but still wrong. */
export function markDictation(item: PracticeItem, typed: string): DictationMark {
  if (!typed.trim()) return { result: 'gave-up' };
  const want = normalise(item.text);
  const got = normalise(typed);
  if (got === want) return { result: 'right' };
  const off = editDistance(got, want);
  return off <= (item.kind === 'word' ? 1 : 2) ? { result: 'almost', lettersOff: off } : { result: 'wrong' };
}

/**
 * Comprehension: a word's meaning is matched against each listed meaning; a sentence needs 80% similarity.
 * Anything else isn't marked wrong automatically: meanings can be worded many ways, so the learner decides.
 */
export function comprehensionMatches(item: PracticeItem, typed: string): boolean {
  return item.kind === 'word' ? meaningMatches(item.translation, typed) : similarity(item.translation, typed) >= 0.8;
}

/** Speaking passes at 90% similarity with the closest guess. */
export const SPEAKING_PASS = 90;
