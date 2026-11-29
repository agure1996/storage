import { hasArabic } from './arabicScript';
import { openMic, takeWarmTrack } from './audioDevices';

/**
 * Listening to the learner speak, with the browser's speech recogniser (Edge and Chrome have one; it needs a
 * microphone permission and, in Chrome and Edge, an internet connection). Returns several guesses, best first.
 *
 * It keeps listening through short pauses and stops after a stretch of silence (or when stopListening() is called),
 * so a slow or soft speaker isn't cut off after the first word. It listens in the course language (never English), and
 * keeps only guesses in that language (see guessesFor): when the recogniser fell back to English for every guess,
 * that is reported as 'wrong-language' instead of being passed on as an answer.
 *
 * It listens to the microphone chosen in Settings, with its noise suppression, echo cancellation and automatic gain
 * (see audioDevices), where the browser can listen to a given stream; otherwise to the browser's own microphone.
 */
export type RecognitionProblem = 'unsupported' | 'blocked' | 'no-speech' | 'network' | 'wrong-language' | 'other';

export class RecognitionError extends Error {
  constructor(
    readonly problem: RecognitionProblem,
    detail?: string,
  ) {
    super(detail ?? problem);
  }
}

interface Alternative {
  transcript: string;
}
interface Result extends ArrayLike<Alternative> {
  isFinal: boolean;
}
interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<Result>;
}
interface Recognizer {
  lang: string;
  continuous: boolean;
  maxAlternatives: number;
  interimResults: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onaudiostart?: (() => void) | null;
  /** With a track (newer browsers): listen to that microphone stream instead of the default microphone. */
  start(audioTrack?: MediaStreamTrack): void;
  stop(): void;
  abort(): void;
}
type RecognizerClass = new () => Recognizer;

export interface ListenOptions {
  /** Stop after this long without hearing anything new. Long enough for a breath between words. */
  silenceMs?: number;
  /** Stop after this long whatever happens. */
  maxMs?: number;
  /** What has been heard so far, as it comes in, to show while listening. */
  onInterim?: (text: string) => void;
  /** The recogniser is actually hearing now: speak. Until then the mic button shows it is getting ready. */
  onReady?: () => void;
}

const SILENCE_MS = 1800;
/** Time to start talking after pressing the mic, before giving up. */
const START_MS = 7000;
const MAX_MS = 20_000;

function recognizerClass(): RecognizerClass | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function canRecognizeSpeech(): boolean {
  return recognizerClass() !== undefined;
}

/**
 * Words that give English away: common in English and not words in Dutch (so "is", "in", "we", "me" are left out).
 * A guess with more of these than Dutch ones is English the recogniser fell back to, not the language being spoken.
 */
const ENGLISH = new Set(
  "the a an you your you're i'm i'll it it's this that these those and or but to of with have has had are was were be been not no yes my me what where when why how who do does did can could would should will just about there they them their our us him her she he his".split(
    ' ',
  ),
);
const DUTCH = new Set(
  'de het een ik je jij u wij jullie zij niet geen wat waar wanneer waarom hoe wie dit dat deze die en of maar van met heb hebt heeft ben bent zijn was graag ja nee mag kan wil ook er nog al'.split(
    ' ',
  ),
);

/** True when a Latin-script guess reads as English rather than Dutch. */
export function soundsEnglish(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  const english = words.filter((w) => ENGLISH.has(w)).length;
  const dutch = words.filter((w) => DUTCH.has(w)).length;
  return english > 0 && english > dutch;
}

/**
 * The guesses to use, always in the language being spoken, never English it fell back to: for a language written in
 * Arabic, only guesses in Arabic script (the recogniser sometimes ranks an English mishearing above the Arabic it also
 * heard); for any other language but English, only guesses that don't read as English. Empty when none are left.
 */
export function guessesFor(lang: string, guesses: string[]): string[] {
  const cleaned = guesses.map((g) => g.trim()).filter(Boolean);
  const code = lang.toLowerCase();
  if (code.startsWith('ar')) return cleaned.filter(hasArabic);
  if (code.startsWith('en')) return cleaned;
  return cleaned.filter((g) => !soundsEnglish(g));
}

let active: Recognizer | null = null;

/** Ends the current listening now and keeps what was heard (the mic button pressed a second time). */
export function stopListening(): void {
  active?.stop();
}

