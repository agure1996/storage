import { describe, expect, it } from 'vitest';
import { boardReducer, currentWord, newBoard, type Board, type BoardAction } from './board';
import type { Crossword } from './crossword';

/**
 *   K A T      1 across: kat (cat)
 *   I          1 down:   kip (chicken)
 *   P
 */
const PUZZLE: Crossword = {
  rows: 3,
  cols: 3,
  solution: [
    ['k', 'a', 't'],
    ['i', null, null],
    ['p', null, null],
  ],
  words: [
    { entry: { rank: 1, text: 'kat', translation: 'cat', article: 'DE' }, r: 0, c: 0, dir: 'across', num: 1 },
    { entry: { rank: 2, text: 'kip', translation: 'chicken', article: 'DE' }, r: 0, c: 0, dir: 'down', num: 1 },
  ],
};

const run = (...actions: BoardAction[]) => actions.reduce<Board>(boardReducer, newBoard(PUZZLE));
const type = (text: string) => [...text].map((letter): BoardAction => ({ type: 'letter', letter }));

describe('boardReducer', () => {
  it('starts on the first across word', () => {
    const board = newBoard(PUZZLE);
    expect(board.selection).toEqual({ r: 0, c: 0, dir: 'across' });
    expect(board.status).toEqual({ kind: 'ready', count: 2 });
  });

  it('typing fills the word and moves along; a complete word is solved', () => {
    const board = run(...type('KAT'));
    expect(board.letters[0]).toEqual(['k', 'a', 't']);
    expect(board.solved).toEqual(['across-1']);
    expect(board.status).toEqual({ kind: 'progress', done: 1, total: 2 });
  });

  it('a solved word is locked: typing the crossing word skips its letter', () => {
    const board = run(...type('kat'), { type: 'tap', r: 0, c: 0 }, { type: 'tap', r: 0, c: 0 }, ...type('ip'));
    expect(currentWord(board)?.dir).toBe('down');
    expect(board.letters.map((row) => row[0])).toEqual(['k', 'i', 'p']);
    expect(board.status).toEqual({ kind: 'done', own: 2, hinted: 0 });
  });

  it('tapping the selected square where two words cross switches direction', () => {
    expect(run({ type: 'tap', r: 0, c: 0 }).selection?.dir).toBe('down');
    expect(run({ type: 'tap', r: 0, c: 1 }).selection?.dir).toBe('across');
  });

  it('backspace clears this square, or goes back and clears the one before', () => {
    const typed = run(...type('ka'));
    expect(typed.selection).toEqual({ r: 0, c: 2, dir: 'across' });
    const once = boardReducer(typed, { type: 'erase' });
    expect(once.letters[0]).toEqual(['k', '', '']);
    expect(once.selection).toEqual({ r: 0, c: 1, dir: 'across' });
  });

  it('arrows turn first, then move, skipping black squares', () => {
    const turned = run({ type: 'arrow', dr: 1, dc: 0 });
    expect(turned.selection).toEqual({ r: 0, c: 0, dir: 'down' });
    expect(boardReducer(turned, { type: 'arrow', dr: 1, dc: 0 }).selection).toEqual({ r: 1, c: 0, dir: 'down' });
  });

  it('check marks right and wrong letters', () => {
    const board = run(...type('kx'), { type: 'check' });
    expect(board.marks).toEqual({ '0,0': 'ok', '0,1': 'bad' });
    expect(board.status).toEqual({ kind: 'checked', wrong: 1 });
  });

  it('a letter hint fills the first wrong square and counts the word as hinted', () => {
    const board = run(...type('kx'), { type: 'hintLetter' });
    expect(board.letters[0]).toEqual(['k', 'a', '']);
    expect(board.hinted).toEqual(['across-1']);
    const done = run({ type: 'hintLetter' }, { type: 'hintLetter' }, { type: 'hintLetter' });
    expect(done.solved).toEqual(['across-1']);
  });

  it('the de/het hint shows the article', () => {
    const board = run({ type: 'hintArticle' });
    expect(board.articles).toEqual(['across-1']);
    expect(board.status).toEqual({ kind: 'article', article: 'DE' });
  });

  it('tab goes to the next word, across before down', () => {
    expect(currentWord(run({ type: 'nextWord', step: 1 }))?.dir).toBe('down');
    expect(currentWord(run({ type: 'nextWord', step: 1 }, { type: 'nextWord', step: 1 }))?.dir).toBe('across');
  });
});
