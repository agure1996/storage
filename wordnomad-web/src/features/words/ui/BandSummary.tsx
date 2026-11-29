import { useTranslation } from 'react-i18next';
import type { Schemas } from '@/shared/api/client';
import { Card } from '@/shared/ui';
import { BANDS_WEAKEST_FIRST } from '../model/strength';
import styles from './BandSummary.module.css';

const COUNT_KEY = { STRONG: 'strong', OK: 'ok', FADING: 'fading', LOST: 'lost' } as const;

/** How many of your words are in each band, and the rule that moves them between bands. */
export function BandSummary({ stats, className }: { stats: Schemas['WordStats']; className?: string }) {
  const { t } = useTranslation('words');
  return (
    <Card className={className} aria-label={t('orbit.title')}>
      <ul className={styles.bands}>
        {[...BANDS_WEAKEST_FIRST].reverse().map((band) => (
          <li key={band} className={`${styles.band} ${styles[band]}`}>
            <strong>{stats[COUNT_KEY[band]]}</strong>
            <span>{t(`bands.${band}`)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.rule}>{t('bands.rule')}</p>
    </Card>
  );
}
