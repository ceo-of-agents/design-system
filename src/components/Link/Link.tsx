import { forwardRef } from 'react';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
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

export type LinkButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

/** A button that looks like a link, for in-app text actions such as "Show more". Navigation uses `Link`. */
export const LinkButton = forwardRef<HTMLButtonElement, LinkButtonProps>(function LinkButton(
  { className, type = 'button', ...rest },
  ref,
) {
  return <button {...rest} ref={ref} type={type} className={cx('ds-link', 'ds-link--button', className)} />;
});
