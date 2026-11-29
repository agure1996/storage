/**
 * Browser storage for small per-browser conveniences (last chosen language pair, theme).
 * Never for progress: progress lives on the server. Storage can be blocked, so every call is guarded.
 */
export function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage blocked or full: the app still works, it just won't remember this choice
  }
}

/** A language pair, as far as storage cares. */
export interface PairLike {
  source: string;
  target: string;
}

/** The key for one language pair's value: "wordnomad.conversation.current" → "wordnomad.conversation.current.en-GB>ar-SA". */
export function pairKey(key: string, pair: PairLike): string {
  return `${key}.${pair.source}>${pair.target}`;
}

/**
 * Reads one language pair's value. Before there was more than one language these keys had no pair and held Dutch,
 * so Dutch still finds what was saved under the old key (until it is saved again under the new one).
 */
export function readPairLocal(key: string, pair: PairLike): string | null {
  return readLocal(pairKey(key, pair)) ?? (pair.target === 'nl-NL' ? readLocal(key) : null);
}

export function writePairLocal(key: string, pair: PairLike, value: string): void {
  writeLocal(pairKey(key, pair), value);
}

