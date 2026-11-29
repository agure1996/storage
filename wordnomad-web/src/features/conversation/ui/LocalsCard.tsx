import { useTranslation } from 'react-i18next';
import { useTarget } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { Card, SpeakerButton } from '@/shared/ui';
import type { SpeechProfile } from '../model/localSpeech';
import styles from './LocalsCard.module.css';

interface Props {
  profile: SpeechProfile | undefined;
}

/**
 * "How locals say it": the speech profile of a dialect to study from: its feel, its habits, and each kind of local
 * speech (greetings with their replies, forms of address, reactions …), every phrase playable in a voice of that
 * dialect. Nothing for a language without profiles.
 */
export function LocalsCard({ profile }: Props) {
  const { t } = useTranslation('conversation');
  const target = useTarget();
  if (!profile) return null;
  const dialect = target.dialects.find((d) => d.locale === profile.dialect);
  const say = (text: string) => <SpeakerButton text={text} lang={profile.dialect} voice="dialect" size="sm" />;

  return (
    <Card
      className={styles.card}
      title={
        <>
          {dialect && (
            <span className={styles.flag} aria-hidden="true">
              {dialect.flagEmoji}{' '}
            </span>
          )}
          {t('locals.title')}
        </>
      }
      aria-label={t('locals.label', { dialect: dialect?.name ?? profile.dialect })}
    >
      <p className={styles.summary}>{profile.summary}</p>
      {profile.habits.length > 0 && (
        <details className={styles.section}>
          <summary>{t('locals.habits')}</summary>
          <ul className={styles.habits}>
            {profile.habits.map((habit) => (
              <li key={habit}>{habit}</li>
            ))}
          </ul>
        </details>
      )}
      {profile.sections.map((section) => (
        <details key={section.id} className={styles.section}>
          <summary>{section.title}</summary>
          <ul className={styles.phrases}>
            {section.phrases.map((phrase: Schemas['LocalPhrase']) => (
              <li key={phrase.text} className={styles.phrase}>
                <div className={styles.line}>
                  {say(phrase.text)}
                  <span lang={profile.dialect} className={styles.arabic}>
                    {phrase.text}
                  </span>
                  <span className={styles.meaning}>{phrase.meaning}</span>
                </div>
                <span className={styles.translit}>{phrase.transliteration}</span>
                {phrase.reply && (
                  <div className={styles.line}>
                    <span className={styles.replyLabel}>{t('locals.reply')}</span>
                    {say(phrase.reply)}
                    <span lang={profile.dialect} className={styles.arabic}>
                      {phrase.reply}
                    </span>
                    <span className={styles.translit}>{phrase.replyTransliteration}</span>
                  </div>
                )}
                {phrase.note && <span className={styles.note}>{phrase.note}</span>}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </Card>
  );
}
