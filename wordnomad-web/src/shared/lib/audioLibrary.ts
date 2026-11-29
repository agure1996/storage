import { api, type Schemas } from '@/shared/api/client';

/**
 * Recorded native audio. generate_audio.py (in wordnomad-tools) records phrases with Microsoft's neural voices
 * (Dutch, Arabic and its Gulf form, English sound-alikes) into wordnomad-audio, one sub-folder per language, and writes
 * its index.js: { "nl-f|de fiets": "nl/3fa1….mp3", … }. The backend serves that folder at /audio. Text that isn't
 * recorded yet (a conversation reply, something typed) is recorded on request by the backend (POST /api/speech,
 * requestRecording below); only when that fails does the browser's own voice read it (see speech.ts).
 */
/**
 * female = Fenna (Dutch) / Zariyah (Arabic), colette = Colette (a second Dutch female voice), male = Maarten / Hamed.
 * dialect / dialectMale = the voices for a language's dialect, by the dialect's locale: Khaleeji (ar-AE) with the
 * Emirati voices Fatima and Hamdan, Egyptian (ar-EG) with Salma and Shakir.
 */
export type VoiceKind = 'female' | 'colette' | 'male' | 'dialect' | 'dialectMale';

/** Which recorded voices to try, best first (the letter after the language in audio/index.js: nl-f, ar-g …). */
const VOICE_ORDER: Record<VoiceKind, string[]> = {
  female: ['f', 'c', 'm'],
  colette: ['c', 'f', 'm'],
  male: ['m', 'f', 'c'],
  dialect: ['g', 'k'],
  dialectMale: ['k', 'g'],
};

/** Dialects with voices of their own, by locale: [woman, man]. Any other dialect uses VOICE_ORDER's (Khaleeji). */
const DIALECT_VOICES: Record<string, [string, string]> = {
  'ar-EG': ['e', 's'],
};

/** The voice letters to try for a locale, best first: a dialect's own voices when it has them. */
function voiceLetters(lang: string, voice: VoiceKind): string[] {
  const own = DIALECT_VOICES[lang];
  if (own && voice === 'dialect') return own;
  if (own && voice === 'dialectMale') return [own[1], own[0]];
  return VOICE_ORDER[voice];
}
export type AudioIndex = Record<string, string>;

export const AUDIO_BASE = '/audio';

/** Turns the contents of audio/index.js ("window.AUDIO = {…};") into a lookup. Anything unreadable gives an empty index. */
export function parseAudioIndex(script: string): AudioIndex {
  const start = script.indexOf('{');
  const end = script.lastIndexOf('}');
  if (start < 0 || end < start) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(script.slice(start, end + 1));
    return parsed && typeof parsed === 'object' ? (parsed as AudioIndex) : {};
  } catch {
    return {};
  }
}

/**
 * The recording for a text, if there is one. Voice keys are the language's first part plus a voice letter:
 * nl-f (Fenna), nl-c (Colette), nl-m (Maarten); ar-f / ar-m (Standard Arabic), ar-g / ar-k (Khaleeji),
 * ar-e / ar-s (Egyptian, when `lang` is ar-EG).
 * If the asked-for voice has no recording, another voice of the same kind is used rather than none.
 */
export function findRecording(index: AudioIndex, text: string, lang: string, voice: VoiceKind = 'female'): string | undefined {
  const language = lang.split('-')[0]?.toLowerCase() ?? '';
  const prefixes = voiceLetters(lang, voice);
  const candidates = [text, text.toLowerCase()];
  for (const letter of prefixes) {
    for (const candidate of candidates) {
      const file = index[`${language}-${letter}|${candidate}`];
      if (file) {
        return `${AUDIO_BASE}/${file}`;
      }
    }
  }
  return index[`${language}|${text}`] ? `${AUDIO_BASE}/${index[`${language}|${text}`]}` : undefined;
}

let loading: Promise<AudioIndex> | null = null;

/** Loads the index once per page load. If the server has no recordings, every lookup simply misses. */
export function loadAudioIndex(): Promise<AudioIndex> {
  loading ??= fetch(`${AUDIO_BASE}/index.js`)
    .then((response) => (response.ok ? response.text() : ''))
    .then(parseAudioIndex)
    .catch(() => ({}));
  return loading;
}

type SpeechVoice = Schemas['SpeechVoice'];
const SPEECH_VOICES: readonly SpeechVoice[] = ['nl-f', 'nl-c', 'nl-m', 'en', 'ar-f', 'ar-m', 'ar-g', 'ar-k', 'ar-e', 'ar-s'];
/** The server takes texts up to this long (see SpeechRequest in the contract). */
const MAX_SPOKEN = 400;
/** After a failed request, don't ask again for this long: the voice service is probably down or unreachable. */
export const RETRY_AFTER_MS = 60_000;

/** The server's key for a voice: "ar-g" for Khaleeji, "ar-e" for Egyptian, "en" for English. Null when there's no such voice. */
export function voiceKeyFor(lang: string, voice: VoiceKind): SpeechVoice | null {
  const language = lang.split('-')[0]?.toLowerCase() ?? '';
  const key = language === 'en' ? 'en' : `${language}-${voiceLetters(lang, voice)[0]}`;
  return (SPEECH_VOICES as readonly string[]).includes(key) ? (key as SpeechVoice) : null;
}

const requested = new Map<string, Promise<string | undefined>>();
let pausedUntil = 0;

/**
 * Asks the server to record a text it has no recording for yet, and returns its URL (or undefined when it can't).
 * Each text is asked for once per page load; after a failure, requests pause for a minute so a missing voice service
 * doesn't make every play wait.
 */
export function requestRecording(text: string, lang: string, voice: VoiceKind = 'female', now = Date.now()): Promise<string | undefined> {
  const key = voiceKeyFor(lang, voice);
  if (!key || !text || text.length > MAX_SPOKEN || now < pausedUntil) {
    return Promise.resolve(undefined);
  }
  const id = `${key}|${text}`;
  let pending = requested.get(id);
  if (!pending) {
    pending = api
      .POST('/api/speech', { body: { text, voice: key } })
      .then(({ data }) => data?.url)
      .catch(() => undefined)
      .then((url) => {
        if (!url) {
          requested.delete(id);
          pausedUntil = Date.now() + RETRY_AFTER_MS;
        }
        return url;
      });
    requested.set(id, pending);
  }
  return pending;
}

/** For tests: forget what was asked for and any pause. */
export function resetRequestedRecordings(): void {
  requested.clear();
  pausedUntil = 0;
}

