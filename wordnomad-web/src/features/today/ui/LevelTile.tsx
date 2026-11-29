import { useTranslation } from 'react-i18next';
import type { Schemas } from '@/shared/api/client';
import { Tile } from '@/shared/ui';
import type { Rhythm } from '../model/rhythm';
import styles from './TodayTiles.module.css';

/** Level: where you are, how far to the next one, and this week's answers per day (today in full colour). */
export function LevelTile({ progress: p, rhythm, to }: { progress: Schemas['Progress']; rhythm: Rhythm; to?: string }) {
  const { t } = useTranslation('today');
  const top = Math.max(1, ...rhythm.week.map((d) => d.answers));
  const days = rhythm.week.map((d) => `${d.label} ${d.answers}`).join(', ');
  return (
    <Tile
      tone="level"
      label={t('levelTile.title', { level: p.level })}
      figure={p.nextLevel ? `${p.percentToNext}%` : '✓'}
      line={p.nextLevel ? t('levelTile.line', { next: p.nextLevel }) : t('level.allReached')}
      to={to}
      className={styles.tile}
    >
      <span className={styles.track} role="img" aria-label={t('level.label', { level: p.level, percent: p.percentToNext, next: p.nextLevel ?? t('level.theTop') })}>
        <span className={styles.trackFill} style={{ width: `${p.nextLevel ? p.percentToNext : 100}%` }} />
      </span>
      <span className={styles.bars} role="img" aria-label={t('level.weekLabel', { days })}>
        {rhythm.week.map((d, i) => (
          <span key={i} className={`${styles.bar} ${styles.levelBar} ${d.isToday ? styles.levelNow : ''}`} style={{ height: `${Math.max(4, (d.answers / top) * 100)}%` }} />
        ))}
      </span>
      <span className={styles.caption}>{rhythm.streak > 0 ? t('level.streak', { count: rhythm.streak }) : t('level.noStreak')}</span>
    </Tile>
  );
}
