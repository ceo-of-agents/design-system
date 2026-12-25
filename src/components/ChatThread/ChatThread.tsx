import { forwardRef, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { Ref } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Dot } from '../Badge/Badge';
import { EmptyState } from '../EmptyState/EmptyState';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Spinner } from '../Spinner/Spinner';
import { StatusMark } from '../StatusMark/StatusMark';
import { Tooltip } from '../Tooltip/Tooltip';
import { durationMs, useLivePhase, usePrefersReducedMotion, usePresence } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';
import { useCopyFeedback } from '../_internal/useCopyFeedback';
import type { CopyResult } from '../_internal/useCopyFeedback';

/* ------------------------------------------------------------------ Thread */

export interface ChatThreadProps extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'aria-label' | 'aria-busy'> {
  /** The accessible name of the log ("Chat with {name}"). */
  label: string;
  /** True while a reply streams. Sets `aria-busy`. */
  busy?: boolean;
  /** Label of the jump button ("Jump to latest"). Omit it to have no jump button. */
  jumpLabel?: string;
  /** Label of the jump button while new messages arrived meanwhile ("Jump to latest (new messages)"). */
  jumpLabelWithNew?: string;
  /** True when messages arrived while the thread was not at its end. */
  hasNewMessages?: boolean;
  /** Called after the thread scrolled to its end through the jump button. */
  onJump?: () => void;
  /** Draws the jump button even when the thread is at its end (documentation). */
  forceJump?: boolean;
  /** Ref to the scrolling element (the `role="log"`), for an app that measures or scrolls it itself. */
  scrollerRef?: Ref<HTMLDivElement>;
  /** Keeps the thread at its end while content grows, as long as it was at its end before. Scrolling up pauses it; the jump button resumes it. Default false. */
  stickToBottom?: boolean;
  /** Called when the thread's position changes: true when it is at its end. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** The compact gutter. Leave it out to follow the width: compact below 720 px. */
  compact?: boolean;
  /** Older rows are loading above (from `useThreadHistory`): sets `aria-busy` so the prepend is not announced, and shows a spinner at the top after `motion.delay.spinner`. */
  loadingOlder?: boolean;
  /** Ref of the empty element drawn first in the rows, watched by `useThreadHistory` to page older rows in. Pass it only while there are older rows. */
  topSentinelRef?: (node: HTMLElement | null) => void;
  children?: ReactNode;
}

const compactBelow = 720;

