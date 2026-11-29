import type { Schemas } from '@/shared/api/client';
import { bareWord } from './bankWord';

/** Word-bank words this common (rank 1 to 80) are assumed known, so they are never marked as new. */
export const COMMON_RANKS = 80;
/** Your words scoring this much or more count as known (the same line as "known" on the Words page). */
export const KNOWN_SCORE = 50;

/** A piece of a line: plain text, or a word that is probably new to you, with its meaning. */
export interface LinePart {
  text: string;
  meaning?: string;
}

/**
 * Word → meaning, for word-bank words that are probably new to you: not among the most common ones,
 * and not one of your words scoring KNOWN_SCORE or more.
 */
export function newWordGlossary(wordBank: Schemas['WordBankEntry'][], myWords: Pick<Schemas['Word'], 'text' | 'currentScore'>[]): Map<string, string> {
  const known = new Set(myWords.filter((w) => w.currentScore >= KNOWN_SCORE).map((w) => bareWord(w.text)));
  const glossary = new Map<string, string>();
  for (const entry of wordBank) {
    const key = entry.text.toLowerCase();
    if (entry.rank > COMMON_RANKS && !known.has(key) && !glossary.has(key)) {
      glossary.set(key, entry.translation);
    }
  }
  return glossary;
}

/** Splits a line so the new words can be highlighted: "Ik heb een rekening." → [Ik heb een ][rekening: bill][.] */
export function markNewWords(line: string, glossary: Map<string, string>): LinePart[] {
  const parts: LinePart[] = [];
  let plain = '';
  let last = 0;
  for (const match of line.matchAll(/[A-Za-zÀ-ÿ'-]+/g)) {
    const meaning = glossary.get(match[0].toLowerCase());
    if (!meaning) continue;
    plain += line.slice(last, match.index);
    if (plain) parts.push({ text: plain });
    parts.push({ text: match[0], meaning });
    plain = '';
    last = match.index + match[0].length;
  }
  const rest = line.slice(last);
  if (rest) parts.push({ text: rest });
  return parts;
}
