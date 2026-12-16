import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { cx } from '../_internal/refs';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'working';

export interface StatusMarkProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** What the status means. The mark is an icon or a dot next to the text; the text always says it, colour only supports it. */
  tone: StatusTone;
  /** The status text (for example "Done", "Needs a check", "Failed"). */
  children: ReactNode;
}

const icons: Partial<Record<StatusTone, IconName>> = {
  success: 'check',
  warning: 'alert',
  danger: 'close',
  info: 'info',
};

/** An icon (or a dot) and a short text. `working` is the one teal mark: a live dot and the word. */
export const StatusMark = forwardRef<HTMLSpanElement, StatusMarkProps>(function StatusMark(
  { tone, className, children, ...rest },
  ref,
) {
  const icon = icons[tone];
  return (
    <span {...rest} ref={ref} className={cx('ds-status-mark', `ds-status-mark--${tone}`, className)}>
      <span className="ds-status-mark__mark" aria-hidden="true">
        {icon ? <Icon name={icon} size={12} /> : null}
      </span>
      {children}
    </span>
  );
});
