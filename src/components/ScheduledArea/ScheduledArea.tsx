import { forwardRef, useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode, Ref } from 'react';
import { Button } from '../Button/Button';
import { EmptyState } from '../EmptyState/EmptyState';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { LinkButton } from '../Link/Link';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { OptionRow } from '../OptionRow/OptionRow';
import { Skeleton, SkeletonGroup } from '../Skeleton/Skeleton';
import { Spinner } from '../Spinner/Spinner';
import { TextInput } from '../TextInput/TextInput';
import { getFocusable } from '../_internal/focus-trap';
import { cx, mergeRefs } from '../_internal/refs';

/** A button that opens a menu. */
export interface ScheduledMenuAction {
  label: string;
  /** Accessible name of the menu. */
  menuLabel: string;
  items: MenuEntry[];
}

export interface ScheduledExample {
  id: string;
  label: string;
  description?: string;
  onClick: () => void;
}

export interface ScheduledEmpty {
  title: string;
  body?: string;
  /** One button, plain or opening a menu. It is filled only while the head has no `newMenu`. */
  action?: { label: string; onClick: () => void } | ScheduledMenuAction;
  /** Accessible name of the group of examples. */
  examplesLabel?: string;
  examples?: ScheduledExample[];
}

export interface ScheduledAreaProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children' | 'aria-label'> {
  /** Accessible name of the region. */
  label: string;
  /** The heading of the view. */
  title: string;
  /** Ref of the heading, which code can focus. */
  headingRef?: Ref<HTMLHeadingElement>;
  backLabel: string;
  onBack: () => void;
  /** The view's one filled button, a menu with the plus icon. */
  newMenu?: ScheduledMenuAction;
  /** Which account the tasks are on. */
  accountLine?: string;
  /** A control at the end of the account line (a `Select`). It comes after the search field in the Tab order. */
  filter?: ReactNode;
  /** When the tasks were read ("Checked at 09:12"). */
  checkedText?: string;
  /** Reads again. While `busy` only this button turns and it ignores presses; it keeps focus. */
  refresh?: { label: string; onClick: () => void; busy?: boolean };
  /** The sentence that stays beside the reading time. */
  checksNote?: string;
  /** Short lines under the reading time. */
  notes?: ReactNode[];
  /** Banners. */
  notices?: ReactNode;
  /** The search field above the groups. */
  search?: { label: string; value: string; onChange: (value: string) => void };
  /** Skeleton rows in place of the list. The head stays. */
  loading?: { label: string; rows?: 1 | 2 | 3 };
  /** Says that there is nothing yet, above any groups passed as children. */
  empty?: ScheduledEmpty;
  /** `ScheduledGroup`s. */
  children?: ReactNode;
  /** The last quiet line, with a link-styled button. */
  footer?: { text: string; linkLabel: string; onClick: () => void };
  /** Drawn in place of the list, under the back button (set `backLabel` to match). The list stays mounted and hidden, so it returns as it was. */
  detail?: ReactNode;
  /** Text of a polite live region that is always there ("Checked again"). */
  status?: string;
}

/**
 * The scheduled tasks, filling the main column of the app beside the side panel: a named region, not a dialog. It scrolls
 * by itself and responds to its own width.
 */
