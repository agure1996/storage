import { useTranslation } from 'react-i18next';
import type { Schemas } from '@/shared/api/client';
import { Tile } from '@/shared/ui';
import styles from './TodayTiles.module.css';

/** Words: how many are in use, and one bar split strong / known / fading / lost at their true sizes, each named under it. */
export function WordsTile({ stats, to }: { stats: Schemas['WordStats']; to: string }) {
  const { t } = useTranslation('today');
  const parts = [
    { key: 'strong', n: stats.strong, cls: styles.strong },
    { key: 'ok', n: stats.ok, cls: styles.ok },
    { key: 'fading', n: stats.fading, cls: styles.fadingPart },
    { key: 'lost', n: stats.lost, cls: styles.lostPart },
  ] as const;

  return (
    <Tile tone="known" label={t('wordsTile.title')} figure={stats.total} unit={t('wordsTile.unit')} line={t('wordsTile.line', { known: stats.known, fading: stats.fading })} to={to} className={styles.tile}>
      <span
        className={styles.band}
        role="img"
        aria-label={t('wordsTile.chart', { total: stats.total, strong: stats.strong, ok: stats.ok, fading: stats.fading, lost: stats.lost })}
      >
        {parts.map((p) => p.n > 0 && <span key={p.key} className={p.cls} style={{ flexGrow: p.n }} />)}
      </span>
      <span className={styles.legend} aria-hidden="true">
        {parts.map((p) => (
          <span key={p.key} className={styles.legendItem}>
            <span className={`${styles.key} ${p.cls}`} />
            <span className="figure">{p.n}</span> {t(`wordsTile.${p.key}`)}
          </span>
        ))}
      </span>
    </Tile>
  );
}
