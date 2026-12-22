import { cloneElement, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, ReactElement, ReactNode } from 'react';
import { tokens } from '../../tokens';
import { ShortcutHint } from '../ShortcutHint/ShortcutHint';
import { useTooltipPosition } from '../_internal/position';
import { cx } from '../_internal/refs';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/** The default delay is the `motion.duration.base` token (200 ms). */
const defaultDelay = parseInt(tokens.motion.duration.base.value, 10);
const exitDuration = parseInt(tokens.motion.duration.fast.value, 10);

export interface TooltipProps {
  /** The tooltip text. Keep it to a short name or hint; it is a description, not a place for actions. */
  content: ReactNode;
  /** Optional shortcut, drawn as muted plain text after the content. */
  shortcut?: string;
  /** Where it sits relative to the trigger. Default `top`. */
  placement?: TooltipPlacement;
  /** Milliseconds before it shows on hover or focus. Default is the base duration token. */
  delay?: number;
  /**
   * Links the tooltip to the trigger with `aria-describedby`. Default: only when there is a `shortcut`, because
   * otherwise the tooltip repeats the trigger's accessible name.
   */
  describes?: boolean;
  /** The one element the tooltip describes. */
  children: ReactElement;
  /** Keeps the tooltip open regardless of hover and focus. For documentation grids and tests only. */
  forceOpen?: boolean;
  /** Extra class on the element that wraps the trigger. */
  className?: string;
}

/**
 * A small overlay that describes its trigger on hover and keyboard focus, after a delay.
 * Escape or leaving hides it. It stays next to its trigger in the DOM and is shown in the top layer (popover API), so no
 * container clips it; it flips to the other side when there is no room and stays inside the window.
 */
export function Tooltip({
  content,
  shortcut,
  placement = 'top',
  delay = defaultDelay,
  describes = Boolean(shortcut),
  children,
  forceOpen,
  className,
}: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const show = useCallback(() => {
    clear();
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setLeaving(false);
    timer.current = setTimeout(() => setOpen(true), delay);
  }, [clear, delay]);
  const hide = useCallback(() => {
    clear();
    if (!open) return;
    // Stay in the tree for the exit duration so the fade can play.
    setLeaving(true);
    leaveTimer.current = setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, exitDuration);
  }, [clear, open]);
  useEffect(
    () => () => {
      clear();
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    },
    [clear],
  );

  const visible = forceOpen ?? open;
  const tipRef = useRef<HTMLSpanElement>(null);
  const side = useTooltipPosition(visible, tipRef, placement);
  const describedBy = [children.props['aria-describedby'] as string | undefined, describes ? id : undefined].filter(Boolean).join(' ') || undefined;

  return (
    <span
      className={cx('ds-tooltip-anchor', className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={(event: FocusEvent<HTMLSpanElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hide();
      }}
      onKeyDown={(event: KeyboardEvent<HTMLSpanElement>) => {
        if (event.key === 'Escape' && visible) {
          event.stopPropagation();
          hide();
        }
      }}
    >
      {cloneElement(children, { 'aria-describedby': describedBy })}
      <span
        ref={tipRef}
        id={id}
        role="tooltip"
        hidden={!visible}
        className={cx('ds-tooltip', `ds-tooltip--${side}`, visible && 'is-open', leaving && 'is-leaving')}
      >
        <span>{content}</span>
        {shortcut ? <ShortcutHint>{shortcut}</ShortcutHint> : null}
      </span>
    </span>
  );
}
