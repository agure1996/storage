import { useTranslation } from 'react-i18next';
import { useExampleSentences, useWordBank } from '@/features/content';
import { useLanguage, useTarget } from '@/features/language';
import { FoundWords, PuzzleCard, useWordSearch, WordsToFind } from '@/features/word-search';
import { useWords } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { ErrorState } from '@/shared/ui';
import styles from '../page.module.css';
import { PageHeader } from '../PageHeader';

/** Woordzoeker: find the hidden words; each one found is read aloud and added to your words. */
export function WordSearchPage() {
  const { t } = useTranslation('wordSearch');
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
  return <WordSearch wordBank={wordBank.data} sentences={sentences.data} words={words.data} />;
}

function WordSearch(props: { wordBank: Schemas['WordBankEntry'][]; sentences: Schemas['ExampleSentence'][]; words: Schemas['Word'][] }) {
  const { t } = useTranslation('wordSearch');
  const { name: language } = useTarget();
  const { target } = useLanguage();
  const game = useWordSearch({ ...props, targetLanguage: target.code });
  return (
    <div className={styles.page}>
      <PageHeader flavourKey="nav.wordSearch" fallback={t('title')} subtitleKey="wordSearch" subtitle={t('subtitle', { language })} />
      {game.puzzle.words.length === 0 ? (
        <p className={styles.loading}>{t('empty')}</p>
      ) : (
        <div className={styles.grid}>
          <PuzzleCard game={game} className={styles.wide} />
          <div className={`${styles.narrow} ${styles.stack}`}>
            <WordsToFind game={game} />
            <FoundWords game={game} />
          </div>
        </div>
      )}
    </div>
  );
}
