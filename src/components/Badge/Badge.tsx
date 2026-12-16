import { forwardRef, useEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, mergeRefs } from '../_internal/refs';

export type BadgeTone = 'you' | 'soft' | 'neutral';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** `you` is the solid violet waiting badge, `soft` the quiet violet one, `neutral` is grey. Violet means you are needed. */
  tone?: BadgeTone;
  /** Draws a 2 px ring in the side colour, for a badge that overlaps a tile or an avatar. */
  ring?: boolean;
  /** The badge text. Keep it to a word or a short number. */
  children: ReactNode;
}

/**
 * A small capsule holding a count. It is hidden from assistive technology and is not a live region: put the
 * count in the accessible name of the parent control (for example "Inbox, 3 new" or "Harbor Studio, 4 waiting on you").
 */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { tone = 'you', ring = false, className, children, ...rest },
  ref,
) {
  return (
    <span aria-hidden="true" {...rest} ref={ref} className={cx('ds-badge', `ds-badge--${tone}`, ring && 'ds-badge--ring', className)}>
      {children}
    </span>
  );
});

export interface CounterProps extends Omit<BadgeProps, 'children'> {
  /** The number. At or below 0 nothing is drawn. */
  count: number;
  /** Largest number shown; above it the badge reads `99+` style. Default 99. */
  max?: number;
}

/** A badge for a count, with tabular figures. The violet (`you`) counter scales in when its count changes. */
export const Counter = forwardRef<HTMLSpanElement, CounterProps>(function Counter(
  { count, max = 99, tone = 'you', className, ...rest },
  ref,
) {
  const previous = useRef(count);
  const node = useRef<HTMLSpanElement | null>(null);
  const [popping, setPopping] = useState(false);
  useEffect(() => {
    if (previous.current !== count && tone === 'you') setPopping(true);
    previous.current = count;
  }, [count, tone]);
  useEffect(() => {
    const el = node.current;
    if (!popping || !el) return undefined;
    const done = () => setPopping(false);
    el.addEventListener('animationend', done, { once: true });
    return () => el.removeEventListener('animationend', done);
  }, [popping]);

  if (count <= 0) return null;
  const shown = count > max ? `${max}+` : String(count);
  return (
    <Badge
      {...rest}
      ref={mergeRefs(ref, node)}
      tone={tone}
      className={cx(popping && 'is-popping', className)}
    >
      {shown}
    </Badge>
  );
});

export interface DotProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** `md` is 8 px (rows), `sm` is 6 px (tabs). */
  size?: 'sm' | 'md';
  /** Draws a ring in the side colour, for a dot that sits on a tile corner. */
  ring?: boolean;
  /** Accessible name (for example "Working"). Without it the dot is hidden: use that when the row text already says it. */
  label?: string;
}

/** The teal dot: live work only. Static, it never pulses. */
export const Dot = forwardRef<HTMLSpanElement, DotProps>(function Dot(
  { size = 'md', ring = false, label, className, ...rest },
  ref,
) {
  return (
    <span
      {...rest}
      ref={ref}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx('ds-dot', size === 'sm' && 'ds-dot--sm', ring && 'ds-dot--ring', className)}
    />
  );
});