export const ScheduledArea = forwardRef<HTMLElement, ScheduledAreaProps>(function ScheduledArea(
  { label, title, headingRef, backLabel, onBack, newMenu, accountLine, filter, checkedText, refresh, checksNote, notes, notices, search, loading, empty, children, footer, detail, status, className, onScroll, ...rest },
  ref,
) {
  const hasDetail = Boolean(detail);
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const detailColumn = useRef<HTMLDivElement>(null);
  const scroll = useRef(0);
  const lastFocus = useRef<HTMLElement | null>(null);
  const hadDetail = useRef(hasDetail);

  // Into the detail: it starts at the top, and focus does not stay on a hidden row. Back: the list is where it was.
  useLayoutEffect(() => {
    if (hadDetail.current === hasDetail) return;
    hadDetail.current = hasDetail;
    const active = document.activeElement;
    if (hasDetail) {
      if (root.current) root.current.scrollTop = 0;
      if (list.current?.contains(active) && detailColumn.current) getFocusable(detailColumn.current)[0]?.focus();
    } else {
      if (root.current) root.current.scrollTop = scroll.current;
      if (!active || active === document.body) lastFocus.current?.focus({ preventScroll: true });
    }
  }, [hasDetail]);

  const back = (
    <Button variant="ghost" size="sm" leadingIcon={<Icon name="back" size={16} />} onClick={onBack}>
      {backLabel}
    </Button>
  );
  const action = empty?.action;
  const actionVariant = newMenu ? 'quiet' : 'primary';
  const examples = empty?.examples;

  return (
    <section
      {...rest}
      ref={mergeRefs(ref, root)}
      aria-label={label}
      className={cx('ds-scheduled', className)}
      onScroll={(event) => {
        onScroll?.(event);
        if (!hasDetail && event.target === event.currentTarget) scroll.current = event.currentTarget.scrollTop;
      }}
    >
      <div ref={list} className="ds-scheduled__column" hidden={hasDetail} onFocus={(event) => (lastFocus.current = event.target as HTMLElement)}>
        {/* The DOM order is the Tab order: back, New, refresh, search, filter. CSS places the filter on the account line. */}
        <div className="ds-scheduled__head">
          <div className="ds-scheduled__top">
            {back}
            <h2 ref={headingRef} tabIndex={-1} className="ds-scheduled__title">
              {title}
            </h2>
            {newMenu ? (
              <span className="ds-scheduled__new">
                <Menu
                  label={newMenu.menuLabel}
                  items={newMenu.items}
                  align="end"
                  trigger={
                    <Button variant="primary" leadingIcon={<Icon name="plus" size={16} />}>
                      {newMenu.label}
                    </Button>
                  }
                />
              </span>
            ) : null}
          </div>
          {accountLine ? <p className="ds-scheduled__account">{accountLine}</p> : null}
          {checkedText || refresh || checksNote ? (
            <div className="ds-scheduled__checked">
              {checkedText || refresh ? (
                <span className="ds-scheduled__reading">
                  {checkedText ? <span>{checkedText}</span> : null}
                  {refresh ? (
                    <IconButton size="sm" label={refresh.label} aria-busy={refresh.busy || undefined} aria-disabled={refresh.busy || undefined} onClick={refresh.busy ? undefined : refresh.onClick}>
                      {refresh.busy ? <Spinner size={16} delay={0} /> : <Icon name="sync" size={16} />}
                    </IconButton>
                  ) : null}
                </span>
              ) : null}
              {checksNote ? <span>{checksNote}</span> : null}
            </div>
          ) : null}
          {notes?.map((note, index) => (
            <p key={index} className="ds-scheduled__note">
              {note}
            </p>
          ))}
          {notices ? <div className="ds-scheduled__notices">{notices}</div> : null}
          {search && !loading ? (
            <TextInput variant="search" size="sm" className="ds-scheduled__search" aria-label={search.label} placeholder={search.label} value={search.value} onChange={(event) => search.onChange(event.target.value)} />
          ) : null}
          {filter ? <div className="ds-scheduled__filter">{filter}</div> : null}
        </div>
        {loading ? (
          <SkeletonGroup label={loading.label} className="ds-scheduled__loading">
            {Array.from({ length: loading.rows ?? 3 }, (_, index) => (
              <div key={index} className="ds-scheduled__skeleton">
                <Skeleton variant="circle" width="var(--size-avatar-28)" height="var(--size-avatar-28)" />
                <span className="ds-scheduled__skeleton-text">
                  <Skeleton variant="title" width="40%" />
                  <Skeleton variant="line" width="70%" />
                </span>
              </div>
            ))}
          </SkeletonGroup>
        ) : (
          <>
            {empty ? (
              <div className="ds-scheduled__empty">
                <EmptyState
                  variant="full"
                  headingLevel={3}
                  title={empty.title}
                  body={empty.body}
                  actionLabel={action && !('items' in action) ? action.label : undefined}
                  actionVariant={actionVariant}
                  onAction={action && !('items' in action) ? action.onClick : undefined}
                  actionSlot={
                    action && 'items' in action ? (
                      <Menu label={action.menuLabel} items={action.items} trigger={<Button variant={actionVariant}>{action.label}</Button>} />
                    ) : undefined
                  }
                />
                {examples && examples.length > 0 ? (
                  <div className="ds-scheduled__examples" role={empty.examplesLabel ? 'group' : undefined} aria-label={empty.examplesLabel}>
                    {examples.map((example) => (
                      <OptionRow key={example.id} plain label={example.label} description={example.description} onClick={example.onClick} />
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            {children}
          </>
        )}
        {footer ? (
          <p className="ds-scheduled__footer">
            <span>{footer.text}</span>
            <LinkButton onClick={footer.onClick}>{footer.linkLabel}</LinkButton>
          </p>
        ) : null}
      </div>
      {hasDetail ? (
        <div ref={detailColumn} className="ds-scheduled__column">
          <div>{back}</div>
          {detail}
        </div>
      ) : null}
      <div role="status" aria-live="polite" className="ds-visually-hidden">
        {status}
      </div>
    </section>
  );
});
