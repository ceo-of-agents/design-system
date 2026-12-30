import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { LinkButton } from '../Link/Link';
import { cx } from '../_internal/refs';

export interface FilterStatusProps extends Omit<HTMLAttributes<HTMLParagraphElement>, 'children'> {
  /** What the filter leaves out ("6 hidden, 1 urgent."). Empty when it leaves out nothing. */
  text: string;
  /** "Show all". */
  actionLabel: string;
  onAction: () => void;
}

/**
 * The line under a filter: what is hidden, then the link that clears it. The text is a polite live region, and a screen
 * reader only announces changes of a region that is already there: keep it mounted and pass an empty `text` while
 * nothing is hidden (it then takes no room). The link goes away with the text, so `onAction` should move focus, for
 * example to the "All" chip.
 */
export const FilterStatus = forwardRef<HTMLParagraphElement, FilterStatusProps>(function FilterStatus(
  { text, actionLabel, onAction, className, ...rest },
  ref,
) {
  return (
    <p {...rest} ref={ref} className={cx('ds-filter-status', !text && 'is-empty', className)}>
      <span role="status">{text}</span>
      {text ? (
        <>
          {' '}
          <LinkButton className="ds-filter-status__action" onClick={onAction}>
            {actionLabel}
          </LinkButton>
        </>
      ) : null}
    </p>
  );
});
