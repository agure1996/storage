import { useTranslation } from 'react-i18next';
import type { SpeechScore } from '@/shared/lib/textMatch';
import styles from './SpeechResult.module.css';

/** How a spoken attempt went: a match score, what the recogniser heard, and which words it missed. */
export function SpeechResult({ score, lang }: { score: SpeechScore; lang: string }) {
  const { t } = useTranslation();
  const tone = score.percent >= 90 ? styles.good : score.percent >= 70 ? styles.close : styles.off;
  const verdict = score.percent >= 90 ? t('speech.good') : score.percent >= 70 ? t('speech.close') : t('speech.off');
  return (
    <div className={styles.result}>
      <p role="status" className={`${styles.verdict} ${tone}`}>
        {verdict} {t('speech.match', { percent: score.percent })}
      </p>
      <div className={styles.meter} aria-hidden="true">
        <span className={tone} style={{ width: `${score.percent}%` }} />
      </div>
      <p className={styles.heard}>
        {t('speech.heard')} <i lang={lang}>{score.heard || t('speech.nothing')}</i>
      </p>
      {score.percent < 100 && (
        <p lang={lang} className={styles.words}>
          {score.words.map((w, i) => (
            <span key={i} className={w.heard ? undefined : styles.missed}>
              {w.word}{' '}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
