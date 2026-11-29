import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { arabicFor, ArabicKeyboard, useScriptPrefs, useTarget, type ArabicKeyboardState } from '@/features/language';
import type { CrosswordGame } from '../hooks/useCrossword';
import type { BoardAction } from '../model/board';
import { cellKey, cellsOf, numberAt, wordKey } from '../model/crossword';
import styles from './CrosswordGrid.module.css';

const ARROWS: Record<string, BoardAction> = {
  ArrowRight: { type: 'arrow', dr: 0, dc: 1 },
  ArrowLeft: { type: 'arrow', dr: 0, dc: -1 },
  ArrowDown: { type: 'arrow', dr: 1, dc: 0 },
  ArrowUp: { type: 'arrow', dr: -1, dc: 0 },
};

/** In a right-to-left grid, left and right swap: → goes back towards a word's start, ← onwards. */
const RTL_ARROWS: Record<string, BoardAction> = { ...ARROWS, ArrowRight: { type: 'arrow', dr: 0, dc: -1 }, ArrowLeft: { type: 'arrow', dr: 0, dc: 1 } };

/**
 * The grid: one input per white square. Keys are handled once, on the grid: letters type, Backspace erases,
 * arrows move, Tab jumps to the next clue. Phone keyboards don't send real key names, so their letters arrive
 * through onChange instead. An Arabic grid is mirrored (across words run right to left), takes Arabic letters from an
 * English keyboard (Arabic 101 positions), and has the on-screen Arabic keyboard under it.
 */
export function CrosswordGrid({ game }: { game: CrosswordGame }) {
  const { t } = useTranslation('crossword');
  const { board, current, locked, moves, dispatch, rtl, gridLetter } = game;
  const target = useTarget();
  const [prefs] = useScriptPrefs();
  const arabic = target.code.toLowerCase().startsWith('ar');
  /** Types each letter of `text` into the grid (the on-screen keyboard's "لا" is two letters). */
  const typeText = (text: string) => [...text].map(gridLetter).forEach((letter) => letter && dispatch({ type: 'letter', letter }));
  const keyboard: ArabicKeyboardState = { enabled: arabic, onKeyDown: () => undefined, type: typeText, backspace: () => dispatch({ type: 'erase' }) };
  const { puzzle, selection } = board;
  const inputs = useRef(new Map<string, HTMLInputElement>());

  // Keep keyboard focus on the selected square once the player has started (not on first load).
  useEffect(() => {
    if (moves && selection) inputs.current.get(cellKey(selection.r, selection.c))?.focus();
  }, [moves, selection]);

  const inWord = new Set(current ? cellsOf(current).map(({ r, c }) => cellKey(r, c)) : []);
  const hintedCells = new Set(puzzle.words.filter((w) => board.hinted.includes(wordKey(w)) && board.solved.includes(wordKey(w))).flatMap((w) => cellsOf(w).map(({ r, c }) => cellKey(r, c))));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Arabic: a key on an English keyboard types its Arabic letter (if the learner has that on); an Arabic layout types it directly.
    const typed = arabic && prefs.typeArabic ? (arabicFor(e) ?? e.key) : e.key;
    if (arabic && typed.length > 1 && [...typed].every((ch) => gridLetter(ch))) {
      e.preventDefault();
      typeText(typed);
      return;
    }
    const letter = typed.length === 1 ? gridLetter(typed) : null;
    const action: BoardAction | undefined = letter
      ? { type: 'letter', letter }
      : e.key === 'Backspace'
        ? { type: 'erase' }
        : e.key === 'Tab'
          ? { type: 'nextWord', step: e.shiftKey ? -1 : 1 }
          : (rtl ? RTL_ARROWS : ARROWS)[e.key];
    if (!action) return;
    e.preventDefault();
    dispatch(action);
  };

  return (
    <>
      <div
        className={`${styles.grid} ${rtl ? styles.rtl : ''}`}
        style={{ '--cols': puzzle.cols } as CSSProperties}
        role="group"
        aria-label={t('grid.label')}
        lang={arabic ? target.code : undefined}
        dir={rtl ? 'rtl' : undefined}
        onKeyDown={onKeyDown}
      >
        {puzzle.solution.map((row, r) =>
          row.map((letter, c) => {
            const key = cellKey(r, c);
            if (!letter) return <div key={key} className={styles.black} aria-hidden="true" />;
            const num = numberAt(puzzle, r, c);
            const isCurrent = selection?.r === r && selection.c === c;
            const mark = board.marks[key];
            const classes = [
              styles.square,
              inWord.has(key) ? styles.inWord : '',
              isCurrent ? styles.current : '',
              mark ? styles[mark] : '',
              locked.has(key) ? styles.locked : '',
              hintedCells.has(key) ? styles.hinted : '',
            ];
            return (
              <div key={key} className={classes.join(' ').trim()}>
                {num && (
                  <span className={styles.num} aria-hidden="true">
                    {num}
                  </span>
                )}
                <input
                  ref={(el) => {
                    if (el) inputs.current.set(key, el);
                    else inputs.current.delete(key);
                  }}
                  value={board.letters[r]?.[c] ?? ''}
                  readOnly={locked.has(key)}
                  maxLength={2}
                  aria-label={t('grid.square', { row: r + 1, column: c + 1 })}
                  aria-invalid={mark === 'bad' || undefined}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  onMouseDown={() => dispatch({ type: 'tap', r, c })}
                  onFocus={() => !isCurrent && dispatch({ type: 'select', r, c })}
                  onChange={(e) => {
                    const letter = gridLetter(e.target.value.slice(-1));
                    if (letter) dispatch({ type: 'letter', letter });
                  }}
                />
              </div>
            );
          }),
        )}
      </div>
      <ArabicKeyboard keyboard={keyboard} />
    </>
  );
}
