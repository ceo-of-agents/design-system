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
  /** The side of the anchor tried first. Default `bottom`. */
  prefer?: Side;
}

export interface PositionResult {
  top: number;
  left: number;
  side: Side;
  align: Align;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));

/**
 * Opens below the anchor (or above it, with `prefer: 'top'`), aligned to its start edge (or end edge), and flips to
 * the other side or edge when it would leave the window. It always stays `margin` inside the window.
 */
export function computePosition({ anchor, size, viewport, align, gap, margin, prefer = 'bottom' }: PositionInput): PositionResult {
  const below = anchor.bottom + gap;
  const above = anchor.top - gap - size.height;
  const fitsBelow = below + size.height <= viewport.height - margin;
  const fitsAbove = above >= margin;
  const roomBelow = viewport.height - margin - below;
  const roomAbove = above + size.height - margin;
  const roomier: Side = roomBelow >= roomAbove ? 'bottom' : 'top';
  const side: Side =
    prefer === 'top' ? (fitsAbove ? 'top' : fitsBelow ? 'bottom' : roomier) : fitsBelow ? 'bottom' : fitsAbove ? 'top' : roomier;
  const top = clamp(side === 'bottom' ? below : above, margin, viewport.height - margin - size.height);

  const startLeft = anchor.left;
  const endLeft = anchor.right - size.width;
  const fitsStart = startLeft >= margin && startLeft + size.width <= viewport.width - margin;
  const fitsEnd = endLeft >= margin && endLeft + size.width <= viewport.width - margin;
  const chosen: Align = align === 'start' ? (fitsStart || !fitsEnd ? 'start' : 'end') : fitsEnd || !fitsStart ? 'end' : 'start';
  const left = clamp(chosen === 'start' ? startLeft : endLeft, margin, viewport.width - margin - size.width);
  return { top, left, side, align: chosen };
}

export interface SubmenuPositionInput {
  /** The box of the menu that holds the row. */
  menu: AnchorBox;
  /** The box of the row the submenu belongs to. */
  row: AnchorBox;
  size: { width: number; height: number };
  viewport: { width: number; height: number };
  gap: number;
  margin: number;
}

/**
 * Places a submenu beside its menu, top aligned with its row: on the end side when it fits, else on the start side,
 * else on the roomier one. It always stays `margin` inside the window.
 */
export function computeSubmenuPosition({ menu, row, size, viewport, gap, margin }: SubmenuPositionInput): { top: number; left: number; side: 'left' | 'right' } {
  const roomEnd = viewport.width - margin - menu.right - gap;
  const roomStart = menu.left - gap - margin;
  const side = size.width <= roomEnd ? 'right' : size.width <= roomStart ? 'left' : roomEnd >= roomStart ? 'right' : 'left';
  const left = side === 'right' ? menu.right + gap : menu.left - gap - size.width;
  return {
    top: clamp(row.top, margin, viewport.height - margin - size.height),
    left: clamp(left, margin, viewport.width - margin - size.width),
    side,
  };
}

/** The CSS `zoom` an element inherits: rects are in window pixels, `top` and `left` are scaled again by it. */
export const zoomOf = (element: Element): number => (element as { currentCSSZoom?: number }).currentCSSZoom ?? 1;

/** The layout size of an element in window pixels, unaffected by the scale of an enter animation. */
export function layoutSize(element: HTMLElement): { width: number; height: number } {
  const zoom = zoomOf(element);
  if (element.offsetWidth || element.offsetHeight) return { width: element.offsetWidth * zoom, height: element.offsetHeight * zoom };
  const rect = element.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}

/**
 * Ref callback that shows an overlay in the browser's top layer (`popover="manual"`), so no ancestor clips or
 * transforms it and it works inside dialogs without leaving its place in the DOM. It leaves the top layer when it
 * unmounts. Without the popover API it does nothing and `position: fixed` places the overlay.
 */
