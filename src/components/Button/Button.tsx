import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { ButtonSpinner } from '../_internal/glyphs';
import { cx } from '../_internal/refs';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /**
   * `primary` is the one filled ink button of a view. `secondary` (quiet) and `ghost` are for every other action.
   * `danger` is a red solid fill: use it only as the primary of a destructive confirm dialog.
   */
  variant?: ButtonVariant;
  /** `sm` is 28 px high, `md` (default) is 36 px. */
  size?: ButtonSize;
  /** Shows a spinner, keeps the width, sets `aria-busy` and ignores clicks. */
  loading?: boolean;
  /** Icon before the label. Pass a decorative icon; it is hidden from assistive technology by the icon itself. */
  leadingIcon?: ReactNode;
  /** Icon after the label. */
  trailingIcon?: ReactNode;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    loading = false,
    leadingIcon,
    trailingIcon,
    type = 'button',
    className,
    onClick,
    children,
    ...rest
  },
  ref,
) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      aria-busy={loading || undefined}
      onClick={handleClick}
      className={cx(
        'ds-button',
        `ds-button--${variant}`,
        `ds-button--${size}`,
        Boolean(leadingIcon && children) && 'ds-button--icon-start',
        Boolean(trailingIcon && children) && 'ds-button--icon-end',
        className,
      )}
    >
      <span className="ds-button__content">
        {leadingIcon}
        {children}
        {trailingIcon}
      </span>
      {loading ? <ButtonSpinner className="ds-button__spinner" /> : null}
    </button>
  );
});
