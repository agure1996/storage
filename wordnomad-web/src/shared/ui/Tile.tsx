import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './Tile.module.css';

export type TileTone = 'fading' | 'known' | 'tonight' | 'level' | 'right' | 'strong';

interface Props {
  /** The category it belongs to: its colour marks the label (a dot and the label's colour), nothing else. */
  tone: TileTone;
  label: ReactNode;
  /** The one big number. */
  figure?: ReactNode;
  /** A smaller unit or second figure beside it. */
  unit?: ReactNode;
  /** One plain sentence: what the number means. */
  line?: ReactNode;
  /** The small chart at the foot. */
  children?: ReactNode;
  /** Where the tile goes when pressed; a tile with a link shows a chevron. */
  to?: string;
  className?: string;
  'aria-label'?: string;
}

/**
 * A bento tile, Health style: a coloured label, one big number, one sentence, one small chart at the foot.
 * A glass panel; with `to`, the whole tile is a link.
 */
export function Tile({ tone, label, figure, unit, line, children, to, className, ...rest }: Props) {
  const body = (
    <>
      <span className={styles.head}>
        <span className={styles.label} data-tone={tone}>
          {label}
        </span>
        {to && (
          <svg className={styles.chevron} viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3 5 5-5 5" />
          </svg>
        )}
      </span>
      {figure !== undefined && (
        <span className={styles.figure}>
          {figure}
          {unit && <span className={styles.unit}> {unit}</span>}
        </span>
      )}
      {line && <span className={styles.line}>{line}</span>}
      {children && <span className={styles.foot}>{children}</span>}
    </>
  );
  const cls = `glass ${styles.tile} ${to ? styles.link : ''} ${className ?? ''}`;
  return to ? (
    <Link to={to} className={cls} aria-label={rest['aria-label']}>
      {body}
    </Link>
  ) : (
    <section className={cls} aria-label={rest['aria-label']}>
      {body}
    </section>
  );
}
