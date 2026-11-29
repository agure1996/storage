import { useTranslation } from 'react-i18next';
import { withArticle } from '@/features/words';
import { Card } from '@/shared/ui';
import type { CrosswordGame } from '../hooks/useCrossword';
import styles from './AnswerKey.module.css';
import { TargetText, useTarget } from '@/features/language';

/** Every answer with its meaning, folded away until you ask. Closes again with each new puzzle (key={puzzle}). */
export function AnswerKey({ game, className }: { game: CrosswordGame; className?: string }) {
  const { t } = useTranslation('crossword');
  const target = useTarget();
  const targetLang = target.code;
  const words = [...game.board.puzzle.words].sort((a, b) => a.num - b.num || (a.dir === 'across' ? -1 : 1));
  return (
    <Card className={className}>
      <details key={words.map((w) => w.entry.text).join()} className={styles.details}>
        <summary>{t('answers.show')}</summary>
        <ul className={styles.list}>
          {words.map((w) => (
            <li key={`${w.dir}-${w.num}`}>
              <span className={styles.num}>
                {w.num}
                {w.dir === 'across' ? '→' : '↓'}
              </span>
              {target.rtl || target.dialect ? (
                // Arabic: the word with its vowel marks, main form first and the other form under it.
                <TargetText className={styles.word} {...w.entry} />
              ) : (
                <span className={styles.word} lang={targetLang}>
                  {withArticle(w.entry)}
                </span>
              )}
              <span className={styles.meaning}>{w.entry.translation}</span>
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}
