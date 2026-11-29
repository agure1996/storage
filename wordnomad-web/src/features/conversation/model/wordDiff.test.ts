import { describe, expect, it } from 'vitest';
import { correctionChanged, diffWords } from './wordDiff';

describe('diffWords', () => {
  it('with exact, for typed text, a capital or a full stop is a change too', () => {
    expect(diffWords('ik ben thuis', 'Ik ben thuis.', { exact: true })).toEqual([
      { text: 'ik', change: 'removed' },
      { text: 'Ik', change: 'added' },
      { text: 'ben', change: 'same' },
      { text: 'thuis', change: 'removed' },
      { text: 'thuis.', change: 'added' },
    ]);
  });

  it('marks removed and added words; case and punctuation are not changes', () => {
    expect(diffWords('ik heeft een koffie', 'Ik heb een koffie.')).toEqual([
      { text: 'Ik', change: 'same' },
      { text: 'heeft', change: 'removed' },
      { text: 'heb', change: 'added' },
      { text: 'een', change: 'same' },
      { text: 'koffie.', change: 'same' },
    ]);
  });
});

describe('correctionChanged', () => {
  it('ignores capitals and punctuation for voice notes only', () => {
    expect(correctionChanged('ik ben tom', 'Ik ben Tom.', true)).toBe(false);
    expect(correctionChanged('ik ben tom', 'Ik ben Tom.', false)).toBe(true);
    expect(correctionChanged('Hallo', '', false)).toBe(false);
  });
});
