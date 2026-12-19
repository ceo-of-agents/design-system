import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cx } from '../_internal/refs';

export type TimelineMode = 'auto' | 'docked' | 'overlay';

export interface ShellAnnouncements {
  /** Waiting count sentence for the active org (for example "3 waiting on you"). Announced politely, debounced. */
  waiting?: string;
  /** Turn phase sentence ("Thinking", "Writing"). Announced politely once per phase. */
  phase?: string;
  /** Dispatch sentence ("2 tasks working"). Announced politely. */
  dispatch?: string;
}

export interface AppShellProps {
  /** The org rail. */
  rail: ReactNode;
  /** The top bar (a `<header>`). */
  topBar?: ReactNode;
  /** The centre column: tab strip, then thread, org chart or skills panel. */
  children: ReactNode;
  /** Timeline rail and panel. It docks beside the centre column only when the centre keeps its minimum width, else it overlays. */
  timeline?: ReactNode;
  /** Whether the timeline panel is open. The slot is always drawn; the open state decides the width the layout reserves. */
  timelineOpen?: boolean;
  /** `auto` measures the window; `docked` and `overlay` force a mode (documentation grids). */
  timelineMode?: TimelineMode;
  /** The side panel content. */
  side?: ReactNode;
  /** The person toggles the side panel. It never hides on its own. */
  sideOpen?: boolean;
  /** Id of the side panel, the target of the top bar toggle's `aria-controls`. */
  sideId?: string;
  /** Accessible name of the side panel `<aside>` ("Side panel"). Unnamed while unset. */
  sideLabel?: string;
  /** Visually hidden polite status messages. Text comes from the caller. */
  announcements?: ShellAnnouncements;
  /** Debounce of the waiting announcement, in milliseconds. */
  waitingDelay?: number;
  className?: string;
}

/** Reads a size token in pixels from the root, or null when it cannot be read. */
function tokenSize(name: string): number | null {
  const root = document.documentElement;
  const raw = getComputedStyle(root).getPropertyValue(name).trim();
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return null;
  return raw.endsWith('rem') ? value * parseFloat(getComputedStyle(root).fontSize) : value;
}

function useDebounced<T>(value: T, delay: number): T {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setShown(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return shown;
}

/**
 * The window layout: org rail, then a main column with the top bar above the org body. The org body holds, left to
 * right, the timeline slot, the centre column and the side panel. The only breakpoint is the window minimum; regions
 * adapt to their own width. It owns the polite live regions that are not tied to a counter.
 */
export function AppShell({
  rail,
  topBar,
  children,
  timeline,
  timelineOpen = false,
  timelineMode = 'auto',
  side,
  sideOpen = false,
  sideId = 'side-panel',
  sideLabel,
  announcements,
  waitingDelay = 1000,
  className,
}: AppShellProps) {
  const body = useRef<HTMLDivElement | null>(null);
  const centre = useRef<HTMLElement | null>(null);
  const [bodyWidth, setBodyWidth] = useState<number | null>(null);
  const [centreWidth, setCentreWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === body.current) setBodyWidth(entry.contentRect.width);
        else setCentreWidth(entry.contentRect.width);
      }
    });
    if (body.current) observer.observe(body.current);
    if (centre.current) observer.observe(centre.current);
    return () => observer.disconnect();
  }, []);

  let docked = timelineMode === 'docked';
  if (timelineMode === 'auto' && bodyWidth !== null) {
    const need = [
      tokenSize('--size-timeline-rail'),
      tokenSize('--size-timeline-panel'),
      tokenSize('--size-chat-min'),
      sideOpen ? tokenSize('--size-panel-side') : 0,
    ];
    docked = need.every((part) => part !== null) && bodyWidth >= need.reduce<number>((sum, part) => sum + (part ?? 0), 0);
  }
  const compactAt = centreWidth === null ? null : tokenSize('--size-breakpoint-centre-compact');
  const compact = compactAt !== null && centreWidth !== null && centreWidth < compactAt;

  const waiting = useDebounced(announcements?.waiting, waitingDelay);

  return (
    <div className={cx('ds-app-shell', className)}>
      <div className="ds-app-shell__rail">{rail}</div>
      <div className="ds-app-shell__main">
        {topBar}
        <div ref={body} className="ds-app-shell__body">
          {timeline ? (
            <div
              className={cx('ds-app-shell__timeline', docked ? 'ds-app-shell__timeline--docked' : 'ds-app-shell__timeline--overlay')}
              data-open={timelineOpen || undefined}
            >
              {timeline}
            </div>
          ) : null}
          <main ref={centre} className="ds-app-shell__centre" data-compact={compact || undefined}>
            {children}
          </main>
          {side ? (
            <aside id={sideId} aria-label={sideLabel} className="ds-app-shell__side" hidden={!sideOpen}>
              {side}
            </aside>
          ) : null}
        </div>
      </div>
      <div className="ds-visually-hidden" role="status" aria-live="polite">
        {waiting}
      </div>
      <div className="ds-visually-hidden" role="status" aria-live="polite">
        {announcements?.phase}
      </div>
      <div className="ds-visually-hidden" role="status" aria-live="polite">
        {announcements?.dispatch}
      </div>
    </div>
  );
}