/** The scroll area of a chat: a polite log, rows `space.32` apart, content up to `size.chat.max`, centred. */
export const ChatThread = forwardRef<HTMLDivElement, ChatThreadProps>(function ChatThread(
  { label, busy = false, jumpLabel, jumpLabelWithNew, hasNewMessages = false, onJump, forceJump = false, scrollerRef, stickToBottom = false, onAtEndChange, compact, loadingOlder = false, topSentinelRef, className, children, ...rest },
  ref,
) {
  const scroller = useRef<HTMLDivElement | null>(null);
  const [atEnd, setAtEnd] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const stuck = useRef(true);
  const onAtEnd = useRef(onAtEndChange);
  onAtEnd.current = onAtEndChange;

  const update = useCallback((value: boolean) => {
    setAtEnd((current) => {
      if (current !== value) onAtEnd.current?.(value);
      return value;
    });
  }, []);

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const end = el.scrollHeight - el.scrollTop - el.clientHeight < 1;
    stuck.current = end;
    update(end);
  }, [update]);

  // Content grew: stay at the end when the thread was at its end.
  useEffect(() => {
    const el = scroller.current;
    if (stickToBottom && el && stuck.current) {
      el.scrollTop = el.scrollHeight;
      update(true);
      return;
    }
    measure();
  }, [measure, update, stickToBottom, children]);

  useEffect(() => {
    const el = scroller.current;
    if (compact !== undefined || !el || typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(() => setNarrow(el.clientWidth < compactBelow));
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact]);

  const jump = () => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
    stuck.current = true;
    update(true);
    onJump?.();
    // The button is about to leave: focus goes to the log (programmatic, no ring) unless onJump moved it elsewhere.
    const active = document.activeElement;
    if (el && (!active || active === document.body || jumpRef.current?.contains(active))) el.focus({ preventScroll: true });
  };

  const showJump = Boolean(jumpLabel) && (forceJump || !atEnd);
  const currentName = hasNewMessages && jumpLabelWithNew ? jumpLabelWithNew : jumpLabel;
  const reducedMotion = usePrefersReducedMotion();
  const jumpPresence = usePresence(Boolean(showJump && currentName), durationMs(reducedMotion ? 'frame' : 'fast'));
  // Keep the last name and new-message state for the exit, so the button does not change as it fades.
  const kept = useRef({ name: currentName, hasNew: hasNewMessages });
  if (showJump && currentName) kept.current = { name: currentName, hasNew: hasNewMessages };
  const { name, hasNew } = kept.current;
  const jumpBack = useRef(false);
  if (jumpPresence.leaving) jumpBack.current = true;
  else if (!jumpPresence.mounted) jumpBack.current = false;
  const jumpRef = useRef<HTMLDivElement | null>(null);

  return (
    <div {...rest} ref={ref} className={cx('ds-chat-thread', (compact ?? narrow) && 'is-compact', className)}>
      <div ref={mergeRefs(scroller, scrollerRef)} role="log" aria-live="polite" aria-label={label} aria-busy={busy || loadingOlder || undefined} tabIndex={-1} className="ds-chat-thread__scroll" onScroll={measure}>
        <div className="ds-chat-thread__content">
          {topSentinelRef ? <div ref={topSentinelRef} aria-hidden="true" className="ds-chat-thread__sentinel" /> : null}
          {loadingOlder ? (
            <div className="ds-chat-thread__older">
              <Spinner size={16} />
            </div>
          ) : null}
          {children}
        </div>
      </div>
      {jumpPresence.mounted && name ? (
        <div
          ref={jumpRef}
          className={cx('ds-chat-thread__jump', jumpPresence.leaving && 'is-leaving', jumpBack.current && !jumpPresence.leaving && 'is-back')}
          {...(jumpPresence.leaving ? { inert: '' } : {})}
        >
          {jumpPresence.leaving ? (
            <IconButton variant="overlay" size="md" label={name} tabIndex={-1}>
              <Icon name="chevron-down" size={20} />
            </IconButton>
          ) : (
            <Tooltip content={name}>
              <IconButton variant="overlay" size="md" label={name} onClick={jump}>
                <Icon name="chevron-down" size={20} />
              </IconButton>
            </Tooltip>
          )}
          {hasNew ? <Dot ring size="sm" className="ds-chat-thread__jump-dot ds-pop" /> : null}
        </div>
      ) : null}
    </div>
  );
});

/* ----------------------------------------------------------------- Message */

export type DeliveryState = 'queued' | 'taken' | 'withdrawn';

