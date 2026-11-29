/**
 * How an unused word fades. Exact, not guessed: the server keeps 85% of a word's score per day it goes unused
 * (WordScoring.DAILY_RETENTION), so in d days its score is today's × 0.85^d.
 */
export const DAILY_RETENTION = 0.85;

/** The score a word will have after `days` more days unused. */
export function scoreAfter(score: number, days: number): number {
  return score * DAILY_RETENTION ** days;
}

/** The score a word had on each day since it was last used, oldest first, ending today: its fade so far (30 days at most). */
export function fadeSoFar(score: number, daysUnused: number): number[] {
  const days = Math.max(0, Math.min(daysUnused, 30));
  return Array.from({ length: days + 1 }, (_, i) => score / DAILY_RETENTION ** (days - i));
}
