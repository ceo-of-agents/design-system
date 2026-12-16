import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_internal/refs';

export type BadgeTone = 'you' | 'soft' | 'neutral';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** `you` is the solid violet waiting badge, `soft` the quiet violet one, `neutral` is grey. Violet means you are needed. */
  tone?: BadgeTone;
  /** Draws a ring in the surface colour, for a badge that overlaps a tile or an avatar. */
  ring?: boolean;
  children: ReactNode;
}

/** A small capsule with a short text or number. The text carries the meaning; colour only supports it. */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { tone = 'you', ring = false, className, children, ...rest },
  ref,
) {
  return (
    <span {...rest} ref={ref} className={cx('ds-badge', `ds-badge--${tone}`, ring && 'ds-badge--ring', className)}>
      {children}
    </span>
  );
});

export interface CounterProps extends Omit<BadgeProps, 'children'> {
  /** The number. At or below 0 nothing is drawn. */
  count: number;
  /** Largest number shown; above it the badge reads `99+` style. Default 99. */
  max?: number;
  /** Text for assistive technology that says what is counted (for example "waiting"). Read after the number. */
  hiddenText?: string;
}

/** A badge for a count, with tabular figures. */
export const Counter = forwardRef<HTMLSpanElement, CounterProps>(function Counter(
  { count, max = 99, hiddenText, tone = 'you', ...rest },
  ref,
) {
  if (count <= 0) return null;
  const shown = count > max ? `${max}+` : String(count);
  return (
    <Badge {...rest} ref={ref} tone={tone}>
      <span>{shown}</span>
      {hiddenText ? <span className="ds-visually-hidden">{` ${hiddenText}`}</span> : null}
    </Badge>
  );
});

export type DotVariant = 'live' | 'you' | 'neutral' | 'status';
export type DotStatus = 'success' | 'warning' | 'danger' | 'info';

export interface DotProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** `live` (teal) marks something working or busy. `you` (violet) marks something waiting for you. `neutral` is grey. `status` follows `status`. */
  variant?: DotVariant;
  /** Colour for `variant="status"`. Success, warning and danger use the status colours; info is grey. */
  status?: DotStatus;
  /** `md` is 8 px, `sm` is 6 px. */
  size?: 'sm' | 'md';
  /** Draws a ring in the surface colour, for a dot that overlaps a tile or an avatar. */
  ring?: boolean;
  /** Text for assistive technology. Without it the dot is decorative: pair it with visible text. */
  hiddenText?: string;
}

export const Dot = forwardRef<HTMLSpanElement, DotProps>(function Dot(
  { variant = 'live', status = 'success', size = 'md', ring = false, hiddenText, className, ...rest },
  ref,
) {
  return (
    <span
      {...rest}
      ref={ref}
      aria-hidden={hiddenText ? undefined : true}
      className={cx(
        'ds-dot',
        `ds-dot--${variant}`,
        variant === 'status' && `ds-dot--${status}`,
        size === 'sm' && 'ds-dot--sm',
        ring && 'ds-dot--ring',
        className,
      )}
    >
      {hiddenText ? <span className="ds-visually-hidden">{hiddenText}</span> : null}
    </span>
  );
});