/** Starts listening in `lang` (e.g. nl-NL) and resolves with up to five guesses of what was said. */
export function recognizeSpeech(lang: string, { silenceMs = SILENCE_MS, maxMs = MAX_MS, onInterim, onReady }: ListenOptions = {}): Promise<string[]> {
  const Recognizer = recognizerClass();
  if (!Recognizer) {
    return Promise.reject(new RecognitionError('unsupported'));
  }
  active?.abort();
  window.speechSynthesis?.cancel();
  return new Promise((resolve, reject) => {
    const recognizer = new Recognizer();
    active = recognizer;
    recognizer.lang = lang;
    recognizer.continuous = true;
    recognizer.interimResults = true;
    recognizer.maxAlternatives = 5;

    // Final pieces in order (each with its alternatives), and the piece still being heard.
    const finals = new Map<number, string[]>();
    let failure: RecognitionError | null = null;
    let silence: ReturnType<typeof setTimeout> | undefined;
    const limit = setTimeout(() => recognizer.stop(), maxMs);
    const waitForSilence = (ms: number) => {
      clearTimeout(silence);
      silence = setTimeout(() => recognizer.stop(), ms);
    };

    recognizer.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        const alternatives = Array.from(result, (a) => a.transcript);
        if (result.isFinal) finals.set(i, alternatives);
        else interim += alternatives[0] ?? '';
      }
      const heard = [...finals.values()].map((a) => a[0] ?? '').join(' ');
      onInterim?.(`${heard} ${interim}`.replace(/\s+/g, ' ').trim());
      waitForSilence(silenceMs);
    };
    recognizer.onaudiostart = () => onReady?.();
    recognizer.onerror = (event) => {
      if (event.error === 'aborted') return;
      const problem: RecognitionProblem =
        event.error === 'not-allowed' || event.error === 'service-not-allowed' ? 'blocked' : event.error === 'no-speech' ? 'no-speech' : event.error === 'network' ? 'network' : 'other';
      failure = new RecognitionError(problem, event.error);
    };
    recognizer.onend = () => {
      clearTimeout(silence);
      clearTimeout(limit);
      if (active === recognizer) active = null;
      const pieces = [...finals.entries()].sort(([a], [b]) => a - b).map(([, alternatives]) => alternatives);
      if (pieces.length === 0) {
        reject(failure ?? new RecognitionError('no-speech'));
        return;
      }
      // One piece: its alternatives. Several: one guess, the best of each piece joined up.
      const raw = pieces.length === 1 ? (pieces[0] as string[]) : [pieces.map((alternatives) => alternatives[0] ?? '').join(' ')];
      const guesses = guessesFor(lang, raw);
      if (guesses.length === 0) {
        reject(new RecognitionError(raw.some((g) => g.trim()) ? 'wrong-language' : 'no-speech'));
        return;
      }
      resolve(guesses);
    };
    let mic: MediaStream | null = null;
    const closeMic = () => mic?.getTracks().forEach((track) => track.stop());
    const ended = recognizer.onend;
    recognizer.onend = () => {
      closeMic();
      ended?.();
    };

    const begin = (track?: MediaStreamTrack) => {
      if (active !== recognizer) return closeMic(); // overtaken while the microphone was opening
      try {
        try {
          if (track) recognizer.start(track);
          else recognizer.start();
        } catch (error) {
          // a browser that can't listen to a given stream: its own default microphone, then
          if (!track) throw error;
          recognizer.start();
        }
        waitForSilence(Math.max(START_MS, silenceMs));
      } catch (error) {
        clearTimeout(limit);
        closeMic();
        reject(new RecognitionError('other', String(error)));
      }
    };

    // A microphone already open and ready (a speaking screen keeps one warm): start at once.
    const ready = takeWarmTrack();
    if (ready) {
      mic = new MediaStream([ready]);
      begin(ready);
      return;
    }
    // The microphone and clean-up chosen in Settings (see audioDevices). Without access to it, the recogniser's own.
    if (typeof navigator !== 'undefined' && (navigator.mediaDevices as MediaDevices | undefined)?.getUserMedia !== undefined) {
      openMic()
        .then((stream) => {
          mic = stream;
          begin(stream.getAudioTracks()[0]);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'NotAllowedError') {
            clearTimeout(limit);
            if (active === recognizer) active = null;
            reject(new RecognitionError('blocked', error.message));
          } else begin();
        });
    } else begin();
  });
}
