import { describe, expect, it } from 'vitest';
import { googleTranslateUrl } from './googleTranslate';

describe('googleTranslateUrl', () => {
  it('uses short language codes and encodes the text', () => {
    expect(googleTranslateUrl('Waar werk je?', 'nl-NL', 'en-GB')).toBe('https://translate.google.com/?sl=nl&tl=en&op=translate&text=Waar%20werk%20je%3F');
  });
});
