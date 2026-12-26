import { forwardRef, useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, Ref } from 'react';
import { cx, mergeRefs } from '../_internal/refs';
import { markAmounts } from './amounts';

export interface MarkdownBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** Leaves out the body's own first `<h1>`: in the decision record dialog it is the dialog title. */
  hideFirstHeading?: boolean;
  /**
   * Draws a `<span class="ds-markdown ds-markdown--inline">` for short text inside a line (a card title or body, a tab):
   * only inline elements (strong, em, code, a) keep their look, block elements flow inline with no margins, and
   * lists, code blocks, tables, rules and images are left out. Font and colour come from the parent, so a line clamp works.
   */
  inline?: boolean;
  /**
   * A table wider than the column grows, centred, up to its container less `space.40` on each side, and beyond that
   * scrolls inside itself. The container is the nearest ancestor with `container-type: inline-size` (`ResultFullView`
   * has one). Only tables that are direct children grow. Ignored with `inline`.
   */
  wideTables?: boolean;
}

/**
 * The look of rendered Markdown: paragraphs, headings, lists, inline code, code blocks, quotes, tables, rules and
 * links, in `type.body` on the page. It takes already rendered content (elements) as children: the design system has
 * no Markdown parser, so the app renders safely (https links only, no images, raw HTML as text) and passes the result.
 * A table cell that is only an amount ("€ 18,00", "25 %", "12 kg") stays on one line.
 */
export const MarkdownBody = forwardRef<HTMLDivElement, MarkdownBodyProps>(function MarkdownBody({ hideFirstHeading = false, inline = false, wideTables = false, className, ...rest }, ref) {
  const body = useRef<HTMLDivElement>(null);
  // Tables are left out of the inline form, so only the block form looks for amounts.
  useLayoutEffect(() => (body.current && !inline ? markAmounts(body.current) : undefined), [inline]);
  // A table that scrolls must be a Tab stop, also for a focus trap that lists its stops.
  useLayoutEffect(() => {
    const root = body.current;
    if (!root || inline || !wideTables || typeof ResizeObserver === 'undefined') return undefined;
    const tables = () => Array.from(root.querySelectorAll<HTMLTableElement>(':scope > table'));
    const measure = () =>
      tables().forEach((table) => {
        if (table.scrollWidth > table.clientWidth) table.tabIndex = 0;
        else table.removeAttribute('tabindex');
      });
    const sizes = new ResizeObserver(measure);
    const watch = () => {
      sizes.disconnect();
      tables().forEach((table) => sizes.observe(table));
      measure();
    };
    const content = new MutationObserver(watch);
    content.observe(root, { childList: true, subtree: true, characterData: true });
    watch();
    return () => {
      content.disconnect();
      sizes.disconnect();
      tables().forEach((table) => table.removeAttribute('tabindex'));
    };
  }, [inline, wideTables]);
  if (inline) return <span {...rest} ref={ref as unknown as Ref<HTMLSpanElement>} className={cx('ds-markdown', 'ds-markdown--inline', className)} />;
  return <div {...rest} ref={mergeRefs(body, ref)} className={cx('ds-markdown', hideFirstHeading && 'ds-markdown--no-h1', wideTables && 'ds-markdown--wide-tables', className)} />;
});
