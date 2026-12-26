import { forwardRef, useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';

export type FormFieldVariant = 'stacked' | 'inline' | 'readonly';

/** What the field hands to its control so label, hint and error are wired. Spread what the control accepts. */
export interface FormFieldControlProps {
  /** The control's `id`, which the label's `for` points at. */
  id: string;
  /** Links the hint and, when there is one, the error. */
  'aria-describedby': string | undefined;
  /** `true` while there is an error. */
  'aria-invalid': true | undefined;
  /** For the atoms that draw the invalid border themselves (`TextInput`, `Textarea`, `Select`). */
  invalid: boolean;
  /** Set when `group` is on: the label's id, to name a group of checkboxes or radios. */
  'aria-labelledby': string | undefined;
  /** Set for the `inline` variant: the control's own visible text, to pass as its `label`. */
  label: ReactNode | undefined;
}

export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** `stacked` is the default, label above the control. `inline` is a checkbox or radio whose label is its own text. `readonly` shows a value and no control. */
  variant?: FormFieldVariant;
  /** A noun phrase in sentence case, no colon. An optional field says "(optional)" in its label. */
  label: ReactNode;
  /** The format, never a repeat of the label. Shown under the control. */
  hint?: ReactNode;
  /** What happened and what to do. Shown with the alert icon under the control; the control turns invalid. */
  error?: ReactNode;
  /** `false` when the caller announces the error itself: the error region is then not live. Default true. */
  announceError?: boolean;
  /** The control is a group of checkboxes or radios: the label names the group (`aria-labelledby`) instead of pointing at one control. */
  group?: boolean;
  /** A control, or a function that receives the wiring props. For `readonly`, the value. */
  children: ReactNode | ((control: FormFieldControlProps) => ReactNode);
}

/**
 * A label, one control, an optional hint and an optional error. The label is always a real `<label for>` (or names the
 * group), the hint and error ids are in `aria-describedby`, and the error sits in a polite live region so it is read when it appears.
 */
export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(function FormField(
  { variant = 'stacked', label, hint, error, group = false, announceError = true, className, children, ...rest },
  ref,
) {
  const base = useId();
  const controlId = `${base}-control`;
  const labelId = `${base}-label`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const hasError = error !== undefined && error !== null && error !== false && error !== '';
  const describedBy = [hint ? hintId : undefined, hasError ? errorId : undefined].filter(Boolean).join(' ') || undefined;
  const control: FormFieldControlProps = {
    id: controlId,
    'aria-describedby': describedBy,
    'aria-invalid': hasError ? true : undefined,
    invalid: hasError,
    'aria-labelledby': group ? labelId : undefined,
    label: variant === 'inline' ? label : undefined,
  };
  const classes = cx('ds-field', `ds-field--${variant}`, hasError && 'is-invalid', className);

  if (variant === 'readonly') {
    return (
      <div {...rest} ref={ref} className={classes}>
        <dl className="ds-field__pair">
          <dt className="ds-field__label">{label}</dt>
          <dd className="ds-field__value" aria-describedby={describedBy}>{children as ReactNode}</dd>
        </dl>
        {hint ? (
          <p id={hintId} className="ds-field__hint">
            {hint}
          </p>
        ) : null}
        {hasError ? (
          <div aria-live={announceError ? 'polite' : undefined} className="ds-field__feedback">
            <p id={errorId} className="ds-field__error">
              <Icon name="alert" size={16} className="ds-field__error-icon" />
              <span>{error}</span>
            </p>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div {...rest} ref={ref} className={classes}>
      {variant === 'stacked' ? (
        group ? (
          <span id={labelId} className="ds-field__label">
            {label}
          </span>
        ) : (
          <label htmlFor={controlId} className="ds-field__label">
            {label}
          </label>
        )
      ) : null}
      {typeof children === 'function' ? children(control) : children}
      {hint ? (
        <p id={hintId} className="ds-field__hint">
          {hint}
        </p>
      ) : null}
      <div aria-live={announceError ? 'polite' : undefined} className="ds-field__feedback">
        {hasError ? (
          <p id={errorId} className="ds-field__error">
            <Icon name="alert" size={16} className="ds-field__error-icon" />
            <span>{error}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
});
