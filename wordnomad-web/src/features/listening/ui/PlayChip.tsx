import type { ReactNode } from 'react';
import styles from './DrillCard.module.css';

interface Props {
  onClick: () => void;
  playing?: boolean;
  strong?: boolean;
  lang?: string;
  label?: string;
  children: ReactNode;
}

/** A small "▶ word" button used by every drill. */
export function PlayChip({ onClick, playing = false, strong = false, lang, label, children }: Props) {
  return (
    <button type="button" className={`${styles.chip} ${strong ? styles.strong : ''} ${playing ? styles.on : ''}`} lang={lang} aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 10 10" aria-hidden="true">
        <path d="M2 1l7 4-7 4z" />
      </svg>
      {children}
    </button>
  );
}
