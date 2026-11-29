import { Fragment, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage, useTarget } from '@/features/language';
import { Button, Card } from '@/shared/ui';
import type { ConversationAudio } from '../hooks/useConversationAudio';
import type { ConversationSession } from '../hooks/useConversation';
import { lastPartnerStyle, MAX_MESSAGES, yourMessages } from '../model/conversation';
import { Composer } from './Composer';
import { LearnerTurnView } from './LearnerTurnView';
import { PartnerTurnView } from './PartnerTurnView';
import { ReviewPanel } from './ReviewPanel';
import styles from './ChatCard.module.css';

interface Props {
  session: ConversationSession;
  audio: ConversationAudio;
  glossary: Map<string, string>;
}

/** The conversation itself: who you're talking to, the goal, the messages with their marking, and the review. */
export function ChatCard({ session, audio, glossary }: Props) {
  const { t, i18n } = useTranslation('conversation');
  const { target } = useLanguage();
  const language = useTarget().name;
  const { shown, scene, viewing } = session;
  const styleLabel = (id: string) => session.guide.styles.find((x) => x.id === id)?.label ?? id;
  const end = useRef<HTMLDivElement>(null);
  const seen = useRef<number | null>(null);
  const used = yourMessages(shown);
  const live = !viewing && !shown.ended;

  // Something new in the conversation: bring it into view above the answer box. Not on opening the page, which
  // starts at the top like any other page.
  const progress = shown.turns.length + (session.busy ? 0.5 : 0) + (shown.review ? 1000 : 0);
  useEffect(() => {
    const first = seen.current === null;
    seen.current = progress;
    const el = end.current;
    if (first || !el) return;
    // keep it clear of the answer box (next to it), which is taller with the keyboard open
    const box = el.nextElementSibling as HTMLElement | null;
    el.style.scrollMarginBottom = `${(box?.offsetHeight ?? 0) + 16}px`;
    el.scrollIntoView?.({ block: 'end', behavior: 'smooth' });
  }, [progress, session.reviewing]);

  const when = new Date(shown.date).toLocaleString(i18n.language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <Card className={styles.card} aria-label={t('chat.label')}>
      <header className={styles.head}>
        <span className={styles.avatar} aria-hidden="true">
          {scene.partner.replace('Dokter ', '').charAt(0)}
        </span>
        <div className={styles.who}>
          <b>{scene.partner}</b>
          <span>{viewing ? `${scene.place} · ${when}` : scene.place}</span>
        </div>
        <Button variant="ghost" disabled={session.busy || session.reviewing} onClick={() => session.start(session.current.scene)}>
          {t('chat.new')}
        </Button>
      </header>
      <div className={styles.goal}>
        <span>
          <b>{t('chat.goal')}</b> {scene.goal}
        </span>
        <span className={styles.dots} role="img" aria-label={t('chat.used', { used, max: MAX_MESSAGES })}>
          {Array.from({ length: MAX_MESSAGES }, (_, i) => (
            <i key={i} className={i < used ? styles.on : undefined} />
          ))}
        </span>
      </div>

      <div className={styles.log} aria-live="polite">
        {session.loadingPast && <p className={styles.thinking}>{t('chat.loadingPast')}</p>}
        {session.pastFailed && <p className={styles.thinking}>{t('chat.pastFailed')}</p>}
        {shown.turns.map((turn, i) =>
          turn.role === 'them' ? (
            <Fragment key={i}>
              {/* Where the speaking style changed: a quiet line, so you can see the partner now talks differently. */}
              {turn.style && lastPartnerStyle(shown.turns.slice(0, i)) && lastPartnerStyle(shown.turns.slice(0, i)) !== turn.style && (
                <p className={styles.styleChange}>{t('chat.styleNow', { style: styleLabel(turn.style) })}</p>
              )}
              <PartnerTurnView index={i} turn={turn} session={session} audio={audio} glossary={glossary} lang={target.code} />
            </Fragment>
          ) : (
            <LearnerTurnView key={i} index={i} turn={turn} session={session} audio={audio} lang={target.code} />
          ),
        )}
        {/* A style picked mid-conversation takes effect with the partner's next reply: say so until then. */}
        {!viewing && !shown.ended && lastPartnerStyle(shown.turns) && lastPartnerStyle(shown.turns) !== session.style.id && (
          <p className={styles.styleChange}>{t('chat.styleNext', { style: session.style.label })}</p>
        )}
        {session.busy && !viewing && <p className={styles.thinking}>{t('chat.reading', { name: scene.partner, language })}</p>}
        {session.reviewing && !viewing && <p className={styles.thinking}>{t('chat.reviewing')}</p>}
        {shown.review ? (
          <ReviewPanel session={session} audio={audio} lang={target.code} />
        ) : (
          shown.ended &&
          !viewing &&
          !session.reviewing && (
            <div className={styles.failed}>
              <span>
                {t('chat.reviewFailed')}
                {session.reviewProblem && ` ${t(`problems.${session.reviewProblem}`)}`}
              </span>
              <Button variant="ghost" onClick={session.retryReview}>
                {t('chat.retryReview')}
              </Button>
            </div>
          )
        )}
      </div>
      <div ref={end} className={styles.end} aria-hidden="true" />

      {live && <Composer session={session} audio={audio} />}
    </Card>
  );
}
