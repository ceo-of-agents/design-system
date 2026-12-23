import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Tooltip } from '../Tooltip/Tooltip';
import { durationMs, spacePx, usePrefersReducedMotion } from '../_internal/motion';
import { zoomOf } from '../_internal/position';
import { cx } from '../_internal/refs';
import { useTooltipHold } from '../_internal/tooltip-hold';

export interface ResizeHandleProps {
  /** Accessible name ("Side panel width"). */
  label: string;
  /** The value in words ("300 pixels"). */
  valueText: (px: number) => string;
  /** The panel's width now, and the range of this moment, in pixels. */
  value: number;
  min: number;
  max: number;
  /** The width a double click or Enter goes back to, inside the range. */
  defaultValue: number;
  /** Id of the panel the handle controls. */
  controls: string;
  /** Tooltip on hover, at the pointer height. */
  hint?: ReactNode;
  /** A new width chosen by the person, on every step of a drag or a key. */
  onChange?: (px: number) => void;
  /** The width to keep: on release, shortly after the last key, or null for the default. */
  onCommit: (px: number | null) => void;
  /** Paint the panel at a width not committed yet; null goes back to `value`. `glide` asks to animate there. */
  onPreview?: (px: number | null, glide?: boolean) => void;
  /** True from the start to the end of a drag or of the reset animation. */
  onResizingChange?: (resizing: boolean) => void;
  /** Draws a state for documentation. */
  className?: string;
}

/** Movement under this many pixels is a press, not a drag. */
const SLOP = 3;
/** How long after the last arrow key the width is committed. */
const KEY_COMMIT_MS = 400;

type Drag = { id: number; x: number; start: number; width: number; moved: boolean };
type Keys = { px: number; start: number; timer: ReturnType<typeof setTimeout> };

const Separator = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { held: boolean }>(function Separator({ held, ...rest }, ref) {
  // A press closes the hint until the pointer comes back.
  useTooltipHold(held);
  return <div {...rest} ref={ref} />;
});

/**
 * The edge between a main area and the panel on its right: drag it, or use the arrows, to change the panel's width. It
 * takes no room in the row (its 12 px lie over the panel's left padding), so place it just before the panel as a sibling.
 */
