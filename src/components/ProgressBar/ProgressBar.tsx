import { forwardRef } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** What is progressing (for example "Uploading report.pdf"). Required: it is the accessible name. */
  label: string;
  /** Current value from 0 to `max`. Leave it out for an indeterminate bar. */
  value?: number;
  /** Default 100. */
  max?: number;
}

/**
 * A thin capsule track with an ink bar. Indeterminate is a static segment, never an animation:
 * nothing moves on its own except the spinner.
 */
export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(function ProgressBar(
  { label, value, max = 100, className, style, ...rest },
  ref,
) {
  const determinate = typeof value === 'number';
  const clamped = determinate ? Math.min(Math.max(value, 0), max) : undefined;
  const sized = determinate ? ({ '--_value': `${(clamped! / max) * 100}%` } as CSSProperties) : undefined;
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
      className={cx('ds-progress', !determinate && 'ds-progress--indeterminate', className)}
    >
      <div className="ds-progress__bar" />
    </div>
  );
});
