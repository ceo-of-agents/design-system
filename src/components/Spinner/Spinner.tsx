import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { SpinnerGlyph } from '../_internal/spinner';
import { cx } from '../_internal/refs';

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 12 or 16 (default) px. */
  size?: 12 | 16;
  /** Names the work (for example "Working"). With it the spinner is an image with that name; without it, it is decorative and hidden. */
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
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx('ds-spinner-root', `ds-spinner-root--${size}`, className)}
    >
      <SpinnerGlyph />
    </span>
  );
});
