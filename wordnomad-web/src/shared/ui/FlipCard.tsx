import type { ReactNode } from 'react';
import styles from './FlipCard.module.css';

interface Props {
  /** Turned over: the back is showing. */
  flipped: boolean;
  onFlip: () => void;
  front: ReactNode;
  back: ReactNode;
  /** The button's accessible name, which says what a press will show. */
  label: string;
  className?: string;
}

/**
 * A card that turns over in 3D: the front is the word being learned, the back (an ink card) what it means. The turn
 * overshoots a little and settles. The whole card is one button; the face that is turned away is hidden from screen
 * readers, so they read only the side you see.
 */
export function FlipCard({ flipped, onFlip, front, back, label, className }: Props) {
  return (
    <div className={`${styles.card} ${className ?? ''}`}>
      <button type="button" className={styles.button} onClick={onFlip} aria-label={label} aria-pressed={flipped}>
        <span className={styles.rotor} data-flipped={flipped}>
          <span className={`${styles.face} ${styles.front}`} aria-hidden={flipped}>
            {front}
          </span>
          <span className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
            {back}
          </span>
        </span>
      </button>
    </div>
  );
}
