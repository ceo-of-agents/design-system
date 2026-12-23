/*
 * Keeps the reading position of a scroller while its content rewraps: it remembers the line at the top of the visible area
 * and, after a layout change, corrects `scrollTop` so that line stays at the same height.
 * The line is found from element and range boxes, not by hit testing, so an overlay over the scroller does not hide it.
 * The same line is held through consecutive resizes: a new one is picked only when the reader scrolls or the content
 * changes without a resize.
 */
import { zoomOf } from '../_internal/position';

export interface ReadingAnchorOptions {
  /**
   * The window y (as from `getBoundingClientRect`) where reading starts, for a scroller with something sticky or floating
   * over its top. Read on every capture and restore. A value above the scroller's box, or not finite, means the box top.
   */
  top?: () => number;
}

export interface ReadingAnchor {
  /** Remembers the line now at the top of the visible area. Done by itself when the reader scrolls or the content changes. */
  capture(): void;
  /** Puts the remembered line back at its height. Returns the pixels added to `scrollTop`. Done by itself on resize. */
  restore(): number;
  /** Stops listening. */
  dispose(): void;
}

/** A place to hold on to: its box now (null once it is gone) and its distance from the top edge when captured. */
type Mark = { rect: () => DOMRect | null; offset: number };

const present = (rect: DOMRect | undefined): DOMRect | null => (rect && (rect.width || rect.height) ? rect : null);

/**
 * Boxes that cannot mark a reading position: those that do not move with the scroll, and those nobody sees (hidden, or the
 * 1 px box of visually hidden text). Other absolute boxes count: virtual lists place their rows that way.
 */
function unreadable(element: Element, rect: DOMRect): boolean {
  const { position, visibility } = getComputedStyle(element);
  return position === 'sticky' || position === 'fixed' || visibility === 'hidden' || (position === 'absolute' && rect.height <= 1);
}

function charRect(text: Text, start: number, end: number): DOMRect | null {
  if (!text.isConnected || text.length === 0) return null;
  const range = text.ownerDocument.createRange();
  if (typeof range.getBoundingClientRect !== 'function') return null;
  range.setStart(text, Math.min(start, text.length - 1));
  range.setEnd(text, Math.min(end, text.length));
  return present(range.getBoundingClientRect());
}

/** The first character of `text` on a line that reaches below `edge`, or -1. */
function firstBelow(text: Text, edge: number): number {
  const all = charRect(text, 0, text.length);
  if (!all || all.bottom <= edge) return -1;
  // The bottom of the text up to a character only grows, so a binary search finds the line.
  let low = 1;
  let high = text.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    const rect = charRect(text, 0, middle);
    if (rect && rect.bottom > edge) high = middle;
    else low = middle + 1;
  }
  return low - 1;
}

/** In document order: the first visible text below `edge`, else the first visible element without children. */
function findTop(root: Element, edge: number): { text?: { node: Text; at: number }; element?: Element } {
  let leaf: Element | undefined;
  const walk = (parent: Element): { node: Text; at: number } | undefined => {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (!node.textContent?.trim()) continue;
        const at = firstBelow(node as Text, edge);
        if (at >= 0) return { node: node as Text, at };
      } else if (node instanceof Element) {
        const rect = node.getBoundingClientRect();
        if ((rect.height && rect.bottom <= edge) || unreadable(node, rect)) continue;
        if (!leaf && rect.height && node.childElementCount === 0) leaf = node;
        const found = walk(node);
        if (found) return found;
      }
    }
    return undefined;
  };
  const text = walk(root);
  return { text, element: text?.node.parentElement ?? leaf };
}

