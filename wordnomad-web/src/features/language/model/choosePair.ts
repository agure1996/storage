import type { Schemas } from '@/shared/api/client';

type Pair = Schemas['LanguagePair'];

/** Picks the remembered pair if the server still offers it, otherwise the server's default. */
export function choosePair(catalog: Schemas['LanguageCatalog'], remembered: string | null): Pair {
  if (remembered) {
    const [source, target] = remembered.split('>');
    const match = catalog.pairs.find((p) => p.source === source && p.target === target);
    if (match) {
      return match;
    }
  }
  return catalog.defaultPair;
}
