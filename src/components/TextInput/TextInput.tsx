import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, InputHTMLAttributes } from 'react';
import { Glyph } from '../_internal/glyphs';
import { cx, mergeRefs } from '../_internal/refs';
import { IconButton } from '../IconButton/IconButton';

export type TextInputSize = 'sm' | 'md';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** `sm` is 28 px high, `md` (default) is 36 px. */
  size?: TextInputSize;
  /** `search` adds a leading search icon, `type="search"` and (with `clearLabel`) a clear button. */
  variant?: 'text' | 'search';
  /** Sets `aria-invalid` and the danger border. The message and icon belong to a form field; link them with `aria-describedby`. */
  invalid?: boolean;
  /** Accessible name of the clear button in the search variant. The button shows only when this is set and the field has text. */
  clearLabel?: string;
  /** Called after the search field was cleared with the clear button. */
  onClear?: () => void;
}

const hasText = (v: unknown): boolean => v !== undefined && v !== null && String(v).length > 0;

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { size = 'md', variant = 'text', invalid, clearLabel, onClear, className, type, onChange, value, defaultValue, ...rest },
  ref,
) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [filled, setFilled] = useState(() => hasText(value ?? defaultValue));
  useEffect(() => {
    if (value !== undefined) setFilled(hasText(value));
  }, [value]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFilled(event.target.value.length > 0);
    onChange?.(event);
  };

  const clear = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    // Use the native setter so a controlled React input sees the change.
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    onClear?.();
    input.focus();
  }, [onClear]);

  const input = (
    <input
      {...rest}
      ref={mergeRefs(ref, inputRef)}
      type={variant === 'search' ? 'search' : (type ?? 'text')}
      value={value}
      defaultValue={defaultValue}
      onChange={handleChange}
      aria-invalid={invalid || undefined}
      className={cx('ds-input', `ds-input--${size}`, variant === 'search' && 'ds-input--search', variant !== 'search' && className)}
    />
  );

  if (variant !== 'search') return input;

  const showClear = Boolean(clearLabel) && filled && !rest.disabled && !rest.readOnly;
  return (
    <span className={cx('ds-search', `ds-search--${size}`, className)}>
      <Glyph name="search" className="ds-search__icon" />
      {input}
      {showClear ? (
        <IconButton label={clearLabel as string} size="xs" className="ds-search__clear" onClick={clear}>
          <Glyph name="close" size={12} />
        </IconButton>
      ) : null}
    </span>
  );
});
