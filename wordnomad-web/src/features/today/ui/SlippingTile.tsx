import { useTranslation } from 'react-i18next';
import type { Schemas } from '@/shared/api/client';
import { useTarget } from '@/features/language';
import { Tile } from '@/shared/ui';
import { daysUntilLost, fadingIfSkipped } from '../model/slipping';
import styles from './TodayTiles.module.css';

interface Props {
  words: Schemas['Word'][];
  /** Today's fading count, from the stats: the one number every block shows. */
  fading: number;
  now: Date;
  to: string;
}

/**
 * Slipping: how many words are fading now, how many more will be by the end of the week if you skip it (an exact
 * projection from the server's fade rule, drawn as bars, today first), and the three weakest with the days they have left.
 */
export function SlippingTile({ words, fading, now, to }: Props) {
  const { t, i18n } = useTranslation('today');
  const lang = useTarget().code;
  const counts = fadingIfSkipped(words, fading, 7);
  const top = Math.max(1, ...counts);
  const more = Math.max(0, (counts[7] ?? fading) - fading);
  const end = new Date(now);
  end.setDate(end.getDate() + 7);
  const day = end.toLocaleDateString(i18n.language, { weekday: 'long' });
  const weekday = (d: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() + d);
    return d === 0 ? t('slipping.today') : date.toLocaleDateString(i18n.language, { weekday: 'short' });
  };
  const weakest = words
    .filter((w) => w.band === 'FADING')
    .sort((a, b) => a.currentScore - b.currentScore)
    .slice(0, 3);

  return (
    <Tile
      tone="fading"
      label={t('slipping.title')}
      figure={fading}
      line={fading === 0 ? t('slipping.none') : more > 0 ? t('slipping.line', { count: more, day }) : t('slipping.lineSteady')}
      to={to}
      className={styles.tile}
    >
      <span className={styles.bars} role="img" aria-label={t('slipping.chart', { days: counts.map((c, d) => `${weekday(d)} ${c}`).join(', ') })}>
        {counts.map((c, d) => (
          <span key={d} className={`${styles.bar} ${d === 0 ? styles.barNow : ''}`} style={{ height: `${Math.max(4, (c / top) * 100)}%` }} />
        ))}
      </span>
      {weakest.length > 0 && (
        <ul className={styles.weakest}>
          {weakest.map((w) => {
            const left = daysUntilLost(w.currentScore);
            return (
              <li key={w.id}>
                <bdi lang={lang}>{w.text}</bdi>
                <span className="figure">{left === 0 ? t('slipping.lostToday') : t('slipping.lostIn', { count: left })}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Tile>
  );
}
