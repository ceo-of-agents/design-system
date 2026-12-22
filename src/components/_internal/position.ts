import { useCallback, useLayoutEffect, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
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

export type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipPositionInput {
  anchor: AnchorBox;
  size: { width: number; height: number };
  viewport: { width: number; height: number };
  /** Preferred side of the anchor. */
  placement: TooltipSide;
  gap: number;
  margin: number;
}

const opposite: Record<TooltipSide, TooltipSide> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/**
 * Centres the tooltip on one side of the anchor. When it does not fit there it takes the opposite side, then one of the
 * other two, then the roomier of the first pair. It always stays `margin` inside the window.
 */
export function computeTooltipPosition({ anchor, size, viewport, placement, gap, margin }: TooltipPositionInput): { top: number; left: number; side: TooltipSide } {
  const room: Record<TooltipSide, number> = {
    top: anchor.top - gap - margin - size.height,
    bottom: viewport.height - margin - anchor.bottom - gap - size.height,
    left: anchor.left - gap - margin - size.width,
    right: viewport.width - margin - anchor.right - gap - size.width,
  };
  const across: TooltipSide[] = placement === 'top' || placement === 'bottom' ? ['right', 'left'] : ['top', 'bottom'];
  const side =
    [placement, opposite[placement], ...across].find((candidate) => room[candidate] >= 0) ??
    (room[placement] >= room[opposite[placement]] ? placement : opposite[placement]);
  const centreX = (anchor.left + anchor.right - size.width) / 2;
  const centreY = (anchor.top + anchor.bottom - size.height) / 2;
  const top = side === 'top' ? anchor.top - gap - size.height : side === 'bottom' ? anchor.bottom + gap : centreY;
  const left = side === 'left' ? anchor.left - gap - size.width : side === 'right' ? anchor.right + gap : centreX;
  return {
    top: clamp(top, margin, viewport.height - margin - size.height),
    left: clamp(left, margin, viewport.width - margin - size.width),
    side,
  };
}

/**
 * While `open`, shows the tooltip in the browser's top layer (`popover="manual"`, so no ancestor clips or transforms it
 * and it works inside dialogs without leaving its place in the DOM) and keeps it beside its parent element, frame by
 * frame, so scroll, resize and layout changes are all followed. It hides while the parent is scrolled or clipped out of
 * view. Returns the side it ended up on. Without the popover API (server, old browsers, jsdom) it does nothing and the
 * stylesheet places the tooltip beside its trigger.
 */
export function useTooltipPosition(open: boolean, ref: RefObject<HTMLElement>, placement: TooltipSide): TooltipSide {
  const [side, setSide] = useState<TooltipSide | null>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    const anchor = node?.parentElement;
    if (!open || !node || !anchor || typeof node.showPopover !== 'function') return undefined;
    node.setAttribute('popover', 'manual');
    node.showPopover();

    let frame = 0;
    const place = () => {
      const { width, height } = node.getBoundingClientRect();
      // Rects are in window pixels; `top` and `left` are scaled again by any CSS `zoom` the tooltip inherits.
      const zoom = (node as { currentCSSZoom?: number }).currentCSSZoom ?? 1;
      const result = computeTooltipPosition({
        anchor: anchor.getBoundingClientRect(),
        size: { width, height },
        viewport: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight },
        placement,
        gap: spacePx('8') * zoom,
        margin: spacePx('8') * zoom,
      });
      node.style.top = `${result.top / zoom}px`;
      node.style.left = `${result.left / zoom}px`;
      setSide(result.side);
      frame = requestAnimationFrame(place);
    };
    place();

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            node.style.visibility = entries[entries.length - 1]?.isIntersecting === false ? 'hidden' : '';
          });
    observer?.observe(anchor);

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      // Removing the attribute also takes it out of the top layer.
      node.removeAttribute('popover');
      node.removeAttribute('style');
      setSide(null);
    };
  }, [open, ref, placement]);

  return side ?? placement;
}
