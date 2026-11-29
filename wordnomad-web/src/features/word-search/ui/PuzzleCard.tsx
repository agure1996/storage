import { useTranslation } from 'react-i18next';
import { Button, Card } from '@/shared/ui';
import type { Status, WordSearch } from '../hooks/useWordSearch';
import { LetterGrid } from './LetterGrid';
import styles from './PuzzleCard.module.css';

/** The puzzle: new puzzle, hard mode and hint, the letter grid, and what just happened. */
export function PuzzleCard({ game, className }: { game: WordSearch; className?: string }) {
  const { t } = useTranslation('wordSearch');
  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} aria-label={t('grid.label')}>
      <div className={styles.bar}>
        <Button variant="primary" onClick={game.restart}>
          {t('newPuzzle')}
        </Button>
        <Button aria-pressed={game.hard} onClick={() => game.setHard(!game.hard)}>
          {t('hardMode')}
        </Button>
        <Button onClick={game.hint}>{t('hint')}</Button>
      </div>
      <LetterGrid game={game} />
      <p role="status" className={styles.status}>
        <StatusText status={game.status} hard={game.hard} />
      </p>
    </Card>
  );
}

function StatusText({ status, hard }: { status: Status; hard: boolean }) {
  const { t } = useTranslation('wordSearch');
  switch (status.kind) {
    case 'ready':
      return t('status.ready', { count: status.count });
    case 'tapLast':
      return t('status.tapLast');
    case 'miss':
      return t('status.miss');
    case 'found':
      return t('status.found', { word: status.word, left: status.left });
    case 'done':
      return t('status.done', { own: status.own, hinted: status.hinted });
    case 'hint':
      // In hard mode the Dutch would give the answer away.
      return t('status.hint', { word: hard ? `"${status.word.entry.translation}"` : status.word.entry.text });
  }
}
