import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface MarkdownBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** Leaves out the body's own first `<h1>`: in the decision record dialog it is the dialog title. */
  hideFirstHeading?: boolean;
}

/**
 * The look of rendered Markdown: paragraphs, headings, lists, inline code, code blocks, quotes, tables, rules and
 * links, in `type.body` on the page. It takes already rendered content (elements) as children: the design system has
 * no Markdown parser, so the app renders safely (https links only, no images, raw HTML as text) and passes the result.
 */
export const MarkdownBody = forwardRef<HTMLDivElement, MarkdownBodyProps>(function MarkdownBody({ hideFirstHeading = false, className, ...rest }, ref) {
  return <div {...rest} ref={ref} className={cx('ds-markdown', hideFirstHeading && 'ds-markdown--no-h1', className)} />;
});
