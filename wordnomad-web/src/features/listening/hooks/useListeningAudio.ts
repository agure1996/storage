import { useCallback, useEffect, useRef, useState } from 'react';
import { useMainForm } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import type { VoiceKind } from '@/shared/lib/audioLibrary';
import { speak, stopSpeaking } from '@/shared/lib/speech';
import { readLocal, writeLocal } from '@/shared/lib/storage';

const VOICE_KEY = 'wordnomad.listening.womanVoice';
const RATE_KEY = 'wordnomad.listening.rate';

/** The two women's voices to choose from; men always use the male voice. */
export type WomanVoice = Extract<VoiceKind, 'female' | 'colette'>;
export const WOMAN_VOICES: WomanVoice[] = ['female', 'colette'];
export const RATE = { min: 0.5, max: 1.2, step: 0.05, initial: 0.85 } as const;
/** Pause between two lines of a dialogue, like a breath between speakers. */
export const LINE_GAP_MS = 450;
/** Drills (single words, numbers) play slower than the dialogue, so each sound is clear. */
export const DRILL_RATE = 0.7;
export const PAIR_RATE = 0.75;
export const SENTENCE_RATE = 0.85;
export const ANCHOR_RATE = 0.8;

export interface SpokenLine {
  speaker: number;
  text: string;
  /** The dialect form (Khaleeji), played instead when the learner chose it. */
  dialect?: string | null;
}

function readRate(): number {
  const saved = Number(readLocal(RATE_KEY));
  return saved >= RATE.min && saved <= RATE.max ? saved : RATE.initial;
}

/**
 * Everything the listening page says aloud, one thing at a time. `playing` is the key of what is playing
 * (e.g. "line-2"), so the page can highlight it. Voice and speed are remembered in this browser.
 */
export function useListeningAudio(target: string, source: string) {
  const [womanVoice, setWomanVoiceState] = useState<WomanVoice>(() => {
    const saved = readLocal(VOICE_KEY) as WomanVoice | null;
    return saved && WOMAN_VOICES.includes(saved) ? saved : 'female';
  });
  const [rate, setRateState] = useState(readRate);
  const [playing, setPlaying] = useState<string | null>(null);
  // Bumped by every new play or Stop, so a "play all" loop that is still running knows to give up.
  const run = useRef(0);

  useEffect(() => () => stopSpeaking(), []);

  const voiceFor = useCallback((voice: Schemas['Voice']): VoiceKind => (voice === 'MALE' ? 'male' : womanVoice), [womanVoice]);
  const forms = useMainForm();
  /** A dialogue line in the learner's main form (Khaleeji or MSA for Arabic), in its speaker's voice. */
  const lineArgs = useCallback(
    (line: SpokenLine, speakers: Schemas['Speaker'][]) => forms.speakArgs(line, voiceFor(speakers[line.speaker]?.voice ?? 'FEMALE')),
    [forms, voiceFor],
  );

  /** Says one thing in the language being learned, with a woman's voice unless told otherwise. */
  const say = useCallback(
    async (key: string, text: string, speed: number, voice: VoiceKind = womanVoice, lang: string = target) => {
      const mine = ++run.current;
      setPlaying(key);
      await speak(text, lang, { voice, rate: speed });
      if (run.current === mine) setPlaying(null);
    },
    [target, womanVoice],
  );

  const playLine = useCallback(
    (index: number, line: SpokenLine, speakers: Schemas['Speaker'][]) => {
      const args = lineArgs(line, speakers);
      void say(`line-${index}`, args.text, rate, args.voice, args.lang);
    },
    [say, rate, lineArgs],
  );

  /** Every line in turn, each speaker in their own voice, with a short pause between lines. */
  const playAll = useCallback(
    async (lines: SpokenLine[], speakers: Schemas['Speaker'][]) => {
      const mine = ++run.current;
      for (const [i, line] of lines.entries()) {
        if (run.current !== mine) return;
        setPlaying(`line-${i}`);
        const args = lineArgs(line, speakers);
        await speak(args.text, args.lang, { voice: args.voice, rate });
        if (run.current !== mine) return;
        setPlaying(null);
        if (i < lines.length - 1) await new Promise((resolve) => setTimeout(resolve, LINE_GAP_MS));
      }
    },
    [rate, lineArgs],
  );

  /** The English sound-alike first, then the Dutch word, to hear the difference. */
  const compare = useCallback(
    async (key: string, anchor: string, word: string) => {
      const mine = ++run.current;
      setPlaying(key);
      await speak(anchor, source, { rate: ANCHOR_RATE });
      if (run.current === mine) await speak(word, target, { voice: womanVoice, rate: DRILL_RATE });
      if (run.current === mine) setPlaying(null);
    },
    [source, target, womanVoice],
  );

  const sayEnglish = useCallback(
    async (key: string, text: string) => {
      const mine = ++run.current;
      setPlaying(key);
      await speak(text, source, { rate: ANCHOR_RATE });
      if (run.current === mine) setPlaying(null);
    },
    [source],
  );

  const stop = useCallback(() => {
    run.current++;
    stopSpeaking();
    setPlaying(null);
  }, []);

  const setWomanVoice = useCallback((value: WomanVoice) => {
    writeLocal(VOICE_KEY, value);
    setWomanVoiceState(value);
  }, []);

  const setRate = useCallback((value: number) => {
    writeLocal(RATE_KEY, String(value));
    setRateState(value);
  }, []);

  return {
    womanVoice,
    setWomanVoice,
    rate,
    setRate,
    playing,
    say: (key: string, text: string, speed: number) => void say(key, text, speed),
    playLine,
    playAll: (lines: SpokenLine[], speakers: Schemas['Speaker'][]) => void playAll(lines, speakers),
    compare: (key: string, anchor: string, word: string) => void compare(key, anchor, word),
    sayEnglish: (key: string, text: string) => void sayEnglish(key, text),
    stop,
  };
}

export type ListeningAudio = ReturnType<typeof useListeningAudio>;
