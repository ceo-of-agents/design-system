import { forwardRef, useEffect, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { tokens } from '../../generated/tokens';
import { SpinnerGlyph } from '../_internal/spinner';
import { cx } from '../_internal/refs';

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 12 or 16 (default) px. */
  size?: 12 | 16;
  /** Names the work (for example "Working"). With it the spinner is an image with that name; without it, it is decorative and hidden. */
  label?: string;
  /**
   * Milliseconds to wait before the spinner shows, so quick work never flashes one. Until then the spinner keeps
   * its space but is hidden from sight and from assistive technology. Default `motion.delay.spinner` (300 ms); `0` shows it at once.
   */
  delay?: number;
}

/** Milliseconds a standalone spinner waits before it shows. */
export const SPINNER_DEFAULT_DELAY = parseFloat(tokens.motion.delay.spinner.value);

/** The only thing in the system that moves on its own: a faint ring with a three-quarter arc. A still arc under reduced motion. */
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = 16, label, delay = SPINNER_DEFAULT_DELAY, className, style, ...rest },
  ref,
) {
  const [pending, setPending] = useState(delay > 0);
  useEffect(() => {
    if (delay <= 0) {
      setPending(false);
      return undefined;
    }
    setPending(true);
    const timer = setTimeout(() => setPending(false), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <span
      {...rest}
      ref={ref}
      style={pending ? { ...style, visibility: 'hidden' } : style}
      data-pending={pending || undefined}
      role={label && !pending ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx('ds-spinner-root', `ds-spinner-root--${size}`, className)}
    >
      <SpinnerGlyph />
    </span>
  );
});
