import { forwardRef } from 'react';
import type { DetailsHTMLAttributes, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';

export interface DisclosureProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'children'> {
  /** The summary text ("Show details"). It is the control, so write what opens. */
  label: ReactNode;
  /** The content that is shown when open. */
  children: ReactNode;
}

/**
 * A quiet disclosure on the native `details` and `summary`: a 16 px chevron that turns when open, then the content.
 * The browser handles the keyboard (Enter and Space on the summary) and the open state; pass `open` and `onToggle` to
 * control it. The chevron turns over the `fold` duration, and over one frame with reduced motion.
 */
export const Disclosure = forwardRef<HTMLDetailsElement, DisclosureProps>(function Disclosure(
  { label, children, className, ...rest },
  ref,
) {
  return (
    <details {...rest} ref={ref} className={cx('ds-disclosure', className)}>
      <summary className="ds-disclosure__summary">
        <Icon name="chevron-down" size={16} className="ds-disclosure__chevron" />
        <span>{label}</span>
      </summary>
      <div className="ds-disclosure__body">{children}</div>
    </details>
  );
});
