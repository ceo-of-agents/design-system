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
   * unmount it when it closes. Under reduced motion it stays at `value`.
   */
  drain?: boolean;
}

/** A thin capsule track with an ink bar, always ink (never violet). Put the count or step in text beside it. */
export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(function ProgressBar(
  { label, value, max = 100, drain = false, className, style, ...rest },
  ref,
) {
  const clamped = Math.min(Math.max(value, 0), max);
  const sized = { '--_value': `${(clamped / max) * 100}%` } as CSSProperties;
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
