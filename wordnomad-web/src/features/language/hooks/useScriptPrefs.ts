import { useSyncExternalStore } from 'react';
import { scriptPrefs, type ScriptPrefs } from '../model/scriptPrefs';

/** The current script preferences (vowel marks, transliteration, dialect) and a way to change them. */
export function useScriptPrefs(): [ScriptPrefs, (change: Partial<ScriptPrefs>) => void] {
  const prefs = useSyncExternalStore(scriptPrefs.subscribe, scriptPrefs.get, scriptPrefs.get);
  return [prefs, scriptPrefs.set];
}
