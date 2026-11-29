import { useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { ArabicKeyboard as Keyboard } from '../hooks/useArabicKeyboard';
import { useScriptPrefs } from '../hooks/useScriptPrefs';
import { ARABIC_101, EXTRA_KEYS, HARAKAT, LETTER_ROWS } from '../model/arabicLayout';
import styles from './ArabicKeyboard.module.css';

/** The English key each letter sits on, shown small so the learner learns the Arabic 101 positions. */
const LATIN: Record<string, string> = { Backquote: '`', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' };
const latinOf = (code: string) => LATIN[code] ?? code.replace('Key', '');

// Clicking a key must not take the focus away from the text box (or the caret position is lost).
const keepFocus = (event: MouseEvent) => event.preventDefault();

/**
 * An on-screen Arabic keyboard under a text box, for a computer without an Arabic layout: the letters in their
 * Arabic 101 positions (so it doubles as a map of the physical keys), the hamza forms, and the vowel marks.
 * Renders nothing unless the language being learnt is written in Arabic.
 *
 * @param physical false where the box also takes English (a search): the "my keys type Arabic" option is not offered
 * @param remember false for a box that is not mainly for Arabic answers: the keyboard starts closed there and opening
 *                 it is not remembered (answer boxes share one remembered open/closed choice)
 * @param alwaysOpen the keys without their own show/hide button, for a place that opens and closes the keyboard itself
 */
export function ArabicKeyboard({ keyboard, physical = true, remember = true, alwaysOpen = false }: { keyboard: Keyboard; physical?: boolean; remember?: boolean; alwaysOpen?: boolean }) {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useScriptPrefs();
  const [openHere, setOpenHere] = useState(false);
  if (!keyboard.enabled) return null;
  const open = alwaysOpen || (remember ? prefs.keyboard : openHere);
  const toggle = () => (remember ? setPrefs({ keyboard: !open }) : setOpenHere(!open));

  const key = (char: string, label: string, hint?: string) => (
    <button key={label + char} type="button" className={styles.key} onMouseDown={keepFocus} onClick={() => keyboard.type(char)} aria-label={label}>
      <span lang="ar" className={styles.char}>
        {char.length === 1 && /[ً-ْ]/.test(char) ? `ـ${char}` : char}
      </span>
      {hint && (
        <span className={styles.latin} aria-hidden="true">
          {hint}
        </span>
      )}
    </button>
  );

  return (
    <div className={styles.wrap}>
      <div className={styles.bar}>
        {!alwaysOpen && (
          <button type="button" className={styles.toggle} aria-expanded={open} onClick={toggle}>
            ⌨ {open ? t('keyboard.hide') : t('keyboard.show')}
          </button>
        )}
        {physical && (
          <label className={styles.option}>
            <input type="checkbox" checked={prefs.typeArabic} onChange={(e) => setPrefs({ typeArabic: e.target.checked })} /> {t('keyboard.typeArabic')}
          </label>
        )}
      </div>
      {open && (
        <div className={styles.board} role="group" aria-label={t('keyboard.label')}>
          {LETTER_ROWS.map((row, i) => (
            <div key={i} className={styles.row}>
              {row.map((code) => {
                const plain = ARABIC_101[code]?.plain ?? '';
                return key(plain, plain, latinOf(code));
              })}
            </div>
          ))}
          <div className={styles.row}>{EXTRA_KEYS.map((k) => key(k.char, k.name))}</div>
          <div className={styles.row}>{HARAKAT.map((k) => key(k.char, k.name))}</div>
          <div className={styles.row}>
            <button type="button" className={`${styles.key} ${styles.space}`} onMouseDown={keepFocus} onClick={() => keyboard.type(' ')}>
              {t('keyboard.space')}
            </button>
            <button type="button" className={`${styles.key} ${styles.wide}`} onMouseDown={keepFocus} onClick={keyboard.backspace} aria-label={t('keyboard.backspace')}>
              ⌫
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
