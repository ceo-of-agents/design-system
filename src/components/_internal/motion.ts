import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
import { tokens } from '../../tokens';

/** A motion duration token as milliseconds, for timers that must match the CSS (exit fades, toast windows). */
export const durationMs = (name: keyof typeof tokens.motion.duration): number => parseInt(tokens.motion.duration[name].value, 10);

/** A space token as a number of pixels, for position maths that CSS cannot do. */
export const spacePx = (name: Exclude<keyof typeof tokens.space, 'gutter' | 'dot' | 'badge'>): number => parseInt(tokens.space[name].value, 10);

/**
 * Keeps an overlay mounted for the exit animation. While `leaving` is true the overlay is still in the tree
 * (the caller marks it `inert` and adds `is-leaving`); then it unmounts. `skipExit()` before closing unmounts at once,
 * for a close that must hand focus to the next control in the page (Tab out of a popover).
 */
export function usePresence(open: boolean, exitMs: number = durationMs('fast')): { mounted: boolean; leaving: boolean; skipExit: () => void } {
  const [mounted, setMounted] = useState(open);
  const skip = useRef(false);
  if (open && !mounted) setMounted(true);
  if (open) skip.current = false;
  useEffect(() => {
    if (open || !mounted) return undefined;
    const timer = setTimeout(() => setMounted(false), skip.current ? 0 : exitMs);
    return () => clearTimeout(timer);
  }, [open, mounted, exitMs]);
  const hold = !open && mounted && !skip.current;
  return { mounted: open || hold, leaving: hold, skipExit: () => { skip.current = true; } };
}

/**
 * `setTimeout` for a component, for a timer that a rerender must not cancel: what is still pending when the component
 * unmounts is dropped. The returned function keeps its identity.
 */
export function useUnmountTimers(): (run: () => void, ms: number) => void {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);
  return useCallback((run, ms) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, ms);
    timers.current.add(timer);
  }, []);
}

/** `true` while the system asks for reduced motion. Safe without a window (SSR, jsdom without matchMedia); follows changes. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(readReducedMotion);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(REDUCED_QUERY);
    const sync = () => setReduced(query.matches);
    sync();
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', sync);
      return () => query.removeEventListener('change', sync);
    }
    query.addListener?.(sync);
    return () => query.removeListener?.(sync);
  }, []);
  return reduced;
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
function readReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_QUERY).matches;
}

let visibilityInstalled = false;
/**
 * Marks the root element `data-ds-hidden` while the window is hidden, so live loops pause (base.css). Idempotent: one
 * listener for the whole page, installed the first time a live element mounts.
 */
function installVisibilityListener(): void {
  if (visibilityInstalled || typeof document === 'undefined') return;
  visibilityInstalled = true;
  const sync = () => document.documentElement.toggleAttribute('data-ds-hidden', document.hidden);
  document.addEventListener('visibilitychange', sync);
  sync();
}

/**
 * The delay that puts a live loop on the one shared phase: every loop reads the same clock, so a loop that starts later
 * (a new dot, a remounted label) joins the others mid-cycle with no seam. Written as `--ds-live-phase` (negative, in ms).
 */
export const livePhaseValue = (): string => `${-Math.round(performance.now() % durationMs('loop'))}ms`;

/** Inline style form of the shared phase, for an element that renders `ds-live-halo`, `ds-shimmer-text` or `ds-skeleton-shimmer`. */
export function livePhaseStyle(): CSSProperties {
  installVisibilityListener();
  return { '--ds-live-phase': livePhaseValue() } as CSSProperties;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Ref form: on mount sets `--ds-live-phase` on the element (and installs the hidden-window pause). Attach it to the live element. */
export function useLivePhase<T extends HTMLElement>(): RefObject<T> {
  const ref = useRef<T>(null);
  useIsoLayoutEffect(() => {
    installVisibilityListener();
    ref.current?.style.setProperty('--ds-live-phase', livePhaseValue());
  }, []);
  return ref;
}

/** The stagger slot of item `i`: it counts up to `motion.stagger.max`, and every item from there on gets that last slot (enters at once). */
export const staggerIndex = (i: number): number => Math.max(0, Math.min(i, parseInt(tokens.motion.stagger.max.value, 10)));

/** Inline style form of the stagger slot; `.ds-enter` multiplies it by `motion.duration.stagger`. */
export const staggerStyle = (i: number): CSSProperties => ({ '--ds-stagger-index': staggerIndex(i) }) as CSSProperties;
