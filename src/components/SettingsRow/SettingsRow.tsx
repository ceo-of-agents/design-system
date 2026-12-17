import { forwardRef, useId, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Spinner } from '../Spinner/Spinner';
import { cx } from '../_internal/refs';
import { useInert } from '../_internal/inert';

/** What the row hands to its control: the label names it and the note describes it. */
export interface SettingsRowControlProps {
  'aria-labelledby': string;
  'aria-describedby': string | undefined;
}

export interface SettingsRowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The setting as the person thinks of it ("Language", "Show tips in the side panel"). */
  label: ReactNode;
  /** When it takes effect, or why the control is disabled. */
  note?: ReactNode;
  /** `inline` (default) puts the control on the right edge. `stacked` puts a full-width control (a radio group) under the label. */
  layout?: 'inline' | 'stacked';
  /** A read-only value in place of a control (for example the app version). */
  value?: ReactNode;
  /** A save is in flight: a spinner shows beside the control, the control ignores input and the row keeps its height. */
  pending?: boolean;
  /** A polite status announced when it is set (for example "Saved"), only for a change that takes effect later. Not drawn on screen. */
  status?: string;
  /** The control: a Select, Checkbox, Switch, a button group, or a radio group. A function receives the ids that label and describe it. */
  children?: ReactNode | ((control: SettingsRowControlProps) => ReactNode);
}

/**
 * A label and an optional note on the left, one control (or a read-only value) on the right. The row is not interactive and
 * does not change on hover: only the control does. Settings save on change, so the row has no Save button.
 */
export const SettingsRow = forwardRef<HTMLDivElement, SettingsRowProps>(function SettingsRow(
  { label, note, layout = 'inline', value, pending = false, status, className, children, ...rest },
  ref,
) {
  const base = useId();
  const labelId = `${base}-label`;
  const noteId = `${base}-note`;
  const controls = useRef<HTMLDivElement | null>(null);
  useInert(controls, pending);
  const control: SettingsRowControlProps = { 'aria-labelledby': labelId, 'aria-describedby': note ? noteId : undefined };
  return (
    <div {...rest} ref={ref} aria-busy={pending || undefined} className={cx('ds-setting', `ds-setting--${layout}`, pending && 'is-pending', className)}>
      <div className="ds-setting__text">
        <span id={labelId} className="ds-setting__label">
          {label}
        </span>
        {note ? (
          <span id={noteId} className="ds-setting__note">
            {note}
          </span>
        ) : null}
      </div>
      <div ref={controls} className="ds-setting__controls">
        {pending ? <Spinner size={16} delay={0} className="ds-setting__spinner" /> : null}
        {value !== undefined ? <span className="ds-setting__value">{value}</span> : null}
        {typeof children === 'function' ? children(control) : children}
      </div>
      <span role="status" className="ds-visually-hidden">
        {status}
      </span>
    </div>
  );
});

export interface SettingsGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  /** The group title. When present it names the group; without it, name the group with `aria-label`. */
  title?: ReactNode;
  /** The rows. A hairline is drawn between every row; the group is never boxed. */
  children: ReactNode;
}

/** A `role="group"` of rows with one hairline between each row. */
export const SettingsGroup = forwardRef<HTMLDivElement, SettingsGroupProps>(function SettingsGroup(
  { title, className, children, ...rest },
  ref,
) {
  const titleId = useId();
  return (
    <div {...rest} ref={ref} role="group" aria-labelledby={title ? titleId : rest['aria-labelledby']} className={cx('ds-settings-group', className)}>
      {title ? (
        <p id={titleId} className="ds-settings-group__title">
          {title}
        </p>
      ) : null}
      {children}
    </div>
  );
});
