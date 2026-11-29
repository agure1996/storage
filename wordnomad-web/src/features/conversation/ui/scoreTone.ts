import styles from './Issues.module.css';

/** 4-5 green, 3 amber, below that red: the colour of a score. */
export function scoreTone(score: number): string {
  const rounded = Math.round(score);
  return (rounded >= 4 ? styles.good : rounded >= 3 ? styles.spelling : rounded > 0 ? styles.grammar : styles.quiet) ?? '';
}
