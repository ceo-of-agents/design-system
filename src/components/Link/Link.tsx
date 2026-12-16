import { forwardRef } from 'react';
import type { AnchorHTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Opens in a new tab with `rel="noopener noreferrer"`. */
  external?: boolean;
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { external = false, className, rel, target, ...rest },
  ref,
) {
  const externalProps = external
    ? { target: target ?? '_blank', rel: [...new Set(['noopener', 'noreferrer', ...(rel ? rel.split(/\s+/) : [])])].join(' ') }
    : { target, rel };
  return <a {...rest} {...externalProps} ref={ref} className={cx('ds-link', className)} />;
});
