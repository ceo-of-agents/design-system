import { useEffect, useRef, useState } from 'react';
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
