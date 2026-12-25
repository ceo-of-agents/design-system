import { forwardRef, useEffect, useId, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, RefObject } from 'react';
import { Button } from '../Button/Button';
import { cx, mergeRefs } from '../_internal/refs';

export interface ConfirmBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | 'aria-labelledby'> {
  /** `alertdialog` for a bar that stops running work ("Stop and replace"); it is named by its text. Default `group`. */
  role?: 'group' | 'alertdialog';
  /** The question. It names the act ("Switch to Auto mode?") and is the group's accessible name. */
  question: string;
  /** The confirm button repeats the act ("Switch to Auto mode"). */
  confirmLabel: string;
  /** The cancel button ("Keep waiting", "Cancel"). */
  cancelLabel: string;
  /** Called on confirm. Focus returns to the control that opened the bar. */
  onConfirm: () => void;
  /** Called on cancel and on Escape. Focus returns to the control that opened the bar. */
  onCancel: () => void;
  /**
   * `primary` only in a view with no other filled button (Settings). `quiet` (default) inside the composer, where
   * Send is already the view's primary.
   */
  confirmVariant?: 'primary' | 'quiet';
  /** Focus goes here when the bar closes if the control that opened it is gone. */
  fallbackFocus?: RefObject<HTMLElement | null>;
  /** Moves focus to Cancel on mount. On by default; turn it off only for documentation grids. */
  autoFocus?: boolean;
}

/**
 * A small reversible act, asked in place. Focus moves to Cancel when it opens; Escape cancels. Use a Dialog for a
 * destructive act.
 */
export const ConfirmBar = forwardRef<HTMLDivElement, ConfirmBarProps>(function ConfirmBar(
  { role = 'group', question, confirmLabel, cancelLabel, onConfirm, onCancel, confirmVariant = 'quiet', fallbackFocus, autoFocus = true, className, onKeyDown, ...rest },
  ref,
) {
  const questionId = useId();
  const root = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!autoFocus) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
  }, [autoFocus]);

  const giveFocusBack = () => {
    const target = opener.current?.isConnected ? opener.current : fallbackFocus?.current;
    // The bar usually unmounts on the callback; the target takes focus after that commit.
    queueMicrotask(() => target?.focus());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    onCancel();
    giveFocusBack();
  };

  return (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      role={role}
      aria-labelledby={questionId}
      className={cx('ds-confirm-bar', className)}
      onKeyDown={handleKeyDown}
    >
      <span id={questionId} className="ds-confirm-bar__text">
        {question}
      </span>
      <div className="ds-confirm-bar__actions">
        <Button
          ref={cancelRef}
          size="sm"
          variant="ghost"
          onClick={() => {
            onCancel();
            giveFocusBack();
          }}
        >
          {cancelLabel}
        </Button>
        <Button
          size="sm"
          variant={confirmVariant}
          onClick={() => {
            onConfirm();
            giveFocusBack();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
});
