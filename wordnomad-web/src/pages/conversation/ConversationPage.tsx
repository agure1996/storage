import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useConversationGuide, useWordBank } from '@/features/content';
import { ChatCard, ClaudeCard, HistoryCard, LocalsCard, MistakesCard, SettingsCard, profileFor, useConversation, useConversationAudio } from '@/features/conversation';
import { useLanguage, useMainForm, useTarget } from '@/features/language';
import { newWordGlossary, useWords } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { ErrorState } from '@/shared/ui';
import styles from '../page.module.css';
import { PageHeader } from '../PageHeader';

/** Gesprek: short conversations with a goal. Claude marks every message, plays the partner, and reviews the whole chat. */
export function ConversationPage() {
  const { t } = useTranslation('conversation');
  const guide = useConversationGuide();
  const wordBank = useWordBank();
  const words = useWords();

  const queries = [guide, wordBank, words];
  const failed = queries.find((q) => q.isError);
  if (failed) {
    return <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => void q.refetch())} />;
  }
  if (!guide.data || !wordBank.data || !words.data) {
    return <p className={styles.loading}>{t('loading')}</p>;
  }
  return <Conversation guide={guide.data} wordBank={wordBank.data} words={words.data} />;
}

interface Props {
  guide: Schemas['ConversationGuide'];
  wordBank: Schemas['WordBankEntry'][];
  words: Schemas['Word'][];
}

function Conversation({ guide, wordBank, words }: Props) {
  const { t } = useTranslation('conversation');
  const { target } = useLanguage();
  const audio = useConversationAudio(target.code);
  const languageName = useTarget().name;
  const forms = useMainForm();
  const dialect = useTarget().dialect;
  const session = useConversation(guide, audio, forms.dialectFirst ? (dialect?.locale ?? null) : null);
  const glossary = useMemo(() => newWordGlossary(wordBank, words), [wordBank, words]);

  return (
    <div className={styles.page}>
      <PageHeader flavourKey="conversation.title" fallback={t('title')} subtitleKey="conversation" subtitle={t('subtitle', { language: languageName })} />
      <div className={styles.grid}>
        <div className={`${styles.narrow} ${styles.stack}`}>
          <SettingsCard session={session} />
          {/* the style's dialect, or else the one chosen in the sidebar (MSA style: still learn how locals talk) */}
          <LocalsCard profile={session.profile ?? profileFor(guide.profiles, dialect?.locale)} />
          <ClaudeCard session={session} />
          <MistakesCard conversation={session.shown} />
          <HistoryCard session={session} />
        </div>
        <div className={styles.wide}>
          <ChatCard session={session} audio={audio} glossary={glossary} />
        </div>
      </div>
    </div>
  );
}
