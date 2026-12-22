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
}

/**
 * The look of rendered Markdown: paragraphs, headings, lists, inline code, code blocks, quotes, tables, rules and
 * links, in `type.body` on the page. It takes already rendered content (elements) as children: the design system has
 * no Markdown parser, so the app renders safely (https links only, no images, raw HTML as text) and passes the result.
 * A table cell that is only an amount ("€ 18,00", "25 %", "12 kg") stays on one line.
 */
export const MarkdownBody = forwardRef<HTMLDivElement, MarkdownBodyProps>(function MarkdownBody({ hideFirstHeading = false, inline = false, className, ...rest }, ref) {
  const body = useRef<HTMLDivElement>(null);
  // Tables are left out of the inline form, so only the block form looks for amounts.
  useLayoutEffect(() => (body.current && !inline ? markAmounts(body.current) : undefined), [inline]);
  if (inline) return <span {...rest} ref={ref as unknown as Ref<HTMLSpanElement>} className={cx('ds-markdown', 'ds-markdown--inline', className)} />;
  return <div {...rest} ref={mergeRefs(body, ref)} className={cx('ds-markdown', hideFirstHeading && 'ds-markdown--no-h1', className)} />;
});
