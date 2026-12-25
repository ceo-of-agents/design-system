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

/** Keeps Tab and Shift+Tab inside `root`: from the last element to the first, and back. Call it from a keydown handler. */
export function trapTab(event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'preventDefault'>, root: HTMLElement): void {
  if (event.key !== 'Tab') return;
  const items = getFocusable(root);
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) {
    event.preventDefault();
    root.focus();
    return;
  }
  const active = document.activeElement;
  const outside = !active || !root.contains(active) || active === root;
  if (event.shiftKey && (active === first || outside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || outside)) {
    event.preventDefault();
    first.focus();
  }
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
    root.addEventListener('keydown', onKeyDown);
    return () => root.removeEventListener('keydown', onKeyDown);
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

/** Marks everything in the page outside `rootRef`'s top-level container `inert` while `active`, then restores it. */
export function useInertBackground(rootRef: RefObject<HTMLElement | null>, active: boolean): void {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!active || !root) return undefined;
    const changed: Array<{ element: Element; previous: string | null }> = [];
    let top: Element = root;
    while (top.parentElement && top.parentElement !== document.body) top = top.parentElement;
    for (const element of Array.from(document.body.children)) {
      if (element === top) continue;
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
