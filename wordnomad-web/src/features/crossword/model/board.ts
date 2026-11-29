import { answerOf, cellKey, cellsOf, wordKey, wordsAt, type ClueWord, type Crossword, type Direction, type WordBankEntry } from './crossword';

/** What the line under the grid says. The page turns it into text (crossword.json → status). */
export type Status =
  | { kind: 'ready'; count: number }
  | { kind: 'progress'; done: number; total: number }
  | { kind: 'done'; own: number; hinted: number }
  | { kind: 'checked'; wrong: number }
  | { kind: 'article'; article: WordBankEntry['article'] };

export interface Selection {
  r: number;
  c: number;
  dir: Direction;
}

/** Everything about a crossword in progress. Changed only by boardReducer, so every rule is testable on its own. */
export interface Board {
  puzzle: Crossword;
  /** What you typed: letters[row][column], '' when empty. */
  letters: string[][];
  /** After Check: right or wrong per square ("r,c"). Typing in a square clears its mark. */
  marks: Record<string, 'ok' | 'bad'>;
  selection: Selection | null;
  /** Word keys ("across-3") you used a hint on. */
  hinted: string[];
  /** Word keys whose de/het you asked for. */
  articles: string[];
  /** Word keys solved, newest first. Their squares are locked. */
  solved: string[];
  status: Status;
}

export type BoardAction =
  | { type: 'select'; r: number; c: number; dir?: Direction }
  | { type: 'tap'; r: number; c: number }
  | { type: 'selectWord'; word: ClueWord }
  | { type: 'letter'; letter: string }
  | { type: 'erase' }
  | { type: 'arrow'; dr: number; dc: number }
  | { type: 'nextWord'; step: 1 | -1 }
  | { type: 'check' }
  | { type: 'hintLetter' }
  | { type: 'hintArticle' }
  | { type: 'hintHear' };

export function newBoard(puzzle: Crossword): Board {
  const first = puzzle.words.find((w) => w.dir === 'across') ?? puzzle.words[0];
  return {
    puzzle,
    letters: puzzle.solution.map((row) => row.map(() => '')),
    marks: {},
    selection: first ? { r: first.r, c: first.c, dir: first.dir } : null,
    hinted: [],
    articles: [],
    solved: [],
    status: { kind: 'ready', count: puzzle.words.length },
  };
}

/** The word being typed: the selected square's word in the selected direction. */
export function currentWord(board: Board): ClueWord | undefined {
  const sel = board.selection;
  if (!sel) return undefined;
  const here = wordsAt(board.puzzle, sel.r, sel.c);
  return here.find((w) => w.dir === sel.dir) ?? here[0];
}

export function lockedCells(board: Board): Set<string> {
  const locked = new Set<string>();
  board.puzzle.words.filter((w) => board.solved.includes(wordKey(w))).forEach((w) => cellsOf(w).forEach(({ r, c }) => locked.add(cellKey(r, c))));
  return locked;
}

const typed = (board: Board, w: ClueWord) => cellsOf(w).map(({ r, c }) => board.letters[r]?.[c] || '_').join('');
const indexIn = (w: ClueWord, sel: Selection) => (w.dir === 'across' ? sel.c - w.c : sel.r - w.r);
const isSquare = (puzzle: Crossword, r: number, c: number) => Boolean(puzzle.solution[r]?.[c]);

function setLetter(board: Board, r: number, c: number, letter: string): Board {
  const letters = board.letters.map((row, i) => (i === r ? row.map((v, j) => (j === c ? letter : v)) : row));
  const marks = { ...board.marks };
  delete marks[cellKey(r, c)];
  return { ...board, letters, marks };
}

/** Finds words that are now complete and right, locks them, and updates the progress line. */
function settle(board: Board): Board {
  const nowSolved = board.puzzle.words.filter((w) => !board.solved.includes(wordKey(w)) && typed(board, w) === answerOf(w)).map(wordKey);
  const solved = [...nowSolved.reverse(), ...board.solved];
  const total = board.puzzle.words.length;
  const hinted = board.puzzle.words.filter((w) => board.hinted.includes(wordKey(w))).length;
  return { ...board, solved, status: solved.length === total ? { kind: 'done', own: total - hinted, hinted } : { kind: 'progress', done: solved.length, total } };
}

/** Using a hint on a word you haven't solved yet means it counts as "with hint". */
function markHinted(board: Board, w: ClueWord): Board {
  const key = wordKey(w);
  return board.solved.includes(key) || board.hinted.includes(key) ? board : { ...board, hinted: [...board.hinted, key] };
}

function select(board: Board, r: number, c: number, dir?: Direction): Board {
  const here = wordsAt(board.puzzle, r, c);
  const first = here[0];
  if (!first) return board;
  const chosen = dir && here.some((w) => w.dir === dir) ? dir : first.dir;
  return { ...board, selection: { r, c, dir: chosen } };
}

