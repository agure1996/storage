import { readLocal, writeLocal } from './storage';

/**
 * Which microphone and speakers the app uses, and how the microphone's sound is cleaned up. Remembered in this
 * browser (devices belong to this computer, so not per language). Set on the Settings page.
 * - micId / speakerId: a device from the browser's list, or null for the system default.
 * - noiseSuppression, echoCancellation, autoGainControl: the browser's own clean-up of the microphone signal:
 *   background noise filtered out, the app's own voice not heard back from the speakers, a quiet voice turned up.
 * - keepAwake: keep the speakers' audio stream open while the app is open (see audioWake), so Bluetooth headphones
 *   don't sleep between sentences and cut off the start of the next one.
 */
export interface AudioPrefs {
  micId: string | null;
  speakerId: string | null;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
  keepAwake: boolean;
}

const KEY = 'wordnomad.audio';
const DEFAULTS: AudioPrefs = { micId: null, speakerId: null, noiseSuppression: true, echoCancellation: true, autoGainControl: true, keepAwake: true };

function read(): AudioPrefs {
  try {
    const saved: unknown = JSON.parse(readLocal(KEY) ?? '{}');
    return { ...DEFAULTS, ...(saved && typeof saved === 'object' ? (saved as Partial<AudioPrefs>) : {}) };
  } catch {
    return DEFAULTS;
  }
}

let current = read();
const listeners = new Set<() => void>();

/** A tiny store (like scriptPrefs) so the Settings page and the players read the same choice. */
export const audioPrefs = {
  get: () => current,
  set(change: Partial<AudioPrefs>) {
    current = { ...current, ...change };
    writeLocal(KEY, JSON.stringify(current));
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** For tests: forget changes and read storage again. */
  reset() {
    current = read();
    listeners.forEach((l) => l());
  },
};

/** What to ask the browser for when opening the microphone. */
export function micConstraints(prefs: AudioPrefs = current): MediaTrackConstraints {
  return {
    ...(prefs.micId ? { deviceId: { exact: prefs.micId } } : {}),
    noiseSuppression: prefs.noiseSuppression,
    echoCancellation: prefs.echoCancellation,
    autoGainControl: prefs.autoGainControl,
  };
}

function mediaDevices(): MediaDevices | undefined {
  return typeof navigator === 'undefined' ? undefined : navigator.mediaDevices;
}

/** Opens the chosen microphone with the chosen clean-up. A device that has gone (unplugged) falls back to the default. */
export async function openMic(prefs: AudioPrefs = current): Promise<MediaStream> {
  const devices = mediaDevices();
  if (!devices?.getUserMedia) throw new Error('No microphone access in this browser');
  try {
    return await devices.getUserMedia({ audio: micConstraints(prefs) });
  } catch (error) {
    if (prefs.micId && error instanceof DOMException && error.name === 'OverconstrainedError') {
      return devices.getUserMedia({ audio: micConstraints({ ...prefs, micId: null }) });
    }
    throw error;
  }
}

export interface DeviceLists {
  mics: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
  /** False until the microphone has been allowed once: until then the browser hides the devices' names. */
  named: boolean;
}

/** The microphones and speakers the browser can see. */
export async function listDevices(): Promise<DeviceLists> {
  const all = (await mediaDevices()?.enumerateDevices?.()) ?? [];
  const mics = all.filter((d) => d.kind === 'audioinput');
  return { mics, speakers: all.filter((d) => d.kind === 'audiooutput'), named: mics.some((d) => d.label !== '') };
}

/** True when this browser can play through a speaker other than the system default (Edge and Chrome can). */
export function canPickSpeaker(): boolean {
  return typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
}

/** Sends a player's sound to the chosen speakers. Does nothing when there's no choice or the device has gone. */
export async function playOnChosenSpeaker(audio: HTMLMediaElement, prefs: AudioPrefs = current): Promise<void> {
  if (!prefs.speakerId || !canPickSpeaker()) return;
  try {
    await (audio as HTMLMediaElement & { setSinkId(id: string): Promise<void> }).setSinkId(prefs.speakerId);
  } catch {
    // unplugged or not allowed: the default output plays it
  }
}

/*
 * A warm microphone. Opening a microphone takes a moment (longer for some USB and Bluetooth devices), and so does the
 * speech recogniser; words said in that gap are lost. So while a screen you speak on is open (Gesprek in voice mode,
 * Uitspraak, Oefenen …), the chosen microphone is opened in advance and kept open; pressing the mic then starts
 * listening at once, on a copy of that ready track.
 *
 * It is only ever opened when the browser already has permission (never a permission prompt just for opening a page),
 * closed when the tab is hidden or the last speaking screen closes, and reopened when Settings change the microphone.
 * A Bluetooth headset's call mode is never kept open: holding it would switch the headset to phone-call sound.
 */
let warm: { stream: MediaStream; key: string } | null = null;
let warmUsers = 0;
let opening: Promise<void> | null = null;
const prefsKey = (prefs: AudioPrefs) => JSON.stringify(micConstraints(prefs));
const callMode = (label: string) => /^communications\b|hands-?free/i.test(label);

async function micAllowed(): Promise<boolean> {
  try {
    const status = await navigator.permissions?.query({ name: 'microphone' as PermissionName });
    return status?.state === 'granted';
  } catch {
    return false;
  }
}

function coolMic(): void {
  warm?.stream.getTracks().forEach((track) => track.stop());
  warm = null;
}

async function ensureWarm(): Promise<void> {
  if (warmUsers === 0 || typeof document === 'undefined' || document.hidden || !mediaDevices()?.getUserMedia) return;
  const key = prefsKey(current);
  if (warm && warm.key === key && warm.stream.active) return;
  if (opening) return opening;
  opening = (async () => {
    if (!(await micAllowed())) return;
    const stream = await openMic();
    const track = stream.getAudioTracks()[0];
    coolMic();
    if (warmUsers === 0 || !track || callMode(track.label)) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    warm = { stream, key: prefsKey(current) };
  })()
    .catch(() => undefined)
    .finally(() => {
      opening = null;
    });
  return opening;
}

/** Keeps the microphone warm while a speaking screen is open; returns the function that lets it go again. */
export function warmMic(): () => void {
  warmUsers++;
  void ensureWarm();
  return () => {
    warmUsers = Math.max(0, warmUsers - 1);
    if (warmUsers === 0) coolMic();
  };
}

/** A ready microphone track for one listen (a copy, so ending it keeps the warm one open), or null if none is warm. */
export function takeWarmTrack(): MediaStreamTrack | null {
  if (!warm || warm.key !== prefsKey(current)) return null;
  const track = warm.stream.getAudioTracks()[0];
  return track && track.readyState === 'live' ? track.clone() : null;
}

// A new microphone or clean-up in Settings: reopen with it. A hidden tab: let the microphone go; back: warm again.
listeners.add(() => {
  if (warmUsers > 0) {
    coolMic();
    void ensureWarm();
  }
});
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) coolMic();
    else void ensureWarm();
  });
}
