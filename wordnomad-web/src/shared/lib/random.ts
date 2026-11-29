/** A source of numbers in [0, 1). Math.random by default; tests pass a seeded one so results repeat. */
export type Random = () => number;

/** A shuffled copy (Fisher–Yates); the input is left alone. */
export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** A repeatable Random for tests and examples: the same seed gives the same numbers. */
export function seededRandom(seed: number): Random {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