export function ResizeHandle({
  label,
  valueText,
  value,
  min,
  max,
  defaultValue,
  controls,
  hint,
  onChange,
  onCommit,
  onPreview,
  onResizingChange,
  className,
}: ResizeHandleProps) {
  const separator = useRef<HTMLDivElement | null>(null);
  const drag = useRef<Drag | null>(null);
  const keys = useRef<Keys | null>(null);
  const gliding = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerY = useRef<number | null>(null);
  const [held, setHeld] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const reduced = usePrefersReducedMotion();
  const clamp = (px: number) => Math.min(max, Math.max(min, px));
  const callbacks = useRef({ onCommit, onPreview, onResizingChange });
  callbacks.current = { onCommit, onPreview, onResizingChange };

  const limitOf = (px: number) => (px >= max ? 'max' : px <= min ? 'min' : undefined);
  // Written to the DOM so a drag renders nothing; React state would cost a render per frame.
  const show = (px: number) => {
    const node = separator.current;
    if (!node) return;
    const now = clamp(px);
    node.setAttribute('aria-valuenow', String(now));
    node.setAttribute('aria-valuetext', valueText(now));
    const limit = limitOf(now);
    if (limit) node.setAttribute('data-limit', limit);
    else node.removeAttribute('data-limit');
    const shield = node.ownerDocument.querySelector('.ds-resize-shield');
    if (limit) shield?.setAttribute('data-limit', limit);
    else shield?.removeAttribute('data-limit');
  };
  const current = () => (drag.current?.moved ? drag.current.width : (keys.current?.px ?? value));
  useLayoutEffect(() => show(current()));

  const flushKeys = useCallback(() => {
    const pending = keys.current;
    if (!pending) return;
    keys.current = null;
    clearTimeout(pending.timer);
    if (pending.px !== pending.start) callbacks.current.onCommit(pending.px);
    else callbacks.current.onPreview?.(null);
  }, []);

  const endGlide = useCallback(() => {
    if (gliding.current === null) return;
    clearTimeout(gliding.current);
    gliding.current = null;
    callbacks.current.onPreview?.(null);
    callbacks.current.onResizingChange?.(false);
  }, []);

  const endDrag = useCallback((commit: boolean) => {
    const active = drag.current;
    if (!active) return;
    drag.current = null;
    const node = separator.current;
    if (node?.hasPointerCapture?.(active.id)) node.releasePointerCapture(active.id);
    setPressed(false);
    if (!active.moved) return;
    setDragging(false);
    if (commit && active.width !== active.start) callbacks.current.onCommit(active.width);
    else callbacks.current.onPreview?.(null);
    callbacks.current.onResizingChange?.(false);
  }, []);

  // Removed while busy (panel hidden, loading): the drag is dropped, keys already pressed are kept.
  useLayoutEffect(
    () => () => {
      endDrag(false);
      endGlide();
      flushKeys();
    },
    [endDrag, endGlide, flushKeys],
  );

  useEffect(() => {
    if (!pressed) return undefined;
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      endDrag(false);
    };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [pressed, endDrag]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    // Keeps focus where it is (a composer) and starts no text selection.
    event.preventDefault();
    const start = current();
    endGlide();
    flushKeys();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, start: clamp(start), width: clamp(start), moved: false };
    setPressed(true);
    setHeld(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    pointerY.current = event.clientY;
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    const travel = (active.x - event.clientX) / zoomOf(event.currentTarget);
    if (!active.moved) {
      if (Math.abs(travel) < SLOP) return;
      active.moved = true;
      setDragging(true);
      onResizingChange?.(true);
    }
    const next = clamp(Math.round(active.start + travel));
    if (next === active.width) return;
    active.width = next;
    onPreview?.(next);
    onChange?.(next);
    show(next);
  };

  const reset = () => {
    endGlide();
    const from = current();
    if (keys.current) clearTimeout(keys.current.timer);
    keys.current = null;
    onChange?.(defaultValue);
    if (!reduced && from !== defaultValue) {
      onResizingChange?.(true);
      onPreview?.(defaultValue, true);
      gliding.current = setTimeout(endGlide, durationMs('base'));
    }
    onCommit(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || drag.current) return;
    const step = spacePx('16') * (event.shiftKey ? 3 : 1);
    const from = clamp(current());
    let next: number;
    if (event.key === 'ArrowLeft') next = clamp(from + step);
    else if (event.key === 'ArrowRight') next = clamp(from - step);
    else if (event.key === 'Home') next = min;
    else if (event.key === 'End') next = max;
    else if (event.key === 'Enter') {
      event.preventDefault();
      endGlide();
      if (keys.current) clearTimeout(keys.current.timer);
      keys.current = null;
      onPreview?.(null);
      onChange?.(defaultValue);
      onCommit(null);
      return;
    } else return;
    event.preventDefault();
    endGlide();
    if (next === from) return;
    const start = keys.current?.start ?? from;
    if (keys.current) clearTimeout(keys.current.timer);
    keys.current = { px: next, start, timer: setTimeout(flushKeys, KEY_COMMIT_MS) };
    onPreview?.(next);
    onChange?.(next);
    show(next);
  };

  // The hint points at the pointer, not at the middle of a handle as tall as the window.
  const anchorBox = useCallback(() => {
    const node = separator.current;
    if (!node) return null;
    const box = node.getBoundingClientRect();
    const y = pointerY.current ?? (box.top + box.bottom) / 2;
    return { top: y, bottom: y, left: box.left, right: box.right };
  }, []);

  const edge = (
    <Separator
      ref={separator}
      held={held}
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-controls={controls}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clamp(value)}
      aria-valuetext={valueText(clamp(value))}
      data-limit={limitOf(value)}
      className={cx('ds-resize-handle__edge', dragging && 'is-dragging')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => {
        if (drag.current?.id === event.pointerId) endDrag(true);
      }}
      onPointerCancel={() => endDrag(false)}
      onLostPointerCapture={() => endDrag(false)}
      onDoubleClick={reset}
      onKeyDown={onKeyDown}
      onBlur={flushKeys}
    />
  );

  return (
    <div
      className={cx('ds-resize-handle', className)}
      onPointerLeave={() => {
        if (!drag.current) setHeld(false);
      }}
    >
      {hint ? (
        <Tooltip content={hint} placement="left" anchorBox={anchorBox}>
          {edge}
        </Tooltip>
      ) : (
        edge
      )}
      {dragging
        ? createPortal(<div className="ds-resize-shield" data-limit={limitOf(current())} aria-hidden="true" />, document.body)
        : null}
    </div>
  );
}
