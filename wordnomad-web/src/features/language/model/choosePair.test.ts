import { describe, expect, it } from 'vitest';
import { catalog } from '@/test/fixtures';
import { choosePair } from './choosePair';

describe('choosePair', () => {
  it('uses the remembered pair when the server still offers it', () => {
    expect(choosePair(catalog, 'en-GB>nl-NL')).toEqual({ source: 'en-GB', target: 'nl-NL' });
  });

  it('falls back to the default for a pair the server no longer offers', () => {
    expect(choosePair(catalog, 'en-GB>es-ES')).toEqual(catalog.defaultPair);
    expect(choosePair(catalog, null)).toEqual(catalog.defaultPair);
  });
});
