import type { FlavourKey } from '@/shared/i18n';
import { useTarget } from '../hooks/useTarget';

/**
 * A card title in the language being learned, with its meaning in the interface language after it:
 * "Woordenboek (Dictionary)", "القاموس (Dictionary)". A language without a word for it shows just the meaning.
 */
export function FlavourTitle({ flavourKey, meaning, gloss = true }: { flavourKey: FlavourKey; meaning: string; gloss?: boolean }) {
  const { flavour } = useTarget();
  const title = flavour(flavourKey, meaning);
  if (!title.lang) return <>{meaning}</>;
  return (
    <>
      <span lang={title.lang}>{title.text}</span>
      {gloss && <> ({meaning})</>}
    </>
  );
}
