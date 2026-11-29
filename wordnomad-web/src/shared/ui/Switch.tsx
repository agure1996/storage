import styles from './Switch.module.css';

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The setting's name. */
  label: string;
  /** One line under the name: what it does. */
  hint?: string;
}

/**
 * An on/off setting, as a row: the name (and a hint) and a squish switch, whose thumb stretches as it slides and
 * settles with a small bounce. A real switch for assistive technology (role="switch", aria-checked).
 */
export function Switch({ checked, onChange, label, hint }: Props) {
  return (
    <label className={styles.row}>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} className={styles.switch} data-on={checked} onClick={() => onChange(!checked)}>
        <span className={styles.thumb} />
      </button>
    </label>
  );
}