/** The avatar as a plain button when the app wants to open the sender's look; otherwise just the avatar, unchanged. */
function AvatarSlot({ onClick, label, children }: { onClick?: () => void; label?: string; children: ReactNode }) {
  if (!onClick) return <>{children}</>;
  return (
    <button type="button" className="ds-avatar-button" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

export interface ChatMessageProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** `you` is the plate on the right; `assistant` (the chief of staff or a department) sits on the page. */
  author: 'you' | 'assistant';
  /** The author's name, also the article's accessible name ("You"). */
  name: string;
  /** The time as text. */
  time?: string;
  /** Machine-readable time for the `<time>` element. */
  dateTime?: string;
  /** The author's avatar. Hidden on a continuation row. */
  avatar?: Omit<AvatarFaceProps, 'name'>;
  /** Makes the avatar a button (for example to open the sender's look). Not set: the avatar is not interactive. */
  onAvatarClick?: () => void;
  /** Accessible name of the avatar button (for example "Open Sam's look"). Needed with `onAvatarClick`. */
  avatarLabel?: string;
  /** Same author as the row above: no avatar or name, the time shows under the content on hover and keyboard focus, `space.8` above. */
  continuation?: boolean;
  /** Delivery ticks, only for messages sent in this run. */
  delivery?: { state: DeliveryState; label: string };
  /** "Stop and replace", shown while the message is queued. */
  onStopAndReplace?: () => void;
  stopAndReplaceLabel?: string;
  /** Tooltip on the author's name (for an assistant, the model name). The name then takes focus so the tooltip opens from the keyboard. */
  nameTooltip?: ReactNode;
  /**
   * Copy button, for a message of either author. Leave it out while the message streams or has no text. Return `false`,
   * throw or return a promise that rejects (or resolves to `false`) to report a failed copy.
   */
  onCopy?: () => CopyResult;
  /** Accessible name of the copy button ("Copy your message, 09:41"). */
  copyLabel?: string;
  /** Tooltip of the copy button, when it should be shorter than its name ("Copy"). Default `copyLabel`. */
  copyTooltip?: string;
  /** After a copy the button shows a check and this name ("Copied") for `motion.duration.undo`, announced politely. */
  copiedLabel?: string;
  /** After a failed copy the button shows an alert icon and this name ("Could not copy") for the same time. */
  copyFailedLabel?: string;
  /** Reply button, for a message of either author. Leave it out while the message streams or is empty. */
  onReply?: () => void;
  /** Accessible name of the reply button ("Reply to Sam, 09:42"). */
  replyLabel?: string;
  /** Tooltip of the reply button, when it should be shorter than its name ("Reply"). Default `replyLabel`. */
  replyTooltip?: string;
  /** Set while replying is not possible: Reply stays focusable with `aria-disabled`, ignores presses and shows this reason in its tooltip. */
  replyDisabledReason?: string;
  /** Skips the enter animation: for rows of the history that load with the thread. */
  instant?: boolean;
  /** Extra rows above the body: reply quotes, attachments. */
  above?: ReactNode;
  /**
   * The message text. Kept as typed for `you` (line breaks kept). A `you` message with `above` and no text
   * (nothing, or only white space) has no bubble: actions and time sit beside the attachments, ticks below them.
   */
  children?: ReactNode;
}

/** True when `children` would draw nothing to read. */
const isBlank = (node: ReactNode) => node === undefined || node === null || typeof node === 'boolean' || (typeof node === 'string' && node.trim() === '');

/** One message. A user message is a plate with a tail on the right; an assistant message has no plate. */
export const ChatMessage = forwardRef<HTMLElement, ChatMessageProps>(function ChatMessage(
  { author, name, time, dateTime, avatar, onAvatarClick, avatarLabel, continuation = false, delivery, onStopAndReplace, stopAndReplaceLabel, nameTooltip, onCopy, copyLabel, copyTooltip, copiedLabel, copyFailedLabel, onReply, replyLabel, replyTooltip, replyDisabledReason, instant = false, above, className, children, ...rest },
  ref,
) {
  const nameId = useId();
  const timeEl = time ? (
    <time className="ds-chat-message__time" dateTime={dateTime}>
      {time}
    </time>
  ) : null;
  const queued = delivery?.state === 'queued';
  /** Sent and read ticks sit inside the user's bubble. Withdrawn shows a word under it. */
  const ticks = author === 'you' && !!delivery && delivery.state !== 'withdrawn';
  /** Attachments with no text: no plate, and the attachments take the bubble's place. */
  const bare = author === 'you' && !!above && isBlank(children);
  const feedback = useCopyFeedback(durationMs('undo'));
  // A result with no label to show it stays silent; a failed copy never shows the check.
  const copyResult = feedback.state === 'copied' ? copiedLabel : feedback.state === 'failed' ? copyFailedLabel : undefined;
  const copyIcon = !copyResult ? 'copy' : feedback.state === 'copied' ? 'check' : 'alert';
  const nameEl = (
    <span className="ds-chat-message__name" aria-hidden={nameTooltip ? undefined : 'true'} tabIndex={nameTooltip ? 0 : undefined}>
      {name}
    </span>
  );
  const nameNode = nameTooltip ? <Tooltip content={nameTooltip}>{nameEl}</Tooltip> : nameEl;
  const canCopy = onCopy && copyLabel;
  const canReply = onReply && replyLabel;
  const hasActions = Boolean(canCopy || canReply);
  // A follow-on row shows its time on hover: beside the bubble (user) or in the actions row (assistant), never over content.
  const hoverTime = continuation && timeEl ? <span className="ds-chat-message__hover-time">{timeEl}</span> : null;
  // Beside a user bubble the time is above the actions: their tooltips open below.
  const tooltipSide = author === 'you' ? 'bottom' : 'top';
  const actions = (
    <>
      {canCopy ? (
        <Tooltip content={copyResult ?? copyTooltip ?? copyLabel} placement={tooltipSide}>
          <IconButton size="md" label={copyResult ?? copyLabel} onClick={() => feedback.copy(onCopy)}>
            <Icon name={copyIcon} size={16} />
          </IconButton>
        </Tooltip>
      ) : null}
      {canReply ? (
        <Tooltip content={replyDisabledReason ?? replyTooltip ?? replyLabel} describes={Boolean(replyDisabledReason)} placement={tooltipSide}>
          <IconButton size="md" label={replyLabel} aria-disabled={replyDisabledReason ? true : undefined} onClick={replyDisabledReason ? undefined : onReply}>
            <Icon name="reply" size={16} />
          </IconButton>
        </Tooltip>
      ) : null}
    </>
  );
  const status = (
    <span role="status" className="ds-visually-hidden">
      {copyResult ?? ''}
    </span>
  );
  const ticksEl =
    ticks && delivery ? (
      <Icon name="read-ticks" size={16} label={delivery.label} className={cx('ds-chat-message__ticks', delivery.state === 'taken' && 'is-read')} />
    ) : null;
  const body = (
    <div className={cx('ds-chat-message__body', ticks && 'has-ticks')}>
      {ticks ? <div className="ds-chat-message__text">{children}</div> : children}
      {ticksEl}
    </div>
  );
  return (
    <article
      {...rest}
      ref={ref}
      aria-labelledby={nameId}
      className={cx('ds-chat-message', 'ds-thread-row', !instant && 'ds-enter', `ds-chat-message--${author}`, continuation && 'ds-chat-message--follow', className)}
    >
      <span id={nameId} className="ds-visually-hidden">
        {name}
      </span>
      {continuation || author === 'you' ? null : (
        <div className="ds-chat-message__head">
          <AvatarSlot onClick={onAvatarClick} label={avatarLabel}>
            <Avatar size={24} decorative name={name} {...avatar} kind={avatar?.kind ?? 'cos'} />
          </AvatarSlot>
          {nameNode}
          {timeEl}
        </div>
      )}
      <div className="ds-chat-message__main">
        {!continuation && author === 'you' ? (
          <AvatarSlot onClick={onAvatarClick} label={avatarLabel}>
            <Avatar size={24} decorative name={name} {...avatar} kind={avatar?.kind ?? 'person'} />
          </AvatarSlot>
        ) : null}
        <div className="ds-chat-message__col">
          {!continuation && author === 'you' ? (
            <div className="ds-chat-message__head">
              {nameNode}
              {timeEl}
            </div>
          ) : null}
          {bare ? null : above}
          {author === 'you' ? (
            // The time and the actions are placed against the bubble itself, out of flow.
            <div className={cx('ds-chat-message__bubble', bare && 'is-bare')}>
              {bare ? above : body}
              {hoverTime}
              {hasActions ? (
                <div className="ds-chat-message__tools">
                  {actions}
                  {status}
                </div>
              ) : null}
            </div>
          ) : (
            <>
              {body}
              {hasActions || hoverTime ? (
                <div className={cx('ds-chat-message__tools', hasActions && 'has-actions')}>
                  {actions}
                  {hoverTime}
                  {status}
                </div>
              ) : null}
            </>
          )}
          {delivery && (queued || delivery.state === 'withdrawn' || bare) ? (
            <div className="ds-chat-message__delivery-note">
              {queued && onStopAndReplace && stopAndReplaceLabel ? (
                <Button size="sm" variant="ghost" onClick={onStopAndReplace}>
                  {stopAndReplaceLabel}
                </Button>
              ) : null}
              {delivery.state === 'withdrawn' ? <span className="ds-chat-message__withdrawn">{delivery.label}</span> : null}
              {bare ? ticksEl : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
});

/* --------------------------------------------------------- Command message */

export interface CommandMessageProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  name: string;
  time?: string;
  dateTime?: string;
  /** "You ran a command in the project folder" style line. */
  intro: string;
  command: string;
  /** Command output. Empty string shows `noOutputLabel`. Not shown while running. */
  output?: string;
  outputLabel: string;
  noOutputLabel: string;
  /** The status line ("Done", "Failed with exit code 1"). */
  status?: string;
  failed?: boolean;
  running?: boolean;
  runningLabel?: string;
  stopLabel?: string;
  onStop?: () => void;
}

/** A `!command` the person ran: the line, the command, a scrollable output box and the status line. */
export const CommandMessage = forwardRef<HTMLElement, CommandMessageProps>(function CommandMessage(
  { name, time, dateTime, intro, command, output = '', outputLabel, noOutputLabel, status, failed = false, running = false, runningLabel, stopLabel, onStop, className, ...rest },
  ref,
) {
  const nameId = useId();
  return (
    <article {...rest} ref={ref} aria-labelledby={nameId} className={cx('ds-chat-message', 'ds-thread-row', 'ds-enter', 'ds-chat-message--command', className)}>
      <div className="ds-chat-message__head">
        <Avatar size={24} name={name} decorative kind="person" />
        <span id={nameId} className="ds-chat-message__name">
          {name}
        </span>
        {time ? (
          <time className="ds-chat-message__time" dateTime={dateTime}>
            {time}
          </time>
        ) : null}
      </div>
      <div className="ds-chat-command">
        <p className="ds-chat-command__intro">{intro}</p>
        <p className="ds-chat-command__line">! {command}</p>
        {running ? (
          <div className="ds-chat-command__running">
            <Spinner size={12} delay={0} />
            <span>{runningLabel}</span>
            {onStop && stopLabel ? (
              <Button size="sm" variant="ghost" onClick={onStop}>
                {stopLabel}
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <pre tabIndex={0} aria-label={outputLabel} className="ds-chat-command__output">
              {output === '' ? noOutputLabel : output}
            </pre>
            {status ? <p className={cx('ds-chat-command__status', failed && 'is-failed')}>{status}</p> : null}
          </>
        )}
      </div>
    </article>
  );
});

/* ----------------------------------------------------------- Turn activity */

export interface TurnStep {
  text: string;
  /** Detail in code type (a file name). */
  detail?: string;
  /** Duration text, only from 1 s ("2 s"). */
  duration?: string;
  failed?: boolean;
  /** The sender of this step (a department or the chief of staff), shown as a small avatar in place of the check. A failed step keeps its alert mark. */
  avatar?: Omit<AvatarFaceProps, 'name'> & { name: string };
}

export interface TurnActivityProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** `live` shows the working line; `done` shows the toggle over a step list. */
  state: 'live' | 'done';
  /** Live: the phase text ("Thinking", "Reading notes.md"). Announced politely. */
  phase?: string;
  /** Live: the timer text ("0:14"). Not announced. */
  timer?: string;
  /** Done: the toggle text ("2 steps, 0:14"). */
  summary?: string;
  steps?: TurnStep[];
  /** Name of the step list for assistive technology. */
  stepsLabel?: string;
  /** Marks the failed icon for assistive technology. */
  failedLabel?: string;
  /** Opens the list at first. */
  defaultOpen?: boolean;
  /** Done: the turn has just finished, so its check pops once before the summary. Leave it off for history. */
  justDone?: boolean;
}

/** The phase text while live: it shimmers on the shared live phase (never below `text.secondary`); plain under reduced motion. The timer beside it never animates. */
function LivePhase({ children }: { children?: ReactNode }) {
  const ref = useLivePhase<HTMLSpanElement>();
  return (
    <span ref={ref} className="ds-shimmer-text">
      {children}
    </span>
  );
}

/** The line under a reply that shows what the agent did: live while it works, a step toggle when done. */
export const TurnActivity = forwardRef<HTMLDivElement, TurnActivityProps>(function TurnActivity(
  { state, phase, timer, summary, steps = [], stepsLabel, failedLabel, defaultOpen = false, justDone = false, className, ...rest },
  ref,
) {
  const [open, setOpen] = useState(defaultOpen);
  const listId = useId();
  if (state === 'live') {
    return (
      <div {...rest} ref={ref} className={cx('ds-turn-activity', 'ds-turn-activity--live', className)}>
        <StatusMark tone="live" announce className="ds-turn-activity__phase">
          <LivePhase>{phase}</LivePhase>
        </StatusMark>
        {timer ? (
          <span aria-hidden="true" className="ds-turn-activity__timer">
            {timer}
          </span>
        ) : null}
      </div>
    );
  }
  return (
    <div {...rest} ref={ref} className={cx('ds-turn-activity', justDone && 'is-just-done', className)}>
      <button type="button" className="ds-turn-activity__toggle" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
        {justDone ? <Icon name="check" size={12} className="ds-pop ds-turn-activity__done" /> : null}
        <span>{summary}</span>
        <Icon name={open ? 'chevron-down' : 'chevron-right'} size={12} />
      </button>
      {/* The steps open and close by a fold (fold, move), like a Disclosure: the wrapper's row grows from nothing and shrinks back.
          While closed the wrapper is inert, so the list is out of the reading and focus order. */}
      <div className={cx('ds-turn-activity__fold', open && 'is-open')} {...(open ? {} : { inert: '' })}>
        <ul id={listId} aria-label={stepsLabel} className="ds-turn-activity__steps">
          {steps.map((step, index) => (
            <li key={index} className={cx('ds-turn-activity__step', step.failed && 'is-failed')}>
              {step.avatar && !step.failed ? (
                <Avatar {...step.avatar} size={16} decorative name={step.avatar.name} kind={step.avatar.kind ?? 'department'} />
              ) : (
                <Icon name={step.failed ? 'alert' : 'check'} size={12} label={step.failed ? failedLabel : undefined} />
              )}
              <span>{step.text}</span>
              {step.detail ? <code className="ds-turn-activity__detail">{step.detail}</code> : null}
              {step.duration ? <span className="ds-turn-activity__duration">{step.duration}</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});

/* ----------------------------------------------------------------- Handoff */

export interface HandoffCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'title'> {
  /** The department's name, for its avatar. */
  department: string;
  avatar?: Omit<AvatarFaceProps, 'name' | 'kind'>;
  /** Makes the avatar a button (for example to open the sender's look). Not set: the avatar is not interactive. */
  onAvatarClick?: () => void;
  /** Accessible name of the avatar button. Needed with `onAvatarClick`. */
  avatarLabel?: string;
  /** "{persona} handed over: {title}". */
  title: string;
  /** Second line when the note is older ("Taken from an earlier note"). */
  note?: string;
}

/** A department handing work back to the chief of staff: one row, nothing to press (the avatar is a button only with `onAvatarClick`). */
export const HandoffCard = forwardRef<HTMLElement, HandoffCardProps>(function HandoffCard({ department, avatar, onAvatarClick, avatarLabel, title, note, className, ...rest }, ref) {
  return (
    <article {...rest} ref={ref} aria-label={title} className={cx('ds-handoff-card', className)}>
      <AvatarSlot onClick={onAvatarClick} label={avatarLabel}>
        <Avatar size={24} decorative name={department} {...avatar} kind="department" />
      </AvatarSlot>
      <Icon name="transfer" size={16} className="ds-handoff-card__icon" />
      <div className="ds-handoff-card__text">
        <p className="ds-handoff-card__title">{title}</p>
        {note ? <p className="ds-handoff-card__note">{note}</p> : null}
      </div>
    </article>
  );
});

/* ---------------------------------------------------------- Lines, dividers */

export interface SystemLineProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

/** A centred system line ("Context compacted to keep the work going."). */
export const SystemLine = forwardRef<HTMLParagraphElement, SystemLineProps>(function SystemLine({ className, children, ...rest }, ref) {
  return (
    <p {...rest} ref={ref} className={cx('ds-chat-sysline', className)}>
      {children}
    </p>
  );
});

export interface DayDividerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The label ("Tuesday 17 December", "New session, 17 December"). */
  label: string;
  /** A session divider is a tab stop so a tooltip can explain it. */
  tabStop?: boolean;
  /** Tooltip text for a tab stop. */
  tooltip?: string;
}

/** A rule, a label and a rule. */
export const DayDivider = forwardRef<HTMLDivElement, DayDividerProps>(function DayDivider({ label, tabStop = false, tooltip, className, ...rest }, ref) {
  const text = (
    <span className="ds-chat-day__label" tabIndex={tabStop ? 0 : undefined}>
      {label}
    </span>
  );
  return (
    <div {...rest} ref={ref} role="separator" aria-label={label} className={cx('ds-chat-day', className)}>
      <span className="ds-chat-day__rule" aria-hidden="true" />
      {tabStop && tooltip ? <Tooltip content={tooltip}>{text}</Tooltip> : text}
      <span className="ds-chat-day__rule" aria-hidden="true" />
    </div>
  );
});

/* ------------------------------------------------------------------- Empty */

export interface ThreadEmptyProps {
  /** "Start with a question for {name}". */
  title: string;
  suggestions?: string[];
  suggestionsLabel?: string;
  /** Puts the suggestion in the composer and focuses it. Nothing is sent. */
  onSuggest?: (text: string) => void;
}

/** The empty chat: a flat mark, a title and up to three suggestions. */
export function ThreadEmpty({ title, suggestions, suggestionsLabel, onSuggest }: ThreadEmptyProps) {
  return <EmptyState variant="thread" title={title} suggestions={suggestions} suggestionsLabel={suggestionsLabel} onSuggest={onSuggest} />;
}
