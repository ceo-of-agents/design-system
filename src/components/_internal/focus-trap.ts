import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'summary',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
  '[contenteditable="true"]',
].join(',');

/** True inside the content of a closed `details`: the browser does not tab there. Its own summary stays reachable. */
function inClosedDetails(element: HTMLElement): boolean {
  for (let details = element.closest('details:not([open])'); details; details = details.parentElement?.closest('details:not([open])') ?? null) {
    if (element.closest('summary')?.parentElement !== details) return true;
  }
  return false;
}

/** A `summary` is a control only as the first one of its `details`. */
function isStraySummary(element: HTMLElement): boolean {
  return element.tagName === 'SUMMARY' && element.parentElement?.querySelector(':scope > summary') !== element;
}

/** The tabbable elements inside `root`, in DOM order. Skips hidden, inert, closed-`details` content and `tabindex="-1"` elements. */
export function getFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (element) => element.tabIndex >= 0 && !element.closest('[hidden], [inert]') && element.getAttribute('aria-hidden') !== 'true' && !inClosedDetails(element) && !isStraySummary(element),
  );
}

/** Marks a top-level element of body that stays usable over every modal layer (the toast stack). */
export const aboveLayersAttribute = 'data-ds-above-layers';
const aboveSelector = `[${aboveLayersAttribute}]`;

/** The roots of the open traps, oldest first. */
const traps: HTMLElement[] = [];
/** The newest open trap that no other layer made inert. */
function topLayer(): HTMLElement | undefined {
  return [...traps].reverse().find((root) => root.isConnected && !root.closest('[inert]'));
}

/** Where focus was before it went above the layers. */
let beforeAbove: HTMLElement | null = null;
/** Call it when focus moves above the layers from the rest of the page, with the element it left. */
export function enterAboveLayers(from: EventTarget | null): void {
  beforeAbove = from instanceof HTMLElement ? from : null;
}
/** True for an element above the layers. */
export function isAboveLayers(element: EventTarget | null): boolean {
  return element instanceof Element && element.closest(aboveSelector) !== null;
}
/** Sends focus back where it was before it went above the layers, else into the open layer. With neither, does nothing. */
export function leaveAboveLayers(): void {
  const origin = beforeAbove;
  if (origin?.isConnected && origin !== document.body && !origin.closest('[hidden], [inert]')) {
    origin.focus({ preventScroll: true });
    if (document.activeElement === origin) return;
  }
  const layer = topLayer();
  if (layer) (getFocusable(layer)[0] ?? layer).focus({ preventScroll: true });
}
/** A press on something that takes no focus, above an open layer, must not drop the layer's focus to the page. */
export function keepLayerFocus(event: { target: EventTarget; preventDefault: () => void }): void {
  if (topLayer() && !(event.target as Element).closest(focusableSelector)) event.preventDefault();
}

/**
 * Keeps Tab and Shift+Tab inside `root`: from the last element to the first, and back. The controls above the layers come after
 * the last element of `root`, before the first. Call it from a keydown handler.
 */
export function trapTab(event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'preventDefault'>, root: HTMLElement): void {
  if (event.key !== 'Tab') return;
  const inside = getFocusable(root);
  const above = Array.from(document.querySelectorAll<HTMLElement>(aboveSelector)).flatMap(getFocusable);
  const first = inside[0] ?? above[0];
  const last = above[above.length - 1] ?? inside[inside.length - 1];
  if (!first || !last) {
    event.preventDefault();
    root.focus();
    return;
  }
  const back = event.shiftKey;
  const active = document.activeElement;
  const at = above.indexOf(active as HTMLElement);
  let target: HTMLElement | undefined;
  if (at >= 0) {
    target = back ? (above[at - 1] ?? inside[inside.length - 1] ?? last) : (above[at + 1] ?? first);
  } else if (!active || !root.contains(active) || active === root || active === (back ? inside[0] : inside[inside.length - 1])) {
    // Out of the layer's own items: on to the controls above, if any, else round to the other end.
    const outside = !active || !root.contains(active) || active === root;
    target = back ? last : outside ? first : (above[0] ?? first);
  }
  if (!target) return;
  event.preventDefault();
  target.focus();
}

