import { useTranslation } from 'react-i18next';
import { Tile } from '@/shared/ui';
import styles from './TodayTiles.module.css';

/** Say it: the way into speaking practice, drawn as the mic itself. No score here until the app keeps one. */
export function SayItTile({ to }: { to: string }) {
  const { t } = useTranslation('today');
  return (
    <Tile tone="right" label={t('sayIt.title')} line={t('sayIt.line')} to={to} className={styles.tile}>
      <span className={styles.mic} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </span>
      <span className={styles.caption}>{t('sayIt.caption')}</span>
    </Tile>
  );
}
