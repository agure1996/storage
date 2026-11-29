import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui';
import type { CrosswordGame } from '../hooks/useCrossword';
import { answerOf, wordKey, type Direction } from '../model/crossword';
import styles from './ClueList.module.css';
import { FlavourTitle } from '@/features/language';

/** Across and down clues: the English meaning and the length. Click one to jump to it. */
export function ClueList({ game, className }: { game: CrosswordGame; className?: string }) {
  const { t } = useTranslation('crossword');
  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} aria-label={t('clues.label')}>
      {(['across', 'down'] as Direction[]).map((dir) => (
        <div key={dir}>
          <h2 className={styles.heading}>
            {/* In the language being learnt, with the English after it: "Horizontaal (Across)", "أفقي (Across)". */}
            <FlavourTitle flavourKey={dir === 'across' ? 'crossword.across' : 'crossword.down'} meaning={t(dir === 'across' ? 'clues.across' : 'clues.down')} />
          </h2>
          <ol className={styles.list}>
            {game.board.puzzle.words
              .filter((w) => w.dir === dir)
              .sort((a, b) => a.num - b.num)
              .map((w) => {
                const key = wordKey(w);
                const solved = game.board.solved.includes(key);
                const classes = [styles.clue, game.current === w ? styles.on : '', solved ? styles.solved : '', solved && game.board.hinted.includes(key) ? styles.hinted : ''];
                return (
                  <li key={key}>
                    <button type="button" className={classes.join(' ').trim()} aria-current={game.current === w || undefined} onClick={() => game.dispatch({ type: 'selectWord', word: w })}>
                      <b>{w.num}</b>
                      <span>{w.entry.translation}</span>
                      <span className={styles.length}>({answerOf(w).length})</span>
                    </button>
                  </li>
                );
              })}
          </ol>
        </div>
      ))}
    </Card>
  );
}
