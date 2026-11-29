import { describe, expect, it } from 'vitest';
import { computeRhythm } from './rhythm';

const now = new Date('2026-10-16T20:00:00');

describe('computeRhythm', () => {
  it('counts consecutive days ending today', () => {
    const times = ['2026-10-14T09:00:00', '2026-10-15T09:00:00', '2026-10-16T09:00:00', '2026-10-16T10:00:00'];

    const rhythm = computeRhythm(times, now);

    expect(rhythm.streak).toBe(3);
    expect(rhythm.answersToday).toBe(2);
    expect(rhythm.practisedToday).toBe(true);
  });

  it('keeps yesterday\'s streak alive until today is over', () => {
    expect(computeRhythm(['2026-10-14T09:00:00', '2026-10-15T09:00:00'], now).streak).toBe(2);
  });

  it('a missed day breaks the streak', () => {
    expect(computeRhythm(['2026-10-13T09:00:00', '2026-10-16T09:00:00'], now).streak).toBe(1);
  });

  it('returns the last seven days, oldest first, ending today', () => {
    const week = computeRhythm(['2026-10-16T09:00:00'], now).week;

    expect(week).toHaveLength(7);
    expect(week[6]).toEqual({ label: 'F', answers: 1, isToday: true });
  });
});
