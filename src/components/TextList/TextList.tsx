import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface TextListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  /** The texts, one paragraph each, in the given order. */
  items: readonly string[];
}

/** A plain list of short texts, at a reading width. With no items it draws nothing. */
export const TextList = forwardRef<HTMLUListElement, TextListProps>(function TextList(
  { items, className, ...rest },
  ref,
) {
  if (items.length === 0) return null;
  return (
    // The role is explicit because some screen readers drop list semantics when the marker is removed.
    <ul role="list" {...rest} ref={ref} className={cx('ds-text-list', className)}>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
});
