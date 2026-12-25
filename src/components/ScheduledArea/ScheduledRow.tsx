import { forwardRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { LinkButton } from '../Link/Link';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { StatusMark } from '../StatusMark/StatusMark';
import type { StatusTone } from '../StatusMark/StatusMark';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';
import { useIsTruncated } from '../_internal/truncation';

interface ScheduledRowBaseProps extends Omit<HTMLAttributes<HTMLLIElement>, 'children'> {
  /** The task name, on one line. A cut name shows in full in a tooltip, on hover and keyboard focus. */
  name: string;
  /** How often it runs ("Every Monday at 09:00"). */
  frequency?: string;
  /** The next run ("Next: tomorrow at 08:30"). */
  nextRun?: string;
  /** The result of the last run, a mark and a word. At the end of a row with an avatar (on its own line when the view is narrow), on its own line in a row without one. */
  status?: { tone: StatusTone; label: string };
  /** Plain words where the mark would be, when no result can be read. `status` wins. */
  statusText?: string;
  /** A plain line about the last run ("Last run on 9 December"). */
  lastRunText?: string;
  /** The picture of who is in charge, drawn at 28 px. Without it there is no picture. */
  avatar?: { name: string } & AvatarFaceProps;
  /** A neutral chip beside the name ("Made by Claude"). */
  chip?: string;
  /** A quiet small button after the text ("Assign"). */
  assign?: {
    label: string;
    ariaLabel: string;
    onClick: () => void;
    /** Its action is running: spinner, `aria-busy`, presses ignored. Wins over the look of `disabled`. */
    busy?: boolean;
    /** It has to wait: `aria-disabled`, so it keeps focus, and presses are ignored. */
    disabled?: boolean;
  };
  /** A text link that leaves the app. `hint` ("opens in the browser") is read by screen readers. */
  link?: { label: string; hint: string; onClick: () => void };
  /** The "more" menu at the end of the row. */
  more?: { label: string; items: MenuEntry[] };
}

/** With `onOpen` the row opens something and `openLabel`, a full sentence, is its accessible name. Without it the row is not interactive. */
export type ScheduledRowProps = ScheduledRowBaseProps &
  ({ onOpen: () => void; openLabel: string } | { onOpen?: undefined; openLabel?: undefined });

/** One scheduled task: a line with a separator, never a card. Used inside `ScheduledGroup`. */
export const ScheduledRow = forwardRef<HTMLLIElement, ScheduledRowProps>(function ScheduledRow(
  { name, frequency, nextRun, status, statusText, lastRunText, avatar, chip, assign, link, more, onOpen, openLabel, className, ...rest },
  ref,
) {
  const [nameNode, setNameNode] = useState<HTMLSpanElement | null>(null);
  const cut = useIsTruncated(nameNode, name);
  // The tooltip is always in the tree, held closed while the name fits, so the focused element is never remounted.
  const held = cut ? undefined : false;
  const mark = status ? (
    <StatusMark tone={status.tone} className="ds-scheduled-row__mark">
      {status.label}
    </StatusMark>
  ) : statusText ? (
    <span className="ds-scheduled-row__mark ds-scheduled-row__mark--text">{statusText}</span>
  ) : null;

  const nameText = (
    <span ref={setNameNode} className="ds-scheduled-row__name" tabIndex={!onOpen && cut ? 0 : undefined}>
      {name}
    </span>
  );
  const content = (
    <>
      {avatar ? <Avatar kind="department" decorative={Boolean(onOpen)} {...avatar} size={28} className={cx('ds-scheduled-row__avatar', avatar.className)} /> : null}
      <span className="ds-scheduled-row__text">
        <span className="ds-scheduled-row__title">
          {onOpen ? (
            nameText
          ) : (
            <Tooltip content={name} forceOpen={held} className="ds-scheduled-row__name-anchor">
              {nameText}
            </Tooltip>
          )}
          {chip ? <Chip>{chip}</Chip> : null}
        </span>
        {frequency || nextRun ? (
          <span className="ds-scheduled-row__meta">
            {frequency ? <span>{frequency}</span> : null}
            {nextRun ? <span>{nextRun}</span> : null}
          </span>
        ) : null}
        {lastRunText ? <span className="ds-scheduled-row__last">{lastRunText}</span> : null}
        {avatar ? null : mark}
      </span>
      {avatar ? mark : null}
    </>
  );
  const mainClass = cx('ds-scheduled-row__main', !avatar && 'ds-scheduled-row__main--bare');

  return (
    <li {...rest} ref={ref} className={cx('ds-scheduled-row', onOpen && 'ds-scheduled-row--open', className)}>
      {onOpen ? (
        <Tooltip content={name} forceOpen={held} className="ds-scheduled-row__anchor">
          <button type="button" className={mainClass} aria-label={openLabel} onClick={onOpen}>
            {content}
          </button>
        </Tooltip>
      ) : (
        <div className={mainClass}>{content}</div>
      )}
      {assign || link || more ? (
        <span className="ds-scheduled-row__actions">
          {assign ? (
            <Button size="sm" aria-label={assign.ariaLabel} loading={assign.busy} aria-disabled={assign.disabled || undefined} onClick={assign.onClick}>
              {assign.label}
            </Button>
          ) : null}
          {link ? (
            <LinkButton className="ds-scheduled-row__link" onClick={link.onClick}>
              {link.label}
              <Icon name="external-link" size={12} />
              <span className="ds-visually-hidden">, {link.hint}</span>
            </LinkButton>
          ) : null}
          {more ? (
            <Menu
              label={more.label}
              items={more.items}
              align="end"
              trigger={
                <IconButton size="sm" label={more.label}>
                  <Icon name="more" size={16} />
                </IconButton>
              }
            />
          ) : null}
        </span>
      ) : null}
    </li>
  );
});
