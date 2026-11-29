interface Props {
  /** 0 to 1 */
  value: number;
  /** Optional target marker, 0 to 1 (e.g. the 70% a milestone needs). */
  target?: number;
  tone?: 'action' | 'right' | 'fading' | 'known' | 'ink' | 'level' | 'tonight';
  label: string;
}

const colours = { action: 'var(--action)', right: 'var(--right)', fading: 'var(--fading)', known: 'var(--known)', ink: 'var(--soft)', level: 'var(--level)', tonight: 'var(--tonight-mark)' };

export function ProgressBar({ value, target, tone = 'action', label }: Props) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      style={{ position: 'relative', height: 6, borderRadius: 999, background: 'var(--track)', overflow: 'hidden' }}
    >
      {pct > 0 && <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: colours[tone] }} />}
      {target !== undefined && (
        <div style={{ position: 'absolute', top: 0, bottom: 0, insetInlineStart: `${target * 100}%`, width: 2, background: 'var(--text)' }} />
      )}
    </div>
  );
}
