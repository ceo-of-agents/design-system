import { forwardRef, useEffect, useId } from 'react';
import type { HTMLAttributes } from 'react';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import type { WaitingCardProps } from '../WaitingCard/WaitingCard';
import { durationMs, usePrefersReducedMotion } from '../_internal/motion';
import { cx } from '../_internal/refs';

export interface WaitingProblemAction {
  id: string;
  /** A verb that says what happens ("Run again"). */
  label: string;
  onClick?: () => void;
  /** Shows the spinner and ignores presses. */
  busy?: boolean;
  /** The label while busy ("Pausing"). */
  busyLabel?: string;
  /** The action leaves the app ("opens in the browser"): an external mark, and the hint in the accessible name. */
  externalHint?: string;
}

export interface WaitingProblemCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** "{task}: {what happened}". Always shown in full: what happened comes last. */
  title: string;
  /** One more sentence, shown in full. */
  body?: string;
  /** Plain avatar, 20, decorative. Not set: no avatar. */
  avatar?: WaitingCardProps['avatar'];
  /** A neutral chip ("Scheduled"). */
  chipLabel?: string;
  /** One or two actions, in order. None is ever filled. */
  actions: WaitingProblemAction[];
  /** The last button. */
  dismiss?: { label: string; onClick?: () => void };
  /** Side panel size: `type.ui-strong` title, tighter padding. */
  compact?: boolean;
  /** The item left the list: the content fades out, then the slot closes. Presses do nothing meanwhile. */
  leaving?: boolean;
  /** Called after the slot has closed. */
  onLeft?: () => void;
}

/** The label of an action that leaves the app: the mark stays on the line of the last word (of its last letters, when that word is long). */
function ExternalLabel({ label, hint }: { label: string; hint: string }) {
  const word = label.length - label.lastIndexOf(' ') - 1;
  const cut = label.length - (word > 12 ? 2 : word);
  return (
    <span>
      {label.slice(0, cut)}
      <span className="ds-waiting-problem__tail">
        {label.slice(cut)}
        <Icon name="external-link" size={12} />
      </span>{' '}
      <span className="ds-visually-hidden">({hint})</span>
    </span>
  );
}

/** A problem with something that runs by itself, waiting on you until it is handled. It has no kind, undo window or reply. The app can pass `tabIndex={-1}` and a ref to focus the card. */
export const WaitingProblemCard = forwardRef<HTMLElement, WaitingProblemCardProps>(function WaitingProblemCard(
  { title, body, avatar, chipLabel, actions, dismiss, compact = false, leaving = false, onLeft, className, ...rest },
  ref,
) {
  const reduced = usePrefersReducedMotion();
  const titleId = useId();

  // The same timing as WaitingCard: the content fades out (fast), then the slot closes (fold).
  useEffect(() => {
    if (!leaving || !onLeft) return undefined;
    const timer = setTimeout(onLeft, reduced ? durationMs('frame') : durationMs('fast') + durationMs('fold'));
    return () => clearTimeout(timer);
  }, [leaving, onLeft, reduced]);

  return (
    <article
      {...rest}
      ref={ref}
      aria-labelledby={titleId}
      className={cx('ds-waiting-card', 'ds-waiting-problem', compact && 'ds-waiting-card--compact', leaving && 'is-leaving', className)}
    >
      <div className="ds-waiting-card__inner">
        {avatar || chipLabel ? (
          <div className="ds-waiting-card__head">
            {avatar ? <Avatar {...avatar} size={20} kind={avatar.kind ?? 'cos'} name={avatar.name} decorative /> : null}
            {chipLabel ? <Chip>{chipLabel}</Chip> : null}
          </div>
        ) : null}
        <h3 id={titleId} className="ds-waiting-card__title">
          <span className="ds-waiting-card__title-text">{title}</span>
        </h3>
        {body ? <p className="ds-waiting-card__body">{body}</p> : null}
        <div className="ds-waiting-card__foot">
          <div className="ds-waiting-card__actions">
            {actions.map((action) => (
              <Button
                key={action.id}
                size="sm"
                variant="quiet"
                loading={action.busy}
                leadingIcon={action.busy && action.busyLabel ? <></> : undefined}
                aria-describedby={titleId}
                onClick={leaving ? undefined : action.onClick}
              >
                {action.externalHint ? (
                  <ExternalLabel label={action.busy && action.busyLabel ? action.busyLabel : action.label} hint={action.externalHint} />
                ) : action.busy && action.busyLabel ? (
                  action.busyLabel
                ) : (
                  action.label
                )}
              </Button>
            ))}
            {dismiss ? (
              <Button size="sm" variant="ghost" aria-describedby={titleId} onClick={leaving ? undefined : dismiss.onClick}>
                {dismiss.label}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
});
