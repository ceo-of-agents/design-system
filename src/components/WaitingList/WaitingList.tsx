import { Children, forwardRef, isValidElement } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { useListMotion } from '../DepartmentRow/useListMotion';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { PanelSection } from '../PanelSection/PanelSection';
import { Tooltip } from '../Tooltip/Tooltip';
import type { LookName } from '../../looks';
import { LookDot } from '../_internal/look-dot';
import { cx } from '../_internal/refs';

export interface WaitingListProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** The section title ("Waiting on you"). */
  title: string;
  /** How many items ask you. Drives the badge and the empty line; above zero it also lets the focus view button show. */
  count: number;
  /** Accessible name of the badge ("3 waiting on you"). */
  countLabel: string;
  /** "Open focus view": the button's name and tooltip. Used only when the button shows (see `onOpenFocusView`). */
  focusViewLabel: string;
  /** The shortcut in plain words ("Cmd+Shift+F"). */
  focusViewShortcut?: string;
  /** Opens the focus view. The button shows only when this is given and at least one item asks you. */
  onOpenFocusView?: () => void;
  /** How the cards are ordered or grouped (a `SegmentedControl`), last in the header; on a line of its own in a narrow panel. */
  control?: ReactNode;
  /** "Nothing waiting on you". */
  emptyLabel: string;
  /** Under the last card of an old format. */
  oldFormatHint?: string;
  /** Lines that could not be read, after the cards. */
  unparsed?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The `WaitingCard`s, in order. */
  children?: ReactNode;
}

/** The "Waiting on you" section of the side panel: a toggle with a count, the focus view button (only with `onOpenFocusView`), then the cards. */
export const WaitingList = forwardRef<HTMLElement, WaitingListProps>(function WaitingList(
  { title, count, countLabel, focusViewLabel, focusViewShortcut, onOpenFocusView, control, emptyLabel, oldFormatHint, unparsed, open, defaultOpen, onOpenChange, className, children, ...rest },
  ref,
) {
  const items = Children.toArray(children);
  // Children.toArray keys each card, so a card that leaves closes its own slot and the others only move. A card runs its own
  // exit before the caller removes it; a card that arrives opens its space here.
  const motion = useListMotion<HTMLUListElement>(
    items.map((item, index) => (
      <li key={isValidElement(item) && item.key != null ? item.key : index} className="ds-waiting-list__item">
        {item}
      </li>
    )),
    { enter: 'fold', exit: false },
  );
  const expand = (
    <IconButton size="sm" label={focusViewLabel} onClick={onOpenFocusView}>
      <Icon name="expand" size={16} />
    </IconButton>
  );
  const focusView = count > 0 && onOpenFocusView ? <Tooltip placement="left" content={focusViewLabel} shortcut={focusViewShortcut}>{expand}</Tooltip> : null;
  return (
    <PanelSection
      {...rest}
      ref={ref}
      title={title}
      count={count}
      countKind="badge"
      countLabel={countLabel}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      className={cx('ds-waiting-list', className)}
      actions={focusView ?? undefined}
      control={control}
    >
      {items.length > 0 ? (
        <ul ref={motion.ref} className="ds-waiting-list__items">
          {motion.children}
        </ul>
      ) : (
        <p className="ds-waiting-list__empty ds-fade-in">
          <Icon name="check" size={12} />
          <span>{emptyLabel}</span>
        </p>
      )}
      {oldFormatHint ? <p className="ds-waiting-list__hint">{oldFormatHint}</p> : null}
      {unparsed}
    </PanelSection>
  );
});

export interface WaitingGroupHeadProps extends Omit<HTMLAttributes<HTMLHeadingElement>, 'title' | 'children'> {
  /** What the cards under it share. */
  title: string;
  /** How many items ask you under it. At 0 no number is drawn. */
  count?: number;
  /** A dot in this look colour before the title, the one of the cards' tags. */
  color?: LookName;
  /** With `openLabel`: the head is a button that opens what it names. */
  onOpen?: () => void;
  /** Accessible name of that button, with the title and the count in it ("Open Beta launch, 2 waiting on you"). */
  openLabel?: string;
}

/** The head of a group of cards in a `WaitingList`, a child of the list like the cards. */
export const WaitingGroupHead = forwardRef<HTMLHeadingElement, WaitingGroupHeadProps>(function WaitingGroupHead(
  { title, count = 0, color, onOpen, openLabel, className, ...rest },
  ref,
) {
  const content = (
    <>
      {color ? <LookDot look={color} /> : null}
      <span className="ds-waiting-group-head__title">{title}</span>
      {count > 0 ? <span className="ds-waiting-group-head__count">{count}</span> : null}
    </>
  );
  return (
    <h2 {...rest} ref={ref} className={cx('ds-waiting-group-head', className)}>
      {onOpen && openLabel ? (
        <button type="button" className="ds-waiting-group-head__row ds-waiting-group-head__row--action" aria-label={openLabel} onClick={() => onOpen()}>
          {content}
        </button>
      ) : (
        <span className="ds-waiting-group-head__row">{content}</span>
      )}
    </h2>
  );
});
