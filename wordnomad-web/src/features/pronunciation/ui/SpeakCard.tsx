import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArabicKeyboard, useArabicKeyboard, useLanguage, useTarget } from '@/features/language';
import { useRecognition } from '@/shared/hooks/useRecognition';
import { googleTranslateUrl } from '@/shared/lib/googleTranslate';
import { scoreSpeech } from '@/shared/lib/textMatch';
import { Button, Card, MicButton, SpeechResult } from '@/shared/ui';
import type { Pronunciation } from '../hooks/usePronunciation';
import { useSentenceCheck } from '../hooks/useSentenceCheck';
import { wordsOf } from '../model/text';
import { CheckPanel, PlayIcon } from './CheckPanel';
import styles from './SpeakCard.module.css';

/**
 * Type anything and hear it: whole, slowly, three times, or one word at a time. The small ▶ in the box plays it and
 * has Claude check it: the correction, why, a translation and the words in it. Then say it yourself: once there is a
 * correction, your speech is compared with that instead of what you typed.
 */
export function SpeakCard({ player, className }: { player: Pronunciation; className?: string }) {
  const { t } = useTranslation('pronunciation');
  const { pair, target } = useLanguage();
  const { name: languageName, dialect } = useTarget();
  const recognition = useRecognition(target.speechLocale);
  const check = useSentenceCheck(dialect?.locale ?? null);
  const better = check.state.status === 'done' && check.state.result.changed ? check.state.result.corrected : null;
  const sayTarget = better ?? player.text;
  const heard = recognition.state.status === 'heard' && sayTarget.trim() ? scoreSpeech(sayTarget, recognition.state.guesses) : null;
  const playAndCheck = () => {
    player.play();
    recognition.reset();
    void check.run(player.text);
  };
  const words = wordsOf(player.text);
  const box = useRef<HTMLTextAreaElement>(null);
  const keyboard = useArabicKeyboard(box, player.text, (text) => {
    player.setText(text);
    recognition.reset();
    check.clear();
  });

  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} aria-label={t('speak.label')}>
      <div className={styles.box}>
        <textarea
          ref={box}
          className={styles.text}
          value={player.text}
          onChange={(e) => {
            player.setText(e.target.value);
            recognition.reset();
            check.clear();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              player.play();
              return;
            }
            keyboard.onKeyDown(e);
          }}
          lang={target.code}
          spellCheck={false}
          rows={3}
          aria-label={t('speak.textLabel', { language: languageName })}
        />
        <button type="button" className={styles.playCheck} aria-label={t('check.playAndCheck')} title={t('check.playAndCheck')} onClick={playAndCheck}>
          <PlayIcon />
        </button>
      </div>
      <ArabicKeyboard keyboard={keyboard} />
      <div className={styles.row}>
        <Button variant="primary" onClick={player.play}>
          {t('speak.play')}
        </Button>
        <Button onClick={player.playSlow}>{t('speak.slow')}</Button>
        <Button onClick={player.repeat}>{t('speak.repeat')}</Button>
        <Button onClick={player.stop}>{t('speak.stop')}</Button>
        <Button onClick={player.save}>{t('speak.save')}</Button>
      </div>
      <p className={styles.hint}>{t('speak.shortcut')}</p>

      <CheckPanel check={check} lang={target.code} onHear={player.playText} onRetry={() => void check.run(player.text)} />

      {words.length > 0 && (
        <div className={styles.words}>
          <p className={styles.hint}>{t('speak.tapWord')}</p>
          <div className={styles.chips}>
            {words.map((word, i) => (
              <button key={`${i}-${word}`} type="button" className={`${styles.word} ${player.playing === word ? styles.on : ''}`} lang={target.code} onClick={() => player.playPart(word)}>
                {word}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={styles.say}>
        <h3 className={styles.sayTitle}>{better ? t('check.sayCorrected') : t('speak.sayIt')}</h3>
        {better && (
          <p className={styles.hint} lang={target.code} dir="auto">
            {better}
          </p>
        )}
        {recognition.supported ? (
          <>
            <MicButton size="md" state={recognition.state} onListen={() => void recognition.listen()} onStop={recognition.stop} label={t('speak.sayItLabel')} />
            {heard && <SpeechResult score={heard} lang={target.code} />}
          </>
        ) : (
          <p className={styles.hint}>{t('speak.noMic')}</p>
        )}
      </div>

      <a className={styles.link} href={googleTranslateUrl(player.text, target.code, pair.source)} target="_blank" rel="noopener noreferrer">
        {t('speak.google')} ↗
      </a>
    </Card>
  );
}
