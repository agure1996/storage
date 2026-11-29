import type { ComponentPropsWithRef } from 'react';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Common {
  variant?: Variant;
  size?: 'md' | 'lg';
}

function classes(variant: Variant, size: 'md' | 'lg', extra?: string) {
  return [styles.button, styles[variant], size === 'lg' ? styles.lg : '', extra ?? ''].join(' ').trim();
}

/** The one button. "primary" is amber and means "do this next": use at most one per screen. */
export function Button({ variant = 'secondary', size = 'md', className, ...rest }: Common & ComponentPropsWithRef<'button'>) {
  return <button type="button" className={classes(variant, size, className)} {...rest} />;
}

/** Looks like a button, behaves like a link (use when it navigates). */
export function ButtonLink({ variant = 'secondary', size = 'md', className, ...rest }: Common & ComponentPropsWithRef<'a'>) {
  return <a className={classes(variant, size, className)} {...rest} />;
}
