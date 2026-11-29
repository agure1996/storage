import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import styles from './Segmented.module.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  /** The option's name for screen readers and as a tooltip, when the label is a picture (a flag) rather than words. */
  name?: string;
}

interface Props<T extends string> {
  /** Read by screen readers, e.g. "Appearance". */
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Stretch the options to fill the width (e.g. in the sidebar). */
  block?: boolean;
}

/**
 * Pick one of a few options: a row of pills with the chosen one lifted like a lens.
 * A radio group underneath, so the arrow keys move between options.
 */
export function Segmented<T extends string>({ label, options, value, onChange, block = false }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={label} className={`${styles.group} ${block ? styles.block : ''}`}>
      {options.map((option, i) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            className={`${styles.option} ${checked ? styles.checked : ''}`}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            aria-label={option.name}
            title={option.name}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
