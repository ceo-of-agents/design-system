import { useLayoutEffect, useRef } from 'react';

/*
 * A box cut with `text-overflow: ellipsis` keeps the room left after the last whole character that fits, so what follows it
 * stands apart from the ellipsis. CSS cannot shrink a box to its cut text: the width is measured and set here. The text
 * stays whole in the DOM.
 */
function fit(box: HTMLElement) {
  box.style.maxWidth = '';
  const text = box.firstChild;
  if (!(text instanceof Text)) return;
  const range = document.createRange();
  range.selectNodeContents(text);
  // jsdom has no layout, and no measure on a range either.
  if (!range.getBoundingClientRect) return;
  const rect = box.getBoundingClientRect();
  if (range.getBoundingClientRect().width <= rect.width) return;
  const style = getComputedStyle(box);
  // Rectangles follow a transform of an ancestor, widths in CSS do not.
  const scale = parseFloat(style.width) / rect.width || 1;
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen || style.direction === 'rtl') return;
  pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  pen.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
  const ellipsis = pen.measureText('…').width;
  const room = rect.width * scale - ellipsis;
  let kept = 0;
  let at = 0;
  for (const character of text.data) {
    range.setStart(text, at);
    at += character.length;
    range.setEnd(text, at);
    const end = (range.getBoundingClientRect().right - rect.left) * scale;
    if (end > room) break;
    kept = end;
  }
  // Half a pixel more, so that rounding never drops one more character.
  if (kept > 0) box.style.maxWidth = `${Math.min(kept + ellipsis + 0.5, rect.width * scale)}px`;
}

/** For a cut text with something right after it: the box ends at the ellipsis. */
export function useFitCut<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  // After every render: the time beside the box changes the room it has.
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box?.parentElement) return;
    const again = () => fit(box);
    again();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(again);
    observer?.observe(box.parentElement);
    document.fonts?.addEventListener('loadingdone', again);
    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', again);
    };
  });
  return ref;
}
