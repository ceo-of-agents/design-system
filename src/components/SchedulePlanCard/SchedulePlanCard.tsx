import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import type { ButtonVariant } from '../Button/Button';
import { Card } from '../Card/Card';
import { Disclosure } from '../Disclosure/Disclosure';
import { FactList } from '../FactList/FactList';
import type { FactListProps } from '../FactList/FactList';
import { LinkButton } from '../Link/Link';
import { Select } from '../Select/Select';
import { PlainText } from '../_internal/plain-text';
import { useReasonAnnouncer } from '../_internal/reason';
import { cx, mergeRefs } from '../_internal/refs';

export interface PlanLink {
  label: string;
  onClick?: () => void;
  accessibleName?: string;
}

export interface PlanAction {
  label: string;
  onClick?: () => void;
  /** The action is running: a spinner, `aria-busy`, and no button of the card fires. */
  busy?: boolean;
  /** The label while busy ("Creating"). */
  busyLabel?: string;
  /** Why it cannot act. The button stays focusable with `aria-disabled` and the reason is written beside it. */
  blockedReason?: string;
  /** The way out, beside the reason ("Choose"). */
  reasonAction?: PlanLink;
}

export interface PlanGroup extends Pick<FactListProps, 'title' | 'items' | 'notes'> {
  id: string;
}

export interface PlanOwner {
  /** "In charge". */
  label: string;
  name: string;
  avatar?: AvatarFaceProps;
  /** A muted line under the name. */
  note?: ReactNode;
  /** The added form: the owner is chosen in a Select named by `label`. */
  select?: { value: string; options: { value: string; label: string }[]; onChange?: (value: string) => void };
}

export interface SchedulePlanCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children' | 'autoFocus'> {
  /** The task's name. It also names the group. */
  title: string;
  /** Heading level of the title. The group headings are one level lower. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5;
  owner: PlanOwner;
  groups?: PlanGroup[];
  /** "Read the full instructions" and the text, shown exactly as written. */
  instructions?: { label: string; text: string };
  /** A `Banner` above the buttons (created but unchecked, not created). */
  banner?: ReactNode;
  /**
   * The main action. Leave it out once the task may already exist, since a second press would create a duplicate; the
   * `banner` then carries the one action. With no action at all the buttons row is not drawn.
   */
  primary?: PlanAction;
  /** A quiet second action ("Try it first"). */
  secondary?: PlanAction;
  /**
   * An action that is not available yet (a trial has to come first): quiet, `aria-disabled`, on its own line under the
   * others with the reason beside it. It has no handler.
   */
  blocked?: { label: string; reason: string; reasonAction?: PlanLink };
  /** A quiet "Change something". */
  change?: PlanLink;
  /** A ghost "Not now". */
  dismiss?: PlanLink;
  /** The primary is filled only while the card is the last item in the thread. Default true. */
  last?: boolean;
  /** Focus goes to the card, never to a button, so it is read before it is approved. */
  autoFocus?: boolean;
  /** Without `autoFocus`: said once, politely, when the card arrives ("Summary ready: ..."). */
  announcement?: string;
}

function ActionButton({ action, variant, held }: { action: PlanAction; variant: ButtonVariant; held: boolean }) {
  const reasonId = useId();
  const reason = action.blockedReason;
  const { announce, region } = useReasonAnnouncer(reason);
  const inert = Boolean(reason) || held;
  const button = (
    <Button
      size="sm"
      variant={variant}
      loading={action.busy}
      // An empty icon slot keeps the busy label visible beside the spinner.
      leadingIcon={action.busy && action.busyLabel ? <></> : undefined}
      aria-disabled={inert || undefined}
      aria-describedby={reason ? reasonId : undefined}
      // In the capture phase, because a Button may swallow `onClick` while `aria-disabled` and the reason must still be said.
      onClickCapture={reason ? () => announce() : undefined}
      onClick={() => {
        if (!inert && !action.busy) action.onClick?.();
      }}
    >
      {action.busy && action.busyLabel ? action.busyLabel : action.label}
    </Button>
  );
  // The wrapper is always there, so the button keeps its node (and focus) when a reason comes or goes.
  return (
    <span className={cx('ds-schedule-plan__action', reason && 'is-blocked')}>
      {button}
      {reason ? (
        <span className="ds-schedule-plan__reason">
          <span id={reasonId}>{reason}</span>
          {action.reasonAction ? (
            <>
              {' '}
              <LinkButton
                aria-label={action.reasonAction.accessibleName}
                onClick={() => {
                  if (!held) action.reasonAction?.onClick?.();
                }}
              >
                {action.reasonAction.label}
              </LinkButton>
            </>
          ) : null}
        </span>
      ) : null}
      {region}
    </span>
  );
}

