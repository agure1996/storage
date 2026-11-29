interface Props {
  /** 0 to 1 */
  value: number;
  size?: number;
  label: string;
  children?: React.ReactNode;
}

/** A ring that fills clockwise with the action colour. The label is read by screen readers. */
export function ProgressRing({ value, size = 96, label, children }: Props) {
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, value)) * circumference;
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg role="img" aria-label={label} viewBox="0 0 100 100" width={size} height={size}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--track)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="var(--action)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      {children && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', lineHeight: 1.15 }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
