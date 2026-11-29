import { useEffect, useMemo, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useTarget } from '@/features/language';
import type { WordSearch } from '../hooks/useWordSearch';
import { cellsOf, sameCell, type Cell } from '../model/puzzle';
import { hueFor } from './hues';
import styles from './LetterGrid.module.css';

/** The cell under a pointer. Touch keeps sending events to the cell you started on, so ask the page what is under the finger. */
function cellAt(x: number, y: number, fallback: EventTarget | null): Cell | null {
  const under = typeof document.elementFromPoint === 'function' ? document.elementFromPoint(x, y) : null;
  const element = (under ?? fallback) as Element | null;
  const button = element?.closest?.<HTMLElement>('[data-r]');
  return button ? { r: Number(button.dataset.r), c: Number(button.dataset.c) } : null;
}

/** The letters. Drag across a word, or tap its first and last letter; each found word keeps its own colour. */
export function LetterGrid({ game }: { game: WordSearch }) {
  const { t } = useTranslation('wordSearch');
  const { puzzle, found, hinted, selection, flash, press, drag, release, choose, rtl } = game;
  const target = useTarget();

  // Which found word (by its place in the list, for its colour) covers each cell.
  const owner = useMemo(() => {
    const map = new Map<string, { index: number; hinted: boolean }>();
    puzzle.words.forEach((w, index) => {
      if (found.has(w.entry.text)) cellsOf(w).forEach(({ r, c }) => map.set(`${r},${c}`, { index, hinted: hinted.has(w.entry.text) }));
    });
    return map;
  }, [puzzle, found, hinted]);

  // A drag can end outside the grid; listen on the whole window.
  useEffect(() => {
    const onUp = (e: PointerEvent) => release(cellAt(e.clientX, e.clientY, e.target));
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, [release]);

  const onPointerDown = (e: ReactPointerEvent) => {
    const cell = cellAt(e.clientX, e.clientY, e.target);
    if (!cell) return;
    e.preventDefault();
    press(cell);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const cell = cellAt(e.clientX, e.clientY, e.target);
    if (cell) drag(cell);
  };

  return (
    <div
      className={styles.grid}
      style={{ '--size': puzzle.size } as CSSProperties}
      role="group"
      aria-label={t('grid.label')}
      // Arabic: mirrored, so words read right to left (and diagonals down-left), in the Arabic font.
      lang={rtl ? target.code : undefined}
      dir={rtl ? 'rtl' : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
    >
      {puzzle.letters.map((row, r) =>
        row.map((letter, c) => {
          const cell = { r, c };
          const word = owner.get(`${r},${c}`);
          const selected = selection.some((s) => sameCell(s, cell));
          const classes = [styles.cell, word ? styles.found : '', word?.hinted ? styles.hinted : '', selected ? styles.selected : '', flash && sameCell(flash, cell) ? styles.flash : ''];
          return (
            <button
              key={`${r},${c}`}
              type="button"
              data-r={r}
              data-c={c}
              className={classes.join(' ').trim()}
              style={word ? ({ '--hue': hueFor(word.index) } as CSSProperties) : undefined}
              aria-label={t('grid.cell', { letter: letter.toUpperCase(), row: r + 1, column: c + 1 })}
              aria-pressed={selected}
              // A click from the keyboard has detail 0; mouse and touch are handled by the pointer events above.
              onClick={(e) => e.detail === 0 && choose(cell)}
            >
              {letter}
            </button>
          );
        }),
      )}
    </div>
  );
}
