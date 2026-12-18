import { forwardRef, useCallback, useLayoutEffect, useRef } from 'react';
import type { ChangeEvent, TextareaHTMLAttributes } from 'react';
import { cx, mergeRefs } from '../_internal/refs';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Sets `aria-invalid` and the danger border. Link a message with `aria-describedby`. */
  invalid?: boolean;
  /** Grows with its content instead of scrolling. Turns manual resizing off. */
  autosize?: boolean;
  /**
   * `composer` is the borderless, auto-growing field inside a composer shell: body type, grows up to eight lines, then scrolls.
   * It draws no focus ring of its own; the shell shows focus (`:focus-within`).
   */
  variant?: 'default' | 'composer';
}

/** A multi-line field. The `composer` variant sits inside a message box and grows with its text. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid, autosize: autosizeProp, variant = 'default', className, onChange, value, ...rest },
  ref,
) {
  const autosize = autosizeProp ?? variant === 'composer';
  const innerRef = useRef<HTMLTextAreaElement | null>(null);

  const fit = useCallback(() => {
    const el = innerRef.current;
    if (!autosize || !el) return;
    // Measure at `auto`, then put the current height back and set the new one after a reflow, so the CSS transition
    // (fold, move) grows the field from where it is instead of jumping. The first fit has no height to come from.
    const from = el.offsetHeight;
    el.style.height = 'auto';
    const to = el.scrollHeight + (el.offsetHeight - el.clientHeight);
    if (from > 0 && from !== to) {
      el.style.height = `${from}px`;
      void el.offsetHeight;
    }
    el.style.height = `${to}px`;
  }, [autosize]);

  useLayoutEffect(fit, [fit, value]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    fit();
    onChange?.(event);
  };

  return (
    <textarea
      {...rest}
      ref={mergeRefs(ref, innerRef)}
      value={value}
      onChange={handleChange}
      aria-invalid={invalid || undefined}
      className={cx('ds-textarea', autosize && 'ds-textarea--autosize', variant === 'composer' && 'ds-textarea--composer', className)}
    />
  );
});
