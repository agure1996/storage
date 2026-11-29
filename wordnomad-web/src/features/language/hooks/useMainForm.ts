import { useCallback } from 'react';
import type { VoiceKind } from '@/shared/lib/audioLibrary';
import { speak } from '@/shared/lib/speech';
import { pickForm, voiceForForm, type BothForms, type Picked } from '../model/mainForm';
import { useScriptPrefs } from './useScriptPrefs';
import { useTarget } from './useTarget';

export interface SpeakArgs {
  text: string;
  lang: string;
  voice: VoiceKind;
}

/**
 * The learner's main form (see ScriptSettings): Khaleeji or MSA for Arabic, just the text for Dutch.
 * Every place that plays or asks course text goes through this, so one switch changes what you hear everywhere.
 */
export function useMainForm() {
  const target = useTarget();
  const [prefs] = useScriptPrefs();
  const hasDialect = Boolean(target.dialect);
  const dialectLocale = target.dialect?.locale ?? target.code;

  const pick = useCallback((forms: BothForms): Picked => pickForm(forms, prefs.main, hasDialect), [prefs.main, hasDialect]);

  /** What speak() needs for one form: its text, its locale (the dialect has its own) and a voice to match. */
  const argsFor = useCallback(
    (form: { text: string; isDialect: boolean }, base: VoiceKind = 'female'): SpeakArgs => ({
      text: form.text,
      lang: form.isDialect ? dialectLocale : target.code,
      voice: voiceForForm(base, form.isDialect),
    }),
    [dialectLocale, target.code],
  );

  /** speak() arguments for the main form of this text. */
  const speakArgs = useCallback((forms: BothForms, base: VoiceKind = 'female') => argsFor(pick(forms), base), [argsFor, pick]);

  /** Plays the main form of this text. */
  const say = useCallback(
    (forms: BothForms, { base = 'female', rate = 1 }: { base?: VoiceKind; rate?: number } = {}) => {
      const args = speakArgs(forms, base);
      return speak(args.text, args.lang, { voice: args.voice, rate });
    },
    [speakArgs],
  );

  return { main: prefs.main, dialectFirst: hasDialect && prefs.main === 'dialect', pick, argsFor, speakArgs, say };
}

export type MainFormApi = ReturnType<typeof useMainForm>;
