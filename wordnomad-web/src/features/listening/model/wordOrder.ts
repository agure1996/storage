/** The result of checking a built sentence. */
export type OrderCheck = 'incomplete' | 'right' | 'wrong';

/** A word tile: its position in the answer keeps two "ik" tiles apart. */
export interface Tile {
  id: number;
  word: string;
}

export function tilesOf(words: string[]): Tile[] {
  return words.map((word, id) => ({ id, word }));
}

/** Right only when every word is used and in the answer's order (the same word in either place counts). */
export function checkOrder(placed: Tile[], answer: string[]): OrderCheck {
  if (placed.length < answer.length) return 'incomplete';
  return placed.map((t) => t.word).join(' ') === answer.join(' ') ? 'right' : 'wrong';
}
