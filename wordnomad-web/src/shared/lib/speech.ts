import { spokenArabic } from './arabicScript';
import { playOnChosenSpeaker } from './audioDevices';
import { routeToOutput, untilBuffered, whenAwake } from './audioWake';
import { findRecording, loadAudioIndex, requestRecording, type VoiceKind } from './audioLibrary';

export interface SpeakOptions {
  voice?: VoiceKind;
  /** 1 is normal speed; 0.6 to 0.8 is slow and clear. */
  rate?: number;
}

/** Browser voice names that match each recorded voice, for when there is no recording. */
const VOICE_NAMES: Record<VoiceKind, RegExp> = {
  female: /fenna|zariyah/i,
  colette: /colette/i,
  male: /maarten|frank|xander|hamed|\bmale\b/i,
  dialect: /fatima|noura|amal|laila|aysha|salma/i,
  dialectMale: /hamdan|fahed|moaz|ali\b|abdullah|shakir/i,
};

/** Brackets hold hints for the reader ("werken (werk / werkt)"), not something to say. */
export function spokenText(text: string): string {
  return text
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** What is playing now, so a new sentence or Stop can end it. */
let playing: { stop: () => void } | null = null;
/** Bumped by every speak() and stop, so a speak() still waiting for its recording knows it was overtaken. */
let generation = 0;

/** Stops whatever is being said, recording or browser voice. */
export function stopSpeaking(): void {
  generation++;
  playing?.stop();
  playing = null;
  if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
}

/**
 * Reads text aloud with a native voice: a recorded neural voice when there is one (see audioLibrary), else one the
 * server records now, otherwise the browser's own voice for that exact locale (for Dutch: nl-NL, never an English voice attempting Dutch).
 * Anything already playing stops first. The promise resolves when it has finished (or was stopped), so callers
 * can wait before saying the next thing.
 */
export async function speak(text: string, lang: string, { voice = 'female', rate = 1 }: SpeakOptions = {}): Promise<void> {
  // Arabic is read without case endings (see spokenArabic); recordings are made of the same text.
  const said = lang.toLowerCase().startsWith('ar') ? spokenArabic(spokenText(text)) : spokenText(text);
  if (!said || typeof window === 'undefined') {
    return;
  }
  stopSpeaking();
  const mine = generation;
  const recording = findRecording(await loadAudioIndex(), said, lang, voice) ?? (await requestRecording(said, lang, voice));
  if (mine !== generation) return; // something else was played or Stop was pressed while this was being fetched
  if (recording && typeof Audio !== 'undefined') {
    const audio = new Audio(recording);
    audio.preload = 'auto';
    const buffered = untilBuffered(audio);
    // Through the app's always-open output (audioWake), so the speakers are already listening when it starts.
    const unroute = routeToOutput(audio);
    if (!unroute) await playOnChosenSpeaker(audio);
    await Promise.all([buffered, whenAwake()]); // fully loaded, and the output has had time to wake
    if (mine !== generation) {
      unroute?.();
      return;
    }
    audio.playbackRate = rate;
    try {
      await audio.play();
      await new Promise<void>((resolve) => {
        const finish = () => {
          unroute?.();
          if (playing?.stop === stop) playing = null;
          resolve();
        };
        const stop = () => {
          audio.pause();
          finish();
        };
        playing = { stop };
        audio.onended = finish;
        audio.onerror = finish;
      });
      return;
    } catch {
      unroute?.();
      // autoplay blocked or file missing: fall through to the browser voice
    }
  }
  await whenAwake();
  await speakWithBrowser(said, lang, rate, voice);
}

function speakWithBrowser(text: string, lang: string, rate: number, voice: VoiceKind): Promise<void> {
  if (!('speechSynthesis' in window)) {
    return Promise.resolve();
  }
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  const chosen = pickVoice(synth.getVoices(), lang, voice);
  if (chosen) {
    utterance.voice = chosen;
  }
  utterance.rate = 0.95 * rate;
  return new Promise((resolve) => {
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    synth.cancel();
    synth.speak(utterance);
  });
}

/**
 * Best browser voice for a language: exact locale (nl-NL, never nl-BE or an English voice; Arabic may use another
 * Arabic region when that is all there is), the asked-for
 * voice if the browser has it, then natural/online/neural voices.
 */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: string, voice?: VoiceKind): SpeechSynthesisVoice | undefined {
  const exact = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
  const natural = (v: SpeechSynthesisVoice) => /natural|online|neural/i.test(v.name);
  const named = voice ? exact.filter((v) => VOICE_NAMES[voice].test(v.name)) : [];
  const best = named.find(natural) ?? named[0] ?? exact.find(natural) ?? exact[0];
  if (best || !lang.toLowerCase().startsWith('ar')) return best;
  // Arabic is one written language across regions: with no voice for this exact region, any Arabic voice beats silence.
  const arabic = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
  return arabic.find(natural) ?? arabic[0];
}
