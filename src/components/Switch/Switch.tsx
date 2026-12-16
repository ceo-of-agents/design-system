import { forwardRef, useState } from 'react';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { cx } from '../_internal/refs';

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'aria-checked' | 'onChange' | 'children'> {
  /** Controlled state. */
  checked?: boolean;
  /** Initial state when the switch is not controlled. */
  defaultChecked?: boolean;
  /** Called with the next state when the switch is toggled. */
  onCheckedChange?: (checked: boolean) => void;
  /** Visible label. `children` works too. Without either, pass `aria-label`. */
  label?: ReactNode;
  /** Visible label, as an alternative to `label`. */
  children?: ReactNode;
}

/** A `role="switch"` button. Space and Enter toggle it. On is an ink track, never violet. */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, defaultChecked = false, onCheckedChange, label, children, className, type = 'button', onClick, ...rest },
  ref,
) {
  const [inner, setInner] = useState(defaultChecked);
  const on = checked ?? inner;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    setInner(!on);
    onCheckedChange?.(!on);
  };
  const text = label ?? children;
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      role="switch"
      aria-checked={on}
      onClick={handleClick}
      className={cx('ds-switch', className)}
    >
      <span className="ds-switch__track" aria-hidden="true" />
      {text ? <span className="ds-switch__label">{text}</span> : null}
    </button>
  );
});
