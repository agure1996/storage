import { describe, expect, it } from 'vitest';
import { slug } from './slug';

describe('slug', () => {
  it('makes the same ids as the classic pages', () => {
    expect(slug('de fiets')).toBe('de-fiets');
    expect(slug('Één keer!')).toBe('een-keer');
    expect(slug('werken (werk / werkt)')).toBe('werken-werk-werkt');
  });

  it('gives an Arabic word the same id every time, with or without vowel marks', () => {
    expect(slug('كِتَاب')).toMatch(/^w-[a-z0-9]+$/);
    expect(slug('كِتَاب')).toBe(slug('كتاب'));
    expect(slug('قلم')).not.toBe(slug('كتاب'));
  });
});
