import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import type { DetailsHTMLAttributes, MouseEvent, ReactNode, SyntheticEvent } from 'react';
import { Icon } from '../Icon/Icon';
import { cx, mergeRefs } from '../_internal/refs';

export interface DisclosureProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'children'> {
  /** The summary text ("Show details"). It is the control, so write what opens. */
  label: ReactNode;
  /**
   * A second, muted line under the label, part of the summary. With it the summary takes the full width, the label may
   * wrap and the chevron sits on its first line.
   */
  description?: ReactNode;
  /**
   * The person cannot open it. While closed, the chevron is not drawn (its space stays) and the summary is
   * `aria-disabled`, still focusable. If it is open when locked, it stays open until the person closes it.
   */
  locked?: boolean;
  /** The content that is shown when open. */
  children: ReactNode;
}

/**
 * A quiet disclosure on the native `details` and `summary`: a 16 px chevron that turns when open, then the content.
 * The browser handles the keyboard (Enter and Space on the summary) and the open state; pass `open` and `onToggle` to
 * control it. The chevron turns over the `fold` duration, and over one frame with reduced motion.
 */
export const Disclosure = forwardRef<HTMLDetailsElement, DisclosureProps>(function Disclosure(
  { label, description, locked = false, children, className, onToggle, ...rest },
  ref,
) {
  const details = useRef<HTMLDetailsElement>(null);
  // Only a locked disclosure needs to know whether it is open: closed, it is announced as unavailable.
  const [isOpen, setIsOpen] = useState(Boolean(rest.open));
  useLayoutEffect(() => {
    if (details.current) setIsOpen(details.current.open);
  }, [rest.open, locked]);
  const handleToggle = (event: SyntheticEvent<HTMLDetailsElement>) => {
    if (event.target === event.currentTarget) setIsOpen(event.currentTarget.open);
    onToggle?.(event);
  };
  // Enter and Space on a summary arrive as a click, so this covers the keyboard too.
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (locked && !details.current?.open) event.preventDefault();
  };
  const described = description !== undefined && description !== null && description !== false;

  return (
    <details
      {...rest}
      ref={mergeRefs(ref, details)}
      className={cx('ds-disclosure', described && 'ds-disclosure--described', locked && 'ds-disclosure--locked', className)}
      onToggle={handleToggle}
    >
      <summary className="ds-disclosure__summary" aria-disabled={locked && !isOpen ? true : undefined} onClick={handleClick}>
        <Icon name="chevron-down" size={16} className="ds-disclosure__chevron" />
        {described ? (
          <span className="ds-disclosure__text">
            <span>{label}</span>
            <span className="ds-disclosure__description">{description}</span>
          </span>
        ) : (
          <span>{label}</span>
        )}
      </summary>
      <div className="ds-disclosure__body">{children}</div>
    </details>
  );
});
