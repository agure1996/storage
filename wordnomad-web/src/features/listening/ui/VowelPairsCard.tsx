import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { googleTranslateUrl } from '@/shared/lib/googleTranslate';
import { Card } from '@/shared/ui';
import { PAIR_RATE, type ListeningAudio } from '../hooks/useListeningAudio';
import { PlayChip } from './PlayChip';
import styles from './DrillCard.module.css';

/** Short or long? Pairs of words that differ only in the vowel: left clipped, right stretched. */
export function VowelPairsCard({ pairs, audio }: { pairs: Schemas['VowelPair'][]; audio: ListeningAudio }) {
  const { t } = useTranslation('listening');
  const { pair, target } = useLanguage();
  return (
    <Card className={styles.card} title={<span lang={target.code}>{t('pairs.title')}</span>} aria-label={t('pairs.label')}>
      <p className={styles.note}>{t('pairs.note')}</p>
      <ul className={styles.list}>
        {pairs.map((p) => (
          <li key={p.shortWord} className={styles.item}>
            <div className={styles.row}>
              <PlayChip lang={target.code} playing={audio.playing === `pair-${p.shortWord}`} onClick={() => audio.say(`pair-${p.shortWord}`, p.shortWord, PAIR_RATE)}>
                {p.shortWord}
              </PlayChip>
              <PlayChip strong lang={target.code} playing={audio.playing === `pair-${p.longWord}`} onClick={() => audio.say(`pair-${p.longWord}`, p.longWord, PAIR_RATE)}>
                {p.longWord}
              </PlayChip>
              <a className={styles.link} href={googleTranslateUrl(`${p.shortWord}, ${p.longWord}`, target.code, pair.source)} target="_blank" rel="noopener noreferrer">
                Google ↗
              </a>
            </div>
            <span className={styles.meaning}>{p.meaning}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
