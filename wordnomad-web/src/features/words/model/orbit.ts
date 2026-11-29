import type { Schemas } from '@/shared/api/client';

type Band = Schemas['WordBand'];

export interface OrbitDot {
  /** Percent of the box width/height, from the top-left. */
  x: number;
  y: number;
  band: Band;
}

/** Ring radius as a fraction of the box: strong words closest to the centre, lost words furthest out. */
export const RING_RADIUS: Record<Band, number> = { STRONG: 0.2, OK: 0.3, FADING: 0.4, LOST: 0.48 };

/**
 * Places one dot per word on its band's ring, evenly spaced. Rings show at most {@code maxPerRing} dots,
 * so a big vocabulary stays readable; the counts next to the picture carry the exact numbers.
 */
export function layoutOrbit(counts: Record<Band, number>, maxPerRing = 28): OrbitDot[] {
  const dots: OrbitDot[] = [];
  (Object.keys(RING_RADIUS) as Band[]).forEach((band, ringIndex) => {
    const shown = Math.min(counts[band], maxPerRing);
    const radius = RING_RADIUS[band] * 100;
    for (let i = 0; i < shown; i++) {
      const angle = (i / shown) * Math.PI * 2 + ringIndex * 0.4;
      dots.push({ x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius, band });
    }
  });
  return dots;
}
