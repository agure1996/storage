import { useTranslation } from 'react-i18next';
import { Button, Card } from '@/shared/ui';
import type { CrosswordGame } from '../hooks/useCrossword';
import type { Status } from '../model/board';
import { answerOf, wordKey } from '../model/crossword';
import { CrosswordGrid } from './CrosswordGrid';
import styles from './CrosswordCard.module.css';
import { useTarget } from '@/features/language';

/** The puzzle: new puzzle, the three hints and Check, the clue you're on, the grid, and how it's going. */
export function CrosswordCard({ game, className }: { game: CrosswordGame; className?: string }) {
  const { t } = useTranslation('crossword');
  const targetLang = useTarget().code;
  const { current, board, dispatch } = game;
  const article = current && board.articles.includes(wordKey(current)) ? current.entry.article : null;
  // The de/het hint only means something in a language with articles in the word bank (not Arabic).
  const hasArticles = board.puzzle.words.some((w) => w.entry.article !== 'NONE');
  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} aria-label={t('grid.label')}>
      <div className={styles.bar}>
        <Button variant="primary" onClick={game.restart}>
          {t('newPuzzle')}
        </Button>
        <div className={styles.hints} role="group" aria-label={t('hints.label')}>
          {hasArticles && <Button onClick={() => dispatch({ type: 'hintArticle' })}>{t('hints.article')}</Button>}
          <Button onClick={() => dispatch({ type: 'hintLetter' })}>{t('hints.letter')}</Button>
          <Button onClick={() => dispatch({ type: 'hintHear' })}>{t('hints.hear')}</Button>
        </div>
        <Button onClick={() => dispatch({ type: 'check' })}>{t('check')}</Button>
      </div>
      {current && (
        <p className={styles.clue}>
          <b>{t(current.dir === 'across' ? 'clue.across' : 'clue.down', { num: current.num })}</b>{' '}
          {article && (
            <span className={styles.article} lang={targetLang}>
              {article === 'DE' ? 'de' : 'het'} …
            </span>
          )}{' '}
          {current.entry.translation} <span className={styles.muted}>{t('clue.letters', { count: answerOf(current).length })}</span>
        </p>
      )}
      <CrosswordGrid game={game} />
      <p role="status" className={styles.status}>
        <StatusText status={board.status} />
      </p>
    </Card>
  );
}

function StatusText({ status }: { status: Status }) {
  const { t } = useTranslation('crossword');
  switch (status.kind) {
    case 'ready':
      return t('status.ready', { count: status.count });
    case 'progress':
      return t('status.progress', { done: status.done, total: status.total });
    case 'done':
      return t('status.done', { own: status.own, hinted: status.hinted });
    case 'checked':
      return t('status.checked', { count: status.wrong });
    case 'article':
      return t(`status.article.${status.article}`);
  }
}
