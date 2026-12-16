import { createContext, forwardRef, useCallback, useContext, useState } from 'react';
import type { ChangeEvent, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { cx } from '../_internal/refs';

interface GroupContext {
  name: string;
  value: string | undefined;
  disabled: boolean;
  onSelect: (value: string) => void;
}
const RadioGroupContext = createContext<GroupContext | null>(null);

export interface RadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'role'> {
  /** Shared `name` of the native radios. Arrow keys move between them and select. */
  name: string;
  /** Controlled value. */
  value?: string;
  /** Initial value when the group is not controlled. */
  defaultValue?: string;
  /** Called with the value of the radio that was selected. */
  onValueChange?: (value: string) => void;
  /** Disables every radio in the group. */
  disabled?: boolean;
  /** Direction of the radios and of the arrow keys. Default `vertical`. */
  orientation?: 'vertical' | 'horizontal';
  /** Name the group with `aria-label` or `aria-labelledby`. */
  children: ReactNode;
}

/** A group of radios that share one `name`. Arrow keys move and select; Tab enters and leaves the group once. */
export function RadioGroup({
  name,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  orientation = 'vertical',
  className,
  children,
  ...rest
}: RadioGroupProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const onSelect = useCallback(
    (next: string) => {
      setInner(next);
      onValueChange?.(next);
    },
    [onValueChange],
  );
  return (
    <RadioGroupContext.Provider value={{ name, value: current, disabled, onSelect }}>
      <div
        {...rest}
        role="radiogroup"
        aria-orientation={orientation}
        className={cx('ds-radio-group', `ds-radio-group--${orientation}`, className)}
      >
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'value'> {
  /** Required inside a group and also used when the radio stands alone. */
  value: string;
  /** Visible label. Without one, pass `aria-label`. */
  label?: ReactNode;
  /** Helper text under the label, linked with `aria-describedby`. */
  hint?: ReactNode;
}

/** Native radio, drawn as an ink dot. Use inside a `RadioGroup`, or give a shared `name`. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { value, label, hint, className, children, disabled, onChange, checked, ...rest },
  ref,
) {
  const group = useContext(RadioGroupContext);
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    group?.onSelect(value);
    onChange?.(event);
  };
  const text = label ?? children;
  return (
    <label className={cx('ds-radio', className)}>
      <input
        {...rest}
        ref={ref}
        type="radio"
        value={value}
        name={group?.name ?? rest.name}
        checked={group ? group.value === value : checked}
        disabled={disabled ?? group?.disabled}
        onChange={handleChange}
        className="ds-radio__input"
      />
      <span className="ds-radio__dot" aria-hidden="true" />
      {text || hint ? (
        <span className="ds-radio__text">
          {text ? <span className="ds-radio__label">{text}</span> : null}
          {hint ? <span className="ds-radio__hint">{hint}</span> : null}
        </span>
      ) : null}
    </label>
  );
});
