import { Children, Component, createElement, isValidElement, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { tokens } from '../../tokens';
import { durationMs, usePrefersReducedMotion } from '../_internal/motion';
import { useIsPanelResizing } from '../_internal/panel-resize';
import { isStill, moveRow, movementDelay, rowGapOf } from './list-movement';
import type { Movement } from './list-movement';

/** A row's place inside its list, from the layout box. */
type Place = { top: number; height: number };

/**
 * `offsetTop` counts from the nearest positioned ancestor, which is usually not the list: take the list's own offset away,
 * so that whatever changes above or around the list does not count as the row moving.
 */
const placeOf = (list: HTMLElement, row: HTMLElement): Place => ({
  top: row.offsetParent === list ? row.offsetTop : row.offsetTop - list.offsetTop,
  height: row.offsetHeight,
});

/** Renders nothing. Calls `read` while the DOM still shows the previous render, which a hook cannot do. */
class BeforeCommit extends Component<{ read: () => void }> {
  override getSnapshotBeforeUpdate() {
    this.props.read();
    return null;
  }
  override componentDidUpdate() {}
  override render() {
    return null;
  }
}

/** Puts each leaving row back after the row it followed last time (at the start if none of those is left). */
function withLeaving(items: ReactElement[], previous: ReactElement[], leaving: Set<ReactElement>): ReactElement[] {
  const out = [...items];
  previous.forEach((element, i) => {
    if (!leaving.has(element)) return;
    let at = 0;
    for (let j = i - 1; j >= 0 && at === 0; j--) at = out.findIndex((other) => other.key === previous[j]!.key) + 1;
    out.splice(at, 0, element);
  });
  return out;
}

/**
 * `moveRow` for one hook: the movements still running when its component unmounts are dropped, so none of them ends in a
 * state change afterwards. A passive effect, so that a Suspense fallback hiding the list drops nothing.
 */
function useMoveRow(): (...args: Parameters<typeof moveRow>) => void {
  const running = useRef(new Map<HTMLElement, () => void>());
  useEffect(() => {
    const cancels = running.current;
    return () => {
      cancels.forEach((cancel) => cancel());
      cancels.clear();
    };
  }, []);
  return useCallback((row, kind, options) => {
    const onEnd = () => {
      running.current.delete(row);
      options.onEnd?.();
    };
    // A row that turns round replaces its entry: `moveRow` has already dropped the movement before.
    running.current.set(row, moveRow(row, kind, { ...options, onEnd }));
  }, []);
}

export interface ListMotionOptions {
  /** The list shows the result of a filter: rows just appear and go. */
  filtered?: boolean;
  /** What a filter lets through, as one string. A render in which it changes moves nothing. */
  filterKey?: string;
  /** Which duration an entering row takes. `fold` is for cards. Default `base`. */
  enter?: 'base' | 'fold';
  /** `false`: a removed row goes at once, for a list whose rows run their own exit first (waiting cards). Default `true`. */
  exit?: boolean;
}

/**
 * Motion for a list whose rows come and go. A line that comes or goes is one movement of its own space: a new row opens its
 * height while it fades in, a removed row closes its height, padding and one row gap while it fades out, both at once
 * (base, move). The rows below only follow that height; a row glides (base, move) only when the rows change order. Rows that
 * are there when the list mounts just appear.
 * Changes close together: a movement never restarts. A row added while one runs waits for it to end (with the other rows
 * waiting), a row removed while it appears, or added back while it leaves, turns round from where it is.
 * A removed row keeps its DOM node, inert, until its animation ends; a timer takes it out if the event never comes.
 * No motion: a filtered list, a filter that changes, a side panel being resized, reduced motion, a hidden document or list, a closed section or one that is opening or closing,
 * and a list inside a row that is itself leaving (one movement per change). A row added while the list's own wrapper is
 * still appearing waits for the wrapper.
 * Attach `ref` to the list element (`ul`/`ol`/`div`, a flex column) whose direct children are the rows and render the
 * returned `children` inside it. Rows need stable keys. The classes live in DepartmentRow.css.
 */
export function useListMotion<T extends HTMLElement>(children: ReactNode, options: ListMotionOptions = {}): { ref: RefObject<T>; children: ReactNode } {
  const resizing = useIsPanelResizing();
  const exits = options.exit ?? true;
  const enter = options.enter ?? 'base';
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();
  const items = Children.toArray(children).filter(isValidElement) as ReactElement[];
  const liveKeys = new Set(items.map((item) => item.key));
  /** What the last commit showed: all rows (leaving ones too) and the keys of the live ones. */
  const shown = useRef({ rows: items, live: liveKeys, filterKey: options.filterKey });
  // A width change or a filter change is not a list change: rows come and go at once while the side panel is resized
  // (they rewrap), in a filtered list, and in the render where the filter changes.
  const still = Boolean(options.filtered) || resizing || options.filterKey !== shown.current.filterKey;
  const done = useRef(new WeakSet<ReactElement>());
  const before = useRef(new Map<Element, Place>());
  const movement = useRef<Movement>({ start: 0, end: 0 });
  const [, redraw] = useState(0);
  const move = useMoveRow();

  // A removed row stays in place for its exit. It is decided during render, so its DOM node is never taken out and put back.
  const leaving = new Set(
    reduced || still || !exits ? [] : shown.current.rows.filter((element) => !liveKeys.has(element.key) && !done.current.has(element)),
  );
  const out = withLeaving(items, shown.current.rows, leaving);

  const read = () => {
    const list = ref.current;
    before.current = new Map(list ? Array.from(list.children, (row) => [row, placeOf(list, row as HTMLElement)]) : []);
  };

  // Runs after every render on purpose: it acts only when a row came, left or changed place in this render. Its redraw
  // follows a row that is taken out at once, which the next run no longer sees, so it cannot loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const list = ref.current;
    const known = shown.current.live;
    const previous = shown.current.rows;
    shown.current = { rows: list ? out : items, live: liveKeys, filterKey: options.filterKey };
    if (!list || reduced || still) return;
    const rows = Array.from(list.children) as HTMLElement[];
    const atOnce = isStill(list);
    const gap = rowGapOf(list);
    const delay = movementDelay(movement.current, list);
    const entering = rows.filter((_, i) => out[i] && !leaving.has(out[i]!) && !known.has(out[i]!.key) && !rows[i]!.classList.contains('ds-list-leave'));
    let dropped = false;
    // With no row that stays there is one gap fewer than there are rows coming or going.
    let spare = items.length === 0 ? rows.find((row) => row.classList.contains('ds-list-leave')) === undefined : entering.length === rows.length;
    rows.forEach((row, i) => {
      const element = out[i];
      if (!element) return;
      if (leaving.has(element)) {
        if (atOnce) {
          done.current.add(element);
          dropped = true;
        } else if (!row.classList.contains('ds-list-leave')) {
          move(row, 'leave', { gap: spare ? 0 : gap, movement: movement.current, onEnd: () => {
            done.current.add(element);
            redraw((n) => n + 1);
          } });
          spare = false;
        }
        return;
      }
      // A row that came back while it was leaving turns round; a row added after the list mounted enters.
      const back = row.classList.contains('ds-list-leave');
      if (!back && known.has(element.key)) return;
      if (atOnce) return;
      move(row, 'enter', { gap: spare ? 0 : gap, delay, duration: enter, movement: movement.current });
      spare = false;
    });

    // Glide only on a real reorder: the rows that were here before and still are, in another order. A row that only follows
    // the height of another row does not glide on top of it.
    const order = (all: ReactElement[]) => all.map((e) => e.key).filter((key) => known.has(key) && liveKeys.has(key));
    if (!atOnce && order(previous).join('\n') !== order(out).join('\n')) {
      for (const row of rows) {
        // No height before or after: it was or is hidden, or it is still to appear.
        const was = before.current.get(row);
        if (!was?.height || typeof row.animate !== 'function') continue;
        const now = placeOf(list, row);
        if (now.height && Math.abs(was.top - now.top) > 1) {
          row.animate([{ translate: `0 ${was.top - now.top}px` }, { translate: '0 0' }], {
            duration: durationMs('base'),
            easing: tokens.motion.easing.move.value,
          });
        }
      }
    }
    before.current = new Map();
    if (dropped) redraw((n) => n + 1);
  });

  return { ref, children: [...out, createElement(BeforeCommit, { key: 'ds-before-commit', read })] };
}

