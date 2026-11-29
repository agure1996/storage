import { readLocal, writeLocal } from '@/shared/lib/storage';

/**
 * How course text in another script is shown. Remembered in this browser, shared by every page:
 * - vowels: Arabic short-vowel marks (harakat). On while learning to read; turn off to read like a native.
 * - transliteration: the Latin-letter spelling under each word or line.
 * - dialect: the spoken form (Khaleeji) next to the standard one.
 * - main: which form you hear, read first and practise: the spoken dialect (Khaleeji) or the standard language (MSA).
 *   Only matters for a language taught with a dialect; where a word is the same in both, nothing changes.
 * - dialectLocale: which dialect, for a language taught with several (Arabic: ar-AE Khaleeji or ar-EG Egyptian);
 *   null for the language's default one. Kept when you switch to MSA, so switching back returns to it.
 * - keyboard: the on-screen Arabic keyboard is open under answer boxes.
 * - typeArabic: keys on an English (QWERTY) keyboard type Arabic letters in answer boxes (Arabic 101 layout).
 */
export type MainForm = 'dialect' | 'standard';

export interface ScriptPrefs {
  main: MainForm;
  dialectLocale: string | null;
  vowels: boolean;
  transliteration: boolean;
  dialect: boolean;
  keyboard: boolean;
  typeArabic: boolean;
}

const KEY = 'wordnomad.script';
const DEFAULTS: ScriptPrefs = { main: 'dialect', dialectLocale: null, vowels: true, transliteration: false, dialect: true, keyboard: true, typeArabic: true };

function read(): ScriptPrefs {
  try {
    const saved: unknown = JSON.parse(readLocal(KEY) ?? '{}');
    return { ...DEFAULTS, ...(saved && typeof saved === 'object' ? (saved as Partial<ScriptPrefs>) : {}) };
  } catch {
    return DEFAULTS;
  }
}

// A tiny store (not React state) so every component reading the prefs updates together when one changes.
let current = read();
const listeners = new Set<() => void>();

export const scriptPrefs = {
  get: () => current,
  set(change: Partial<ScriptPrefs>) {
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
