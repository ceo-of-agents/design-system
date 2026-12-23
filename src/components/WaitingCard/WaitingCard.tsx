import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import { ProgressBar } from '../ProgressBar/ProgressBar';
import { Spinner } from '../Spinner/Spinner';
import { Tooltip } from '../Tooltip/Tooltip';
import { durationMs, usePrefersReducedMotion } from '../_internal/motion';
import { useCanPanelResize } from '../_internal/panel-resize';
import { cx, mergeRefs } from '../_internal/refs';
import { useUndoSequence } from './useUndoSequence';
import type { UndoPending } from './useUndoSequence';

export type WaitingKind = 'decide' | 'approve' | 'task' | 'group' | 'neutral';
export type WaitingUrgency = 'high' | 'normal' | 'low';

/** An action that starts the undo window. Answer and Reply open the chat and never start it. */
export type WaitingSequenceAction = { type: 'approve' } | { type: 'decline' } | { type: 'done' } | { type: 'option'; key: string };

export interface WaitingOption {
  key: string;
  label: string;
}

export interface WaitingCardLabels {
  approve: string;
  decline: string;
  done: string;
  answer: string;
  reply: string;
  undo: string;
  showMore: string;
  showLess: string;
  moreOptions: string;
  fewerOptions: string;
  /** "Approving…" */
  approving: string;
  /** "Declining…" */
  declining: string;
  /** "Marking done…" */
  markingDone: string;
  /** "Sending option {key}…" */
  sendingOption: (key: string) => string;
  /** "Sent to {cosName}": the full text, with the name in it. */
  sentTo: string;
  /** "Option {key}" (the accessible name of a long-option button is this text, then the full label). */
  optionButton: (key: string) => string;
  /** "{count} items below" or "1 item below". */
  itemsBelow: (count: number) => string;
  /** "Items under {parent title}" */
  itemsUnder: (title: string) => string;
}

export interface WaitingCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children' | 'onAnimationEnd'> {
  kind: WaitingKind;
  title: string;
  /** The item's text, clamped to three lines. */
  body?: string;
  /** Rich text (links, emphasis) shown instead of `body`, inline content only, clamped and expanded the same way. */
  bodyContent?: ReactNode;
  /** Rich title (links, emphasis) shown instead of `title`. `title` stays the plain text for the group's accessible name ("Items under {title}"); the card is named by what is shown. */
  titleContent?: ReactNode;
  /** "Status: {status}". */
  status?: string;
  /** Plain avatar, 20: the department or the chief of staff. Not set: no avatar. */
  avatar?: AvatarFaceProps & { name: string };
  /** With `avatarLabel`: the avatar becomes a button that calls this (for example "Change look"). It does not open the card. */
  onAvatarClick?: () => void;
  /** Accessible name of the avatar button made by `onAvatarClick`. */
  avatarLabel?: string;
  /** The kind Chip text ("Decide", "Approve", "Your task", "Group"). Not shown for a neutral item. */
  kindLabel?: string;
  urgency?: WaitingUrgency;
  /** The words for `high` ("High") and `low` ("Low"). */
  urgencyLabel?: string;
  /** The age or due slot ("today", "3 d", "Due 20 Jan", "1 day overdue"). */
  ageLabel?: string;
  /** Tooltip of the slot ("Waiting since {date}"). */
  ageTooltip?: string;
  overdue?: boolean;
  /** Decide options. Fewer than two: Answer and Reply. */
  options?: WaitingOption[];
  /** Options with long labels are listed as "A. {label}" lines and each button reads "Option {key}". */
  longOptions?: boolean;
  /** The first card with an affirmative action carries the one primary button. */
  primary?: boolean;
  /** Side panel size: `type.ui-strong` title, tighter padding. */
  compact?: boolean;
  /** Makes the card openable (the decision record dialog): the title becomes a button and a click outside the controls opens it. */
  onOpen?: () => void;
  labels: WaitingCardLabels;
  /** Answer and Reply, and any action that does not start the undo window. */
  onAnswer?: () => void;
  onReply?: () => void;
  /** An action that starts the undo window. */
  onAction?: (action: WaitingSequenceAction) => void;
  /** The window ended without an undo: send it. */
  onCommit?: (action: WaitingSequenceAction) => void;
  onUndo?: (action: WaitingSequenceAction) => void;
  /** Controlled undo state. Set (an action and its stage `undo` or `sent`, or `null` for none): the card shows it and runs no window of its own, so the app resets it by changing the prop and never has to remount. `onAction` still fires; the app starts and ends the window. Not set: the card owns the window. */
  pending?: UndoPending<WaitingSequenceAction> | null;
  /** The children cards. On a group card they are its content; on a card with its own actions they sit nested under it. */
  groupItems?: ReactNode;
  groupCount?: number;
  /** Whether the children list starts open. Default: closed on a card with its own actions, open on a group card. The toggle keeps `aria-expanded` right. */
  groupDefaultOpen?: boolean;
  /** Force the "Show more" link (when the body is clamped). Otherwise measured. */
  bodyOverflows?: boolean;
  /** Actions disabled, with the reason as a note. */
  disabledReason?: string;
  /** The item left the list: the content fades out, then the slot closes. */
  leaving?: boolean;
  /** Called after the slot has closed. */
  onLeft?: () => void;
  /** Undo window in ms (default `motion.duration.undo`). */
  undoWindowMs?: number;
  /** The card that has the person's attention: a violet marker on its leading edge draws on once (fold, draw) and never loops. */
  active?: boolean;
}

