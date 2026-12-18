import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';

export type BannerTone = 'warning' | 'danger' | 'neutral';

export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
  /**
   * `warning` (default) is a prerequisite or caution. `danger` is a failure (sync failed, process stopped, usage limit).
   * `neutral` is a notice ("3 handoff notes waiting"). Never use a banner for success: that is a toast.
   */
  tone?: BannerTone;
  /** What happened, in one or two sentences. The action is the one fix. */
  children: ReactNode;
  /** A title line above the text. The icon then sits on this first line; without it, on the last line of the text. */
  heading?: ReactNode;
  /** Label of the quiet button: the fix ("Check again", "Ask"). Pair every banner with a fix. */
  actionLabel?: string;
  /** Called when the action is pressed. */
  onAction?: () => void;
  /** Puts the action in its loading state while the fix runs. */
  actionBusy?: boolean;
  /** Label of a second action, drawn after the quiet one as the one primary small button ("Install"). Only when the state has a clear next step. */
  primaryLabel?: string;
  /** Called when the primary action is pressed. */
  onPrimary?: () => void;
  /** Puts the primary action in its loading state while it runs. */
  primaryBusy?: boolean;
  /**
   * `alert` for a banner inserted while the person is in the view; `status` (default) for one present on load.
   * It sets the ARIA role.
   */
  role?: 'alert' | 'status';
}

const iconFor = { warning: 'alert', danger: 'alert', neutral: 'info' } as const;

/** A message in its container, never floating: an icon, the text, a quiet small button and, when the state has a next step, one primary small button after it. Status is never colour alone. */
export const Banner = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  { tone = 'warning', children, heading, actionLabel, onAction, actionBusy = false, primaryLabel, onPrimary, primaryBusy = false, role = 'status', className, ...rest },
  ref,
) {
  return (
    <div {...rest} ref={ref} role={role} className={cx('ds-banner', `ds-banner--${tone}`, heading ? 'ds-banner--titled' : null, className)}>
      <Icon name={iconFor[tone]} size={16} className="ds-banner__icon" />
      <span className="ds-banner__text">
        {heading ? <span className="ds-banner__title">{heading}</span> : null}
        {children}
      </span>
      {actionLabel ? (
        <Button size="sm" variant="quiet" loading={actionBusy} onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
      {primaryLabel ? (
        <Button size="sm" variant="primary" loading={primaryBusy} onClick={onPrimary}>
          {primaryLabel}
        </Button>
      ) : null}
    </div>
  );
});
