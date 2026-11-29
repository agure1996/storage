import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useDialogues, useListeningDrills, usePronunciationGuide, useWordBank } from '@/features/content';
import { useLanguage, useTarget } from '@/features/language';
import {
  DialogueCard,
  NumbersCard,
  useListeningAudio,
  useListeningSession,
  VoiceSettingsCard,
  VowelCheatSheet,
  VowelPairsCard,
  WordOrderCard,
} from '@/features/listening';
import { useProgress } from '@/features/today';
import { newWordGlossary, useWords } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { isNotFound } from '@/shared/api/errors';
import { ErrorState } from '@/shared/ui';
import styles from '../page.module.css';
import { PageHeader } from '../PageHeader';

/** Luisteren: dialogues at your level (listen, answer, read along, say it back), plus vowel, number and word-order drills. */
export function ListeningPage() {
  const { t } = useTranslation('listening');
  const dialogues = useDialogues();
  const drills = useListeningDrills();
  const guide = usePronunciationGuide();
  const wordBank = useWordBank();
  const words = useWords();
  const progress = useProgress();

  // The drills and the vowel guide are written per language pair; a pair without them still gets the dialogues.
  const noDrills = drills.isError && isNotFound(drills.error);
  const noGuide = guide.isError && isNotFound(guide.error);
  const queries = [dialogues, drills, guide, wordBank, words, progress];
  const failed = [dialogues, noDrills ? null : drills, noGuide ? null : guide, wordBank, words, progress].find((q) => q?.isError);
  if (failed) {
    return <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => void q.refetch())} />;
  }
  if (!dialogues.data || (!drills.data && !noDrills) || (!guide.data && !noGuide) || !wordBank.data || !words.data || !progress.data) {
    return <p className={styles.loading}>{t('loading')}</p>;
  }
  return (
    <Listening
      dialogues={dialogues.data}
      drills={drills.data ?? null}
      vowelGroups={guide.data?.vowelGroups ?? []}
      wordBank={wordBank.data}
      words={words.data}
      milestone={progress.data.level}
    />
  );
}

interface Props {
  dialogues: Schemas['Dialogue'][];
  drills: Schemas['ListeningDrills'] | null;
  vowelGroups: Schemas['VowelGroup'][];
  wordBank: Schemas['WordBankEntry'][];
  words: Schemas['Word'][];
  milestone: string;
}

function Listening({ dialogues, drills, vowelGroups, wordBank, words, milestone }: Props) {
  const { t } = useTranslation('listening');
  const { pair, target } = useLanguage();
  const languageName = useTarget().name;
  const audio = useListeningAudio(target.code, pair.source);
  const session = useListeningSession(dialogues, milestone);
  const glossary = useMemo(() => newWordGlossary(wordBank, words), [wordBank, words]);
  const hasDrills = drills !== null || vowelGroups.length > 0;

  return (
    <div className={styles.page}>
      <PageHeader flavourKey="nav.listening" fallback={t('title')} subtitleKey="listening" subtitle={t('subtitle')} />
      {hasDrills ? (
        <div className={styles.grid}>
          {/* The dialogue and its voices stay in view while the drills scroll past (see .pinned). */}
          <div className={`${styles.half} ${styles.stack} ${styles.pinned}`}>
            <DialogueCard session={session} audio={audio} glossary={glossary} milestone={milestone} />
            <VoiceSettingsCard audio={audio} dialogue={session.dialogue} />
          </div>
          <div className={`${styles.half} ${styles.stack}`}>
            {drills && <VowelPairsCard pairs={drills.vowelPairs} audio={audio} />}
            {drills && <NumbersCard numbers={drills.numbers} audio={audio} />}
            {drills && <WordOrderCard guide={drills.wordOrder} audio={audio} />}
            {vowelGroups.length > 0 && <VowelCheatSheet groups={vowelGroups} audio={audio} />}
          </div>
        </div>
      ) : (
        // A course without drills yet (Arabic): the dialogue takes the width, its voices pinned beside it.
        <div className={styles.grid}>
          <DialogueCard className={styles.wide} session={session} audio={audio} glossary={glossary} milestone={milestone} />
          <div className={`${styles.narrow} ${styles.pinned}`}>
            <VoiceSettingsCard audio={audio} dialogue={session.dialogue} />
          </div>
        </div>
      )}
      <p className={styles.loading}>{t('voice.note', { language: languageName })}</p>
    </div>
  );
}
