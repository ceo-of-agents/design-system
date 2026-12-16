import { forwardRef } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { Glyph } from '../_internal/glyphs';
import { cx } from '../_internal/refs';

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  /** `default` is a bordered field; `quiet` has no border and sits inline in a row or composer. */
  variant?: 'default' | 'quiet';
  /** `sm` is 28 px high, `md` (default) is 36 px. The quiet variant is always 28 px. */
  size?: 'sm' | 'md';
  /** Sets `aria-invalid` and the danger border. Link a message with `aria-describedby`. */
  invalid?: boolean;
  /** `fill` (default) takes the width of its slot; `setting` is the fixed width of a select in a settings row. */
  width?: 'fill' | 'setting';
  /** `className` goes on the wrapper; every other prop goes on the native `<select>`. */
  className?: string;
}

/** A native `<select>`, styled. Options come in as `<option>` children. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { variant = 'default', size = 'md', width = 'fill', invalid, className, children, ...rest },
  ref,
) {
  return (
    <span className={cx('ds-select', `ds-select--${variant}`, `ds-select--${size}`, width === 'setting' && 'ds-select--setting', className)}>
      <select {...rest} ref={ref} aria-invalid={invalid || undefined} className="ds-select__control">
        {children}
      </select>
      <Glyph name="chevron-down" size={variant === 'quiet' ? 12 : 16} className="ds-select__chevron" />
    </span>
  );
});