/**
 * The same movement for one block that comes and goes on its own (the helpers block): `open` false closes its height and one
 * gap of its parent while it fades, then unmounts it. A block that is open when it mounts just appears.
 */
export function useBlockMotion<T extends HTMLElement>(open: boolean): { mounted: boolean; ref: RefObject<T> } {
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();
  const resizing = useIsPanelResizing();
  const instant = reduced || resizing;
  const [mounted, setMounted] = useState(open);
  const was = useRef(open);
  const movement = useRef<Movement>({ start: 0, end: 0 });
  const move = useMoveRow();
  if (open && !mounted) setMounted(true);
  const present = open || (mounted && !instant);

  // Every render on purpose, like above: it acts only when `open` changed, so its state change cannot loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const block = ref.current;
    if (was.current === open) return;
    was.current = open;
    if (!block) return;
    const parent = block.parentElement;
    const atOnce = instant || !parent || isStill(parent);
    const gap = parent && parent.childElementCount > 1 ? rowGapOf(parent) : 0;
    if (open) {
      if (!atOnce) move(block, 'enter', { gap, delay: movementDelay(movement.current, parent), movement: movement.current });
    } else if (atOnce) setMounted(false);
    else move(block, 'leave', { gap, movement: movement.current, onEnd: () => setMounted(false) });
  });

  useLayoutEffect(() => {
    if (!open && instant) setMounted(false);
  }, [open, instant]);

  return { mounted: present, ref };
}
