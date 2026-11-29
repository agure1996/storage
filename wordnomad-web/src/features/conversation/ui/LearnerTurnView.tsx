import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui';
import type { ConversationAudio } from '../hooks/useConversationAudio';
import type { ConversationSession } from '../hooks/useConversation';
import type { LearnerTurn } from '../model/conversation';
import { correctionChanged, diffWords } from '../model/wordDiff';
import { toneOf, typeKey } from './issueTypes';
import { scoreTone } from './scoreTone';
import styles from './ChatCard.module.css';

interface Props {
  index: number;
  turn: LearnerTurn;
  session: ConversationSession;
  audio: ConversationAudio;
  lang: string;
}

/** Your message and its marking: stars, what was fixed, the natural way to say it, each mistake and why. */
export function LearnerTurnView({ index, turn, session, audio, lang }: Props) {
  const { t } = useTranslation('conversation');
  const fb = turn.fb;
  const say = (text: string) => audio.play({ key: String(index), text, voice: session.voices.you, lang: session.voices.lang });
  const better = fb ? fb.natural || fb.corrected : '';
  return (
    <>
      <div className={`${styles.msg} ${styles.you}`}>
        <button type="button" className={`${styles.bubble} ${audio.playing === String(index) ? styles.playing : ''}`} lang={lang} onClick={() => say(turn.text)}>
          {turn.voice && <span className={styles.voiceNote}>{t('turn.voiceNote')}</span>}
          {turn.text}
        </button>
      </div>
      {fb ? (
        <div className={`${styles.feedback} ${fb.score ? scoreTone(fb.score) : ''}`}>
          <div className={styles.verdictRow}>
            {fb.score > 0 && (
              <span className={styles.stars} role="img" aria-label={t('turn.stars', { score: fb.score })}>
                {'★'.repeat(fb.score)}
                {'☆'.repeat(5 - fb.score)}
              </span>
            )}
            <span className={styles.verdict}>{fb.verdict}</span>
          </div>
          {correctionChanged(turn.text, fb.corrected, turn.voice) && (
            <p className={styles.row}>
              <span className={styles.key}>{t('turn.fixed')}</span>
              <span lang={lang}>
                {diffWords(turn.text, fb.corrected).map((part, i) => {
                  const Tag = part.change === 'removed' ? 'del' : part.change === 'added' ? 'ins' : 'span';
                  return <Tag key={i}>{part.text} </Tag>;
                })}
              </span>
            </p>
          )}
          {fb.natural && fb.natural.trim() !== fb.corrected.trim() && (
            <p className={styles.row}>
              <span className={styles.key}>{t('turn.natural')}</span>
              <span lang={lang} className={styles.natural}>
                {fb.natural}
              </span>
            </p>
          )}
          {better && (
            <div className={styles.tools}>
              <button type="button" onClick={() => say(better)}>
                {t('turn.hearRight')}
              </button>
            </div>
          )}
          {fb.issues.length > 0 && (
            <ul className={styles.issues}>
              {fb.issues.map((issue, i) => (
                <li key={i} className={toneOf(issue.type)}>
                  <span>
                    <span className={styles.tag}>{t(`types.${typeKey(issue.type)}`)}</span>
                    <del lang={lang}>{issue.wrong}</del> → <ins lang={lang}>{issue.right}</ins>
                  </span>
                  <span className={styles.why}>{issue.why}</span>
                </li>
              ))}
            </ul>
          )}
          {fb.good && <p className={styles.good}>✓ {fb.good}</p>}
        </div>
      ) : (
        turn.error &&
        !session.viewing && (
          <div className={styles.failed} role="alert">
            <span>{t(`problems.${turn.error}`)}</span>
            <Button variant="ghost" disabled={session.busy} onClick={() => session.retry(index)}>
              {t('turn.retry')}
            </Button>
          </div>
        )
      )}
    </>
  );
}
