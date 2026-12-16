import { forwardRef } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export type SkeletonVariant = 'line' | 'title' | 'block' | 'circle';

export interface SkeletonProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** `line` (12 px) and `title` (16 px) are capsules, `block` a rounded rectangle, `circle` a round placeholder. */
  variant?: SkeletonVariant;
  /** CSS width, for example `"60%"` or `"var(--size-avatar-40)"`. Default is the full width (circle: its height). */
  width?: string;
  /** CSS height. Needed for `block` and `circle`. */
  height?: string;
}

/** A placeholder while content loads. Static: it does not shimmer. Mark the loading region with `aria-busy` where it is announced. */
export const Skeleton = forwardRef<HTMLSpanElement, SkeletonProps>(function Skeleton(
  { variant = 'line', width, height, className, style, ...rest },
  ref,
) {
  const sized: CSSProperties = { ...(width ? { width } : null), ...(height ? { height } : null), ...style };
  return (
    <span
      {...rest}
      ref={ref}
      aria-hidden="true"
      style={sized}
      className={cx('ds-skeleton', `ds-skeleton--${variant}`, className)}
    />
  );
});
