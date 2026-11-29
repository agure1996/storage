import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui';
import type { ConversationAudio, Utterance } from '../hooks/useConversationAudio';
import type { ConversationSession } from '../hooks/useConversation';
import { averageScore, mistakeCount, yourMessages } from '../model/conversation';
import { scoreTone } from './scoreTone';
import styles from './ReviewPanel.module.css';

/** The end-of-conversation review: score, summary, what went well, patterns to drill, and the replay. */
export function ReviewPanel({ session, audio, lang }: { session: ConversationSession; audio: ConversationAudio; lang: string }) {
  const { t } = useTranslation('conversation');
  const c = session.shown;
  const review = c.review;
  if (!review) return null;
  const avg = averageScore(c);

  /** The whole conversation in two voices; "corrected" replaces your lines with the natural (or corrected) version. */
  const replay = (corrected: boolean): Utterance[] =>
    c.turns.map((turn, i) =>
      turn.role === 'them'
        ? { key: String(i), text: turn.nl, voice: session.voices.partner, lang: session.voices.lang }
        : { key: String(i), text: corrected && turn.fb ? turn.fb.natural || turn.fb.corrected || turn.text : turn.text, voice: session.voices.you, lang: session.voices.lang },
    );

  return (
    <section className={styles.review} aria-label={t('review.label')}>
      <div className={styles.head}>
        <div className={`${styles.big} ${scoreTone(avg)}`}>
          {avg ? avg.toFixed(1) : '–'}
          <small> / 5</small>
        </div>
        <div>
          <h2 className={styles.headline}>{review.headline || t('review.label')}</h2>
          <div className={styles.facts}>
            <span>{t('review.messages', { count: yourMessages(c) })}</span>
            <span>{t('review.mistakes', { count: mistakeCount(c) })}</span>
            <span>{review.goalMet ? t('review.goalMet') : t('review.goalNotYet')}</span>
            {review.level && <span>{t('review.soundedLike', { level: review.level })}</span>}
          </div>
        </div>
      </div>
      {review.summary && <p>{review.summary}</p>}
      <div className={styles.bar}>
        <Button variant="primary" onClick={() => audio.playList(replay(true))}>
          {t('review.playCorrected')}
        </Button>
        <Button onClick={() => audio.playList(replay(false))}>{t('review.playAsSaid')}</Button>
        <Button variant="ghost" onClick={audio.stop}>
          {t('review.stop')}
        </Button>
      </div>
      {review.strengths.length > 0 && (
        <div>
          <h3 className={styles.sub}>{t('review.strengths')}</h3>
          <ul className={styles.list}>
            {review.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      {review.patterns.length > 0 && (
        <div>
          <h3 className={styles.sub}>{t('review.patterns')}</h3>
          <ol className={styles.list}>
            {review.patterns.map((p, i) => (
              <li key={i}>
                <b>{p.title}</b>
                <span className={styles.rule}>{p.rule}</span>
                {p.drills.map((drill, j) => (
                  <span key={j} className={styles.drill}>
                    <span lang={lang}>{drill}</span>
                    <button type="button" aria-label={t('review.hear', { text: drill })} onClick={() => audio.play({ key: null, text: drill, voice: session.voices.you, lang: session.voices.lang })}>
                      ▶
                    </button>
                  </span>
                ))}
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className={styles.bar}>
        {session.viewing ? (
          <Button variant="ghost" onClick={() => session.view(null)}>
            {t('review.back')}
          </Button>
        ) : (
          <>
            <Button onClick={() => session.start(c.scene)}>{t('review.again')}</Button>
            <Button variant="ghost" onClick={() => document.querySelector<HTMLButtonElement>('[aria-labelledby="scene-label"] button')?.focus()}>
              {t('review.another')}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
