import { useTranslation } from 'react-i18next';
import type { Schemas } from '@/shared/api/client';
import { Card, ProgressBar } from '@/shared/ui';
import type { Rhythm } from '../model/rhythm';
import styles from './LevelCard.module.css';

interface Props {
  className?: string;
  progress: Schemas['Progress'];
  rhythm: Rhythm;
}

/**
 * Where you are: the level, the way to the next one (a bar at its true ratio, both ends named), what that level still
 * needs, and this week's answers per day (today in the accent, the scale's top named).
 */
export function LevelCard({ className, progress: p, rhythm }: Props) {
  const { t } = useTranslation('today');
  const top = Math.max(...rhythm.week.map((d) => d.answers));
  const days = rhythm.week.map((d) => `${d.label} ${d.answers}`).join(', ');

  return (
    <Card
      className={className}
      title={t('level.title', { level: p.level })}
      aside={p.nextLevel ? t('level.toNext', { percent: p.percentToNext, next: p.nextLevel }) : t('level.allReached')}
      aria-label={t('level.title', { level: p.level })}
    >
      <div className={styles.way}>
        <ProgressBar tone="ink" value={p.percentToNext / 100} label={t('level.label', { level: p.level, percent: p.percentToNext, next: p.nextLevel ?? t('level.theTop') })} />
        <div className={styles.ends}>
          <span>{p.levelName}</span>
          {p.nextLevel && <span className={styles.endRight}>{p.nextLevelName}</span>}
        </div>
      </div>

      {p.nextLevel && p.nextRequirements.length > 0 && (
        <div className={styles.section}>
          <h3 className={styles.sub}>{t('level.needs', { level: p.nextLevel })}</h3>
          <ul className={styles.needs}>
            {p.nextRequirements.map((r) => (
              <li key={r.label} className={styles.need}>
                <span className={styles.needLabel}>{r.label}</span>
                <span className={r.met ? styles.met : styles.needValue}>{r.met ? t('level.met') : r.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={styles.section}>
        <div className={styles.weekHead}>
          <h3 className={styles.sub}>{t('level.week')}</h3>
          <span className={styles.streak}>{rhythm.streak > 0 ? t('level.streak', { count: rhythm.streak }) : t('level.noStreak')}</span>
        </div>
        <div className={styles.week} role="img" aria-label={t('level.weekLabel', { days })}>
          {top > 0 && <span className={styles.top}>{t('level.weekMax', { count: top })}</span>}
          <div className={styles.bars}>
            {rhythm.week.map((day, i) => (
              <span key={i} className={styles.day}>
                <span className={`${styles.column} ${top === 0 ? styles.flat : ''}`}>
                  {day.answers > 0 && <span className={`${styles.bar} ${day.isToday ? styles.today : ''}`} style={{ height: `${(day.answers / top) * 100}%` }} />}
                </span>
                <span className={day.isToday ? styles.labelToday : styles.label}>{day.label}</span>
              </span>
            ))}
          </div>
          {top === 0 && <span className={styles.weekEmpty}>{t('level.weekEmpty')}</span>}
        </div>
      </div>
    </Card>
  );
}