export function boardReducer(board: Board, action: BoardAction): Board {
  const sel = board.selection;
  const word = currentWord(board);
  switch (action.type) {
    case 'select':
      return select(board, action.r, action.c, action.dir ?? sel?.dir);

    case 'tap': {
      // Tapping the selected square again, where two words cross, switches between across and down.
      const again = sel && sel.r === action.r && sel.c === action.c && wordsAt(board.puzzle, action.r, action.c).length > 1;
      return select(board, action.r, action.c, again ? (sel.dir === 'across' ? 'down' : 'across') : sel?.dir);
    }

    case 'selectWord':
      return select(board, action.word.r, action.word.c, action.word.dir);

    case 'letter': {
      if (!sel || !word) return board;
      const locked = lockedCells(board);
      const cells = cellsOf(word);
      // Type into this square, or the next one in the word that isn't locked.
      const at = cells.findIndex((cell, k) => k >= indexIn(word, sel) && !locked.has(cellKey(cell.r, cell.c)));
      const target = cells[at];
      if (!target) return board;
      let next = setLetter(board, target.r, target.c, action.letter.toLowerCase());
      const following = cells.find((cell, k) => k > at && !locked.has(cellKey(cell.r, cell.c)));
      const moveTo = following ?? cells[Math.min(at + 1, cells.length - 1)] ?? target;
      next = { ...next, selection: { r: moveTo.r, c: moveTo.c, dir: word.dir } };
      return settle(next);
    }

    case 'erase': {
      if (!sel || !word) return board;
      const locked = lockedCells(board);
      if (board.letters[sel.r]?.[sel.c] && !locked.has(cellKey(sel.r, sel.c))) return setLetter(board, sel.r, sel.c, '');
      // Empty square: go back to the nearest square you can change, and clear it.
      const back = cellsOf(word)
        .slice(0, Math.max(0, indexIn(word, sel)))
        .reverse()
        .find((cell) => !locked.has(cellKey(cell.r, cell.c)));
      if (!back) return board;
      return { ...setLetter(board, back.r, back.c, ''), selection: { r: back.r, c: back.c, dir: word.dir } };
    }

    case 'arrow': {
      if (!sel) return board;
      const dir: Direction = action.dr ? 'down' : 'across';
      // The first press in the other direction only turns, if a word runs that way here.
      if (sel.dir !== dir && wordsAt(board.puzzle, sel.r, sel.c).some((w) => w.dir === dir)) return { ...board, selection: { ...sel, dir } };
      let r = sel.r + action.dr;
      let c = sel.c + action.dc;
      while (r >= 0 && c >= 0 && r < board.puzzle.rows && c < board.puzzle.cols && !isSquare(board.puzzle, r, c)) {
        r += action.dr;
        c += action.dc;
      }
      return r >= 0 && c >= 0 && r < board.puzzle.rows && c < board.puzzle.cols ? select(board, r, c, dir) : board;
    }

    case 'nextWord': {
      const order = [...board.puzzle.words].sort((a, b) => (a.dir === b.dir ? a.num - b.num : a.dir === 'across' ? -1 : 1));
      const at = word ? order.indexOf(word) : -1;
      const next = order[(at + action.step + order.length) % order.length];
      return next ? select(board, next.r, next.c, next.dir) : board;
    }

    case 'check': {
      const locked = lockedCells(board);
      const marks: Board['marks'] = {};
      let wrong = 0;
      board.letters.forEach((row, r) =>
        row.forEach((letter, c) => {
          if (!letter || locked.has(cellKey(r, c))) return;
          const right = letter === board.puzzle.solution[r]?.[c];
          marks[cellKey(r, c)] = right ? 'ok' : 'bad';
          if (!right) wrong++;
        }),
      );
      return { ...board, marks, status: { kind: 'checked', wrong } };
    }

    case 'hintLetter': {
      if (!word) return board;
      const hinted = markHinted(board, word);
      const cells = cellsOf(word);
      const answer = answerOf(word);
      const k = cells.findIndex(({ r, c }, i) => hinted.letters[r]?.[c] !== answer[i]);
      const cell = cells[k];
      if (!cell) return hinted;
      return settle({ ...setLetter(hinted, cell.r, cell.c, answer[k] as string), selection: { r: cell.r, c: cell.c, dir: word.dir } });
    }

    case 'hintArticle': {
      if (!word) return board;
      const hinted = markHinted(board, word);
      const isNoun = word.entry.article === 'DE' || word.entry.article === 'HET';
      return {
        ...hinted,
        articles: isNoun && !hinted.articles.includes(wordKey(word)) ? [...hinted.articles, wordKey(word)] : hinted.articles,
        status: { kind: 'article', article: word.entry.article },
      };
    }

    case 'hintHear':
      return word ? markHinted(board, word) : board;
  }
}
