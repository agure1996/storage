import { describe, expect, it } from 'vitest';
import { arabicFor, deleteBefore, insertAt } from './arabicLayout';

const press = (code: string, key: string, extra: Partial<{ shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) =>
  arabicFor({ code, key, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...extra });

describe('arabicFor', () => {
  it('types the Arabic 101 letter on each key, and the vowel marks and hamza forms with Shift', () => {
    expect(press('KeyQ', 'q')).toBe('ض');
    expect(press('KeyH', 'h')).toBe('ا');
    expect(press('KeyB', 'b')).toBe('لا');
    expect(press('KeyQ', 'Q', { shiftKey: true })).toBe('َ');
    expect(press('KeyH', 'H', { shiftKey: true })).toBe('أ');
    expect(press('Slash', '?', { shiftKey: true })).toBe('؟');
  });

  it('leaves shortcuts, keys outside the layout and an Arabic OS layout alone', () => {
    expect(press('KeyC', 'c', { ctrlKey: true })).toBeNull();
    expect(press('Enter', 'Enter')).toBeNull();
    expect(press('Digit1', '1')).toBeNull();
    expect(press('KeyQ', 'ض')).toBeNull();
    expect(press('KeyU', 'U', { shiftKey: true })).toBeNull();
  });
});

describe('editing at the caret', () => {
  it('types over the selection and moves the caret after it', () => {
    expect(insertAt('سلم', 1, 1, 'ا')).toEqual({ value: 'سالم', caret: 2 });
    expect(insertAt('abc', 0, 3, 'ب')).toEqual({ value: 'ب', caret: 1 });
  });

  it('Backspace removes the selection, or the one character before the caret', () => {
    expect(deleteBefore('سالم', 2, 2)).toEqual({ value: 'سلم', caret: 1 });
    expect(deleteBefore('سالم', 1, 3)).toEqual({ value: 'سم', caret: 1 });
    expect(deleteBefore('سالم', 0, 0)).toEqual({ value: 'سالم', caret: 0 });
  });
});
