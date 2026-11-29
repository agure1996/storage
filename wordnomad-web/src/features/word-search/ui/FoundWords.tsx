import { useTranslation } from 'react-i18next';
import { LearnedWordsCard } from '@/features/words';
import type { WordSearch } from '../hooks/useWordSearch';
import { FlavourTitle, useTarget } from '@/features/language';

/** Words found so far, each with its sentence. */
export function FoundWords({ game, className }: { game: WordSearch; className?: string }) {
  const { t } = useTranslation('wordSearch');
  const { flavourLabel } = useTarget();
  const items = game.foundWords.map(({ word, sentence, hinted }) => ({ entry: word.entry, sentence, hinted }));
  return <LearnedWordsCard className={className} title={<FlavourTitle flavourKey="wordSearch.found" meaning={t('found.title')} />}
      label={flavourLabel('wordSearch.found', t('found.title'))} empty={t('found.empty')} items={items} saveFailed={game.saveFailed} />;
}
