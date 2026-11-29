import { useTranslation } from 'react-i18next';
import { markNewWords } from '@/features/words';
import type { ConversationAudio } from '../hooks/useConversationAudio';
import { SLOW_RATE } from '../hooks/useConversationAudio';
import type { ConversationSession } from '../hooks/useConversation';
import type { PartnerTurn } from '../model/conversation';
import styles from './ChatCard.module.css';

interface Props {
  index: number;
  turn: PartnerTurn;
  session: ConversationSession;
  audio: ConversationAudio;
  glossary: Map<string, string>;
  lang: string;
}

/** What the partner said: tap to hear it (normal or slower), show the English, and in voice mode reveal the text. */
export function PartnerTurnView({ index, turn, session, audio, glossary, lang }: Props) {
  const { t } = useTranslation('conversation');
  const veiled = session.shown.mode === 'voice' && !turn.shown && !session.shown.ended;
  const item = { key: String(index), text: turn.nl, voice: session.voices.partner, lang: session.voices.lang };
  return (
    <div className={`${styles.msg} ${styles.them}`}>
      <button type="button" className={`${styles.bubble} ${veiled ? styles.veiled : ''} ${audio.playing === String(index) ? styles.playing : ''}`} lang={lang} onClick={() => audio.play(item)} aria-label={veiled ? t('turn.hiddenLine') : undefined}>
        {veiled
          ? turn.nl
          : markNewWords(turn.nl, glossary).map((part, i) =>
              part.meaning ? (
                <span key={i} className={styles.newWord} title={part.meaning}>
                  {part.text}
                </span>
              ) : (
                <span key={i}>{part.text}</span>
              ),
            )}
      </button>
      {turn.showEn && <p className={styles.english}>{turn.en}</p>}
      <div className={styles.tools}>
        <button type="button" onClick={() => audio.play(item)}>
          {t('turn.play')}
        </button>
        <button type="button" onClick={() => audio.play(item, SLOW_RATE)}>
          {t('turn.slower')}
        </button>
        {veiled && (
          <button type="button" onClick={() => session.reveal(index)}>
            {t('turn.showText')}
          </button>
        )}
        <button type="button" aria-pressed={!!turn.showEn} onClick={() => session.toggleEnglish(index)}>
          {turn.showEn ? t('turn.hideEnglish') : t('turn.english')}
        </button>
      </div>
    </div>
  );
}
