import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { durationMs, usePrefersReducedMotion, useUnmountTimers } from '../_internal/motion';
import { InResizablePanelContext, PanelResizeContext } from '../_internal/panel-resize';
import { cx } from '../_internal/refs';
import { ResizeHandle } from '../ResizeHandle/ResizeHandle';
import { createReadingAnchor } from './reading-anchor';
import { defaultPreviewWidth, defaultSideWidth, sideLayout, sideRange } from './side-layout';
import type { SideKind } from './side-layout';

export type TimelineMode = 'auto' | 'docked' | 'overlay';

export interface ShellAnnouncements {
  /** Waiting count sentence for the active org (for example "3 waiting on you"). Announced politely, debounced. */
  waiting?: string;
  /** Turn phase sentence ("Thinking", "Writing"). Announced politely once per phase. */
  phase?: string;
  /** Dispatch sentence ("2 tasks working"). Announced politely. */
  dispatch?: string;
  /** What opened in the side area ("Result open: Launch plan"). Announced politely. Needs `sideKind` or `previewResize`. */
  preview?: string;
}

export interface SideResize {
  /** The width the person chose, or null for the default. */
  width: number | null;
  /** Accessible name of the handle ("Side panel width"). */
  label: string;
  /** The handle's value in words ("300 pixels"). */
  valueText: (px: number) => string;
  /** Tooltip of the handle. */
  hint?: ReactNode;
  /** No handle, for example while the panel loads. The panel keeps its width. */
  disabled?: boolean;
  /** Every step of a drag or a key. */
  onChange?: (px: number) => void;
  /** Store the value and pass it back as `width`; null means the default. A window resize never calls it. */
  onCommit: (px: number | null) => void;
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
  /**
   * Makes the side panel resizable; without it the panel has its fixed width. With it, `timelineOpen` with
   * `timelineMode="docked"` means the timeline panel is docked open now, and its width is kept free.
   */
  sideResize?: SideResize;
  /**
   * What the side area holds. `preview` gives it the preview's width rule (at least `size.preview.min`, at most what
   * leaves the chat its floor, half of chat plus side area by default) and lets its content manage its own scroll.
   * A change from `panel` to `preview` animates the width. Without it, or with `panel`, nothing changes. Keep the
   * same element in `side` across the change (see `ResultPreview`'s `open`), or the panel content remounts.
   */
  sideKind?: SideKind;
  /** The preview's own saved width and handle, used while `sideKind` is `preview`. Without it: the default, no handle. */
  previewResize?: SideResize;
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

/**
 * Compact by the centre's outer width: its padding changes with the answer, so the width inside it would flip back and
 * forth. The threshold is the content breakpoint plus both wide gutters.
 */
function isOuterCompact(centre: HTMLElement): boolean {
  const at = tokenSize('--size-breakpoint-centre-compact');
  const gutter = tokenSize('--space-gutter');
  return at !== null && gutter !== null && centre.offsetWidth > 0 && centre.offsetWidth < at + 2 * gutter;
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
  sideResize,
  sideKind,
  previewResize,
  announcements,
  waitingDelay = 1000,
  className,
}: AppShellProps) {
  const body = useRef<HTMLDivElement | null>(null);
  const centre = useRef<HTMLElement | null>(null);
  const [bodyWidth, setBodyWidth] = useState<number | null>(null);
  const [centreWidth, setCentreWidth] = useState<number | null>(null);
  const [outerCompact, setOuterCompact] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [, redraw] = useState(0);
  const aside = useRef<HTMLElement | null>(null);
  /** The width of a drag or of keys not committed yet. */
  const live = useRef<number | null>(null);
  const preview = sideKind === 'preview';
  const resize = preview ? previewResize : sideResize;
  const resizable = preview || sideResize !== undefined;
  const reduced = usePrefersReducedMotion();
  const later = useUnmountTimers();
  const wasPreview = useRef(preview);
  /** The body width while the preview opens, else null. */
  const opening = useRef<number | null>(null);
  const hasSide = Boolean(side);
  /** This render's `paint`, for the ResizeObserver callback. */
  const latestPaint = useRef<(width: number | null) => void>(() => {});

  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === body.current) {
          if (resizable) {
            // React paints the new state a frame later, so the panel takes its width now, without a glide. The first
            // notification of an observer that started as the preview opened has the same width: it keeps the glide.
            if (opening.current !== entry.contentRect.width) aside.current?.removeAttribute('data-glide');
            latestPaint.current(entry.contentRect.width);
          }
          setBodyWidth(entry.contentRect.width);
        }
        // A boolean, so a drag does not render the shell on every frame.
        else if (resizable) setOuterCompact(isOuterCompact(entry.target as HTMLElement));
        else setCentreWidth(entry.contentRect.width);
      }
    });
    if (body.current) observer.observe(body.current);
    if (centre.current) observer.observe(centre.current);
    return () => observer.disconnect();
  }, [resizable]);

  // Measured before the first paint, so the chosen width does not arrive one frame late.
  useLayoutEffect(() => {
    if (!resizable) return;
    if (body.current?.clientWidth) setBodyWidth(body.current.clientWidth);
    if (centre.current?.offsetWidth) setOuterCompact(isOuterCompact(centre.current));
  }, [resizable]);

  let docked = timelineMode === 'docked';
  if (timelineMode === 'auto' && bodyWidth !== null && !resizable) {
    const need = [
      tokenSize('--size-timeline-rail'),
      tokenSize('--size-timeline-panel'),
      tokenSize('--size-chat-min'),
      sideOpen ? tokenSize('--size-panel-side') : 0,
    ];
    docked = need.every((part) => part !== null) && bodyWidth >= need.reduce<number>((sum, part) => sum + (part ?? 0), 0);
  }
  /** The width rule for a body of this width; null when the panel is not resizable. */
  const fit = (width: number | null) => {
    if (!resizable) return null;
    const saved = resize?.width ?? null;
    let docks = timelineMode === 'docked';
    if (timelineMode === 'auto' && width !== null) {
      docks = sideLayout({ bodyWidth: width, savedWidth: saved, timelineOpen, sideOpen, sideKind }).timelineDocks;
    }
    const range = sideRange(width ?? Infinity, saved, timelineOpen && docks, sideKind);
    const reset = preview
      ? defaultPreviewWidth(width ?? Infinity, timelineOpen && docks, range.min, range.max)
      : defaultSideWidth(range.min, range.max);
    return { docks, reset, ...range };
  };
  const layout = fit(bodyWidth);
  if (layout) docked = layout.docks;
  const compactAt = centreWidth === null ? null : tokenSize('--size-breakpoint-centre-compact');
  const compact = resizable ? outerCompact : compactAt !== null && centreWidth !== null && centreWidth < compactAt;

  // Written on the panel itself, and not inherited: a drag restyles nothing else.
  const paint = (width: number | null) => {
    const node = aside.current;
    if (!node) return;
    const next = fit(width);
    if (next) {
      const px = live.current === null ? next.width : Math.min(next.max, Math.max(next.min, live.current));
      node.style.setProperty('--ds-side-width', `${px}px`);
    } else if (node.hasAttribute('style')) {
      node.style.removeProperty('--ds-side-width');
      node.removeAttribute('data-glide');
    }
  };
  // Declared before the paint below: the glide is on the panel before it takes the preview's width.
  useLayoutEffect(() => {
    if (wasPreview.current === preview) return;
    wasPreview.current = preview;
    live.current = null;
    const node = aside.current;
    if (!node) return;
    opening.current = null;
    node.removeAttribute('data-glide');
    setResizing(false);
    // Only the opening moves; leaving the preview, a hidden area and reduced motion change the width at once.
    if (!preview || !sideOpen || reduced) return;
    opening.current = bodyWidth;
    node.setAttribute('data-glide', '');
    setResizing(true);
    later(() => {
      if (opening.current === null) return;
      opening.current = null;
      node.removeAttribute('data-glide');
      setResizing(false);
    }, durationMs('base'));
  }, [preview, sideOpen, reduced, bodyWidth, later]);
  useLayoutEffect(() => {
    latestPaint.current = paint;
    paint(bodyWidth);
  });

  useLayoutEffect(() => {
    if (!resizable || !aside.current) return undefined;
    const anchor = createReadingAnchor(aside.current);
    return () => anchor.dispose();
  }, [resizable, hasSide]);

  const waiting = useDebounced(announcements?.waiting, waitingDelay);

  const handle =
    resize && layout && side && sideOpen && !resize.disabled && bodyWidth !== null && layout.min < layout.max ? (
      <ResizeHandle
        // A handle each: what is pending on one is committed to its own width, never to the other's.
        key={preview ? 'preview' : 'panel'}
        label={resize.label}
        valueText={resize.valueText}
        hint={resize.hint}
        controls={sideId}
        value={layout.width}
        min={layout.min}
        max={layout.max}
        defaultValue={layout.reset}
        onChange={resize.onChange}
        onCommit={(px) => {
          live.current = null;
          resize.onCommit(px);
          // Painted again with whatever the app now passes as `width`.
          redraw((n) => n + 1);
        }}
        onPreview={(px, glide) => {
          live.current = px;
          aside.current?.toggleAttribute('data-glide', Boolean(glide));
          // Going back (null) is painted by the next render, which has the app's newest width.
          if (px !== null) paint(bodyWidth);
          else redraw((n) => n + 1);
        }}
        onResizingChange={setResizing}
      />
    ) : null;

  const shell = (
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
          {handle}
          {side ? (
            <aside
              ref={aside}
              id={sideId}
              aria-label={sideLabel}
              className={cx('ds-app-shell__side', resizable && 'ds-app-shell__side--resizable', preview && 'ds-app-shell__side--preview')}
              hidden={!sideOpen}
            >
              <InResizablePanelContext.Provider value={resizable}>{side}</InResizablePanelContext.Provider>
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
      {sideKind !== undefined || previewResize !== undefined ? (
        <div className="ds-visually-hidden" role="status" aria-live="polite">
          {announcements?.preview}
        </div>
      ) : null}
    </div>
  );

  return <PanelResizeContext.Provider value={!resizable ? 'none' : resizing ? 'resizing' : 'idle'}>{shell}</PanelResizeContext.Provider>;
}
