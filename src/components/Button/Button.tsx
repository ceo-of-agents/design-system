import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { SpinnerGlyph } from '../_internal/spinner';
import { cx } from '../_internal/refs';

export type ButtonVariant = 'primary' | 'quiet' | 'ghost' | 'destructive' | 'danger' | 'option';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /**
   * `primary` is the one filled ink button of a view. `quiet` (default) and `ghost` are for every other action.
   * `destructive` is quiet with a danger label. `danger` is a red solid fill: use it only as the primary of a
   * destructive confirm dialog. `option` is a full-width decision row with a letter and a label.
   */
  variant?: ButtonVariant;
  /** `sm` is 28 px high, `md` (default) is 36 px. */
  size?: ButtonSize;
  /** Shows the spinner before the label (in place of the icon), sets `aria-busy` and ignores clicks. */
  loading?: boolean;
  /** Icon before the label. Pass a decorative icon; it is hidden from assistive technology by the icon itself. */
  leadingIcon?: ReactNode;
  /** Option letter (`option` variant only), shown in its own muted column before the label. */
  letter?: string;
  /** Fills the width of its slot. */
  block?: boolean;
  /** The label. Use a verb that says what happens, such as "Save changes". */
  children?: ReactNode;
}

/** A native button for one action. `primary` is the one ink button of a view; every other action is `quiet` or `ghost`. With `aria-disabled` it looks disabled and ignores clicks, but stays focusable. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'quiet',
    size = 'md',
    loading = false,
    leadingIcon,
    letter,
    block = false,
    type = 'button',
    className,
    onClick,
    children,
    ...rest
  },
  ref,
) {
  // `aria-disabled` keeps the button focusable (so its reason can be read) while it looks and acts disabled.
  const inert = rest['aria-disabled'] === true || rest['aria-disabled'] === 'true';
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading || inert) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  // Loading with no leading icon: the label stays in layout (transparent, still its accessible name) and the spinner
  // is laid over it, so the button keeps its width.
  const overlay = loading && !leadingIcon && Boolean(children);

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      aria-busy={loading || undefined}
      onClick={handleClick}
      className={cx(
        'ds-button',
        'ds-pressable',
        `ds-button--${variant}`,
        `ds-button--${size}`,
        Boolean((leadingIcon || loading) && children && !overlay) && 'ds-button--icon-start',
        overlay && 'ds-button--loading-overlay',
        block && 'ds-button--block',
        className,
      )}
    >
      {/* The glyph has no delay: the spinner answers the user's own click, so it shows at once. */}
      {loading ? <SpinnerGlyph /> : leadingIcon}
      {variant === 'option' && letter ? <><span className="ds-button__letter">{letter}</span>{' '}</> : null}
      {overlay ? <span className="ds-button__label">{children}</span> : children}
    </button>
  );
});
