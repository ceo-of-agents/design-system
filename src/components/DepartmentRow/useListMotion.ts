import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { tokens } from '../../tokens';
import { durationMs, staggerIndex, usePrefersReducedMotion } from '../_internal/motion';

/**
 * Motion for a list whose rows come and go (motion v2): the first rows enter staggered (at most 6 slots, the rest at
 * once), a row that is removed fades out (fast, exit) and then its gap closes (fold, move), and a row that changes place
 * glides to it (base, move). Attach `ref` to the list element (`ul`/`ol`/`div`) whose direct children are the rows,
 * render the returned `children` inside it, and give each row the `ds-enter` class (rows added later play it on their own).
 * Rows need stable keys. Under reduced motion rows stay as they are: no stagger, no exit, no glide (a row just appears or goes).
 * The `.ds-list-leave` class lives in DepartmentRow.css.
 */
export function useListMotion<T extends HTMLElement>(children: ReactNode): { ref: RefObject<T>; children: ReactNode } {
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();
  const items = Children.toArray(children).filter(isValidElement) as ReactElement[];
  const known = useRef<ReactElement[]>(items);
  const sizes = useRef(new Map<string, { top: number; height: number }>());
  const leaveHeights = useRef(new Map<string, number>());
  const [leaving, setLeaving] = useState<{ element: ReactElement; index: number }[]>([]);

  const liveKeys = new Set(items.map((item) => String(item.key)));
  const out: ReactNode[] = [...items];
  [...leaving]
    .filter((l) => !liveKeys.has(String(l.element.key)))
    .sort((a, b) => a.index - b.index)
    .forEach((l) => out.splice(Math.min(l.index, out.length), 0, l.element));

  // First paint: stagger the rows that are there.
  useLayoutEffect(() => {
    if (reduced) return;
    Array.from(ref.current?.children ?? []).forEach((el, i) => (el as HTMLElement).style.setProperty('--ds-stagger-index', String(staggerIndex(i))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Runs after every render on purpose: it reads the rows' places each time and acts only when a row left or moved.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const list = ref.current;
    const now = new Set(items.map((item) => String(item.key)));
    const removed = known.current
      .map((element, index) => ({ element, index }))
      .filter((r) => !now.has(String(r.element.key)) && !leaving.some((l) => String(l.element.key) === String(r.element.key)));
    known.current = items;
    if (!list || reduced) {
      if (leaving.length > 0) setLeaving([]);
      return undefined;
    }
    if (removed.length > 0) {
      // A row left: keep it in the tree for the exit. This pass changes nothing else (the next render redraws it).
      removed.forEach((r) => leaveHeights.current.set(String(r.element.key), sizes.current.get(String(r.element.key))?.height ?? 0));
      setLeaving((l) => [...l, ...removed]);
      const gone = new Set(removed.map((r) => String(r.element.key)));
      setTimeout(() => setLeaving((l) => l.filter((x) => !gone.has(String(x.element.key)))), durationMs('fast') + durationMs('fold'));
      return undefined;
    }
    const rows = Array.from(list.children) as HTMLElement[];
    // Mark leaving rows (they are still in the tree, inert) so CSS fades them and then folds the gap.
    const leavingKeys = new Set(leaving.map((l) => String(l.element.key)));
    rows.forEach((row, i) => {
      const key = String((out[i] as ReactElement | undefined)?.key);
      if (leavingKeys.has(key) && !now.has(key)) {
        row.classList.add('ds-list-leave');
        row.setAttribute('inert', '');
        row.style.setProperty('--ds-leave-height', `${leaveHeights.current.get(key) ?? 0}px`);
      }
    });
    // Glide rows that changed place.
    const next = new Map<string, { top: number; height: number }>();
    rows.forEach((row, i) => {
      const key = String((out[i] as ReactElement | undefined)?.key);
      const box = row.getBoundingClientRect();
      next.set(key, { top: box.top, height: box.height });
      const before = sizes.current.get(key);
      if (before && !row.classList.contains('ds-list-leave') && typeof row.animate === 'function' && Math.abs(before.top - box.top) > 1) {
        row.animate([{ translate: `0 ${before.top - box.top}px` }, { translate: '0 0' }], {
          duration: durationMs('base'),
          easing: tokens.motion.easing.move.value,
        });
      }
    });
    sizes.current = next;
    return undefined;
  });

  return { ref, children: out };
}
