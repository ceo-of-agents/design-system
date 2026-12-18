import { useEffect, useState } from 'react';
import { Logo } from '../Logo/Logo';
import { Skeleton } from '../Skeleton/Skeleton';
import { staggerStyle } from '../_internal/motion';

export type LoadingLayout = 'side-panel' | 'thread' | 'org-chart' | 'rows';

export interface LoadingViewProps {
  /** Which real layout the shapes copy, so nothing jumps when content lands. */
  layout: LoadingLayout;
  /** The hidden "Loading…" label. */
  label: string;
  /** Rows for the `rows` layout (settings, skills, Get ready). Default 4. */
  count?: number;
  /** Removes `aria-busy` when content has landed. */
  busy?: boolean;
  /** Draws the flat logo mark (48) above the shapes, for the first load of the app. Default off. */
  showMark?: boolean;
  /** Draws nothing until this many milliseconds have passed, so a fast load never flashes a skeleton. Default 0: drawn at once. */
  delayMs?: number;
}

function Shapes({ layout, count }: { layout: LoadingLayout; count: number }) {
  if (layout === 'side-panel')
    return (
      <>
        <Skeleton variant="block" className="ds-loading__card" />
        <Skeleton variant="block" className="ds-loading__card" />
      </>
    );
  if (layout === 'thread')
    return (
      <>
        <Skeleton variant="line" width="60%" />
        <Skeleton variant="line" width="80%" />
        <Skeleton variant="line" width="40%" />
      </>
    );
  if (layout === 'org-chart')
    return (
      <div className="ds-loading__nodes">
        {[0, 1, 2].map((n) => (
          <Skeleton key={n} variant="block" className="ds-loading__node" />
        ))}
      </div>
    );
  return (
    <>
      {Array.from({ length: count }, (_, n) => (
        <div key={n} className="ds-loading__row ds-enter" style={staggerStyle(n)}>
          <Skeleton variant="line" width="40%" />
          <Skeleton variant="line" width="70%" />
        </div>
      ))}
    </>
  );
}

/**
 * Skeleton shapes in the dimensions of the real layout, for a full view that loads. The shapes shimmer on the shared live
 * rhythm (each `Skeleton` does), and the rows of the `rows` layout enter one after the other (at most 6 steps). The region is a status, busy
 * until the content lands, with a hidden label. A load that fails must become a danger Banner or the error Empty
 * state with a retry: never an endless skeleton. A Spinner is for work in place, not for this.
 */
export function LoadingView({ layout, label, count = 4, busy = true, showMark = false, delayMs = 0 }: LoadingViewProps) {
  const [shown, setShown] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) {
      setShown(true);
      return undefined;
    }
    setShown(false);
    const timer = setTimeout(() => setShown(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  if (!shown) return null;
  return (
    <div role="status" aria-busy={busy} className={`ds-loading ds-loading--${layout}`}>
      <span className="ds-visually-hidden">{label}</span>
      {showMark ? <Logo size={48} className="ds-loading__mark" /> : null}
      <Shapes layout={layout} count={count} />
    </div>
  );
}
