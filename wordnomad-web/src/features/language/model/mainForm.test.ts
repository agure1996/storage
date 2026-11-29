import { describe, expect, it } from 'vitest';
import { pickForm, voiceForForm } from './mainForm';

const what = { text: 'مَاذَا', transliteration: 'mādhā', dialect: 'شُو', dialectTransliteration: 'shū' };
const book = { text: 'كِتَاب', transliteration: 'kitāb' };

describe('pickForm', () => {
  it('puts Khaleeji first when chosen, with MSA as the other form', () => {
    expect(pickForm(what, 'dialect', true)).toEqual({
      text: 'شُو',
      transliteration: 'shū',
      isDialect: true,
      other: { text: 'مَاذَا', transliteration: 'mādhā', isDialect: false },
    });
  });

  it('puts MSA first when chosen', () => {
    expect(pickForm(what, 'standard', true)).toMatchObject({ text: 'مَاذَا', isDialect: false, other: { text: 'شُو', isDialect: true } });
  });

  it('a word that is the same in both, or a language without a dialect, has just the one form', () => {
    expect(pickForm(book, 'dialect', true)).toEqual({ text: 'كِتَاب', transliteration: 'kitāb', isDialect: false, other: null });
    expect(pickForm({ text: 'de fiets', dialect: 'ignored' }, 'dialect', false)).toMatchObject({ text: 'de fiets', other: null });
  });
});

describe('voiceForForm', () => {
  it('swaps to the Gulf voice for the dialect and keeps man or woman', () => {
    expect(voiceForForm('female', true)).toBe('dialect');
    expect(voiceForForm('colette', true)).toBe('dialect');
    expect(voiceForForm('male', true)).toBe('dialectMale');
    expect(voiceForForm('male', false)).toBe('male');
  });
});
