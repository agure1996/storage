import { describe, expect, it } from 'vitest';
import { layoutOrbit, RING_RADIUS } from './orbit';

describe('layoutOrbit', () => {
  it('puts each word on its band\'s ring', () => {
    const dots = layoutOrbit({ STRONG: 4, OK: 0, FADING: 2, LOST: 0 });

    expect(dots).toHaveLength(6);
    for (const dot of dots) {
      const distance = Math.hypot(dot.x - 50, dot.y - 50) / 100;
      expect(distance).toBeCloseTo(RING_RADIUS[dot.band], 5);
    }
  });

  it('caps each ring so big vocabularies stay readable', () => {
    expect(layoutOrbit({ STRONG: 500, OK: 0, FADING: 0, LOST: 0 }, 28)).toHaveLength(28);
  });
});
