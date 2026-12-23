import { forwardRef, useId, useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { useListMotion } from '../DepartmentRow/useListMotion';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { getFocusable } from '../_internal/focus-trap';
import { cx } from '../_internal/refs';

export interface ScheduledGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onToggle'> {
  /** The heading ("On", "Paused"). It also names the list. */
  label: string;
  /** A count beside the heading. */
  count?: number;
  /** Whether the rows show. Default true. */
  open?: boolean;
  /** With it the heading holds a button with `aria-expanded`. */
  onToggle?: () => void;
  /** A button after the rows ("Show all"). Remove it once all rows show: focus moves to the first new row. */
  showAll?: { label: string; onClick: () => void };
  /** `ScheduledRow`s, with stable keys. */
  children?: ReactNode;
}

/** A heading over a list of scheduled tasks. Rows that come and go move as every list of the system does. */
export const ScheduledGroup = forwardRef<HTMLDivElement, ScheduledGroupProps>(function ScheduledGroup(
  { label, count, open = true, onToggle, showAll, children, className, ...rest },
  ref,
) {
  const base = useId();
  const headingId = `${base}-heading`;
  const listId = `${base}-list`;
  const motion = useListMotion<HTMLUListElement>(children);
  /** How many rows there were when "Show all" was pressed. */
  const pressedAt = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (pressedAt.current === null || showAll) return;
    const row = motion.ref.current?.children[pressedAt.current];
    pressedAt.current = null;
    if (row instanceof HTMLElement && (!document.activeElement || document.activeElement === document.body)) getFocusable(row)[0]?.focus();
  });

  const heading = (
    <>
      <span>{label}</span>
      {count !== undefined ? <span className="ds-scheduled-group__count">{count}</span> : null}
    </>
  );

  return (
    <div {...rest} ref={ref} className={cx('ds-scheduled-group', className)}>
      <h3 id={headingId} className="ds-scheduled-group__heading">
        {onToggle ? (
          <button type="button" className="ds-scheduled-group__toggle" aria-expanded={open} aria-controls={listId} onClick={onToggle}>
            {heading}
            <Icon name={open ? 'chevron-down' : 'chevron-right'} size={12} />
          </button>
        ) : (
          heading
        )}
      </h3>
      <ul id={listId} ref={motion.ref} aria-labelledby={headingId} hidden={!open} className="ds-scheduled-list">
        {motion.children}
      </ul>
      {open && showAll ? (
        <Button
          variant="ghost"
          size="sm"
          className="ds-scheduled-group__all"
          onClick={() => {
            pressedAt.current = motion.ref.current?.children.length ?? 0;
            showAll.onClick();
          }}
        >
          {showAll.label}
        </Button>
      ) : null}
    </div>
  );
});
