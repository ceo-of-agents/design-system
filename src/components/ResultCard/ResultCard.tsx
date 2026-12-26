import { forwardRef, useId } from 'react';
import type { HTMLAttributes, Ref } from 'react';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { StatusMark } from '../StatusMark/StatusMark';
import { cx } from '../_internal/refs';

/**
 * `default`; `open` (shown beside the chat now); `changing` (an agent is working on it); `changed` (since the person
 * last looked); `not-found`; `too-large`; `external` (opens in another app); `outside` (never a button).
 */
export type ResultCardStatus = 'default' | 'open' | 'changing' | 'changed' | 'not-found' | 'too-large' | 'external' | 'outside';

export interface ResultCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  /** The name of the result. Two lines, then an ellipsis. */
  title: string;
  /** Kind and maker ("Document, by Alpha"). */
  meta?: string;
  /** The first sentence of a document, one line. It gives its line to `note` when there is one. */
  excerpt?: string;
  /** A picture's thumbnail. Without it the card shows `icon`. */
  thumbnail?: string;
  /** The type icon. Default `file`. */
  icon?: IconName;
  /** Default `default`. */
  status?: ResultCardStatus;
  /** The words of the state ("Now beside the chat", "Alpha is working on it"). Every status but `default` needs them. */
  note?: string;
  /** Accessible name of the title button ("Open Launch plan beside the chat"). It should contain the title. */
  openLabel?: string;
  /** Without it, and with status `outside`, the card is not a button. */
  onOpen?: () => void;
  /** The title button, to give focus back to it. */
  openRef?: Ref<HTMLButtonElement>;
  /** Accessible name of the `more` button and of its menu ("More actions for Launch plan"). */
  moreLabel?: string;
  /** The `more` button shows only when there are items. */
  menuItems?: MenuEntry[];
}

const noteIcons: Partial<Record<ResultCardStatus, IconName>> = {
  'not-found': 'alert',
  'too-large': 'alert',
  external: 'external-link',
};

/**
 * A result of an agent, in the chat. The title is the one button and its hit area covers the card; the `more` menu is a
 * sibling above it. Waiting is never shown here: a result does not wait on the person.
 */
export const ResultCard = forwardRef<HTMLDivElement, ResultCardProps>(function ResultCard(
  {
    title,
    meta,
    excerpt,
    thumbnail,
    icon = 'file',
    status = 'default',
    note,
    openLabel,
    onOpen,
    openRef,
    moreLabel,
    menuItems,
    className,
    ...rest
  },
  ref,
) {
  const base = useId();
  const opens = onOpen !== undefined && status !== 'outside';
  const metaId = meta ? `${base}-meta` : undefined;
  const lineId = note || excerpt ? `${base}-line` : undefined;
  const noteIcon = noteIcons[status];
  return (
    <div
      {...rest}
      ref={ref}
      className={cx('ds-result-card', `ds-result-card--${status}`, opens && 'ds-result-card--button', className)}
    >
      <span className="ds-result-card__thumb" aria-hidden="true">
        {thumbnail ? <img src={thumbnail} alt="" draggable={false} /> : <Icon name={icon} size={20} />}
      </span>
      <div className="ds-result-card__text">
        {opens ? (
          <button
            ref={openRef}
            type="button"
            className="ds-result-card__open"
            aria-label={openLabel}
            aria-describedby={cx(metaId, lineId) || undefined}
            aria-current={status === 'open' ? 'true' : undefined}
            onClick={onOpen}
          >
            <span className="ds-result-card__title">{title}</span>
          </button>
        ) : (
          <span className="ds-result-card__title">{title}</span>
        )}
        {meta ? (
          <span id={metaId} className="ds-result-card__meta">
            {meta}
          </span>
        ) : null}
        {note ? (
          <span id={lineId} className="ds-result-card__note">
            {status === 'changing' || noteIcon ? (
              <span className="ds-result-card__mark">
                {status === 'changing' ? <StatusMark tone="working" /> : <Icon name={noteIcon!} size={12} />}
              </span>
            ) : null}
            <span>{note}</span>
          </span>
        ) : excerpt ? (
          <span id={lineId} className="ds-result-card__excerpt">
            {excerpt}
          </span>
        ) : null}
      </div>
      {moreLabel !== undefined && menuItems !== undefined && menuItems.length > 0 ? (
        <span className="ds-result-card__more">
          <Menu
            label={moreLabel}
            items={menuItems}
            align="end"
            trigger={
              <IconButton label={moreLabel} size="sm">
                <Icon name="more" size={16} />
              </IconButton>
            }
          />
        </span>
      ) : null}
    </div>
  );
});
