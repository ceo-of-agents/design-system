import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface ThreadHistoryOptions {
  /** How many rows the host holds in all (the oldest is row 0). */
  total: number;
  /** Rows drawn at first, counted from the newest. Default 100. */
  initial?: number;
  /** Rows added above when the top is reached. Default 50. */
  page?: number;
  /**
   * Called when older rows are wanted, before `start` moves up. Return a promise to hold the page while the host fetches
   * (`loadingOlder` is true meanwhile); `start` moves when it settles. Leave it out when every row is already in memory.
   */
  onLoadOlder?: () => void | Promise<unknown>;
}

export interface ThreadHistory {
  /** The first row to draw: render rows `start` to `total`. */
  start: number;
  /** Ref for an empty element at the top of the rows (`ChatThread` `topSentinelRef`). Pass it only while `start` is above 0. */
  topSentinelRef: (node: HTMLElement | null) => void;
  /** True while older rows load: pass it to `ChatThread` as `loadingOlder` (aria-busy and a delayed spinner). */
  loadingOlder: boolean;
}

const rowsOf = (scroller: HTMLElement): HTMLElement[] => Array.from(scroller.querySelectorAll<HTMLElement>('.ds-chat-thread__content > *'));

/**
 * Paged history for a long thread. Rows stay in the DOM once drawn (find in page, focus and reading order keep working);
 * the cost is cut by drawing only the newest `initial` rows and adding `page` more when a sentinel at the top comes within one
 * viewport height of view. Rows off screen are skipped by the browser with `content-visibility` (class `ds-thread-row`).
 * The reading position is kept when rows are added above: the scroller uses `overflow-anchor: auto`, and the offset of the first
 * visible row is restored after layout as a fallback. Never smooth-scrolls.
 */
export function useThreadHistory({ total, initial = 100, page = 50, onLoadOlder }: ThreadHistoryOptions): ThreadHistory {
  const [start, setStart] = useState(() => Math.max(0, total - initial));
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const busy = useRef(false);
  const anchor = useRef<{ row: HTMLElement; offset: number; scroller: HTMLElement } | null>(null);
  const latest = useRef({ start, page, onLoadOlder });
  latest.current = { start, page, onLoadOlder };

  // Fewer rows than `start` (a cleared thread): never start past the end.
  const clamped = Math.min(start, Math.max(0, total - 1));

  const remember = useCallback((el: HTMLElement) => {
    const scroller = el.closest<HTMLElement>('[role="log"]');
    if (!scroller) return;
    const top = scroller.getBoundingClientRect().top;
    const row = rowsOf(scroller).find((r) => r.getBoundingClientRect().bottom > top && r !== el);
    anchor.current = row ? { row, offset: row.getBoundingClientRect().top - top, scroller } : null;
  }, []);

  useEffect(() => {
    if (!node || clamped === 0 || typeof IntersectionObserver !== 'function') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || busy.current) return;
        const { onLoadOlder: load, page: size } = latest.current;
        const move = () => {
          remember(node);
          setStart((s) => Math.max(0, s - size));
        };
        const result = load?.();
        if (result && typeof (result as Promise<unknown>).then === 'function') {
          busy.current = true;
          setLoadingOlder(true);
          const done = () => {
            busy.current = false;
            setLoadingOlder(false);
          };
          (result as Promise<unknown>).then(
            () => {
              move();
              done();
            },
            done,
          );
        } else {
          move();
        }
      },
      // One viewport height above the top edge.
      { rootMargin: '100% 0px 0px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, clamped, remember]);

  // After the rows are added above: put the first visible row back where it was (a no-op when the browser's own anchoring did it).
  useLayoutEffect(() => {
    const kept = anchor.current;
    if (!kept) return;
    anchor.current = null;
    if (!kept.row.isConnected) return;
    const delta = kept.row.getBoundingClientRect().top - kept.scroller.getBoundingClientRect().top - kept.offset;
    if (delta) kept.scroller.scrollTop += delta;
  }, [clamped]);

  const topSentinelRef = useCallback((el: HTMLElement | null) => setNode(el), []);
  return { start: clamped, topSentinelRef, loadingOlder };
}
