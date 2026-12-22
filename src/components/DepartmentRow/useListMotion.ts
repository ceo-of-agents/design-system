import { Children, Component, createElement, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { tokens } from '../../tokens';
import { durationMs, staggerIndex, usePrefersReducedMotion } from '../_internal/motion';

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
 * Motion for a list whose rows come and go (motion v2). Rows that are there when the list mounts just appear (no enter).
 * A row added later enters (the hook gives it `ds-enter` and removes it when it ends, so a fold that hides and shows the
 * list never replays it), a row that is removed fades out (fast, exit) and then its gap closes (fold, move), and a row
 * that changes place glides to it (base, move). A change of place is measured inside the list, between just before and
 * just after one render: nothing is remembered between renders, so a change above or around the list, or a layout that
 * moved since the last render, never starts a glide. Places are read from the layout box (offsetTop), never from a rect,
 * so a row that is still entering does not shift the others. Attach `ref` to the list element (`ul`/`ol`/`div`) whose
 * direct children are the rows and render the returned `children` inside it. Rows need stable keys.
 * `filtered`: the list shows the result of a filter, so rows come and go while the person types: no enter, no exit, no
 * glide, rows just appear or go. Under reduced motion the same holds.
 * The `.ds-list-leave` class lives in DepartmentRow.css.
 */
export function useListMotion<T extends HTMLElement>(children: ReactNode, options: { filtered?: boolean } = {}): { ref: RefObject<T>; children: ReactNode } {
  const still = Boolean(options.filtered);
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();
  const items = Children.toArray(children).filter(isValidElement) as ReactElement[];
  const liveKeys = new Set(items.map((item) => item.key));
  /** What the last commit showed: all rows (leaving ones too) and the keys of the live ones. */
  const shown = useRef({ rows: items, live: liveKeys });
  const done = useRef(new WeakSet<ReactElement>());
  const timed = useRef(new WeakSet<ReactElement>());
  const before = useRef(new Map<Element, Place>());
  const [, redraw] = useState(0);

  // A removed row stays in place for its exit. It is decided during render, so its DOM node is never taken out and put back.
  const leaving = new Set(
    reduced || still ? [] : shown.current.rows.filter((element) => !liveKeys.has(element.key) && !done.current.has(element)),
  );
  const out = withLeaving(items, shown.current.rows, leaving);

  const read = () => {
    const list = ref.current;
    before.current = new Map(list ? Array.from(list.children, (row) => [row, placeOf(list, row as HTMLElement)]) : []);
  };

  // Runs after every render on purpose: it acts only when a row came, left or changed place in this render.
  useLayoutEffect(() => {
    const list = ref.current;
    const known = shown.current.live;
    shown.current = { rows: list ? out : items, live: liveKeys };
    if (!list || reduced || still) return;
    const rows = Array.from(list.children) as HTMLElement[];
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    let slot = 0;
    rows.forEach((row, i) => {
      const element = out[i];
      if (!element) return;
      if (leaving.has(element)) {
        // CSS fades it and then folds its height and one gap; it is inert meanwhile.
        if (!row.classList.contains('ds-list-leave')) {
          // With no live row left there is one gap fewer than there are leaving rows.
          const keep = items.length === 0 && !rows.some((other) => other.style.getPropertyValue('--ds-leave-gap') === '0px');
          row.style.setProperty('--ds-leave-height', `${row.offsetHeight}px`);
          row.style.setProperty('--ds-leave-gap', `${keep ? 0 : gap}px`);
          row.classList.add('ds-list-leave');
          row.setAttribute('inert', '');
        }
        if (!timed.current.has(element)) {
          timed.current.add(element);
          setTimeout(() => {
            done.current.add(element);
            redraw((n) => n + 1);
          }, durationMs('fast') + durationMs('fold'));
        }
        return;
      }
      // A row that came back while it was leaving.
      if (row.classList.contains('ds-list-leave')) {
        row.classList.remove('ds-list-leave');
        row.removeAttribute('inert');
        row.style.removeProperty('--ds-leave-height');
        row.style.removeProperty('--ds-leave-gap');
      }
      // Rows added after the list mounted enter; the class goes when the animation ends, so un-hiding never replays it.
      if (!known.has(element.key)) {
        row.style.setProperty('--ds-stagger-index', String(staggerIndex(slot++)));
        row.classList.add('ds-enter');
        row.addEventListener('animationend', () => { row.classList.remove('ds-enter'); row.style.removeProperty('--ds-stagger-index'); }, { once: true });
      }
      // Glide a row that this render moved. No height before or after: it was or is hidden, so there is no movement to show.
      const was = before.current.get(row);
      if (!was?.height || typeof row.animate !== 'function') return;
      const now = placeOf(list, row);
      if (now.height && Math.abs(was.top - now.top) > 1) {
        row.animate([{ translate: `0 ${was.top - now.top}px` }, { translate: '0 0' }], {
          duration: durationMs('base'),
          easing: tokens.motion.easing.move.value,
        });
      }
    });
    before.current = new Map();
  });

  return { ref, children: [...out, createElement(BeforeCommit, { key: 'ds-before-commit', read })] };
}