/**
 * The summary of a scheduled task, and the one place it is approved: the owner, groups of facts, the full instructions,
 * an optional banner and the buttons. It has no resolved form: once answered, the app replaces the card with a
 * `SystemLine` ("Created: ..." or "Not created: ...").
 */
export const SchedulePlanCard = forwardRef<HTMLElement, SchedulePlanCardProps>(function SchedulePlanCard(
  { title, headingLevel = 3, owner, groups = [], instructions, banner, primary, secondary, blocked, change, dismiss, last = true, autoFocus = false, announcement, className, ...rest },
  ref,
) {
  const titleId = useId();
  const ownerId = useId();
  const cardRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (autoFocus) cardRef.current?.focus();
  }, [autoFocus]);
  // The status is mounted empty and filled after, so the words are read.
  const [said, setSaid] = useState('');
  useEffect(() => setSaid(autoFocus ? '' : (announcement ?? '')), [announcement, autoFocus]);

  const busy = Boolean(primary?.busy || secondary?.busy);
  const hasButtons = Boolean(primary || secondary || blocked || change || dismiss);
  const quiet = (link: PlanLink, variant: ButtonVariant) => (
    <Button size="sm" variant={variant} aria-label={link.accessibleName} aria-disabled={busy || undefined} onClick={() => (busy ? undefined : link.onClick?.())}>
      {link.label}
    </Button>
  );
  const groupLevel = (headingLevel + 1) as 3 | 4 | 5 | 6;
  const face = <Avatar size={20} decorative name={owner.name} {...owner.avatar} />;

  return (
    <Card
      {...rest}
      ref={mergeRefs(ref, cardRef)}
      as="section"
      role="group"
      aria-labelledby={titleId}
      tabIndex={-1}
      headingLevel={headingLevel}
      title={<span id={titleId}>{title}</span>}
      className={cx('ds-schedule-plan', className)}
    >
      <div className="ds-schedule-plan__owner">
        {owner.select ? (
          <label className="ds-schedule-plan__owner-label" htmlFor={ownerId}>
            {owner.label}
          </label>
        ) : (
          <span className="ds-schedule-plan__owner-label">{owner.label}</span>
        )}
        <div className="ds-schedule-plan__owner-value">
          <span className="ds-schedule-plan__owner-who">
            {face}
            {owner.select ? (
              <Select id={ownerId} size="sm" value={owner.select.value} onChange={(event) => owner.select?.onChange?.(event.target.value)}>
                {owner.select.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            ) : (
              <span className="ds-schedule-plan__owner-name">{owner.name}</span>
            )}
          </span>
          {owner.note ? <span className="ds-schedule-plan__owner-note">{owner.note}</span> : null}
        </div>
      </div>
      {groups.map(({ id, ...group }) => (
        <FactList key={id} headingLevel={groupLevel} {...group} />
      ))}
      {instructions ? (
        <Disclosure label={instructions.label}>
          <PlainText text={instructions.text} />
        </Disclosure>
      ) : null}
      {banner}
      {hasButtons ? (
        <div className="ds-schedule-plan__buttons">
          {primary ? <ActionButton action={primary} variant={last ? 'primary' : 'quiet'} held={busy && !primary.busy} /> : null}
          {secondary ? <ActionButton action={secondary} variant="quiet" held={busy && !secondary.busy} /> : null}
          {change ? quiet(change, 'quiet') : null}
          {dismiss ? quiet(dismiss, 'ghost') : null}
          {blocked ? <ActionButton action={{ label: blocked.label, blockedReason: blocked.reason, reasonAction: blocked.reasonAction }} variant="quiet" held={busy} /> : null}
        </div>
      ) : null}
      <span role="status" className="ds-visually-hidden">
        {said}
      </span>
    </Card>
  );
});
