import { Children, forwardRef, useEffect, useId, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Disclosure } from '../Disclosure/Disclosure';
import { FactList } from '../FactList/FactList';
import type { FactListProps } from '../FactList/FactList';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { PlainText } from '../_internal/plain-text';
import { cx } from '../_internal/refs';

export interface DetailAction {
  id: string;
  label: string;
  onClick?: () => void;
  busy?: boolean;
  /** The label while busy ("Deleting"). */
  busyLabel?: string;
}

export interface ScheduledDetailProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** The task's name. It also names the section. */
  name: string;
  /** Heading level of the name. The sections are one level lower, their groups two. Default 2. */
  headingLevel?: 1 | 2 | 3 | 4;
  /** The owner's avatar. */
  owner: { name: string; avatar?: AvatarFaceProps };
  /** "In charge: ...". */
  ownerLine: string;
  /** What the owner does. */
  ownerNote?: string;
  frequency: string;
  nextRun?: string;
  /** Quiet small buttons. None is ever filled. */
  actions?: DetailAction[];
  /** The `more` menu, with the accessible name of its button. It ends the button row; with no `actions` it sits at the end of the head, on the first line of the name. */
  more?: { label: string; items: MenuEntry[] };
  /** A problem or a notice: a `Banner`, a `ConfirmBar`. */
  problem?: ReactNode;
  runs?: {
    title: string;
    /** Always shown above the list ("This list may be missing some runs."). */
    note: string;
    /** `RunRow` items, newest first. */
    children?: ReactNode;
    /** "Show earlier runs". */
    earlier?: { label: string; onClick?: () => void; busy?: boolean };
    /** Shown when there is no run. */
    emptyLabel?: string;
  };
  what?: {
    title: string;
    groups: (Pick<FactListProps, 'title' | 'items' | 'notes'> & { id: string })[];
    /** "Approved on ...". */
    approved?: string;
    instructions?: { label: string; text: string };
  };
  /** Moves focus to the name when the detail opens. */
  focusHeading?: boolean;
}

/**
 * One scheduled task opened: who is in charge, what can be done, its runs and what it does. The parent sets the column.
 * It draws no back button: the view around it does (`ScheduledArea`).
 */
export const ScheduledDetail = forwardRef<HTMLElement, ScheduledDetailProps>(function ScheduledDetail(
  { name, headingLevel = 2, owner, ownerLine, ownerNote, frequency, nextRun, actions = [], more, problem, runs, what, focusHeading = false, className, ...rest },
  ref,
) {
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
  }, [focusHeading]);
  const Heading = `h${headingLevel}` as 'h2';
  const Sub = `h${headingLevel + 1}` as 'h3';
  const groupLevel = (headingLevel + 2) as 3 | 4 | 5 | 6;
  const rows = Children.toArray(runs?.children);
  const hasActions = actions.length > 0;
  const moreMenu = more ? (
    <Menu
      label={more.label}
      items={more.items}
      trigger={
        <IconButton size="sm" label={more.label}>
          <Icon name="more" size={16} />
        </IconButton>
      }
    />
  ) : null;

  return (
    <section {...rest} ref={ref} aria-labelledby={titleId} className={cx('ds-scheduled-detail', className)}>
      <div className={cx('ds-scheduled-detail__head', !hasActions && moreMenu && 'has-more')}>
        <Avatar size={40} decorative name={owner.name} {...owner.avatar} />
        <div className="ds-scheduled-detail__about">
          <Heading ref={headingRef} id={titleId} tabIndex={-1} className="ds-scheduled-detail__name">
            {name}
          </Heading>
          <p className="ds-scheduled-detail__owner">{ownerLine}</p>
          {ownerNote ? <p className="ds-scheduled-detail__muted">{ownerNote}</p> : null}
          <p className="ds-scheduled-detail__when">
            <span>{frequency}</span>
            {nextRun ? <span>{nextRun}</span> : null}
          </p>
        </div>
        {!hasActions && moreMenu ? <div className="ds-scheduled-detail__more">{moreMenu}</div> : null}
      </div>
      {hasActions ? (
        <div className="ds-scheduled-detail__actions">
          {actions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="quiet"
              loading={action.busy}
              leadingIcon={action.busy && action.busyLabel ? <></> : undefined}
              onClick={action.onClick}
            >
              {action.busy && action.busyLabel ? action.busyLabel : action.label}
            </Button>
          ))}
          {moreMenu}
        </div>
      ) : null}
      {problem}
      {runs ? (
        <div className="ds-scheduled-detail__section">
          <Sub className="ds-scheduled-detail__title">{runs.title}</Sub>
          <p className="ds-scheduled-detail__note">{runs.note}</p>
          {rows.length > 0 ? (
            <ul className="ds-scheduled-detail__runs">{runs.children}</ul>
          ) : runs.emptyLabel ? (
            <p className="ds-scheduled-detail__empty">{runs.emptyLabel}</p>
          ) : null}
          {runs.earlier ? (
            <Button size="sm" variant="ghost" loading={runs.earlier.busy} onClick={runs.earlier.onClick}>
              {runs.earlier.label}
            </Button>
          ) : null}
        </div>
      ) : null}
      {what ? (
        <div className="ds-scheduled-detail__section">
          <Sub className="ds-scheduled-detail__title">{what.title}</Sub>
          {what.groups.map(({ id, ...group }) => (
            <FactList key={id} headingLevel={groupLevel} {...group} />
          ))}
          {what.approved ? <p className="ds-scheduled-detail__note">{what.approved}</p> : null}
          {what.instructions ? (
            <Disclosure label={what.instructions.label}>
              <PlainText text={what.instructions.text} />
            </Disclosure>
          ) : null}
        </div>
      ) : null}
    </section>
  );
});
