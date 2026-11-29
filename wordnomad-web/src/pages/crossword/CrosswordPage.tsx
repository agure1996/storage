import { useTranslation } from 'react-i18next';
import { useExampleSentences, useWordBank } from '@/features/content';
import { AnswerKey, ClueList, CrosswordCard, SolvedWords, useCrossword } from '@/features/crossword';
import { useLanguage, useTarget } from '@/features/language';
import { useWords } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { ErrorState } from '@/shared/ui';
import styles from '../page.module.css';
import { PageHeader } from '../PageHeader';

/** Kruiswoord: a new crossword of English clues and Dutch answers; each solved word is added to your words. */
export function CrosswordPage() {
  const { t } = useTranslation('crossword');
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
  return <Crossword wordBank={wordBank.data} sentences={sentences.data} words={words.data} />;
}

function Crossword(props: { wordBank: Schemas['WordBankEntry'][]; sentences: Schemas['ExampleSentence'][]; words: Schemas['Word'][] }) {
  const { t } = useTranslation('crossword');
  const { name: language } = useTarget();
  const { target } = useLanguage();
  const game = useCrossword({ ...props, targetLanguage: target.code });
  return (
    <div className={styles.page}>
      <PageHeader flavourKey="nav.crossword" fallback={t('title')} subtitleKey="crossword" subtitle={t('subtitle', { language })} />
      {game.board.puzzle.words.length === 0 ? (
        <p className={styles.loading}>{t('empty')}</p>
      ) : (
        <div className={styles.grid}>
          <div className={`${styles.wide} ${styles.stack}`}>
            <CrosswordCard game={game} />
            <AnswerKey game={game} />
          </div>
          <div className={`${styles.narrow} ${styles.stack}`}>
            <ClueList game={game} />
            <SolvedWords game={game} />
          </div>
        </div>
      )}
    </div>
  );
}
