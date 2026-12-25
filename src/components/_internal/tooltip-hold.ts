import { createContext, useContext, useLayoutEffect } from 'react';

/**
 * A menu or popover covers what its tooltip would say, and both live in the top layer, so the one shown last is on top.
 * These two contexts keep a tooltip closed while an overlay that belongs to it is open. They follow the React tree, not
 * ARIA attributes or the DOM, so context menus and overlays deep inside a tooltip's anchor are covered too.
 */

/** Given by a tooltip to everything inside its anchor: call it to hold the tooltip (and the ones around it) closed. */
export const TooltipHoldContext = createContext<(() => () => void) | null>(null);

/**
 * Given by a tooltip to the tooltips inside its anchor (a node with icon buttons): call it while the pointer or the focus is
 * on the inner trigger, so only the inner tooltip shows; the returned function gives the outer one back.
 */
export const NestedTooltipContext = createContext<(() => () => void) | null>(null);

/** Given by a menu or popover to its trigger: true while it is open. A tooltip on the trigger reads it. */
export const TriggerOverlayContext = createContext(false);

/** Holds the tooltips around the caller closed while `open`. */
export function useTooltipHold(open: boolean): void {
  const hold = useContext(TooltipHoldContext);
  // A layout effect: it runs before the overlay moves focus into itself, which would otherwise start the tooltip again.
  useLayoutEffect(() => (open && hold ? hold() : undefined), [open, hold]);
}
