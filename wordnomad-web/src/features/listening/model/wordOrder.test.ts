import { describe, expect, it } from 'vitest';
import { checkOrder, tilesOf } from './wordOrder';

const answer = ['Nu', 'woon', 'ik', 'in', 'Engeland.'];

describe('checkOrder', () => {
  it('needs every word, in order', () => {
    const tiles = tilesOf(answer);
    expect(checkOrder(tiles.slice(0, 3), answer)).toBe('incomplete');
    expect(checkOrder(tiles, answer)).toBe('right');
    expect(checkOrder([tiles[0]!, tiles[2]!, tiles[1]!, tiles[3]!, tiles[4]!], answer)).toBe('wrong');
  });

  it('two tiles with the same word are interchangeable', () => {
    const words = ['Toen', 'ik', 'was,', 'woonde', 'ik'];
    const t = tilesOf(words);
    expect(checkOrder([t[0]!, t[4]!, t[2]!, t[3]!, t[1]!], words)).toBe('right');
  });
});
