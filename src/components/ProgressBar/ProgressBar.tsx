import { forwardRef } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** What is progressing (for example "Uploading report.pdf"). Required: it is the accessible name. */
  label: string;
  /** Current value from 0 to `max`. There is no indeterminate bar: do not animate a bar that has no real value. */
  value: number;
  /** Default 100. */
  max?: number;
  /**
   * The undo window: the bar drains from `value` to empty over four seconds. Mount it when the window opens and
   * unmount it when it closes. It drains linearly, also under reduced motion (it is progress, not decoration).
   */
  drain?: boolean;
  /** The drain length in ms (the undo window). Default: `motion.duration.undo`. */
  drainMs?: number;
}

/** A thin capsule track with an ink bar, always ink (never violet). Put the count or step in text beside it. */
export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(function ProgressBar(
  { label, value, max = 100, drain = false, drainMs, className, style, ...rest },
  ref,
) {
  const clamped = Math.min(Math.max(value, 0), max);
  const sized = { '--_value': `${(clamped / max) * 100}%`, ...(drain && drainMs !== undefined ? { '--_drain': `${drainMs}ms` } : null) } as CSSProperties;
  return (
    <div
      {...rest}
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      style={{ ...sized, ...style }}
      className={cx('ds-progress', drain && 'ds-progress--drain', className)}
    >
      <div className="ds-progress__bar" />
    </div>
  );
});
