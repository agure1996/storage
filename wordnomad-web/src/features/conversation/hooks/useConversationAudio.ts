import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceKind } from '@/shared/lib/audioLibrary';
import { speak, stopSpeaking } from '@/shared/lib/speech';

/**
 * The partner's voice follows the scene; yours is the other one, so a replay sounds like two people.
 * In a dialect style both are that dialect's voices, speaking its locale (`lang`).
 */
export interface Voices {
  partner: VoiceKind;
  you: VoiceKind;
  /** The locale to speak in when it isn't the language's own: the style's dialect, e.g. ar-EG. */
  lang?: string;
}

export const NORMAL_RATE = 0.95;
export const SLOW_RATE = 0.7;
const GAP_MS = 350;

export interface Utterance {
  /** What to highlight while it plays (a turn index), if anything. */
  key: string | null;
  text: string;
  voice: VoiceKind;
  /** Overrides the language's locale, for a dialect (see Voices.lang). */
  lang?: string;
}

/** Says one or more lines in turn. `playing` is the key of the line being said, for highlighting. */
export function useConversationAudio(lang: string) {
  const [playing, setPlaying] = useState<string | null>(null);
  const run = useRef(0);

  useEffect(() => () => stopSpeaking(), []);

  const playList = useCallback(
    async (items: Utterance[], rate = NORMAL_RATE) => {
      const mine = ++run.current;
      for (const [i, item] of items.entries()) {
        if (run.current !== mine) return;
        setPlaying(item.key);
        await speak(item.text, item.lang ?? lang, { voice: item.voice, rate });
        if (run.current !== mine) return;
        if (i < items.length - 1) await new Promise((resolve) => setTimeout(resolve, GAP_MS));
      }
      setPlaying(null);
    },
    [lang],
  );

  const stop = useCallback(() => {
    run.current++;
    stopSpeaking();
    setPlaying(null);
  }, []);

  return {
    playing,
    play: (item: Utterance, rate = NORMAL_RATE) => void playList([item], rate),
    playList: (items: Utterance[]) => void playList(items),
    stop,
  };
}

export type ConversationAudio = ReturnType<typeof useConversationAudio>;
