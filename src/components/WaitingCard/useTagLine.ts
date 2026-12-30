import { useLayoutEffect, useState } from 'react';

/**
 * Where a tag button goes in the head of a card: on the first line when its whole name fits there with everything else,
 * else alone on a second line (also before measuring). `cut`: the name is longer than that line. Only natural widths and
 * the head's width decide, never where the tag is now, so the answer cannot flip back and forth.
 */
export function useTagLine(head: HTMLElement | null, watch: readonly unknown[]): { inline: boolean; cut: boolean } {
  const [state, setState] = useState({ inline: false, cut: false });

  useLayoutEffect(() => {
    const tag = head?.querySelector<HTMLElement>(':scope > .ds-waiting-card__tag');
    const chip = tag?.querySelector<HTMLElement>('.ds-chip');
    const text = chip?.querySelector<HTMLElement>('.ds-chip__label');
    if (!head || !tag || !chip || !text) return undefined;
    const measure = () => {
      const width = (el: Element) => el.getBoundingClientRect().width;
      const hidden = Math.max(0, text.scrollWidth - text.clientWidth);
      const others = [...head.children].filter((el) => el !== tag);
      const gap = parseFloat(getComputedStyle(head).columnGap) || 0;
      const line = others.reduce((sum, el) => sum + width(el) + gap, width(chip) + hidden);
      const next = { inline: width(head) > 0 && line <= width(head), cut: hidden > 0 };
      setState((now) => (now.inline === next.inline && now.cut === next.cut ? now : next));
    };
    measure();
    let live = true;
    const later = () => {
      if (live) measure();
    };
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    void fonts?.ready.then(later);
    fonts?.addEventListener?.('loadingdone', later);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(head);
    // The label's own box changes when the tag changes line: the cut is read again after it.
    observer?.observe(text);
    return () => {
      live = false;
      fonts?.removeEventListener?.('loadingdone', later);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head, state.inline, ...watch]);

  return state;
}
