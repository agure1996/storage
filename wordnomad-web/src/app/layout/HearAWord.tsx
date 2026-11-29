import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ArabicKeyboard, useArabicKeyboard, useLanguage, useTarget } from '@/features/language';
import { speak } from '@/shared/lib/speech';
import styles from './HearAWord.module.css';

/**
 * Type anything in the language you're learning and hear it read by a native voice. Arabic can be typed on an
 * English keyboard (the keys type Arabic), or with the on-screen keyboard that the ⌨ button opens under the bar.
 */
export function HearAWord() {
  const { t } = useTranslation();
  const { target } = useLanguage();
  const languageName = useTarget().name;
  const [text, setText] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const keyboard = useArabicKeyboard(box, text, setText);
  const [keysOpen, setKeysOpen] = useState(false);
  const label = t('hearWord.label', { language: languageName });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim()) {
      void speak(text.trim(), target.code);
    }
  }

  return (
    <div className={styles.wrap}>
      <form className={`glass ${styles.form}`} onSubmit={submit} role="search">
        <svg className={styles.icon} aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m20 20-4-4" />
        </svg>
        <label htmlFor="hear-a-word" className="visually-hidden">
          {label}
        </label>
        <input
          ref={box}
          id="hear-a-word"
          className={styles.input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={keyboard.onKeyDown}
          placeholder={label}
          autoComplete="off"
          spellCheck={false}
          lang={target.code}
        />
        {keyboard.enabled && (
          <button
            type="button"
            className={styles.keys}
            aria-expanded={keysOpen}
            aria-label={keysOpen ? t('keyboard.hide') : t('keyboard.show')}
            title={keysOpen ? t('keyboard.hide') : t('keyboard.show')}
            onClick={() => setKeysOpen((open) => !open)}
          >
            ⌨
          </button>
        )}
        <button type="submit" className={styles.button}>
          {t('hearWord.button')}
        </button>
      </form>
      {keyboard.enabled && keysOpen && (
        <div className={styles.panel}>
          <ArabicKeyboard keyboard={keyboard} remember={false} alwaysOpen />
        </div>
      )}
    </div>
  );
}
