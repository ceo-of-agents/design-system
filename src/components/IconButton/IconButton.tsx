import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../_internal/refs';

export type IconButtonVariant = 'ghost' | 'quiet';
export type IconButtonSize = 'xs' | 'sm' | 'md';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'aria-pressed'> {
  /** Accessible name. Required: an icon alone says nothing to a screen reader. */
  label: string;
  /** The icon. Decorative; `label` names the button. */
  children: ReactNode;
  /** `ghost` (default) has no fill at rest; `quiet` sits on the soft fill. */
  variant?: IconButtonVariant;
  /** 24 px (`xs`), 28 px (`sm`) or 36 px (`md`, default). */
  size?: IconButtonSize;
  /** Makes the button a toggle and sets `aria-pressed`. On is a soft shape behind the icon, never a filled twin of the icon. */
  toggled?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, variant = 'ghost', size = 'md', toggled, type = 'button', className, ...rest },
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      aria-label={label}
      aria-pressed={toggled}
      className={cx('ds-icon-button', `ds-icon-button--${variant}`, `ds-icon-button--${size}`, className)}
    >
      {children}
    </button>
  );
});
