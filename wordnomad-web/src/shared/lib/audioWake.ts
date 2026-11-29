import { audioPrefs } from './audioDevices';

/**
 * One audio output for the whole app, opened on the first click and kept open, so no recording ever loses its start.
 *
 * Why sounds get clipped: every new <audio> element opens its own stream to the speakers, and the speakers may be
 * asleep. Bluetooth headphones power their link down after a few seconds of silence, USB sound cards and HDMI outputs
 * do much the same, and a freshly opened stream fades in. Whatever plays in the first few hundred milliseconds is lost.
 *
 * So instead:
 * - One Web Audio context is opened on the first click or key (browsers allow audio only after one) and never closed.
 *   Every recording plays through it (`routeToOutput`), into a stream that is already open.
 * - "Keep headphones awake" (Settings, on by default) also plays an inaudible constant offset (−80 dB, not a sound at
 *   all) through it, so devices that sleep on silence stay awake between sentences.
 * - Right after the output was opened or resumed, the first sound waits until it has had time to come up (`whenAwake`).
 * - Callers also wait until the recording is fully loaded before playing it (see `untilBuffered`), so the start is
 *   never lost to the network either.
 */
const OFFSET = 0.0001;
/** How long a freshly opened output needs before the first sound plays in full. */
const WAKE_MS = 400;

let context: AudioContext | null = null;
let keepAlive: ConstantSourceNode | null = null;
let startedAt = 0;

type SinkContext = AudioContext & { setSinkId?: (id: string) => Promise<void> };

function audioContextClass(): typeof AudioContext | undefined {
  return typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
}

async function sendToChosenSpeaker(ctx: AudioContext): Promise<void> {
  const withSink = ctx as SinkContext;
  if (!withSink.setSinkId) return;
  try {
    await withSink.setSinkId(audioPrefs.get().speakerId ?? '');
  } catch {
    // unplugged: the default output plays instead
  }
}

/** Plays the inaudible offset while "Keep headphones awake" is on, and stops it when it is switched off. */
function followKeepAwake(ctx: AudioContext): void {
  const wanted = audioPrefs.get().keepAwake;
  if (wanted && !keepAlive) {
    keepAlive = ctx.createConstantSource();
    keepAlive.offset.value = OFFSET;
    keepAlive.connect(ctx.destination);
    keepAlive.start();
  } else if (!wanted && keepAlive) {
    keepAlive.stop();
    keepAlive.disconnect();
    keepAlive = null;
  }
}

/** Opens the output (from a click or key press), or resumes it if the browser suspended it. */
export function wake(): void {
  const Context = audioContextClass();
  if (!Context) return;
  if (!context) {
    context = new Context({ latencyHint: 'playback' });
    void sendToChosenSpeaker(context);
    startedAt = Date.now();
  }
  followKeepAwake(context);
  if (context.state === 'suspended') {
    startedAt = Date.now();
    void context.resume();
  }
}

/** Closes the output (only on cleanup). */
export function sleep(): void {
  void context?.close();
  context = null;
  keepAlive = null;
}

/** Resolves once the output has been open long enough for a sound to play from its very start. */
export function whenAwake(now = Date.now()): Promise<void> {
  if (!context) return Promise.resolve();
  const left = startedAt + WAKE_MS - now;
  return left > 0 ? new Promise((resolve) => setTimeout(resolve, left)) : Promise.resolve();
}

/**
 * Plays an <audio> element through the open output instead of a stream of its own. Returns a function that
 * disconnects it once it has finished, or null when it can't be done (no click yet, no Web Audio, or a chosen speaker
 * this browser can only reach from the element itself); the element then plays on its own as before.
 */
export function routeToOutput(audio: HTMLMediaElement): (() => void) | null {
  if (!context || context.state !== 'running') return null;
  if (audioPrefs.get().speakerId && !(context as SinkContext).setSinkId) return null;
  try {
    const source = context.createMediaElementSource(audio);
    source.connect(context.destination);
    return () => source.disconnect();
  } catch {
    return null;
  }
}

/**
 * Resolves when the whole recording can play without stopping to load (or after `timeoutMs`, or on an error, which
 * play() then reports). Starting a recording that is still downloading cuts off its first syllable on a slow first load.
 */
export function untilBuffered(audio: HTMLMediaElement, timeoutMs = 4000): Promise<void> {
  if (audio.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      audio.removeEventListener('canplaythrough', done);
      audio.removeEventListener('error', done);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    audio.addEventListener('canplaythrough', done);
    audio.addEventListener('error', done);
  });
}

/**
 * Opens the output on the first click or key press (capture phase, so before the click plays anything), and follows
 * Settings: "Keep headphones awake" switched on or off, another speaker chosen. Returns a cleanup.
 */
export function installKeepAwake(): () => void {
  if (typeof window === 'undefined') return () => {};
  const onGesture = () => wake();
  window.addEventListener('pointerdown', onGesture, { capture: true });
  window.addEventListener('keydown', onGesture, { capture: true });
  const unsubscribe = audioPrefs.subscribe(() => {
    if (!context) return;
    followKeepAwake(context);
    void sendToChosenSpeaker(context);
  });
  return () => {
    window.removeEventListener('pointerdown', onGesture, { capture: true });
    window.removeEventListener('keydown', onGesture, { capture: true });
    unsubscribe();
    sleep();
  };
}
