import { useTranslation } from 'react-i18next';
import { LearnedWordsCard } from '@/features/words';
import type { CrosswordGame } from '../hooks/useCrossword';
import { FlavourTitle, useTarget } from '@/features/language';

/** Words solved so far, each with its sentence. */
export function SolvedWords({ game, className }: { game: CrosswordGame; className?: string }) {
  const { t } = useTranslation('crossword');
  const { flavourLabel } = useTarget();
  return <LearnedWordsCard className={className} title={<FlavourTitle flavourKey="crossword.solved" meaning={t('solved.title')} />}
      label={flavourLabel('crossword.solved', t('solved.title'))} empty={t('solved.empty')} items={game.solvedWords} saveFailed={game.saveFailed} />;
}
