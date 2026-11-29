import { describe, expect, it } from 'vitest';
import { addSaved, MAX_SAVED, wordsOf } from './text';

describe('wordsOf', () => {
  it('splits on spaces and drops the punctuation around words', () => {
    expect(wordsOf('Waar werk je? Morgen, in "Londen".')).toEqual(['Waar', 'werk', 'je', 'Morgen', 'in', 'Londen']);
  });

  it("keeps apostrophes and letters with accents: 's ochtends, één", () => {
    expect(wordsOf("'s ochtends één keer")).toEqual(["'s", 'ochtends', 'één', 'keer']);
  });
});

describe('addSaved', () => {
  it('puts the phrase first, without a duplicate', () => {
    expect(addSaved(['b', 'a'], ' a ')).toEqual(['a', 'b']);
  });

  it('ignores empty text and keeps at most 50', () => {
    expect(addSaved(['a'], '  ')).toEqual(['a']);
    expect(addSaved(Array.from({ length: MAX_SAVED }, (_, i) => `p${i}`), 'new')).toHaveLength(MAX_SAVED);
  });
});
