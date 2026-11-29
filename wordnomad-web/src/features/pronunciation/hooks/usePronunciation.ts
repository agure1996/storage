import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/features/language';
import type { VoiceKind } from '@/shared/lib/audioLibrary';
import { speak, stopSpeaking } from '@/shared/lib/speech';
import { readLocal, readPairLocal, writeLocal, writePairLocal, type PairLike } from '@/shared/lib/storage';
import { addSaved } from '../model/text';

const VOICE_KEY = 'wordnomad.pronunciation.voice';
const RATE_KEY = 'wordnomad.pronunciation.rate';
const SAVED_KEY = 'wordnomad.pronunciation.saved';

/**
 * The voices to choose from: Dutch has two women and a man; a language with a dialect (Arabic) has a woman and a man
 * for the standard language and a woman and a man for the dialect (Khaleeji).
 */
export function voicesFor(lang: string, hasDialect: boolean): VoiceKind[] {
  if (lang.startsWith('nl')) return ['female', 'colette', 'male'];
  return hasDialect ? ['female', 'male', 'dialect', 'dialectMale'] : ['female', 'male'];
}
export const RATE = { min: 0.4, max: 1.3, step: 0.05, initial: 0.9 } as const;
/** Slow is slower than the slider goes by default; single words are never faster than this. */
export const SLOW_RATE = 0.55;
export const WORD_RATE = 0.75;
const REPEATS = 3;
const REPEAT_GAP_MS = 1800;

/** Saved phrases and the chosen voice are kept per language pair; the speed is shared. */
function readSaved(pair: PairLike): string[] {
  try {
    const parsed: unknown = JSON.parse(readPairLocal(SAVED_KEY, pair) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === 'string') : [];
  } catch {
    return [];
  }
}

function readRate(): number {
  const saved = Number(readLocal(RATE_KEY));
  return saved >= RATE.min && saved <= RATE.max ? saved : RATE.initial;
}

/**
 * The pronunciation page's state: the text to hear, the voice and speed (remembered in this browser), what is
 * playing, and the phrases you saved (also only in this browser).
 */
/** @param defaultVoice the voice until the learner picks one (the Gulf voice when Khaleeji is their main form) */
export function usePronunciation(initialText: string, targetLang: string, dialectLocale: string | null = null, defaultVoice: VoiceKind = 'female') {
  const { pair } = useLanguage();
  const voices = voicesFor(targetLang, dialectLocale !== null);
  const [text, setText] = useState(initialText);
  const [voice, setVoiceState] = useState<VoiceKind>(() => {
    const saved = readPairLocal(VOICE_KEY, pair) as VoiceKind | null;
    return saved && voices.includes(saved) ? saved : defaultVoice;
  });
  // Dialect voices speak the dialect's locale (Khaleeji: ar-AE), so the browser's fallback voice matches too.
  const lang = (voice === 'dialect' || voice === 'dialectMale') && dialectLocale ? dialectLocale : targetLang;
  const [rate, setRateState] = useState(readRate);
  const [playing, setPlaying] = useState<string | null>(null);
  const [saved, setSaved] = useState(() => readSaved(pair));
  // Bumped by every new play or Stop, so an older "repeat ×3" loop knows to give up.
  const run = useRef(0);

  useEffect(() => () => stopSpeaking(), []);

  const say = useCallback(
    async (what: string, speed = rate) => {
      const mine = ++run.current;
      setPlaying(what);
      await speak(what, lang, { voice, rate: speed });
      if (run.current === mine) setPlaying(null);
    },
    [lang, voice, rate],
  );

  const stop = useCallback(() => {
    run.current++;
    stopSpeaking();
    setPlaying(null);
  }, []);

  const repeat = useCallback(async () => {
    const mine = ++run.current;
    for (let i = 0; i < REPEATS && run.current === mine; i++) {
      setPlaying(text);
      await speak(text, lang, { voice, rate });
      if (i < REPEATS - 1) await new Promise((resolve) => setTimeout(resolve, REPEAT_GAP_MS));
    }
    if (run.current === mine) setPlaying(null);
  }, [text, lang, voice, rate]);

  const setVoice = useCallback(
    (value: VoiceKind) => {
      writePairLocal(VOICE_KEY, pair, value);
      setVoiceState(value);
    },
    [pair],
  );

  const setRate = useCallback((value: number) => {
    writeLocal(RATE_KEY, String(value));
    setRateState(value);
  }, []);

  const storeSaved = (next: string[]) => {
    writePairLocal(SAVED_KEY, pair, JSON.stringify(next));
    setSaved(next);
  };

  return {
    voices,
    text,
    setText,
    voice,
    setVoice,
    rate,
    setRate,
    playing,
    play: () => void say(text),
    playSlow: () => void say(text, SLOW_RATE),
    repeat: () => void repeat(),
    stop,
    /** Any text at the chosen speed, e.g. a corrected sentence. */
    playText: (what: string) => void say(what),
    /** A single word, a verb form or an example: never faster than WORD_RATE. */
    playPart: (part: string) => void say(part, Math.min(rate, WORD_RATE)),
    /** Puts a phrase in the box and plays it. */
    load: (phrase: string) => {
      setText(phrase);
      void say(phrase);
    },
    saved,
    save: () => storeSaved(addSaved(saved, text)),
    remove: (phrase: string) => storeSaved(saved.filter((p) => p !== phrase)),
  };
}

export type Pronunciation = ReturnType<typeof usePronunciation>;
