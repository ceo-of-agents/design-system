import { forwardRef } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { useLivePhase } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';

export type SkeletonVariant = 'line' | 'title' | 'block' | 'circle';

export interface SkeletonProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** `line` (12 px) and `title` (16 px) are capsules, `block` a rounded rectangle, `circle` a round placeholder. */
  variant?: SkeletonVariant;
  /** CSS width, for example `"60%"` or `"var(--size-avatar-40)"`. Default is the full width (circle: its height). */
  width?: string;
  /** CSS height. Needed for `block` and `circle`. */
  height?: string;
}

/**
 * A placeholder while content loads. A band shimmers across it on the shared live rhythm (static under reduced motion).
 * Mark the loading region with `aria-busy` where it is announced.
 */
export const Skeleton = forwardRef<HTMLSpanElement, SkeletonProps>(function Skeleton(
  { variant = 'line', width, height, className, style, ...rest },
  ref,
) {
  const phase = useLivePhase<HTMLSpanElement>();
  const sized: CSSProperties = { ...(width ? { width } : null), ...(height ? { height } : null), ...style };
  return (
    <span
      {...rest}
      ref={mergeRefs(ref, phase)}
      aria-hidden="true"
      style={sized}
      className={cx('ds-skeleton', 'ds-skeleton-shimmer', `ds-skeleton--${variant}`, className)}
    />
  );
});

export interface SkeletonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Names what is loading (for example "Loading a waiting item"). */
  label: string;
}

/** The container of a set of skeleton shapes: busy, and named. Remove it when the content arrives. */
export const SkeletonGroup = forwardRef<HTMLDivElement, SkeletonGroupProps>(function SkeletonGroup(
  { label, className, ...rest },
  ref,
) {
  return <div {...rest} ref={ref} role="group" aria-busy="true" aria-label={label} className={cx('ds-skeleton-group', className)} />;
});
