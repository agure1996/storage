import { useTranslation } from 'react-i18next';
import { useWordBank } from '@/features/content';
import { AddWordForm, Dictionary, ReviewCard, useReviewRound, useWords, useWordStats, WordInbox } from '@/features/words';
import { ErrorState } from '@/shared/ui';
import styles from './WordsPage.module.css';
import { PageHeader } from '../PageHeader';

/**
 * Woorden: today's review round first (the thing to do; Today's Begin lands here), with adding a word beside it; then
 * your words as an inbox (filter, list, the chosen word); then the dictionary. Every answer is saved on the server at once.
 */
export function WordsPage({ now = new Date() }: { now?: Date }) {
  const { t } = useTranslation('words');
  const words = useWords();
  const stats = useWordStats();
  const wordBank = useWordBank();
  const round = useReviewRound(words.data, wordBank.data, now);

  const queries = [words, stats, wordBank];
  const failed = queries.find((q) => q.isError);
  if (failed) {
    return <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => void q.refetch())} />;
  }
  if (!words.data || !stats.data || !wordBank.data) {
    return <p className={styles.loading}>{t('page.loading')}</p>;
  }

  return (
    <div className={styles.page}>
      <PageHeader flavourKey="nav.words" fallback={t('page.title')} subtitleKey="words" subtitle={t('page.subtitle')} />

      <div className={styles.top}>
        <ReviewCard round={round} className={styles.review} />
        <AddWordForm className={styles.add} />
      </div>
      <WordInbox words={words.data} now={now} />
      <Dictionary entries={wordBank.data} />
    </div>
  );
}