export interface FocusTrapOptions {
  /** While true focus moves in, Tab is trapped, and on false (or unmount) focus returns. */
  active: boolean;
  /** Picks the element to focus first. Default: the first tabbable element, else the root itself. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** Where focus goes on close if the element that had it before opening is gone. */
  fallbackFocus?: RefObject<HTMLElement | null>;
  /** Read on close: when it holds an element that is in the page, focus goes there instead of back to the opener. */
  returnFocus?: RefObject<HTMLElement | null>;
}

/**
 * Shared by Dialog and Lightbox. Remembers the element that had focus (read in the first render), moves focus into `rootRef`, traps Tab inside
 * it and gives focus back when `active` turns false. The root needs `tabIndex={-1}` as the last resort.
 */
export function useFocusTrap(rootRef: RefObject<HTMLElement | null>, { active, initialFocus, fallbackFocus, returnFocus }: FocusTrapOptions): void {
  const initialRef = useRef(initialFocus);
  initialRef.current = initialFocus;
  const fallbackRef = useRef(fallbackFocus);
  fallbackRef.current = fallbackFocus;
  const returnRef = useRef(returnFocus);
  returnRef.current = returnFocus;

  // Read in the render where `active` turns true, before any effect: marking the page inert blurs the focused opener.
  const memory = useRef<{ active: boolean; opener: HTMLElement | null }>({ active: false, opener: null });
  if (active && !memory.current.active) {
    memory.current.opener = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  memory.current.active = active;

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!active || !root) return undefined;
    (initialRef.current?.() ?? getFocusable(root)[0] ?? root).focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => trapTab(event, root);
    // Keys pressed above the layers never reach `root`: the top layer answers them, before any handler in the tree.
    const onKeyAbove = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !isAboveLayers(event.target) || topLayer() !== root) return;
      if (event.key === 'Tab') trapTab(event, root);
      else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        leaveAboveLayers();
      }
    };
    traps.push(root);
    root.addEventListener('keydown', onKeyDown);
    document.addEventListener('keydown', onKeyAbove, true);
    return () => {
      traps.splice(traps.indexOf(root), 1);
      root.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keydown', onKeyAbove, true);
    };
  }, [active, rootRef]);

  // Focus goes back in a passive effect: React puts focus back on the element that had it before a commit, so
  // moving focus during the commit (a layout cleanup) would be undone.
  useEffect(() => {
    if (!active) return undefined;
    const state = memory.current;
    return () => {
      const { opener } = state;
      const asked = returnRef.current?.current;
      const back = opener?.isConnected && opener !== document.body ? opener : fallbackRef.current?.current;
      const target = asked?.isConnected ? asked : back;
      target?.focus({ preventScroll: true });
    };
  }, [active]);
}

/** Marks everything in the page outside `rootRef`'s top-level container `inert` while `active`, then restores it. What is above the layers stays as it is. */
export function useInertBackground(rootRef: RefObject<HTMLElement | null>, active: boolean): void {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!active || !root) return undefined;
    const changed: Array<{ element: Element; previous: string | null }> = [];
    let top: Element = root;
    while (top.parentElement && top.parentElement !== document.body) top = top.parentElement;
    for (const element of Array.from(document.body.children)) {
      if (element === top || element.hasAttribute(aboveLayersAttribute)) continue;
      changed.push({ element, previous: element.getAttribute('inert') });
      element.setAttribute('inert', '');
    }
    return () => {
      for (const { element, previous } of changed) {
        if (previous === null) element.removeAttribute('inert');
        else element.setAttribute('inert', previous);
      }
    };
  }, [active, rootRef]);
}
