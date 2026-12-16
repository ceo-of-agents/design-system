import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Glyph } from '../_internal/glyphs';
import { cx } from '../_internal/refs';

export type TextInputSize = 'sm' | 'md';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** `sm` is 28 px high, `md` (default) is 36 px. */
  size?: TextInputSize;
  /**
   * `text` is the default field. `code` is mono, for commands and permission rules.
   * `search` adds a leading search icon and `type="search"`; it has no clear button. Give it an `aria-label` equal to its placeholder.
   */
  variant?: 'text' | 'code' | 'search';
  /** Sets `aria-invalid` and the danger border. The message and icon belong to a form field; link them with `aria-describedby`. */
  invalid?: boolean;
}

/** A single-line field: plain text, code in the mono face, or search. */
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { size = 'md', variant = 'text', invalid, className, type, ...rest },
  ref,
) {
  const input = (
    <input
      {...rest}
      ref={ref}
      type={variant === 'search' ? 'search' : (type ?? 'text')}
      aria-invalid={invalid || undefined}
      className={cx(
        'ds-input',
        `ds-input--${size}`,
        variant === 'search' && 'ds-input--search',
        variant === 'code' && 'ds-input--code',
        variant !== 'search' && className,
      )}
    />
  );

  if (variant !== 'search') return input;

  return (
    <span className={cx('ds-search', `ds-search--${size}`, className)}>
      <Glyph name="search" className="ds-search__icon" />
      {input}
    </span>
  );
});
