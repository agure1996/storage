import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { Card, Segmented, SpeakerButton } from '@/shared/ui';
import { useAnswerWord } from '../api/mutations';
import { BANDS_WEAKEST_FIRST, countBands, daysUnused, type Band } from '../model/strength';
import styles from './WordList.module.css';

type Filter = 'all' | Band;

/** Every word you track, weakest first, with its score; mark a word right or wrong when you used it elsewhere. */
export function WordList({ words, now, className }: { words: Schemas['Word'][]; now: Date; className?: string }) {
  const { t } = useTranslation('words');
  const { target } = useLanguage();
  const answerWord = useAnswerWord();
  const [filter, setFilter] = useState<Filter>('all');
  const counts = countBands(words);
  const shown = words.filter((w) => filter === 'all' || w.band === filter);

  return (
    <Card className={className} title={t('list.title')} aside={words.length} aria-label={t('list.title')}>
      <Segmented<Filter>
        label={t('list.filters.label')}
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('list.filters.all') },
          ...BANDS_WEAKEST_FIRST.map((band) => ({ value: band, label: `${t(`list.bandNames.${band}`)} ${counts[band]}` })),
        ]}
      />
      {shown.length === 0 ? (
        <p className={styles.empty}>{words.length === 0 ? t('list.empty') : t('list.emptyBand')}</p>
      ) : (
        <ul className={styles.list}>
          {shown.map((word) => {
            const days = daysUnused(word.lastUsedAt, now);
            const score = Math.round(word.currentScore);
            return (
              <li key={word.id} className={`${styles.row} ${styles[word.band]}`}>
                <SpeakerButton text={word.text} lang={target.code} size="sm" />
                <div className={styles.word}>
                  <span className={styles.text}>
                    <span lang={target.code} className={styles.target}>
                      {word.text}
                    </span>{' '}
                    <span className={styles.translation}>{word.translation}</span>
                  </span>
                  <span className={styles.meter}>
                    <span className={styles.bar} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={t('list.score', { score })}>
                      <span style={{ width: `${score}%` }} />
                    </span>
                    <span className={styles.pct}>{score}</span>
                  </span>
                  <span className={styles.meta}>
                    {days === 0 ? t('list.usedToday') : t('list.unused', { count: days })} · {t('list.counts', { right: word.correctCount, wrong: word.wrongCount })}
                    {word.note && ` · ${word.note}`}
                  </span>
                </div>
                <div className={styles.actions}>
                  <button type="button" className={styles.yes} disabled={answerWord.isPending} aria-label={t('list.markRight', { text: word.text })} onClick={() => answerWord.mutate({ id: word.id, correct: true })}>
                    ✓
                  </button>
                  <button type="button" className={styles.no} disabled={answerWord.isPending} aria-label={t('list.markWrong', { text: word.text })} onClick={() => answerWord.mutate({ id: word.id, correct: false })}>
                    ✗
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
