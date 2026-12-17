import { useCallback, useLayoutEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { spacePx } from './motion';

export type Align = 'start' | 'end';
export type Side = 'top' | 'bottom';

export interface AnchorBox {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

export interface PositionInput {
  anchor: AnchorBox;
  size: { width: number; height: number };
  viewport: { width: number; height: number };
  /** Preferred alignment to the anchor's start or end edge. */
  align: Align;
  /** Space between the anchor and the overlay. */
  gap: number;
  /** Space kept free inside the window edge. */
  margin: number;
}

export interface PositionResult {
  top: number;
  left: number;
  side: Side;
  align: Align;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));

/**
 * Opens below the anchor, aligned to its start edge (or end edge), and flips above or to the other edge when it
 * would leave the window. It always stays `margin` inside the window.
 */
export function computePosition({ anchor, size, viewport, align, gap, margin }: PositionInput): PositionResult {
  const below = anchor.bottom + gap;
  const above = anchor.top - gap - size.height;
  const fitsBelow = below + size.height <= viewport.height - margin;
  const fitsAbove = above >= margin;
  const roomBelow = viewport.height - margin - below;
  const roomAbove = above + size.height - margin;
  const side: Side = fitsBelow ? 'bottom' : fitsAbove ? 'top' : roomBelow >= roomAbove ? 'bottom' : 'top';
  const top = clamp(side === 'bottom' ? below : above, margin, viewport.height - margin - size.height);

  const startLeft = anchor.left;
  const endLeft = anchor.right - size.width;
  const fitsStart = startLeft >= margin && startLeft + size.width <= viewport.width - margin;
  const fitsEnd = endLeft >= margin && endLeft + size.width <= viewport.width - margin;
  const chosen: Align = align === 'start' ? (fitsStart || !fitsEnd ? 'start' : 'end') : fitsEnd || !fitsStart ? 'end' : 'start';
  const left = clamp(chosen === 'start' ? startLeft : endLeft, margin, viewport.width - margin - size.width);
  return { top, left, side, align: chosen };
}

export interface AnchoredPosition {
  style: CSSProperties;
  side: Side;
  align: Align;
}

/**
 * Measures the overlay and places it with `computePosition`. Re-measures when the window resizes or scrolls.
 * `getAnchor` returns the trigger's box, or a zero-size box at the pointer for a context menu.
 */
export function useAnchoredPosition(
  open: boolean,
  getAnchor: () => AnchorBox | null,
  element: HTMLElement | null,
  align: Align,
): AnchoredPosition {
  const [state, setState] = useState<AnchoredPosition>({ style: { top: 0, left: 0 }, side: 'bottom', align });
  const place = useCallback(() => {
    const anchor = getAnchor();
    if (!element || !anchor) return;
    const rect = element.getBoundingClientRect();
    const result = computePosition({
      anchor,
      size: { width: rect.width, height: rect.height },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      align,
      gap: spacePx('8'),
      margin: spacePx('8'),
    });
    setState((prev) =>
      prev.style.top === result.top && prev.style.left === result.left && prev.side === result.side && prev.align === result.align
        ? prev
        : { style: { top: result.top, left: result.left }, side: result.side, align: result.align },
    );
  }, [getAnchor, element, align]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);
  return state;
}
