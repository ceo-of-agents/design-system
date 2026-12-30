import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import type { StreamColorName } from '../../stream-colors';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';

export interface StreamChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Draws the check mark, the heavier weight and the inner ring. */
  on: boolean;
  color?: StreamColorName;
}

/** The classes of a chip of the filter row: a stream color, or the look of a filter chip. */
export const streamChipClass = (on: boolean, color?: StreamColorName) =>
  cx('ds-chip', 'ds-stream-chip', color ? `ds-stream-chip--color ds-chip--stream-${color}` : 'ds-chip--filter', on && 'is-on');

/** One chip of the filter row. `aria-pressed` is the caller's: "+N" can look on without being a toggle. */
export const StreamChip = forwardRef<HTMLButtonElement, StreamChipProps>(function StreamChip({ on, color, className, children, ...rest }, ref) {
  return (
    <button {...rest} ref={ref} type="button" className={cx(streamChipClass(on, color), className)}>
      {on ? <Icon name="check" size={12} /> : null}
      {children}
    </button>
  );
});
