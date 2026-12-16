import { forwardRef, useEffect, useRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { Glyph } from '../_internal/glyphs';
import { cx, mergeRefs } from '../_internal/refs';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible label. `children` works too. Without either, pass `aria-label`. */
  label?: ReactNode;
  /** Secondary line under the label. */
  hint?: ReactNode;
  /** The mixed state: some but not all of a group is on. Sets `aria-checked="mixed"`. */
  indeterminate?: boolean;
}

/** Native checkbox, drawn as an ink box. Checked and mixed are ink, never violet. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, indeterminate = false, className, children, ...rest },
  ref,
) {
  const inner = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (inner.current) inner.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const text = label ?? children;
  return (
    <label className={cx('ds-checkbox', className)}>
      <input
        {...rest}
        ref={mergeRefs(ref, inner)}
        type="checkbox"
        aria-checked={indeterminate ? 'mixed' : undefined}
        className="ds-checkbox__input"
      />
      <span className="ds-checkbox__box" aria-hidden="true">
        <Glyph name="check" size={12} className="ds-checkbox__check" />
        <span className="ds-checkbox__dash" />
      </span>
      {text || hint ? (
        <span className="ds-checkbox__text">
          {text ? <span className="ds-checkbox__label">{text}</span> : null}
          {hint ? <span className="ds-checkbox__hint">{hint}</span> : null}
        </span>
      ) : null}
    </label>
  );
});
