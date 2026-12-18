import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../_internal/refs';

export type IconButtonVariant = 'ghost' | 'primary' | 'overlay';
export type IconButtonSize = 'xs' | 'sm' | 'md';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'aria-pressed'> {
  /** Accessible name. Required: an icon alone says nothing to a screen reader. */
  label: string;
  /** The icon. Decorative; `label` names the button. */
  children: ReactNode;
  /** `ghost` (default) has no fill at rest; `primary` is the one ink send button of a view; `overlay` is raised with an edge and a shadow, over images and the chat. */
  variant?: IconButtonVariant;
  /** 24 px (`xs`), 28 px (`sm`) or 36 px (`md`, default). */
  size?: IconButtonSize;
  /** Makes the button a toggle and sets `aria-pressed`. Only `ghost` styles it; `primary` and `overlay` keep their look. On is a soft shape behind the icon, never a filled twin of the icon. */
  toggled?: boolean;
}

/** A button that shows only an icon. It needs a `label`, which is its accessible name and its tooltip text. */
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
      className={cx('ds-icon-button', 'ds-pressable', `ds-icon-button--${variant}`, `ds-icon-button--${size}`, className)}
    >
      {children}
    </button>
  );
});
