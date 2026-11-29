import type { VoiceKind } from '@/shared/lib/audioLibrary';
import type { MainForm } from './scriptPrefs';

/** A piece of course text in both forms, as the content files give it (words, sentences, dialogue lines). */
export interface BothForms {
  text: string;
  transliteration?: string | null;
  dialect?: string | null;
  dialectTransliteration?: string | null;
}

/** The form to hear, read first and practise, and the other one. */
export interface Picked {
  text: string;
  transliteration: string | null;
  /** True when `text` is the dialect form. */
  isDialect: boolean;
  /** The other form, or null when there is only one (the word is the same in both, or the language has no dialect). */
  other: { text: string; transliteration: string | null; isDialect: boolean } | null;
}

/**
 * Picks the main form: the dialect when the learner chose it and this text has one, otherwise the standard text.
 * `hasDialect` is false for a language taught without a dialect (Dutch), which always gets the text as it is.
 */
export function pickForm(forms: BothForms, main: MainForm, hasDialect: boolean): Picked {
  const standard = { text: forms.text, transliteration: forms.transliteration ?? null, isDialect: false };
  const dialect = hasDialect && forms.dialect ? { text: forms.dialect, transliteration: forms.dialectTransliteration ?? null, isDialect: true } : null;
  const [first, second] = main === 'dialect' && dialect ? [dialect, standard] : [standard, dialect];
  return { ...first, other: second };
}

/** The recorded voice for a form: a Gulf voice for the dialect, the standard voice otherwise (man or woman kept). */
export function voiceForForm(base: VoiceKind, isDialect: boolean): VoiceKind {
  if (!isDialect) return base;
  return base === 'male' || base === 'dialectMale' ? 'dialectMale' : 'dialect';
}
