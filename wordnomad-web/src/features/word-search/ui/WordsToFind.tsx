import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui';
import type { WordSearch } from '../hooks/useWordSearch';
import { hueFor } from './hues';
import styles from './WordsToFind.module.css';
import { FlavourTitle, useMainForm, useTarget } from '@/features/language';
import { answerOf } from '../model/puzzle';

/** The list of hidden words. Hard mode shows only the English (and the length) until you find the word. */
export function WordsToFind({ game, className }: { game: WordSearch; className?: string }) {
  const { t } = useTranslation('wordSearch');
  const targetLang = useTarget().code;
  const forms = useMainForm();
  const { puzzle, found, hard } = game;
  return (
    <Card className={className} title={<FlavourTitle flavourKey="wordSearch.find" meaning={t('list.title')} gloss={false} />} aside={t('list.progress', { found: found.size, total: puzzle.words.length })} aria-label={t('list.label')}>
      <ul className={styles.list}>
        {puzzle.words.map((w, index) => {
          const got = found.has(w.entry.text);
          return (
            <li key={w.entry.text} className={got ? styles.got : undefined} style={{ '--hue': hueFor(index) } as CSSProperties}>
              <span className={styles.dot} aria-hidden="true" />
              {hard && !got ? (
                <>
                  <span className={styles.word}>{w.entry.translation}</span>
                  <span className={styles.meaning}>{t('list.letters', { count: answerOf(w).length })}</span>
                </>
              ) : (
                <>
                  <span className={styles.word} lang={targetLang}>
                    {forms.pick(w.entry).text}
                  </span>
                  <span className={styles.meaning}>{w.entry.translation}</span>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