/** The 12 px check of the pending row: the stroke draws on once (fast, draw); under reduced motion it shows complete. */
function PendingCheck() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="ds-glyph ds-glyph--12 ds-waiting-card__check">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" pathLength="1" />
    </svg>
  );
}

const pendingLabel = (action: WaitingSequenceAction, labels: WaitingCardLabels) => {
  if (action.type === 'approve') return labels.approving;
  if (action.type === 'decline') return labels.declining;
  if (action.type === 'done') return labels.markingDone;
  return labels.sendingOption(action.key);
};

/** A thing that waits on you: header, title, body, then the actions. Approve, decline, done and option run the undo sequence. */
export const WaitingCard = forwardRef<HTMLElement, WaitingCardProps>(function WaitingCard(
  {
    kind,
    title,
    body,
    bodyContent,
    titleContent,
    status,
    avatar,
    onAvatarClick,
    avatarLabel,
    kindLabel,
    urgency = 'normal',
    urgencyLabel,
    ageLabel,
    ageTooltip,
    overdue = false,
    options = [],
    longOptions = false,
    primary = false,
    compact = false,
    onOpen,
    labels,
    onAnswer,
    onReply,
    onAction,
    onCommit,
    onUndo,
    pending: pendingProp,
    groupItems,
    groupCount,
    groupDefaultOpen,
    bodyOverflows,
    disabledReason,
    leaving = false,
    onLeft,
    undoWindowMs,
    active = false,
    className,
    ...rest
  },
  ref,
) {
  const reduced = usePrefersReducedMotion();
  const widthChanges = useCanPanelResize();
  const titleId = useId();
  const bodyId = useId();
  const groupId = useId();
  const reasonId = useId();
  const [expanded, setExpanded] = useState(false);
  const [moreOptions, setMoreOptions] = useState(false);
  const [groupOpen, setGroupOpen] = useState(groupDefaultOpen ?? kind === 'group');
  const [measured, setMeasured] = useState(false);
  const bodyRef = useRef<HTMLParagraphElement | null>(null);
  const titleTextRef = useRef<HTMLSpanElement | null>(null);
  const undoRef = useRef<HTMLButtonElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const lastActionKey = useRef<string | null>(null);
  const [focusReturn, setFocusReturn] = useState(0);

  const { pending: ownPending, start, undo } = useUndoSequence<WaitingSequenceAction>({
    windowMs: undoWindowMs,
    onCommit,
    onUndo: (action) => {
      lastActionKey.current = actionKey(action);
      setFocusReturn((n) => n + 1);
      onUndo?.(action);
    },
  });

  const controlled = pendingProp !== undefined;
  const pending = controlled ? pendingProp : ownPending;

  const shownBody = bodyContent != null || (body !== undefined && body !== '');
  // Long text with no body: the title takes the clamp and Show more.
  const titleClamps = !shownBody;

  useLayoutEffect(() => {
    const el = bodyRef.current ?? (titleClamps ? titleTextRef.current : null);
    if (!el || expanded) return undefined;
    const measure = () => setMeasured(el.scrollHeight > el.clientHeight + 1);
    measure();
    // Where the card's width can change, "Show more" follows the text as it rewraps.
    if (!widthChanges || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [body, bodyContent, title, titleContent, titleClamps, expanded, widthChanges]);

  // Focus: Approve moves focus to Undo; Undo returns it to the action button.
  useEffect(() => {
    if (pending?.stage === 'undo') undoRef.current?.focus();
  }, [pending?.action, pending?.stage]);
  useEffect(() => {
    if (focusReturn === 0) return;
    const key = lastActionKey.current;
    const target = key ? actionsRef.current?.querySelector<HTMLElement>(`[data-action="${key}"]`) : null;
    (target ?? actionsRef.current?.querySelector<HTMLElement>('button'))?.focus();
  }, [focusReturn]);

  // Leaving: content fades out (fast), then the slot closes (fold).
  useEffect(() => {
    if (!leaving || !onLeft) return undefined;
    const timer = setTimeout(onLeft, reduced ? durationMs('frame') : durationMs('fast') + durationMs('fold'));
    return () => clearTimeout(timer);
  }, [leaving, onLeft, reduced]);

  const begin = (action: WaitingSequenceAction) => {
    lastActionKey.current = actionKey(action);
    if (!controlled) start(action);
    onAction?.(action);
  };

  const overflowing = bodyOverflows ?? measured;
  const visibleOptions = kind === 'decide' && options.length >= 2 ? (moreOptions ? options : options.slice(0, 3)) : [];
  const hasMore = kind === 'decide' && options.length > 3;
  const decideAsAnswer = kind === 'decide' && options.length < 2;
  const stageUndo = pending?.stage === 'undo';
  const disabled = Boolean(disabledReason);
  const replyVariant = kind === 'neutral' ? 'quiet' : 'ghost';
  const urgencyNode =
    urgency === 'high' && urgencyLabel ? (
      <Chip tone="warning" compact>
        {urgencyLabel}
      </Chip>
    ) : urgency === 'low' && urgencyLabel ? (
      <span className="ds-waiting-card__low">{urgencyLabel}</span>
    ) : null;

  const slot = ageLabel ? (
    <span className={cx('ds-waiting-card__age', overdue && 'is-overdue')} tabIndex={ageTooltip ? 0 : undefined}>
      {ageLabel}
    </span>
  ) : null;

  const openable = Boolean(onOpen);

  // A group card holds its children; a card with its own actions can nest them under it the same way.
  const groupBlock = (
    <div className="ds-waiting-card__group">
      <button type="button" className="ds-waiting-card__group-toggle" aria-expanded={groupOpen} aria-controls={groupId} onClick={() => setGroupOpen(!groupOpen)}>
        <Icon name={groupOpen ? 'chevron-down' : 'chevron-right'} size={12} />
        <span>{labels.itemsBelow(groupCount ?? 0)}</span>
      </button>
      <div id={groupId} role="group" aria-label={labels.itemsUnder(title)} hidden={!groupOpen} className="ds-waiting-card__children">
        {groupItems}
      </div>
    </div>
  );

  return (
    <article
      {...rest}
      ref={mergeRefs(ref)}
      aria-labelledby={titleId}
      className={cx('ds-waiting-card', compact && 'ds-waiting-card--compact', openable && 'is-openable', leaving && 'is-leaving', className)}
      onClick={(event) => {
        rest.onClick?.(event);
        if (!openable || event.defaultPrevented) return;
        const target = event.target as HTMLElement;
        if (target.closest('button, a, input, select, textarea, [role="button"]')) return;
        if (window.getSelection?.()?.toString()) return;
        onOpen?.();
      }}
    >
      {active && !leaving ? <span className="ds-waiting-card__marker" aria-hidden="true" /> : null}
      <div className="ds-waiting-card__inner">
        <div className="ds-waiting-card__head">
          {avatar ? <Avatar {...avatar} size={20} kind={avatar.kind ?? 'cos'} name={avatar.name} decorative={!(onAvatarClick && avatarLabel)} onClick={onAvatarClick && avatarLabel ? onAvatarClick : undefined} label={onAvatarClick && avatarLabel ? avatarLabel : undefined} /> : null}
          {kind !== 'neutral' && kindLabel ? <Chip>{kindLabel}</Chip> : null}
          {urgencyNode}
          {slot ? <span className="ds-waiting-card__slot">{ageTooltip ? <Tooltip content={ageTooltip}>{slot}</Tooltip> : slot}</span> : null}
        </div>

        <h3 id={titleId} className="ds-waiting-card__title">
          {openable ? (
            <button type="button" className="ds-waiting-card__title-button" onClick={onOpen}>
              <span ref={titleTextRef} className={cx('ds-waiting-card__title-text', titleClamps && !expanded && 'is-clamped')}>
                {titleContent ?? title}
              </span>
            </button>
          ) : (
            <span ref={titleTextRef} className={cx('ds-waiting-card__title-text', titleClamps && !expanded && 'is-clamped')}>
              {titleContent ?? title}
            </span>
          )}
        </h3>
        {titleClamps && (overflowing || expanded) ? (
          <div className="ds-waiting-card__body-wrap">
            <Button variant="ghost" size="sm" className="ds-waiting-card__more" aria-expanded={expanded} aria-controls={titleId} onClick={() => setExpanded(!expanded)}>
              {expanded ? labels.showLess : labels.showMore}
            </Button>
          </div>
        ) : null}

        {shownBody ? (
          <div className="ds-waiting-card__body-wrap">
            <p ref={bodyRef} id={bodyId} className={cx('ds-waiting-card__body', !expanded && 'is-clamped')}>
              {bodyContent ?? body}
            </p>
            {overflowing || expanded ? (
              <Button variant="ghost" size="sm" className="ds-waiting-card__more" aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(!expanded)}>
                {expanded ? labels.showLess : labels.showMore}
              </Button>
            ) : null}
          </div>
        ) : null}

        {status ? <p className="ds-waiting-card__status">{status}</p> : null}

        {longOptions && visibleOptions.length > 0 ? (
          <ul className="ds-waiting-card__option-list">
            {visibleOptions.map((option) => (
              <li key={option.key}>
                {option.key}. {option.label}
              </li>
            ))}
          </ul>
        ) : null}

        {kind !== 'group' ? (
          <div className="ds-waiting-card__foot">
            <div ref={actionsRef} className={cx('ds-waiting-card__actions', stageUndo || pending?.stage === 'sent' ? 'is-away' : null)} {...(pending ? { inert: '', 'aria-hidden': true } : {})}>
              {kind === 'approve' ? (
                <>
                  <Button size="sm" variant={primary ? 'primary' : 'quiet'} disabled={disabled} data-action="approve" onClick={() => begin({ type: 'approve' })}>
                    {labels.approve}
                  </Button>
                  <Button size="sm" variant="quiet" disabled={disabled} data-action="decline" onClick={() => begin({ type: 'decline' })}>
                    {labels.decline}
                  </Button>
                </>
              ) : null}
              {kind === 'task' ? (
                <Button size="sm" variant={primary ? 'primary' : 'quiet'} disabled={disabled} data-action="done" onClick={() => begin({ type: 'done' })}>
                  {labels.done}
                </Button>
              ) : null}
              {visibleOptions.map((option) => (
                <Button
                  key={option.key}
                  size="sm"
                  variant="quiet"
                  disabled={disabled}
                  data-action={`option:${option.key}`}
                  aria-label={longOptions ? `${labels.optionButton(option.key)}: ${option.label}` : undefined}
                  onClick={() => begin({ type: 'option', key: option.key })}
                >
                  {longOptions ? (
                    labels.optionButton(option.key)
                  ) : (
                    <>
                      <span className="ds-waiting-card__letter">{option.key}</span> {option.label}
                    </>
                  )}
                </Button>
              ))}
              {hasMore ? (
                <Button size="sm" variant="ghost" aria-expanded={moreOptions} onClick={() => setMoreOptions(!moreOptions)}>
                  {moreOptions ? labels.fewerOptions : labels.moreOptions}
                </Button>
              ) : null}
              {decideAsAnswer ? (
                <Button size="sm" variant={primary ? 'primary' : 'quiet'} disabled={disabled} onClick={onAnswer}>
                  {labels.answer}
                </Button>
              ) : null}
              <Button size="sm" variant={replyVariant} disabled={disabled} onClick={onReply}>
                {labels.reply}
              </Button>
            </div>

            {pending ? (
              <div role="status" className="ds-waiting-card__pending">
                {pending.stage === 'undo' ? (
                  <>
                    {pending.action.type !== 'decline' ? <PendingCheck /> : null}
                    <span>{pendingLabel(pending.action, labels)}</span>
                    <Button ref={undoRef} size="sm" variant="ghost" onClick={undo}>
                      {labels.undo}
                    </Button>
                  </>
                ) : (
                  <>
                    <Spinner size={12} delay={0} />
                    <span>{labels.sentTo}</span>
                  </>
                )}
              </div>
            ) : null}
            {disabledReason ? (
              <p id={reasonId} className="ds-waiting-card__note">
                {disabledReason}
              </p>
            ) : null}
          </div>
        ) : null}

        {kind === 'group' || groupItems ? groupBlock : null}
      </div>
      {stageUndo ? <ProgressBar drain drainMs={undoWindowMs} value={100} label={pendingLabel(pending!.action, labels)} aria-hidden="true" className="ds-waiting-card__undo-bar" /> : null}
    </article>
  );
});

function actionKey(action: WaitingSequenceAction): string {
  return action.type === 'option' ? `option:${action.key}` : action.type;
}