export function createReadingAnchor(scroller: HTMLElement, options: ReadingAnchorOptions = {}): ReadingAnchor {
  let marks: Mark[] = [];
  /** The content box at the last capture or restore: while it differs, a resize is waiting for `restore`. */
  let size = '';
  /** `scrollTop` as last left here. A scroll event that finds another value was not ours. */
  let expected = 0;
  /** Where the held line was left, from the reading edge. Clamped at an end of the scroll, it is not at its mark's offset. */
  let placed = NaN;
  let scrolled = false;
  let frame = 0;
  /** Frames left in which a content change belongs to the last resize (rows measured again after it). */
  let settling = 0;
  let settleFrame = 0;

  // The content box, not the client box: a change of padding alone rewraps the text too.
  const sizeNow = () => {
    const style = getComputedStyle(scroller);
    const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    return `${scroller.clientWidth - padding}x${scroller.clientHeight}`;
  };
  const readingEdge = () => {
    const box = scroller.getBoundingClientRect().top + scroller.clientTop;
    const top = options.top?.();
    return top !== undefined && Number.isFinite(top) && top > box ? top : box;
  };
  const held = () => {
    const rect = marks[0]?.rect();
    return rect ? rect.top - readingEdge() : NaN;
  };
  const note = () => {
    size = sizeNow();
    expected = scroller.scrollTop;
    placed = held();
    scrolled = false;
  };

  const capture = () => {
    marks = [];
    if (scroller.scrollTop > 0 && scroller.getBoundingClientRect().height) {
      const edge = readingEdge();
      const { text, element } = findTop(scroller, edge);
      const add = (rect: Mark['rect']) => {
        const box = rect();
        if (box) marks.push({ rect, offset: box.top - edge });
      };
      if (text) add(() => charRect(text.node, text.at, text.at + 1));
      // The element, the one after it and its ancestors stand in when the line itself is taken out of the document.
      const stand = (target: Element) => add(() => (target.isConnected ? present(target.getBoundingClientRect()) : null));
      for (let node = element; node && node !== scroller; node = node.parentElement ?? undefined) {
        stand(node);
        if (node === element && node.nextElementSibling) stand(node.nextElementSibling);
      }
    }
    note();
  };

  const settle = () => {
    settleFrame = --settling > 0 ? requestAnimationFrame(settle) : 0;
  };

  const restore = () => {
    if (!scroller.getBoundingClientRect().height) return 0;
    if (sizeNow() !== size) {
      cancelAnimationFrame(settleFrame);
      settling = 3;
      settleFrame = requestAnimationFrame(settle);
    }
    // No early return at `scrollTop` 0: a line held before the content fitted whole is still owed its place.
    const edge = readingEdge();
    let applied = 0;
    let used = -1;
    for (const [index, mark] of marks.entries()) {
      const rect = mark.rect();
      if (!rect) continue;
      const delta = (rect.top - edge - mark.offset) / zoomOf(scroller);
      if (delta) {
        const before = scroller.scrollTop;
        scroller.scrollTop = before + delta;
        applied = scroller.scrollTop - before;
      }
      used = index;
      break;
    }
    // A stand-in was used, or nothing was left, or the reader has moved on: pick the line again.
    if (used !== 0 || scrolled) capture();
    else note();
    return applied;
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (sizeNow() !== size) return;
      if (scrolled) capture();
      else if (settling) restore();
      // Unmoved, the held line stays; the comparison is false when it is gone, too.
      else if (!(Math.abs(held() - placed) < 1)) capture();
    });
  };

  const onScroll = () => {
    const now = scroller.scrollTop;
    const delta = now - expected;
    // Our own correction, or nothing.
    if (Math.abs(delta) < 1) return;
    // Less content pulled `scrollTop` back to the end: not the reader.
    const clamped = delta < 0 && now >= scroller.scrollHeight - scroller.clientHeight - 1;
    if (!clamped) {
      scrolled = true;
      // With a resize still to be restored, the offsets move by what the reader scrolled, so it is not undone.
      if (sizeNow() !== size) {
        for (const mark of marks) mark.offset -= delta * zoomOf(scroller);
        expected = now;
      }
    }
    schedule();
  };

  // Resize observer callbacks run after layout and before paint, so the correction is never seen as a jump. The content box
  // is observed, so a change of padding alone is seen as well.
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => void restore());
  resize?.observe(scroller);
  const mutation = typeof MutationObserver === 'undefined' ? null : new MutationObserver(schedule);
  mutation?.observe(scroller, { subtree: true, childList: true, characterData: true, attributes: true });
  scroller.addEventListener('scroll', onScroll, { passive: true });
  scroller.addEventListener('transitionend', schedule);
  capture();

  return {
    capture,
    restore,
    dispose() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(settleFrame);
      frame = 0;
      settling = 0;
      marks = [];
      resize?.disconnect();
      mutation?.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      scroller.removeEventListener('transitionend', schedule);
    },
  };
}
