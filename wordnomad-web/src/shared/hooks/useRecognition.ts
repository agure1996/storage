import { useCallback, useEffect, useState } from 'react';
import { warmMic } from '@/shared/lib/audioDevices';
import { canRecognizeSpeech, recognizeSpeech, RecognitionError, stopListening, type RecognitionProblem } from '@/shared/lib/speechRecognition';

export type RecognitionState = { status: 'idle' } | { status: 'starting' } | { status: 'listening'; heard: string } | { status: 'heard'; guesses: string[] } | { status: 'failed'; problem: RecognitionProblem };

/**
 * One "say it" attempt at a time: start listening, then read what was heard (or why not). While listening, `heard`
 * is what the recogniser has so far; `stop` ends it early and keeps that. 'starting' is the moment between pressing
 * the mic and the recogniser hearing: the button says "Getting ready" so nothing you say is lost.
 *
 * While a component using it is on screen (and `warm` is true), the microphone is kept open and ready (see
 * audioDevices → warmMic), so pressing the mic starts at once instead of after a second.
 */
export function useRecognition(lang: string, { warm = true }: { warm?: boolean } = {}) {
  const [state, setState] = useState<RecognitionState>({ status: 'idle' });

  useEffect(() => (warm ? warmMic() : undefined), [warm]);

  const listen = useCallback(async () => {
    setState({ status: 'starting' });
    try {
      const guesses = await recognizeSpeech(lang, {
        onReady: () => setState((s) => (s.status === 'starting' ? { status: 'listening', heard: '' } : s)),
        onInterim: (heard) => setState({ status: 'listening', heard }),
      });
      setState({ status: 'heard', guesses });
      return guesses;
    } catch (error) {
      setState({ status: 'failed', problem: error instanceof RecognitionError ? error.problem : 'other' });
      return null;
    }
  }, [lang]);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { state, listen, stop: stopListening, reset, supported: canRecognizeSpeech() };
}
