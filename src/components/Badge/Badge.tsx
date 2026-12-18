import { forwardRef, useEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode, RefObject } from 'react';
import { useLivePhase } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';

/**
 * The answer to a change of a count: a count that rises (or a badge that appears, 0 to n) pops once (`is-popping`);
 * a count that falls crossfades (`is-fading`). It never loops. Attach `ref` to the badge; the class clears itself on `animationend`.
 * Under reduced motion the CSS turns the pop into a one-frame fade. `enabled` false never animates (a neutral count).
 */
export function useCountMotion(count: number | undefined, enabled: boolean): { ref: RefObject<HTMLSpanElement>; className: string | undefined } {
  const previous = useRef(count);
  const ref = useRef<HTMLSpanElement>(null);
  const [motion, setMotion] = useState<'pop' | 'fade' | null>(null);
  useEffect(() => {
    const before = previous.current ?? 0;
    const now = count ?? 0;
    if (enabled && before !== now) setMotion(now > before ? 'pop' : 'fade');
    previous.current = count;
  }, [count, enabled]);
  useEffect(() => {
    const el = ref.current;
    if (!motion || !el) return undefined;
    const done = () => setMotion(null);
    el.addEventListener('animationend', done, { once: true });
    return () => el.removeEventListener('animationend', done);
  }, [motion]);
  return { ref, className: motion === 'pop' ? 'is-popping' : motion === 'fade' ? 'is-fading' : undefined };
}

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

/**
 * A badge for a count, with tabular figures. The violet (`you`) counter pops once when its count rises or the badge
 * appears, and crossfades when the count falls. It never loops and never moves on first paint.
 */
export const Counter = forwardRef<HTMLSpanElement, CounterProps>(function Counter(
  { count, max = 99, tone = 'you', className, ...rest },
  ref,
) {
  const motion = useCountMotion(count, tone === 'you');

  if (count <= 0) return null;
  const shown = count > max ? `${max}+` : String(count);
  return (
    <Badge
      {...rest}
      ref={mergeRefs(ref, motion.ref)}
      tone={tone}
      className={cx(motion.className, className)}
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
  /**
   * Live work is running: the dot stays steady at full colour and a teal halo grows and fades around it on the shared
   * 1600 ms rhythm. Only for live work. A dot that is not live stays still; with reduced motion a live dot is steady too.
   */
  live?: boolean;
}

/** The teal dot: live work only. It breathes (a halo) while `live`; a dot that is not live never pulses. */
export const Dot = forwardRef<HTMLSpanElement, DotProps>(function Dot(
  { size = 'md', ring = false, label, live = false, className, ...rest },
  ref,
) {
  const phase = useLivePhase<HTMLSpanElement>();
  return (
    <span
      {...rest}
      ref={mergeRefs(ref, phase)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx('ds-dot', size === 'sm' && 'ds-dot--sm', ring && 'ds-dot--ring', live && 'ds-live-halo', className)}
    />
  );
});
