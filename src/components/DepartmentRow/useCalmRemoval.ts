import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { durationMs } from '../_internal/motion';
import { useIsPanelResizing } from '../_internal/panel-resize';

export interface CalmRemovalOptions<T> {
  /** When it changes (another workspace), the new items show as given: nothing is held over. */
  resetKey?: string;
  /** `true` for an item the person removed themselves (answered, dismissed): it goes at once. */
  removedByUser?: (item: T) => boolean;
}

/** Keyboard focus inside `element`; any focus inside where `:focus-visible` is not supported. */
function keyboardFocusIn(element: HTMLElement): boolean {
  try {
    return element.querySelector(':focus-visible') !== null;
  } catch {
    return element.contains(document.activeElement);
  }
}

/**
 * For lines that leave by themselves (tasks that ended), before they reach a list. Pass the items as they are and render the
 * returned ones; attach the returned `ref` to the element that holds them.
 * - Nothing leaves while the pointer is over that element or keyboard focus (`:focus-visible`) is inside it, so a control never
 *   moves under a click or a key press. Focus left by a mouse click holds nothing.
 * - Nothing leaves while the side panel of the surrounding `AppShell` is being resized (the hook must be used inside it).
 * - After one removal the next waits `motion.duration.loop` (1600 ms), and every item that is due by then goes with it.
 * An item kept this way stays in its place with the value it had last. A hidden document applies changes at once. The rules
 * hold under reduced motion too: they are about where things are, not about movement.
 */
export function useCalmRemoval<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  { resetKey, removedByUser }: CalmRemovalOptions<T> = {},
): { items: T[]; ref: (element: HTMLElement | null) => void } {
  // The callback keeps its identity, and state changes only when the element does: a merged ref is detached and attached on every commit.
  const node = useRef<HTMLElement | null>(null);
  const ref = useCallback((next: HTMLElement | null) => {
    node.current = next;
  }, []);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [, redraw] = useState(0);
  const resizing = useIsPanelResizing();
  const again = useCallback(() => redraw((n) => n + 1), []);
  /** What was shown last, the pointer over the element, and the time of the last removal. */
  const shown = useRef<{ items: readonly T[]; resetKey?: string }>({ items, resetKey });
  const released = useRef(new Set<string>());
  const over = useRef(false);
  const last = useRef(-Infinity);

  const keys = new Set(items.map(keyOf));
  const out = [...items];
  const held: T[] = [];
  if (shown.current.resetKey === resetKey) {
    shown.current.items.forEach((item, i) => {
      const key = keyOf(item);
      if (keys.has(key) || released.current.has(key) || removedByUser?.(item)) return;
      let at = 0;
      for (let j = i - 1; j >= 0 && at === 0; j--) at = out.findIndex((other) => keyOf(other) === keyOf(shown.current.items[j]!)) + 1;
      out.splice(at, 0, item);
      held.push(item);
    });
  }

  // Nothing held: the caller's own array. Held and unchanged: the same array as last time, so memoised lists are not rebuilt.
  const same = out.length === shown.current.items.length && out.every((item, i) => item === shown.current.items[i]);
  const result = held.length === 0 ? items : same ? shown.current.items : out;

  // Every render on purpose: state changes only when the element is another one.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (node.current !== element) setElement(node.current);
  });

  useLayoutEffect(() => {
    shown.current = { items: result, resetKey };
    released.current.clear();
    if (held.length === 0) return undefined;
    const hidden = document.visibilityState === 'hidden';
    if (!hidden && (resizing || over.current || (element !== null && keyboardFocusIn(element)))) return undefined;
    const release = () => {
      held.forEach((item) => released.current.add(keyOf(item)));
      last.current = Date.now();
      again();
    };
    const wait = hidden ? 0 : last.current + durationMs('loop') - Date.now();
    if (wait <= 0) {
      release();
      return undefined;
    }
    const timer = setTimeout(release, wait);
    return () => clearTimeout(timer);
  });

  useLayoutEffect(() => {
    if (!element) return undefined;
    over.current = element.matches(':hover');
    const enter = () => {
      over.current = true;
      again();
    };
    const leave = () => {
      over.current = false;
      again();
    };
    // Focus has not moved yet while `focusout` runs.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const blur = () => {
      clearTimeout(timer);
      timer = setTimeout(again);
    };
    element.addEventListener('pointerenter', enter);
    element.addEventListener('pointerleave', leave);
    element.addEventListener('focusout', blur);
    document.addEventListener('visibilitychange', again);
    return () => {
      clearTimeout(timer);
      over.current = false;
      element.removeEventListener('pointerenter', enter);
      element.removeEventListener('pointerleave', leave);
      element.removeEventListener('focusout', blur);
      document.removeEventListener('visibilitychange', again);
    };
  }, [element, again]);

  return { items: result as T[], ref };
}
