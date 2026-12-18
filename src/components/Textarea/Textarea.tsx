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
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`;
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
