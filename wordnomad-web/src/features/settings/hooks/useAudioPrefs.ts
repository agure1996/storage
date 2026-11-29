import { useSyncExternalStore } from 'react';
import { audioPrefs, type AudioPrefs } from '@/shared/lib/audioDevices';

/** The chosen microphone, speakers and microphone clean-up, and a way to change them. */
export function useAudioPrefs(): [AudioPrefs, (change: Partial<AudioPrefs>) => void] {
  const prefs = useSyncExternalStore(audioPrefs.subscribe, audioPrefs.get, audioPrefs.get);
  return [prefs, audioPrefs.set];
}
