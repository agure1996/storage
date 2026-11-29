import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArabicKeyboard, useArabicKeyboard, useLanguage, useTarget } from '@/features/language';
import { useRecognition } from '@/shared/hooks/useRecognition';
import { Button, MicButton } from '@/shared/ui';
import { useClaudeUsage } from '../api/claude';
import type { ConversationAudio } from '../hooks/useConversationAudio';
import type { ConversationSession } from '../hooks/useConversation';
import styles from './ChatCard.module.css';

/** Where you answer: type (Enter sends), or record a voice note that is sent as soon as you stop talking. */
export function Composer({ session, audio }: { session: ConversationSession; audio: ConversationAudio }) {
  const { t } = useTranslation('conversation');
  const { target } = useLanguage();
  const language = useTarget().name;
  const [text, setText] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  // In a dialect style you answer in that dialect, so listen for it.
  const recognition = useRecognition(session.voices.lang ?? target.speechLocale, { warm: session.current.mode === 'voice' });
  const usage = useClaudeUsage();
  const voice = session.current.mode === 'voice';
  const ready = session.canSend && usage.data?.configured !== false;
  const keyboard = useArabicKeyboard(box, text, setText, !voice);

  const send = (message: string, alts: string[] | null = null) => {
    if (!ready || !message.trim()) return;
    session.send(message, alts);
    setText('');
    recognition.reset();
  };

  const listen = async () => {
    audio.stop();
    const guesses = await recognition.listen();
    const best = guesses?.[0]?.trim();
    if (best) {
      setText(best);
      send(best, guesses);
    }
  };

  return (
    <div className={styles.compose}>
      {usage.data?.configured === false && <p className={styles.notice}>{t('compose.notConfigured')}</p>}
      {voice && (
        <div className={styles.voiceBox}>
          {recognition.supported ? (
            <MicButton state={recognition.state} label={t('compose.mic')} onListen={() => void listen()} onStop={recognition.stop} />
          ) : (
            <p className={styles.hint}>{t('compose.noMic')}</p>
          )}
          <p className={styles.hint}>{t('compose.voiceHint', { language })}</p>
        </div>
      )}
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <textarea
          ref={box}
          className={styles.input}
          rows={1}
          value={text}
          lang={target.code}
          aria-label={t('compose.label')}
          maxLength={500}
          placeholder={voice ? t('compose.voicePlaceholder') : t('compose.placeholder', { language })}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !voice) {
              e.preventDefault();
              send(text);
              return;
            }
            keyboard.onKeyDown(e);
          }}
        />
        <Button type="submit" variant="primary" disabled={!ready}>
          {voice ? t('compose.sendVoice') : t('compose.send')}
        </Button>
      </form>
      <ArabicKeyboard keyboard={keyboard} />
      <div className={styles.actions}>
        {!voice && <p className={styles.hint}>{t('compose.typeHint')}</p>}
        <Button variant="ghost" disabled={!session.canEnd || !ready} onClick={session.end}>
          {t('compose.end')}
        </Button>
      </div>
    </div>
  );
}
