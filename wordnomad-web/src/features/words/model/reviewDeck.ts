import type { Schemas } from '@/shared/api/client';
import { withArticle } from './bankWord';
import { isFunctionWord } from './functionWords';
import { splitArticle } from './grading';

/** One card of a review round: a word you have (due for review) or a new one from the word bank. */
export type ReviewCard = { kind: 'due'; wordId: string } | { kind: 'new'; text: string; translation: string };

export const ROUND_SIZE = 10;
const MAX_DUE = 7;

interface DeckInput {
  words: Schemas['Word'][];
  wordBank: Schemas['WordBankEntry'][];
  targetLanguage: string;
}

/**
 * Today's round: up to 7 of your weakest words, topped up to 10 with the most common words you don't have yet.
 * New words are spread through the round (after the 2nd card, then every 3rd) so it doesn't end with all new ones.
 */
export function buildDeck({ words, wordBank, targetLanguage }: DeckInput): ReviewCard[] {
  const due: ReviewCard[] = [...words]
    .sort((a, b) => a.currentScore - b.currentScore)
    .slice(0, MAX_DUE)
    .map((w) => ({ kind: 'due', wordId: w.id }));

  const known = new Set(words.map((w) => splitArticle(w.text).word));
  const fresh: ReviewCard[] = [];
  for (const entry of wordBank) {
    if (fresh.length >= ROUND_SIZE - due.length) break;
    const bare = entry.text.toLowerCase();
    if (isFunctionWord(targetLanguage, bare) || known.has(bare) || entry.text.length < 3) continue;
    fresh.push({ kind: 'new', text: withArticle(entry), translation: entry.translation });
  }

  const cards = [...due];
  fresh.forEach((card, i) => cards.splice(Math.min(cards.length, 2 + i * 3), 0, card));
  return cards;
}
