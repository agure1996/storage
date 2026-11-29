import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Schemas } from '@/shared/api/client';
import { Card } from '@/shared/ui';
import { layoutOrbit, RING_RADIUS } from '../model/orbit';
import styles from './WordsOrbitCard.module.css';

const LEGEND = [
  { band: 'STRONG', key: 'strong' },
  { band: 'OK', key: 'ok' },
  { band: 'FADING', key: 'fading' },
  { band: 'LOST', key: 'lost' },
] as const;

interface Props {
  className?: string;
  stats: Schemas['WordStats'];
  /** Where "Practise your words" goes. */
  practiseHref: string;
}

/**
 * Your words as an orbit: strong words close in, fading ones drifting out. Each dot is a word. Ink for the words that
 * hold, grey for known, the fading colour only on the words at risk, an outline for the lost.
 */
export function WordsOrbitCard({ className, stats, practiseHref }: Props) {
  const { t } = useTranslation('words');
  const dots = layoutOrbit({ STRONG: stats.strong, OK: stats.ok, FADING: stats.fading, LOST: stats.lost });

  return (
    <Card
      className={className}
      title={t('orbit.title')}
      aside={
        <Link className={styles.practise} to={practiseHref}>
          {t('orbit.practise')}
        </Link>
      }
      aria-label={t('orbit.title')}
    >
      <div className={styles.layout}>
        <div className={styles.orbit} role="img" aria-label={t('orbit.summary', { ...stats })}>
          {Object.values(RING_RADIUS).map((r) => (
            <span key={r} className={styles.ring} style={{ width: `${r * 200}%` }} />
          ))}
          {dots.map((d, i) => (
            <span key={i} className={`${styles.dot} ${styles[d.band]}`} style={{ left: `${d.x}%`, top: `${d.y}%` }} />
          ))}
          <span className={styles.centre}>
            <strong>{stats.total}</strong>
            <span>{t('orbit.words')}</span>
          </span>
        </div>
        <ul className={styles.legend}>
          {LEGEND.map((item) => (
            <li key={item.band} className={styles.row}>
              <span className={`${styles.swatch} ${styles[item.band]}`} aria-hidden="true" />
              <span className={styles.band}>{t(`orbit.bands.${item.band}`)}</span>
              <span className={styles.count}>{stats[item.key]}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
