import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { Card, SpeakerButton } from '@/shared/ui';
import { withArticle } from '../model/bankWord';
import styles from './LearnedWordsCard.module.css';

export interface LearnedWord {
  entry: Schemas['WordBankEntry'];
  sentence?: Schemas['ExampleSentence'];
  hinted: boolean;
}

interface Props {
  title: ReactNode;
  /** The card's accessible name, when the title isn't plain text. */
  label?: string;
  /** Shown until the first word arrives. */
  empty: ReactNode;
  items: LearnedWord[];
  saveFailed?: boolean;
  className?: string;
}

/**
 * Words a game just taught you, newest first: the word with its article, its example sentence, both read aloud,
 * and a tag if you needed a hint. Used by the word search and the crossword.
 */
export function LearnedWordsCard({ title, label, empty, items, saveFailed, className }: Props) {
  const { t } = useTranslation('words');
  const { target } = useLanguage();
  return (
    <Card className={className} title={title} aria-label={label ?? (typeof title === 'string' ? title : undefined)}>
      {saveFailed && <p className={styles.error}>{t('learned.saveFailed')}</p>}
      {items.length === 0 ? (
        <p className={styles.empty}>{empty}</p>
      ) : (
        <ul className={styles.list}>
          {items.map(({ entry, sentence, hinted }) => {
            const said = withArticle(entry);
            return (
              <li key={entry.text}>
                <div className={styles.line}>
                  <SpeakerButton text={said} lang={target.code} size="sm" />
                  <span className={styles.word} lang={target.code}>
                    {said}
                  </span>
                  <span className={styles.meaning}>{entry.translation}</span>
                  {hinted && <span className={styles.hintTag}>{t('learned.withHint')}</span>}
                </div>
                {sentence && (
                  <div className={styles.line}>
                    <SpeakerButton text={sentence.text} lang={target.code} size="sm" />
                    <span>
                      <span className={styles.sentence} lang={target.code}>
                        {sentence.text}
                      </span>
                      <span className={styles.translation}>{sentence.translation}</span>
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
