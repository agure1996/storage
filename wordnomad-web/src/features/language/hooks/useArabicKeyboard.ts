import { useCallback, type KeyboardEvent, type RefObject } from 'react';
import { arabicFor, deleteBefore, insertAt } from '../model/arabicLayout';
import { useScriptPrefs } from './useScriptPrefs';
import { useTarget } from './useTarget';

type Field = HTMLInputElement | HTMLTextAreaElement;

export interface ArabicKeyboard {
  /** True when the language being learnt is written in Arabic script. Everything below does nothing otherwise. */
  enabled: boolean;
  /** Put on the input: QWERTY keys type Arabic letters (when the learner has that on). */
  onKeyDown: (event: KeyboardEvent<Field>) => void;
  /** Types text at the caret, as if it had been typed. */
  type: (text: string) => void;
  backspace: () => void;
}

/**
 * Arabic typing for a controlled text box when the keyboard has no Arabic layout: the physical keys type Arabic
 * (Arabic 101 positions) and the on-screen keyboard (ArabicKeyboard) types at the caret.
 */
/** @param active false for a box that takes English (e.g. a translation), so the keyboard stays out of the way */
export function useArabicKeyboard(input: RefObject<Field | null>, value: string, onChange: (value: string) => void, active = true): ArabicKeyboard {
  const target = useTarget();
  const [prefs] = useScriptPrefs();
  const enabled = active && target.code.toLowerCase().startsWith('ar');

  const apply = useCallback(
    (edit: (value: string, start: number, end: number) => { value: string; caret: number }) => {
      const field = input.current;
      const start = field?.selectionStart ?? value.length;
      const end = field?.selectionEnd ?? value.length;
      const next = edit(value, start, end);
      onChange(next.value);
      // put the caret back after React has written the new value
      requestAnimationFrame(() => {
        field?.focus();
        field?.setSelectionRange(next.caret, next.caret);
      });
    },
    [input, onChange, value],
  );

  const type = useCallback((text: string) => apply((v, s, e) => insertAt(v, s, e, text)), [apply]);
  const backspace = useCallback(() => apply(deleteBefore), [apply]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<Field>) => {
      if (!enabled || !prefs.typeArabic) return;
      const text = arabicFor(event);
      if (text === null) return;
      event.preventDefault();
      type(text);
    },
    [enabled, prefs.typeArabic, type],
  );

  return { enabled, onKeyDown, type, backspace };
}
