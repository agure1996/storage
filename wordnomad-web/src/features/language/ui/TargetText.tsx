import { useTranslation } from 'react-i18next';
import { stripHarakat } from '@/shared/lib/arabicScript';
import { speak } from '@/shared/lib/speech';
import { useMainForm } from '../hooks/useMainForm';
import { useScriptPrefs } from '../hooks/useScriptPrefs';
import { useTarget } from '../hooks/useTarget';
import styles from './TargetText.module.css';

interface Props {
  text: string;
  transliteration?: string | null;
  dialect?: string | null;
  dialectTransliteration?: string | null;
  className?: string;
  /** A man says it (a dialogue speaker): the other form plays with a male voice. */
  male?: boolean;
}

/**
 * A piece of course text in the language being learned, shown the way the learner chose (see ScriptSettings): the
 * main form first (Khaleeji or MSA for Arabic), with or without vowel marks, with its transliteration, and the other
 * form under it with its own play button. For Dutch it is just the text.
 */
export function TargetText({ text, transliteration, dialect, dialectTransliteration, className, male = false }: Props) {
  const { t } = useTranslation();
  const target = useTarget();
  const [prefs] = useScriptPrefs();
  const forms = useMainForm();
  const picked = forms.pick({ text, transliteration, dialect, dialectTransliteration });
  const marks = (s: string) => (prefs.vowels ? s : stripHarakat(s));
  const lang = (isDialect: boolean) => (isDialect ? (target.dialect?.locale ?? target.code) : target.code);
  const other = picked.other;
  const otherName = other ? (other.isDialect ? (target.dialect?.name ?? '') : t('script.standard')) : '';

  return (
    <span className={`${styles.wrap} ${className ?? ''}`}>
      {picked.text && <span lang={lang(picked.isDialect)}>{marks(picked.text)}</span>}
      {picked.text && prefs.transliteration && picked.transliteration && <span className={styles.translit}>{picked.transliteration}</span>}
      {prefs.dialect && other && (
        <span className={styles.dialect}>
          <span className={styles.dialectName}>{otherName}</span>
          <span lang={lang(other.isDialect)}>{marks(other.text)}</span>
          <button
            type="button"
            className={styles.play}
            aria-label={t('script.hearOther', { form: otherName, text: marks(other.text) })}
            onClick={() => {
              const args = forms.argsFor(other, male ? 'male' : 'female');
              void speak(args.text, args.lang, { voice: args.voice });
            }}
          >
            <svg viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 1l7 4-7 4z" />
            </svg>
          </button>
          {prefs.transliteration && other.transliteration && <span className={styles.translit}>{other.transliteration}</span>}
        </span>
      )}
    </span>
  );
}
