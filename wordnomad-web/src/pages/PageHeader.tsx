import { useTarget } from '@/features/language';
import { subtitleText, type FlavourKey, type SubtitleKey } from '@/shared/i18n';
import styles from './page.module.css';
import { PageTitle } from './PageTitle';

interface Props {
  flavourKey: FlavourKey;
  /** The title in the interface language, for a language without its own name for the page. */
  fallback: string;
  subtitleKey: SubtitleKey;
  /** The subtitle in the interface language. */
  subtitle: string;
}

/**
 * A page's title and subtitle. When the language being learnt has its own subtitle for the page (Arabic), it is shown
 * in that language with the interface language's line smaller under it, and a right-to-left language lines the whole
 * header up on the right, under its title.
 */
export function PageHeader({ flavourKey, fallback, subtitleKey, subtitle }: Props) {
  const target = useTarget();
  const own = subtitleText(target.code, subtitleKey);
  return (
    <header className={styles.header}>
      <PageTitle flavourKey={flavourKey} fallback={fallback} />
      {own ? (
        <>
          <p className={styles.subtitle} lang={target.code}>
            {own}
          </p>
          <p className={styles.gloss}>{subtitle}</p>
        </>
      ) : (
        <p className={styles.subtitle}>{subtitle}</p>
      )}
    </header>
  );
}
