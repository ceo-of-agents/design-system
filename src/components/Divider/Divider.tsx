import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface DividerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Default `horizontal`. */
  orientation?: 'horizontal' | 'vertical';
  /** Purely visual: removes the separator role. Default false. */
  decorative?: boolean;
}

/** The one hairline between rows and sections. */
export const Divider = forwardRef<HTMLDivElement, DividerProps>(function Divider(
  { orientation = 'horizontal', decorative = false, className, ...rest },
  ref,
) {
  return (
    <div
      {...rest}
      ref={ref}
      role={decorative ? 'none' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      className={cx('ds-divider', `ds-divider--${orientation}`, className)}
    />
  );
});
