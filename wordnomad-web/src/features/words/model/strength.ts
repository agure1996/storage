import type { Schemas } from '@/shared/api/client';

export type Band = Schemas['WordBand'];

/** Weakest first: the order filters and summaries show the bands in. */
export const BANDS_WEAKEST_FIRST: Band[] = ['LOST', 'FADING', 'OK', 'STRONG'];

/** Score thresholds, matching the server (WordBand.of): 75+ strong, 50+ OK, 25+ fading, below that lost. */
export const BAND_FLOOR: Record<Band, number> = { STRONG: 75, OK: 50, FADING: 25, LOST: 0 };

const DAY_MS = 86_400_000;

/** Whole days since a word was last used: 0 means today. */
export function daysUnused(lastUsedAt: string, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - Date.parse(lastUsedAt)) / DAY_MS));
}

/** How many of each band a list of words has. */
export function countBands(words: Pick<Schemas['Word'], 'band'>[]): Record<Band, number> {
  const counts: Record<Band, number> = { STRONG: 0, OK: 0, FADING: 0, LOST: 0 };
  for (const word of words) {
    counts[word.band]++;
  }
  return counts;
}
