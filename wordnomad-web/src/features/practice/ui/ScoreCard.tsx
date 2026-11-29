import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui';
import type { PracticeSession } from '../hooks/usePracticeSession';
import styles from './ScoreCard.module.css';

/** This session's score. Saved answers also count toward your level and your words. */
export function ScoreCard({ stats, className }: { stats: PracticeSession['stats']; className?: string }) {
  const { t } = useTranslation('practice');
  return (
    <Card className={className} title={t('score.title')} aria-label={t('score.title')}>
      <dl className={styles.numbers}>
        <div>
          <dt>{t('score.right')}</dt>
          <dd className={styles.right}>{stats.right}</dd>
        </div>
        <div>
          <dt>{t('score.wrong')}</dt>
          <dd className={styles.wrong}>{stats.wrong}</dd>
        </div>
        <div>
          <dt>{t('score.streak')}</dt>
          <dd>{stats.streak}</dd>
        </div>
      </dl>
      <p className={styles.note}>{t('score.note')}</p>
    </Card>
  );
}
