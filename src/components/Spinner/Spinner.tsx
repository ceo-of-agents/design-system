import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { SpinnerGlyph } from '../_internal/spinner';
import { cx } from '../_internal/refs';

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 12, 16 (default) or 20 px. */
  size?: 12 | 16 | 20;
  /** What is loading (for example "Loading messages"). With it the spinner is a status region; without it, decorative. */
  label?: string;
}

/** The only thing in the system that moves on its own: a faint ring with a three-quarter arc. A still arc under reduced motion. */
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = 16, label, className, ...rest },
  ref,
) {
  return (
    <span
      {...rest}
      ref={ref}
      role={label ? 'status' : undefined}
      className={cx('ds-spinner-root', `ds-spinner-root--${size}`, className)}
    >
      <SpinnerGlyph />
      {label ? <span className="ds-visually-hidden">{label}</span> : null}
    </span>
  );
});
