import { useTranslation } from 'react-i18next';
import { usePronunciationGuide, useWordBank } from '@/features/content';
import { useLanguage, useMainForm, useTarget } from '@/features/language';
import { PhrasesCard, SpeakCard, usePronunciation, VerbTables, VoiceCard, VowelGuide } from '@/features/pronunciation';
import { Dictionary } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { isNotFound } from '@/shared/api/errors';
import { ErrorState } from '@/shared/ui';
import styles from '../page.module.css';
import { PageHeader } from '../PageHeader';

/**
 * Uitspraak: hear any text in a native voice, say it back, and look up verbs, vowels and words.
 * The guide (phrases, verb tables, vowels) is written per language pair; a pair without one (yet) still gets the
 * rest of the page.
 */
export function PronunciationPage() {
  const { t } = useTranslation('pronunciation');
  const guide = usePronunciationGuide();
  const wordBank = useWordBank();
  const noGuide = guide.isError && isNotFound(guide.error);

  const failed = [noGuide ? null : guide, wordBank].find((q) => q?.isError);
  if (failed) {
    return <ErrorState error={failed.error} onRetry={() => [guide, wordBank].forEach((q) => void q.refetch())} />;
  }
  if ((!guide.data && !noGuide) || !wordBank.data) {
    return <p className={styles.loading}>{t('loading')}</p>;
  }
  return <Pronunciation guide={guide.data ?? null} wordBank={wordBank.data} />;
}

function Pronunciation({ guide, wordBank }: { guide: Schemas['PronunciationGuide'] | null; wordBank: Schemas['WordBankEntry'][] }) {
  const { t } = useTranslation('pronunciation');
  const { target } = useLanguage();
  const { name: languageName, dialect } = useTarget();
  const forms = useMainForm();
  const firstWord = wordBank[0] ? forms.pick(wordBank[0]).text : '';
  const player = usePronunciation(guide?.phrases[0] ?? firstWord, target.code, dialect?.locale ?? null, forms.dialectFirst ? 'dialect' : 'female');
  return (
    <div className={styles.page}>
      <PageHeader flavourKey="nav.pronunciation" fallback={t('title')} subtitleKey="pronunciation" subtitle={t('subtitle')} />
      <div className={styles.grid}>
        <div className={`${styles.half} ${styles.stack}`}>
          <SpeakCard player={player} />
          <VoiceCard player={player} />
          {guide && <PhrasesCard phrases={guide.phrases} player={player} />}
        </div>
        <div className={`${styles.half} ${styles.stack}`}>
          {guide && <VerbTables verbs={guide.verbs} tenses={guide.tenses} player={player} />}
          {guide && <VowelGuide groups={guide.vowelGroups} player={player} />}
          <Dictionary entries={wordBank} />
        </div>
      </div>
      <p className={styles.loading}>{t('voice.note', { language: languageName })}</p>
    </div>
  );
}
