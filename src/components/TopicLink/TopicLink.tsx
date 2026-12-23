import { forwardRef, useId } from 'react';
import type { HTMLAttributes, KeyboardEvent } from 'react';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { LinkButton } from '../Link/Link';
import { Tooltip } from '../Tooltip/Tooltip';
import { useReasonAnnouncer } from '../_internal/reason';
import { cx } from '../_internal/refs';

export interface TopicLinkProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'title' | 'children' | 'onClick'> {
  /** The topic title: the text of the link and its accessible name. */
  title: string;
  /** Goes to the topic in the chat. */
  onClick: () => void;
  /** Tooltip of the link ("Go to chat"). */
  tooltip: string;
  /** Opens the topic's details. */
  onDetails: () => void;
  /** Accessible name of the details button ("Read the details: {title}"). */
  detailsLabel: string;
  /** Tooltip of the details button ("Read the details"). */
  detailsTooltip: string;
  /**
   * The topic has no messages in this chat ("Not in this chat"): the link stays focusable with `aria-disabled`, shows
   * and announces the reason, and does not call `onClick`. The details button still works.
   */
  unavailableReason?: string;
}

/**
 * A reference to a topic inside a message: the link goes to the chat, the small button after it reads the details. Only
 * inline elements, so it sits inside a paragraph. The link wraps like text; the button stays on the line of its last
 * word and adds no line height. The ref is the link.
 */
export const TopicLink = forwardRef<HTMLSpanElement, TopicLinkProps>(function TopicLink(
  { title, onClick, tooltip, onDetails, detailsLabel, detailsTooltip, unavailableReason, className, ...rest },
  ref,
) {
  const id = useId();
  const unavailable = Boolean(unavailableReason);
  const { announce, region } = useReasonAnnouncer(unavailableReason);
  const press = unavailable ? announce : onClick;
  return (
    <span {...rest} className={cx('ds-topic-link', className)}>
      {/* The room for the button is inline padding that closes right after the link text, so it wraps with the last word. */}
      <span className="ds-topic-link__text">
        <Tooltip content={unavailableReason ?? tooltip} className="ds-topic-link__tip">
          {/* A span, not a button: a button is one box and cannot wrap with the sentence. */}
          <span
            ref={ref}
            role="link"
            tabIndex={0}
            aria-disabled={unavailable ? true : undefined}
            aria-describedby={unavailable ? id : undefined}
            className={cx('ds-link', 'ds-topic-link__link', unavailable && 'is-unavailable')}
            onClick={press}
            onKeyDown={(event: KeyboardEvent<HTMLSpanElement>) => {
              if (event.key !== 'Enter' || event.repeat) return;
              event.preventDefault();
              press();
            }}
          >
            {title}
          </span>
        </Tooltip>
      </span>
      {/* Zero width, after a word joiner: the button hangs from here back over that padding. */}
      <span className="ds-topic-link__slot">
        {'\u2060'}
        <Tooltip content={detailsTooltip} className="ds-topic-link__details">
          <IconButton size="sm" label={detailsLabel} onClick={onDetails}>
            <Icon name="expand" size={16} />
          </IconButton>
        </Tooltip>
      </span>
      {unavailable ? (
        <span id={id} hidden>
          {unavailableReason}
        </span>
      ) : null}
      {region}
    </span>
  );
});

export interface PickedUpRowProps {
  /** The row text ("Picked up from: Login fix"). */
  label: string;
  /** Accessible name, when the label is not enough. */
  ariaLabel?: string;
  /** Goes to the earlier topic. */
  onClick: () => void;
  /** The earlier topic has no messages in this chat: the row is `aria-disabled` and the reason is shown after it. */
  unavailableReason?: string;
  className?: string;
}

/** The "Picked up from" row: a link to the earlier topic, or the same text disabled with its reason. */
export const PickedUpRow = forwardRef<HTMLButtonElement, PickedUpRowProps>(function PickedUpRow(
  { label, ariaLabel, onClick, unavailableReason, className },
  ref,
) {
  const id = useId();
  const unavailable = Boolean(unavailableReason);
  const { announce, region } = useReasonAnnouncer(unavailableReason);
  return (
    <span className={cx('ds-picked-up', className)}>
      <LinkButton
        ref={ref}
        aria-label={ariaLabel}
        aria-disabled={unavailable ? true : undefined}
        aria-describedby={unavailable ? id : undefined}
        onClick={unavailable ? announce : onClick}
      >
        {label}
      </LinkButton>
      {unavailable ? (
        <span id={id} className="ds-picked-up__reason">
          {unavailableReason}
        </span>
      ) : null}
      {region}
    </span>
  );
});
