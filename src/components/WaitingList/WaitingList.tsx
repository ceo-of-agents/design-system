import { Children, forwardRef, isValidElement, useEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { PanelSection } from '../PanelSection/PanelSection';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

export interface WaitingListProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** The section title ("Waiting on you"). */
  title: string;
  /** How many items ask you. Drives the badge, the focus view button and the empty line. */
  count: number;
  /** Accessible name of the badge ("3 waiting on you"). */
  countLabel: string;
  /** "Open focus view": the button's name and tooltip. Shown only while at least one item asks you. */
  focusViewLabel: string;
  /** The shortcut in plain words ("Cmd+Shift+F"). */
  focusViewShortcut?: string;
  onOpenFocusView?: () => void;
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

/** The "Waiting on you" section of the side panel: a toggle with a count, the focus view button, then the cards. */
export const WaitingList = forwardRef<HTMLElement, WaitingListProps>(function WaitingList(
  { title, count, countLabel, focusViewLabel, focusViewShortcut, onOpenFocusView, emptyLabel, oldFormatHint, unparsed, open, defaultOpen, onOpenChange, className, children, ...rest },
  ref,
) {
  const items = Children.toArray(children);
  const listRef = useRef<HTMLUListElement>(null);
  const hasList = items.length > 0;
  useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    // A native listener: the card's own animation ends here, and the mark goes with it (so nothing replays when the section opens).
    const clear = (event: Event) => {
      const target = event.target as Element;
      if (target.classList.contains('ds-waiting-card')) target.parentElement?.classList.remove('ds-waiting-list__item--new');
    };
    list.addEventListener('animationend', clear);
    return () => list.removeEventListener('animationend', clear);
  }, [hasList]);
  // Cards there at the first render do not enter; a card added later does, once (the mark goes when its animation ends).
  const initial = useRef<Set<string> | null>(null);
  if (initial.current === null) initial.current = new Set(items.map((item, index) => String(isValidElement(item) && item.key != null ? item.key : index)));
  const expand = (
    <IconButton size="sm" label={focusViewLabel} onClick={onOpenFocusView}>
      <Icon name="expand" size={16} />
    </IconButton>
  );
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
      actions={count > 0 ? <Tooltip placement="left" content={focusViewLabel} shortcut={focusViewShortcut}>{expand}</Tooltip> : undefined}
    >
      {items.length > 0 ? (
        <ul ref={listRef} className="ds-waiting-list__items">
          {items.map((item, index) => {
            // Children.toArray keys each card, so a card that leaves closes its own slot and the others only move.
            const key = isValidElement(item) && item.key != null ? item.key : index;
            return (
              <li
                key={key}
                className={cx('ds-waiting-list__item', !initial.current?.has(String(key)) && 'ds-waiting-list__item--new')}
              >
                {item}
              </li>
            );
          })}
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
