import { forwardRef, useEffect, useRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cx, mergeRefs } from '../_internal/refs';

/**
 * The check mark of a checkbox box. Its path has `pathLength="1"`, so CSS can draw it on (`ds-draw`, base.css) when the
 * box turns on. The same path as the `check` glyph (20 grid, open line, round caps).
 */
export function CheckMark() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="ds-glyph ds-glyph--12 ds-checkbox__check">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" pathLength="1" />
    </svg>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible label. `children` works too. Without either, pass `aria-label`. */
  label?: ReactNode;
  /** Secondary line under the label. */
  hint?: ReactNode;
  /** The mixed state: some but not all of a group is on. Sets the native `indeterminate` property (not `aria-checked`). */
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
        className="ds-checkbox__input"
      />
      <span className="ds-checkbox__box" aria-hidden="true">
        <CheckMark />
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
