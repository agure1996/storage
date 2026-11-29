import { useTranslation } from 'react-i18next';
import { useExampleSentences, useWordBank } from '@/features/content';
import { PracticeCard, ScoreCard, usePracticeSession, type PracticeSession } from '@/features/practice';
import { useWords } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { ErrorState } from '@/shared/ui';
import styles from '../page.module.css';
import { PageHeader } from '../PageHeader';

/** Oefenen: dictation, comprehension and speaking, with words or whole sentences. */
export function PracticePage() {
  const { t } = useTranslation('practice');
  const wordBank = useWordBank();
  const sentences = useExampleSentences();
  const words = useWords();

  const queries = [wordBank, sentences, words];
  const failed = queries.find((q) => q.isError);
  if (failed) {
    return <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => void q.refetch())} />;
  }
  if (!wordBank.data || !sentences.data || !words.data) {
    return <p className={styles.loading}>{t('loading')}</p>;
  }
  return <Practice wordBank={wordBank.data} sentences={sentences.data} words={words.data} />;
}

function Practice(props: { wordBank: Schemas['WordBankEntry'][]; sentences: Schemas['ExampleSentence'][]; words: Schemas['Word'][] }) {
  const { t } = useTranslation('practice');
  const session: PracticeSession = usePracticeSession(props);
  return (
    <div className={styles.page}>
      <PageHeader flavourKey="nav.practice" fallback={t('title')} subtitleKey="practice" subtitle={t('subtitle')} />
      <div className={styles.grid}>
        <PracticeCard session={session} className={styles.wide} />
        <ScoreCard stats={session.stats} className={styles.narrow} />
      </div>
    </div>
  );
}
