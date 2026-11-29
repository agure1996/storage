import type { ReactNode } from 'react';
import styles from './Settings.module.css';

interface Props {
  label: ReactNode;
  hint?: ReactNode;
  /** The control's id, so the label names it (a select, an input). Segmented controls and buttons name themselves. */
  htmlFor?: string;
  /** `wide`: the control goes under the text, full width (swatches, a meter). */
  wide?: boolean;
  children: ReactNode;
}

/**
 * One setting: what it is and one plain line on what it does, on the left; its control on the right. Every setting on
 * the page has this shape (the switches too), so the eye always finds the control in the same place.
 */
export function SettingRow({ label, hint, htmlFor, wide, children }: Props) {
  return (
    <div className={`${styles.setting} ${wide ? styles.wide : ''}`}>
      <div className={styles.settingText}>
        {htmlFor ? (
          <label className={styles.settingLabel} htmlFor={htmlFor}>
            {label}
          </label>
        ) : (
          <span className={styles.settingLabel}>{label}</span>
        )}
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}

/** A small heading inside a section: groups a few rows ("Check it", "Sound clean-up"). */
export function SettingGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.group}>
      <h3 className={styles.groupTitle}>{title}</h3>
      {children}
    </div>
  );
}
