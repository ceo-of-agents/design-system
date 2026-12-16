import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_internal/refs';

export interface ShortcutHintProps extends HTMLAttributes<HTMLSpanElement> {
  /** The shortcut as plain text (for example "Enter to send, Shift+Enter for a new line"). No keycap: it reads as muted text. */
  children: ReactNode;
}

/** A keyboard shortcut written as plain muted text, next to the action it triggers. */
export const ShortcutHint = forwardRef<HTMLSpanElement, ShortcutHintProps>(function ShortcutHint(
  { className, children, ...rest },
  ref,
) {
  return (
    <span {...rest} ref={ref} className={cx('ds-shortcut-hint', className)}>
      {children}
    </span>
  );
});
