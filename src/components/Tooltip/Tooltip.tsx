import { cloneElement, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, ReactElement, ReactNode } from 'react';
import { tokens } from '../../tokens';
import { ShortcutHint } from '../ShortcutHint/ShortcutHint';
import { useTooltipPosition } from '../_internal/position';
import type { AnchorBox } from '../_internal/position';
import { cx } from '../_internal/refs';
import { NestedTooltipContext, TooltipHoldContext, TriggerOverlayContext } from '../_internal/tooltip-hold';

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
  /** The box to point at instead of the trigger's, in window pixels (for a trigger much longer than the tooltip). */
  anchorBox?: () => AnchorBox | null;
}

/**
 * A small overlay that describes its trigger on hover and keyboard focus (`:focus-visible`), after a delay. It does not
 * open again only because the window was activated while the trigger had focus.
 * Escape or leaving hides it. It stays next to its trigger in the DOM and is shown in the top layer (popover API), so no
 * container clips it; it flips to the other side when there is no room and stays inside the window.
 * A tooltip inside another one's anchor wins: while the pointer or the focus is on it, the outer one is closed, and it shows
 * again after its delay when the pointer is back on the outer trigger.
 * While a `Menu` or `Popover` of the trigger, or one inside the anchor, is open, it is closed and stays closed: it shows
 * again on a new hover or focus after that overlay has closed, not because focus came back to the trigger.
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
  anchorBox,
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
  // Menus and popovers that hold this tooltip closed: its own trigger's, and any inside the anchor.
  const triggerOverlayOpen = useContext(TriggerOverlayContext);
  const holdOuter = useContext(TooltipHoldContext);
  const holds = useRef(0);
  // Nested tooltips: how many inner triggers have the pointer or the focus, and whether the pointer is over this anchor.
  const nestOuter = useContext(NestedTooltipContext);
  const nested = useRef(0);
  const pointerOver = useRef(false);
  const releases = useRef<{ pointer?: () => void; focus?: () => void }>({});
  const cover = (from: 'pointer' | 'focus') => {
    releases.current[from] ??= nestOuter?.();
  };
  const uncover = useCallback((from: 'pointer' | 'focus') => {
    releases.current[from]?.();
    releases.current[from] = undefined;
  }, []);
  useEffect(
    () => () => {
      uncover('pointer');
      uncover('focus');
    },
    [uncover],
  );
  const dismiss = useCallback(() => {
    clear();
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    // No exit fade: it would play over the overlay that just opened.
    setOpen(false);
    setLeaving(false);
  }, [clear]);
  const hold = useCallback(() => {
    holds.current += 1;
    dismiss();
    const releaseOuter = holdOuter?.();
    return () => {
      holds.current -= 1;
      releaseOuter?.();
    };
  }, [dismiss, holdOuter]);
  useLayoutEffect(() => {
    if (triggerOverlayOpen) dismiss();
  }, [triggerOverlayOpen, dismiss]);
  const show = useCallback(() => {
    // Focus moving inside an open overlay, or back to the trigger as it closes, lands here before the hold is gone.
    if (triggerOverlayOpen || holds.current > 0 || nested.current > 0) return;
    clear();
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setLeaving(false);
    timer.current = setTimeout(() => setOpen(true), delay);
  }, [clear, delay, triggerOverlayOpen]);
  const showRef = useRef(show);
  showRef.current = show;
  const yieldToNested = useCallback(() => {
    nested.current += 1;
    dismiss();
    return () => {
      nested.current -= 1;
      if (nested.current === 0 && pointerOver.current) showRef.current();
    };
  }, [dismiss]);
  const hide = useCallback(() => {
    clear();
    if (!open) return;
    // Stay in the tree for the exit duration so the fade can play.
    setLeaving(true);
    // The pointer and the focus can both leave: one exit timer, so that none is left behind.
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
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
  // The trigger that had focus when the window was deactivated: the browser focuses it again on activation.
  const keptFocus = useRef<EventTarget | null>(null);
  const side = useTooltipPosition(visible, tipRef, placement, anchorBox);
  const describedBy = [children.props['aria-describedby'] as string | undefined, describes ? id : undefined].filter(Boolean).join(' ') || undefined;

  return (
    <span
      className={cx('ds-tooltip-anchor', className)}
      onMouseEnter={() => {
        pointerOver.current = true;
        cover('pointer');
        show();
      }}
      onMouseLeave={() => {
        pointerOver.current = false;
        uncover('pointer');
        hide();
      }}
      onFocus={(event: FocusEvent<HTMLSpanElement>) => {
        cover('focus');
        const back = keptFocus.current === event.target && !event.relatedTarget;
        keptFocus.current = null;
        // Not `:focus-visible`: code moved focus here after a pointer interaction, such as closing a screen by mouse.
        if (!back && event.target.matches(':focus-visible')) show();
      }}
      onBlur={(event: FocusEvent<HTMLSpanElement>) => {
        // A blur that leaves the element focused is the window being deactivated.
        if (document.activeElement === event.target) keptFocus.current = event.target;
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        if (document.activeElement !== event.target) uncover('focus');
        hide();
      }}
      onKeyDown={(event: KeyboardEvent<HTMLSpanElement>) => {
        if (event.key === 'Escape' && visible) {
          event.stopPropagation();
          hide();
        }
      }}
    >
      <TooltipHoldContext.Provider value={hold}>
        <NestedTooltipContext.Provider value={yieldToNested}>{cloneElement(children, { 'aria-describedby': describedBy })}</NestedTooltipContext.Provider>
      </TooltipHoldContext.Provider>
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