export function showInTopLayer(node: HTMLElement | null): void {
  if (!node || typeof node.showPopover !== 'function' || node.hasAttribute('popover')) return;
  node.setAttribute('popover', 'manual');
  node.showPopover();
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
  prefer: Side = 'bottom',
): AnchoredPosition {
  const [state, setState] = useState<AnchoredPosition>({ style: { top: 0, left: 0 }, side: prefer, align });
  const place = useCallback(() => {
    const anchor = getAnchor();
    if (!element || !anchor) return;
    const zoom = zoomOf(element);
    const result = computePosition({
      anchor,
      size: layoutSize(element),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      align,
      prefer,
      gap: spacePx('8') * zoom,
      margin: spacePx('8') * zoom,
    });
    const top = result.top / zoom;
    const left = result.left / zoom;
    setState((prev) =>
      prev.style.top === top && prev.style.left === left && prev.side === result.side && prev.align === result.align
        ? prev
        : { style: { top, left }, side: result.side, align: result.align },
    );
  }, [getAnchor, element, align, prefer]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    // The content can change while open (a list that finishes loading): place it again when the size changes.
    const observer = element && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    if (element) observer?.observe(element);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
    };
  }, [open, place, element]);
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
  /** False keeps it above or below (or beside): the two other sides are never tried. Default true. */
  across?: boolean;
}

const opposite: Record<TooltipSide, TooltipSide> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/**
 * Centres the tooltip on one side of the anchor. When it does not fit there it takes the opposite side, then one of the
 * other two, then the roomier of the first pair. It always stays `margin` inside the window.
 */
export function computeTooltipPosition({ anchor, size, viewport, placement, gap, margin, across: tryAcross = true }: TooltipPositionInput): { top: number; left: number; side: TooltipSide } {
  const room: Record<TooltipSide, number> = {
    top: anchor.top - gap - margin - size.height,
    bottom: viewport.height - margin - anchor.bottom - gap - size.height,
    left: anchor.left - gap - margin - size.width,
    right: viewport.width - margin - anchor.right - gap - size.width,
  };
  const across: TooltipSide[] = !tryAcross ? [] : placement === 'top' || placement === 'bottom' ? ['right', 'left'] : ['top', 'bottom'];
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
export function useTooltipPosition(
  open: boolean,
  ref: RefObject<HTMLElement>,
  placement: TooltipSide,
  anchorBox?: () => AnchorBox | null,
): TooltipSide {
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
        anchor: anchorBox?.() ?? anchor.getBoundingClientRect(),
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
  }, [open, ref, placement, anchorBox]);

  return side ?? placement;
}

export interface SelectionPositionInput {
  /** The box of the first line of the selection, in window pixels. */
  firstLine: AnchorBox;
  /** The box of its last line. */
  lastLine: AnchorBox;
  size: { width: number; height: number };
  /** The box the bar stays inside, in window pixels. */
  bounds: AnchorBox;
  gap: number;
  margin: number;
}

/**
 * Centres a bar over the first line of a selection; with no room above it goes under the last line. It always stays
 * `margin` inside `bounds`. Both cases are `computeTooltipPosition`, run in the coordinates of the bounds.
 */
export function computeSelectionPosition({ firstLine, lastLine, size, bounds, gap, margin }: SelectionPositionInput): { top: number; left: number; side: 'top' | 'bottom' } {
  const inside = (box: AnchorBox): AnchorBox => ({ top: box.top - bounds.top, bottom: box.bottom - bounds.top, left: box.left - bounds.left, right: box.right - bounds.left });
  const viewport = { width: bounds.right - bounds.left, height: bounds.bottom - bounds.top };
  const side = inside(firstLine).top - gap - size.height >= margin ? 'top' : 'bottom';
  const anchor = inside(side === 'top' ? firstLine : lastLine);
  const result = computeTooltipPosition({ anchor, size, viewport, placement: side, gap, margin, across: false });
  return { top: result.top + bounds.top, left: result.left + bounds.left, side };
}
