import { forwardRef } from 'react';
import type { HTMLAttributes, Ref } from 'react';
import { cx } from '../_internal/refs';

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
 */
export const MarkdownBody = forwardRef<HTMLDivElement, MarkdownBodyProps>(function MarkdownBody({ hideFirstHeading = false, inline = false, className, ...rest }, ref) {
  if (inline) return <span {...rest} ref={ref as unknown as Ref<HTMLSpanElement>} className={cx('ds-markdown', 'ds-markdown--inline', className)} />;
  return <div {...rest} ref={ref} className={cx('ds-markdown', hideFirstHeading && 'ds-markdown--no-h1', className)} />;
});
