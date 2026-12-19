import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { tokens } from '../../tokens';
import { durationMs, staggerIndex, usePrefersReducedMotion } from '../_internal/motion';

/**
 * Motion for a list whose rows come and go (motion v2). Rows that are there when the list mounts just appear (no enter).
 * A row added later enters (the hook gives it `ds-enter` and removes it when it ends, so a fold that hides and shows the
 * list never replays it), a row that is removed fades out (fast, exit) and then its gap closes (fold, move), and a row
 * that changes place glides to it (base, move). Places are read from the layout box (offsetTop), never from a rect, so a
 * row that is still entering does not shift the others. Attach `ref` to the list element (`ul`/`ol`/`div`) whose direct
 * children are the rows and render the returned `children` inside it. Rows need stable keys.
 * `filtered`: the list shows the result of a filter, so rows come and go while the person types: no enter, no exit, no
 * glide, rows just appear or go. Under reduced motion the same holds.
 * The `.ds-list-leave` class lives in DepartmentRow.css.
 */
export function useListMotion<T extends HTMLElement>(children: ReactNode, options: { filtered?: boolean } = {}): { ref: RefObject<T>; children: ReactNode } {
  const still = Boolean(options.filtered);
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

  // Runs after every render on purpose: it reads the rows' places each time and acts only when a row left or moved.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const list = ref.current;
    const now = new Set(items.map((item) => String(item.key)));
    const before = new Set(known.current.map((element) => String(element.key)));
    const removed = known.current
      .map((element, index) => ({ element, index }))
      .filter((r) => !now.has(String(r.element.key)) && !leaving.some((l) => String(l.element.key) === String(r.element.key)));
    known.current = items;
    if (!list || reduced || still) {
      if (leaving.length > 0) setLeaving([]);
      sizes.current = new Map();
      return undefined;
    }
    // Rows added after the list mounted enter; the class goes when the animation ends, so un-hiding never replays it.
    let slot = 0;
    Array.from(list.children).forEach((el, i) => {
      const key = String((out[i] as ReactElement | undefined)?.key);
      if (before.has(key) || !now.has(key)) return;
      const row = el as HTMLElement;
      row.style.setProperty('--ds-stagger-index', String(staggerIndex(slot++)));
      row.classList.add('ds-enter');
      row.addEventListener('animationend', () => { row.classList.remove('ds-enter'); row.style.removeProperty('--ds-stagger-index'); }, { once: true });
    });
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
      // The layout box (offsetTop), not a rect: a rect includes the transform of a row that is still entering.
      const box = { top: row.offsetTop, height: row.offsetHeight };
      next.set(key, box);
      const was = sizes.current.get(key);
      if (was && !row.classList.contains('ds-list-leave') && typeof row.animate === 'function' && Math.abs(was.top - box.top) > 1) {
        row.animate([{ translate: `0 ${was.top - box.top}px` }, { translate: '0 0' }], {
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
