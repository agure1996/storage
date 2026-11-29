import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { Button, Card } from '@/shared/ui';
import { DRILL_RATE, type ListeningAudio } from '../hooks/useListeningAudio';
import { PlayChip } from './PlayChip';
import styles from './DrillCard.module.css';

/** 1 to 10: hear each number, see the usual beginner slip, and the tip for it. The ones worth fixing stand out. */
export function NumbersCard({ numbers, audio }: { numbers: Schemas['NumberWord'][]; audio: ListeningAudio }) {
  const { t } = useTranslation('listening');
  const { target } = useLanguage();
  const all = numbers.map((n) => n.word).join(', ');
  return (
    <Card className={styles.card} title={<span lang={target.code}>{t('numbers.title')}</span>} aria-label={t('numbers.label')}>
      <p className={styles.note}>{t('numbers.note')}</p>
      <ul className={styles.list}>
        {numbers.map((n) => (
          <li key={n.value} className={styles.number}>
            <span className={styles.value}>{n.value}</span>
            <PlayChip strong lang={target.code} playing={audio.playing === `number-${n.value}`} onClick={() => audio.say(`number-${n.value}`, n.word, DRILL_RATE)}>
              {n.word}
            </PlayChip>
            <span className={styles.slip}>{t('numbers.slip', { slip: n.commonSlip })}</span>
            <span className={`${styles.tip} ${n.needsWork ? styles.fix : ''}`}>{n.tip}</span>
          </li>
        ))}
      </ul>
      <div className={styles.row}>
        <Button onClick={() => audio.say('numbers-all', all, DRILL_RATE)}>{t('numbers.playAll')}</Button>
      </div>
    </Card>
  );
}
