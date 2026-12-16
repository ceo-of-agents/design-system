import { cloneElement, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, ReactElement, ReactNode } from 'react';
import { tokens } from '../../tokens';
import { ShortcutHint } from '../ShortcutHint/ShortcutHint';
import { cx } from '../_internal/refs';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/** The default delay is the `motion.duration.base` token (200 ms). */
const defaultDelay = parseInt(tokens.motion.duration.base.light, 10);

export interface TooltipProps {
  /** The tooltip text. Keep it to a short name or hint; it is a description, not a place for actions. */
  content: ReactNode;
  /** Optional shortcut, drawn as muted plain text after the content. */
  shortcut?: string;
  /** Where it sits relative to the trigger. Default `top`. */
  placement?: TooltipPlacement;
  /** Milliseconds before it shows on hover or focus. Default is the base duration token. */
  delay?: number;
  /** The one element the tooltip describes. It receives `aria-describedby`. */
  children: ReactElement;
  /** Keeps the tooltip open regardless of hover and focus. For documentation grids and tests only. */
  forceOpen?: boolean;
  className?: string;
}

/**
 * A small overlay that describes its trigger on hover and keyboard focus, after a delay.
 * Escape or leaving hides it. It is drawn next to the trigger (no portal), so an ancestor that clips overflow clips it too.
 */
export function Tooltip({ content, shortcut, placement = 'top', delay = defaultDelay, children, forceOpen, className }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const show = useCallback(() => {
    clear();
    timer.current = setTimeout(() => setOpen(true), delay);
  }, [clear, delay]);
  const hide = useCallback(() => {
    clear();
    setOpen(false);
  }, [clear]);
  useEffect(() => clear, [clear]);

  const visible = forceOpen ?? open;
  const describedBy = [children.props['aria-describedby'] as string | undefined, id].filter(Boolean).join(' ');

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
        id={id}
        role="tooltip"
        hidden={!visible}
        className={cx('ds-tooltip', `ds-tooltip--${placement}`, visible && 'is-open')}
      >
        <span>{content}</span>
        {shortcut ? <ShortcutHint>{shortcut}</ShortcutHint> : null}
      </span>
    </span>
  );
}
