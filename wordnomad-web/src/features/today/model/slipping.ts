import type { Schemas } from '@/shared/api/client';
import { DAILY_RETENTION, scoreAfter } from '@/features/words';

export { DAILY_RETENTION, fadeSoFar, scoreAfter } from '@/features/words';

/**
 * Where your words go if you skip practice. Exact, not guessed: the server fades an unused word to 85% of its score
 * per day (WordScoring.DAILY_RETENTION), so its score in d days is today's × 0.85^d. A word is fading from 25 up to
 * (not including) 50, and lost below 25 (BAND_FLOOR, WordBand.of).
 */
const FADING_FLOOR = 25;
const KNOWN_FLOOR = 50;

/** Whole days until a word drops below the lost line if unused: 0 when it is already lost. */
export function daysUntilLost(score: number): number {
  if (score < FADING_FLOOR) return 0;
  return Math.floor(Math.log(FADING_FLOOR / score) / Math.log(DAILY_RETENTION)) + 1;
}

/**
 * How many words would be fading on each of the next `days` days (index 0 is today) if none is practised. Today's
 * count is the one the stats give (the number shown everywhere); later days move from it by the projection.
 */
export function fadingIfSkipped(words: Pick<Schemas['Word'], 'currentScore'>[], fadingToday: number, days = 7): number[] {
  const fadingOn = (d: number) =>
    words.filter((w) => {
      const s = scoreAfter(w.currentScore, d);
      return s >= FADING_FLOOR && s < KNOWN_FLOOR;
    }).length;
  const base = fadingOn(0);
  return Array.from({ length: days + 1 }, (_, d) => Math.max(0, fadingToday + fadingOn(d) - base));
}
