import type { HTMLAttributes, ReactNode } from 'react';
import styles from './Card.module.css';

interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  aside?: ReactNode;
}

/** A section of a page: a panel with an optional title row. Always a <section> with an accessible name. */
export function Card({ title, aside, children, className, ...rest }: Props) {
  return (
    <section className={['glass', styles.card, className ?? ''].join(' ').trim()} {...rest}>
      {(title || aside) && (
        <header className={styles.head}>
          {title && <h2 className={styles.title}>{title}</h2>}
          {aside && <span className={styles.aside}>{aside}</span>}
        </header>
      )}
      {children}
    </section>
  );
}
