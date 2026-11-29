import { describe, expect, it } from 'vitest';
import { daysUntilLost, fadeSoFar, fadingIfSkipped, scoreAfter } from './slipping';

describe('slipping', () => {
  it('fades a score to 85% a day, like the server', () => {
    expect(scoreAfter(100, 1)).toBeCloseTo(85);
    expect(scoreAfter(40, 2)).toBeCloseTo(28.9);
  });

  it('counts the days until a word is lost', () => {
    expect(daysUntilLost(24)).toBe(0);
    expect(daysUntilLost(28)).toBe(1); // 28 → 23.8
    expect(daysUntilLost(40)).toBe(3); // 34 → 28.9 → 24.6
  });

  it('rebuilds the fade since last use, ending on today', () => {
    const fade = fadeSoFar(42.25, 2);
    expect(fade).toHaveLength(3);
    expect(fade[0]).toBeCloseTo(58.5, 0);
    expect(fade[2]).toBe(42.25);
  });

  it('projects the fading count forward from the stats', () => {
    // 55 → 46.75 (fading tomorrow); 30 → 25.5 → 21.7 (lost the day after); 90 stays known for 3 days.
    const counts = fadingIfSkipped([{ currentScore: 55 }, { currentScore: 30 }, { currentScore: 90 }], 1, 3);
    expect(counts).toEqual([1, 2, 1, 1]);
  });
});
