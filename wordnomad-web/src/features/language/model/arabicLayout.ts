/**
 * The Arabic (101) keyboard layout, the standard one on Windows: which Arabic character each key of an English
 * (QWERTY) keyboard types. Keyed by KeyboardEvent.code, so it is the key's position that counts, not its letter.
 * Shift gives the vowel marks (harakat) and the hamza forms, as on a real Arabic keyboard.
 */
export const ARABIC_101: Record<string, { plain: string; shift?: string }> = {
  Backquote: { plain: 'ذ', shift: 'ّ' },
  KeyQ: { plain: 'ض', shift: 'َ' },
  KeyW: { plain: 'ص', shift: 'ً' },
  KeyE: { plain: 'ث', shift: 'ُ' },
  KeyR: { plain: 'ق', shift: 'ٌ' },
  KeyT: { plain: 'ف', shift: 'لإ' },
  KeyY: { plain: 'غ', shift: 'إ' },
  KeyU: { plain: 'ع' },
  KeyI: { plain: 'ه' },
  KeyO: { plain: 'خ' },
  KeyP: { plain: 'ح', shift: '؛' },
  BracketLeft: { plain: 'ج' },
  BracketRight: { plain: 'د' },
  KeyA: { plain: 'ش', shift: 'ِ' },
  KeyS: { plain: 'س', shift: 'ٍ' },
  KeyD: { plain: 'ي' },
  KeyF: { plain: 'ب' },
  KeyG: { plain: 'ل', shift: 'لأ' },
  KeyH: { plain: 'ا', shift: 'أ' },
  KeyJ: { plain: 'ت', shift: 'ـ' },
  KeyK: { plain: 'ن', shift: '،' },
  KeyL: { plain: 'م' },
  Semicolon: { plain: 'ك' },
  Quote: { plain: 'ط' },
  KeyZ: { plain: 'ئ' },
  KeyX: { plain: 'ء', shift: 'ْ' },
  KeyC: { plain: 'ؤ' },
  KeyV: { plain: 'ر' },
  KeyB: { plain: 'لا', shift: 'لآ' },
  KeyN: { plain: 'ى', shift: 'آ' },
  KeyM: { plain: 'ة' },
  Comma: { plain: 'و' },
  Period: { plain: 'ز' },
  Slash: { plain: 'ظ', shift: '؟' },
};

/** The on-screen keyboard's letter rows, laid out like the physical keys (right to left on screen). */
export const LETTER_ROWS: string[][] = [
  ['Backquote', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
];

/** Extra keys: the hamza forms and the vowel marks, with an English name for screen readers. */
export const EXTRA_KEYS: { char: string; name: string }[] = [
  { char: 'أ', name: 'alif with hamza above' },
  { char: 'إ', name: 'alif with hamza below' },
  { char: 'آ', name: 'alif madda' },
  { char: 'ؤ', name: 'waw with hamza' },
  { char: 'ئ', name: 'ya with hamza' },
  { char: 'ء', name: 'hamza' },
  { char: '؟', name: 'question mark' },
  { char: '،', name: 'comma' },
];

export const HARAKAT: { char: string; name: string }[] = [
  { char: 'َ', name: 'fatha' },
  { char: 'ِ', name: 'kasra' },
  { char: 'ُ', name: 'damma' },
  { char: 'ْ', name: 'sukun' },
  { char: 'ّ', name: 'shadda' },
  { char: 'ً', name: 'tanwin fath' },
  { char: 'ٍ', name: 'tanwin kasr' },
  { char: 'ٌ', name: 'tanwin damm' },
];

/** What a key press types in Arabic, or null to let the browser handle it (shortcuts, keys not in the layout, an OS that already types Arabic). */
export function arabicFor(event: { code: string; key: string; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): string | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  // Only remap keys that would type a Latin letter or punctuation; an Arabic OS layout already types Arabic.
  if (event.key.length !== 1 || /[؀-ۿ]/.test(event.key)) return null;
  const key = ARABIC_101[event.code];
  if (!key) return null;
  return event.shiftKey ? (key.shift ?? null) : key.plain;
}

/** The value after typing `text` over the selection [start, end), and where the caret goes. */
export function insertAt(value: string, start: number, end: number, text: string): { value: string; caret: number } {
  return { value: value.slice(0, start) + text + value.slice(end), caret: start + text.length };
}

/** The value after Backspace at the caret: the selection, or the one character (code point) before it. */
export function deleteBefore(value: string, start: number, end: number): { value: string; caret: number } {
  if (start !== end) return { value: value.slice(0, start) + value.slice(end), caret: start };
  if (start === 0) return { value, caret: 0 };
  const before = [...value.slice(0, start)];
  before.pop();
  const head = before.join('');
  return { value: head + value.slice(start), caret: head.length };
}
