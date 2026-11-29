import { useTarget } from '@/features/language';
import type { FlavourKey } from '@/shared/i18n';
import styles from './page.module.css';

/**
 * A page's big title, in the language being learned when it has a name for the page ("Luisteren", "الاستماع"),
 * otherwise in the interface language.
 */
export function PageTitle({ flavourKey, fallback }: { flavourKey: FlavourKey; fallback: string }) {
  const { flavour } = useTarget();
  const title = flavour(flavourKey, fallback);
  return (
    <h1 className={styles.title} lang={title.lang}>
      {title.text}
    </h1>
  );
}
