import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Dialog } from '../Dialog/Dialog';
import { Button } from '../Button/Button';
import { FilterStatusContent } from '../FilterStatus/FilterStatus';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Radio, RadioGroup } from '../Radio/Radio';
import { TextInput } from '../TextInput/TextInput';
import { Tooltip } from '../Tooltip/Tooltip';
import { PickedUpRow } from '../TopicLink/TopicLink';
import type { PickedUpRowProps } from '../TopicLink/TopicLink';
import { useReasonAnnouncer } from '../_internal/reason';
import { cx, mergeRefs } from '../_internal/refs';

export interface TimelineRailPeriod {
  id: string;
  /** The date label, always drawn on one line: the parts are joined with a space ("14" + "Dec" is "14 Dec", "Q4" + "2026" is "Q4 2026"). */
  label: [string] | [string, string];
  /** Accessible name: "{name}, {count}. Open the timeline on this period". */
  ariaLabel: string;
  /** Tooltip body for the period (name, summary, meta). */
  tooltip?: ReactNode;
  /** The period that holds the topic in view. */
  current?: boolean;
}

export interface TimelineRailProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Names the rail ("Chat timeline"). */
  label: string;
  /** At most 6 periods, newest first. */
  periods: TimelineRailPeriod[];
  /**
   * Called with the period id on every press of a date button, whether the panel is open or closed. The app jumps to
   * that period and decides whether to open the panel or keep it open. Pressing empty rail space does nothing.
   */
  onSelectPeriod?: (periodId: string) => void;
  /** Called with the period id when a date button is pressed while the panel is closed (kept for older callers; prefer `onSelectPeriod`). */
  onOpen?: (periodId: string) => void;
  /** Accessible name of the toggle while the panel is closed ("Open timeline (Cmd+J)"). */
  openLabel: string;
  /** Accessible name of the toggle while the panel is open ("Close timeline (Cmd+J)"). */
  closeLabel: string;
  /** The shortcut for `aria-keyshortcuts` ("Meta+J"). */
  expandShortcut?: string;
  /** The panel is open: the toggle points left. The date buttons stay live so the app can jump between periods. */
  open?: boolean;
  /** Id of the panel, for `aria-controls`. */
  panelId?: string;
  /** Called by the toggle, in both states. The app opens or closes the panel. */
  onToggle?: () => void;
}

/** The timeline rail (`size.timeline.rail`): one toggle at the top, then up to 6 period buttons as plain text. Only the toggle and the date buttons act; the empty rail does nothing. */
export const TimelineRail = forwardRef<HTMLElement, TimelineRailProps>(function TimelineRail(
  { label, periods, onSelectPeriod, onOpen, openLabel, closeLabel, expandShortcut, open: panelOpen = false, panelId, onToggle, className, ...rest },
  ref,
) {
  const list = useRef<HTMLUListElement | null>(null);
  const rail = useRef<HTMLElement | null>(null);
  const shown = periods.slice(0, 6);
  // Roving tabindex: one Tab stop on the period list, on the current period (else the last). The toggle is the first stop, outside the list.
  const [active, setActive] = useState<string | undefined>(undefined);
  const home = shown.find((p) => p.current)?.id ?? shown[shown.length - 1]?.id;
  const tabStop = active && shown.some((p) => p.id === active) ? active : home;
  const opener = useRef<string | null>(null);
  const wasOpen = useRef(panelOpen);
  const select = (id: string) => {
    opener.current = id;
    onSelectPeriod?.(id);
    if (!panelOpen) onOpen?.(id);
  };
  const onKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>('button') ?? []);
    const index = items.findIndex((item) => item === document.activeElement);
    let target: HTMLElement | undefined;
    if (event.key === 'ArrowUp') target = items[Math.max(0, index - 1)];
    else if (event.key === 'ArrowDown') target = items[Math.min(items.length - 1, index + 1)];
    else if (event.key === 'Home') target = items[0];
    else if (event.key === 'End') target = items[items.length - 1];
    if (target) {
      event.preventDefault();
      target.focus();
    }
  };
  useEffect(() => {
    const el = rail.current;
    if (!panelOpen && wasOpen.current && (!document.activeElement || document.activeElement === document.body)) {
      // The panel closed: focus returns to the rail button that opened it.
      const key = opener.current;
      const target = key && key !== 'toggle' ? el?.querySelector<HTMLElement>(`[data-period="${CSS.escape(key)}"]`) : null;
      (target ?? el?.querySelector<HTMLElement>('.ds-tl-rail__toggle'))?.focus();
    }
    wasOpen.current = panelOpen;
  }, [panelOpen]);
  const button = (p: TimelineRailPeriod) => (
    <button
      type="button"
      data-period={p.id}
      tabIndex={p.id === tabStop ? 0 : -1}
      className="ds-tl-rail__period"
      aria-current={p.current ? 'true' : undefined}
      aria-label={p.ariaLabel}
      onFocus={() => setActive(p.id)}
      onClick={() => select(p.id)}
    >
      <span className="ds-tl-rail__line" aria-hidden="true">{p.label.join(' ')}</span>
    </button>
  );
  return (
    <aside
      {...rest}
      ref={mergeRefs(ref, rail)}
      aria-label={label}
      className={cx('ds-tl-rail', className)}
    >
      <IconButton
        size="md"
        label={panelOpen ? closeLabel : openLabel}
        aria-expanded={panelOpen}
        aria-controls={panelId}
        aria-keyshortcuts={expandShortcut}
        className="ds-tl-rail__toggle"
        onClick={() => {
          opener.current = 'toggle';
          onToggle?.();
        }}
      >
        <Icon name={panelOpen ? 'chevron-left' : 'chevron-right'} size={16} />
      </IconButton>
      <hr className="ds-tl-rail__rule" />
      <ul ref={list} className="ds-tl-rail__list" onKeyDown={onKey}>
        {shown.map((p) => (
          <li key={p.id}>
            {p.tooltip ? (
              <Tooltip content={p.tooltip} placement="right" describes>
                {button(p)}
              </Tooltip>
            ) : (
              button(p)
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
});

export interface TimelinePanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** Names the region ("Timeline"). */
  label: string;
  /** Visible heading (usually the same as `label`). */
  title: string;
  /** Called by Esc and by a click on the overlay scrim. The visible toggle lives in `TimelineRail`. */
  onClose?: () => void;
  /** The shortcut, plain muted text on the right ("Cmd+J"). */
  shortcut?: string;
  /** Search input label and placeholder ("Search the whole chat"). */
  searchLabel: string;
  query: string;
  onQueryChange?: (query: string) => void;
  /** Accessible name of the clear button ("Clear search"). */
  clearLabel: string;
  /** Filters of the list, under the search and outside the scrolling body (for example a `StreamFilter`). */
  filters?: ReactNode;
  /** Polite status line under the search ("3 topics found"). */
  searchStatus?: string;
  /**
   * A link right after the status text ("Show all"), drawn only while there is text; it is not part of what is
   * announced. The link may go away when pressed, so `onAction` should move focus, for example to the "All" chip.
   */
  searchStatusAction?: { label: string; onAction: () => void };
  /** Overlay look: edge and shadow, drawn over the chat, with a scrim behind it. A click on the scrim calls `onClose`. */
  overlay?: boolean;
  /** Id of an element inside the panel (for example a `TimelinePeriod` `id`) that takes focus when the panel opens: the first button inside it, or the element itself. Leave it out to keep focus where it is. */
  initialFocusId?: string;
  /** The tree (`Timeline` with `TimelinePeriod`s) or the search hits. */
  children?: ReactNode;
  /** Pass buttons under the tree ("Redo topics with the new rules"). */
  passes?: Array<{ id: string; label: string; onPress?: () => void }>;
}

/** The 360 px timeline panel: head with heading and shortcut, a search, the results or the tree, and the passes. */
export const TimelinePanel = forwardRef<HTMLDivElement, TimelinePanelProps>(function TimelinePanel(
  { label, title, onClose, shortcut, searchLabel, query, onQueryChange, clearLabel, filters, searchStatus, searchStatusAction, overlay = false, initialFocusId, children, passes, className, onKeyDown, ...rest },
  ref,
) {
  const input = useRef<HTMLInputElement | null>(null);
  const panelEl = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!initialFocusId) return;
    const target = panelEl.current?.querySelector<HTMLElement>(`#${CSS.escape(initialFocusId)}`);
    if (!target) return;
    const focusable = target.matches('button, [href], input, [tabindex]') ? target : target.querySelector<HTMLElement>('button, [href], input, [tabindex]');
    focusable?.focus();
  }, [initialFocusId]);
  const panel = (
    <div
      {...rest}
      ref={mergeRefs(ref, panelEl)}
      role="region"
      aria-label={label}
      className={cx('ds-tl-panel', overlay && 'ds-tl-panel--overlay', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented && event.key === 'Escape') onClose?.();
      }}
    >
      <div className="ds-tl-panel__head">
        <h2 className="ds-tl-panel__title">{title}</h2>
        {shortcut ? <span className="ds-tl-panel__shortcut">{shortcut}</span> : null}
      </div>
      <div className="ds-tl-panel__search">
        <TextInput
          ref={input}
          variant="search"
          size="sm"
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={query}
          onChange={(event) => onQueryChange?.(event.target.value)}
        />
        {query ? (
          <IconButton
            size="xs"
            label={clearLabel}
            className="ds-tl-panel__clear"
            onClick={() => {
              onQueryChange?.('');
              input.current?.focus();
            }}
          >
            <Icon name="close" size={12} />
          </IconButton>
        ) : null}
      </div>
      {filters ? <div className="ds-tl-panel__filters">{filters}</div> : null}
      <p className="ds-tl-panel__status">
        <FilterStatusContent text={searchStatus} action={searchStatusAction} />
      </p>
      <div className="ds-tl-panel__body">
        {children}
        {passes && passes.length > 0 ? (
          <div className="ds-tl-panel__passes">
            {passes.map((p) => (
              <button key={p.id} type="button" className="ds-tl-pass" onClick={p.onPress}>
                {p.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
  if (!overlay) return panel;
  return (
    <>
      <div aria-hidden="true" className="ds-tl-scrim" onClick={() => onClose?.()} />
      {panel}
    </>
  );
});

export interface TimelineHitProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'title' | 'children'> {
  /** Topic title; pass matches in `<mark>`. */
  title: ReactNode;
  /** Where line ("Chat, 12 Dec"). */
  where: string;
  /** Snippet of up to 3 lines; the author prefix in strong, matches in `<mark>`. */
  snippet?: ReactNode;
  onClick?: () => void;
}

/** One search hit: a row button with title, where line and snippet. A click jumps to the message. */
export const TimelineHit = forwardRef<HTMLButtonElement, TimelineHitProps>(function TimelineHit(
  { title, where, snippet, className, ...rest },
  ref,
) {
  return (
    <button {...rest} ref={ref} type="button" className={cx('ds-tl-hit', className)}>
      <span className="ds-tl-hit__title">{title}</span>
      <span className="ds-tl-hit__where">{where}</span>
      {snippet ? <span className="ds-tl-hit__snippet">{snippet}</span> : null}
    </button>
  );
});

export interface ChapterCardProps {
  open: boolean;
  onClose: () => void;
  /** Chapter title: also the dialog label. */
  title: string;
  closeLabel: string;
  /** "Opened 3 Dec" and, when different, "Updated 14 Dec". */
  meta: string[];
  /** The summary paragraph, or the empty line ("No summary is saved for this chapter yet."). */
  summary: ReactNode;
  /** Heading and paragraph of "Where it stands". */
  standsHeading?: string;
  stands?: ReactNode;
  /** Heading and list of "Still open". */
  openHeading?: string;
  stillOpen?: string[];
  /** "This card has problems:" and the plain sentences. */
  problemsLabel?: string;
  problems?: string[];
  /** Footer actions: a ghost "Go to chat" (drawn when `showLabel` is set; pass it for every topic) and primary "Resume". */
  showLabel?: string;
  onShow?: () => void;
  /**
   * The topic has no messages in this chat: the reason, shown beside the ghost button ("Not in this chat"). The button
   * stays focusable with `aria-disabled`, announces the reason when pressed and does not call `onShow`.
   */
  showDisabledReason?: string;
  /** The "Picked up from" row at the end of the body. */
  pickedUp?: PickedUpRowProps;
  resumeLabel: string;
  onResume?: () => void;
  /** Draw in place, for documentation. */
  inline?: boolean;
}

/** The chapter card: a small dialog with the chapter's summary, where it stands and what is still open. */
export function ChapterCard({
  open, onClose, title, closeLabel, meta, summary, standsHeading, stands, openHeading, stillOpen, problemsLabel, problems,
  showLabel, onShow, showDisabledReason, pickedUp, resumeLabel, onResume, inline,
}: ChapterCardProps) {
  const reasonId = useId();
  const { announce, region } = useReasonAnnouncer(showDisabledReason);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      closeLabel={closeLabel}
      size="sm"
      inline={inline}
      actions={
        <>
          {showLabel && showDisabledReason ? (
            <span id={reasonId} className="ds-chapter-card__reason">
              {showDisabledReason}
            </span>
          ) : null}
          {showLabel ? (
            <Button
              variant="ghost"
              className="ds-chapter-card__go"
              aria-disabled={showDisabledReason ? true : undefined}
              aria-describedby={showDisabledReason ? reasonId : undefined}
              onClick={showDisabledReason ? announce : onShow}
            >
              {showLabel}
            </Button>
          ) : null}
          <Button variant="primary" onClick={onResume}>
            {resumeLabel}
          </Button>
        </>
      }
    >
      <div className="ds-chapter-card">
        <p className="ds-chapter-card__meta">{meta.join(' ')}</p>
        <p className="ds-chapter-card__summary">{summary}</p>
        {standsHeading ? (
          <section>
            <h3 className="ds-chapter-card__h">{standsHeading}</h3>
            <p>{stands}</p>
          </section>
        ) : null}
        {openHeading && stillOpen && stillOpen.length > 0 ? (
          <section>
            <h3 className="ds-chapter-card__h">{openHeading}</h3>
            <ul>
              {stillOpen.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}
        {pickedUp ? <PickedUpRow {...pickedUp} /> : null}
        {region}
        {problems && problems.length > 0 ? (
          <section>
            <p className="ds-chapter-card__h">{problemsLabel}</p>
            <ul>
              {problems.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </Dialog>
  );
}

export interface BackfillDialogProps {
  open: boolean;
  onClose: () => void;
  /** "Find chapters in your earlier chat", or a pass title. */
  title: string;
  closeLabel: string;
  /** The offer sentence, find mode only. */
  offer?: string;
  /** The visually hidden legend of the range group ("What to read"). */
  rangeLabel: string;
  ranges: Array<{ value: string; label: string }>;
  range: string;
  onRangeChange?: (value: string) => void;
  /** The estimate sentence, "Estimating", or "There is nothing to read in this range.". */
  estimate?: ReactNode;
  /** `true` while the estimate is being worked out: the sentence is muted. */
  estimating?: boolean;
  /** The muted range line ("From 1 Nov to 14 Dec."). */
  rangeText?: string;
  /** A problem line, `role="alert"`. */
  problem?: string;
  /** Find mode only. */
  dontAskLabel?: string;
  onDontAsk?: () => void;
  notNowLabel: string;
  startLabel: string;
  /** Disabled until the estimate has messages. */
  startDisabled?: boolean;
  onStart?: () => void;
  /** Draw in place, for documentation. */
  inline?: boolean;
}

/** The dialog that offers to read the earlier chat and group it by topic. The dialog has no progress: Start closes it and the banner takes over. */
export function BackfillDialog({
  open, onClose, title, closeLabel, offer, rangeLabel, ranges, range, onRangeChange, estimate, estimating = false, rangeText, problem,
  dontAskLabel, onDontAsk, notNowLabel, startLabel, startDisabled = false, onStart, inline,
}: BackfillDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      closeLabel={closeLabel}
      size="sm"
      inline={inline}
      actions={
        <>
          {dontAskLabel ? (
            <Button variant="ghost" className="ds-backfill__dont" onClick={onDontAsk}>
              {dontAskLabel}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            {notNowLabel}
          </Button>
          <Button variant="primary" disabled={startDisabled} onClick={onStart}>
            {startLabel}
          </Button>
        </>
      }
    >
      <div className="ds-backfill">
        {offer ? <p>{offer}</p> : null}
        <RadioGroup name="backfill-range" aria-label={rangeLabel} value={range} onValueChange={onRangeChange}>
          {ranges.map((item) => (
            <Radio key={item.value} value={item.value} label={item.label} />
          ))}
        </RadioGroup>
        <div role="status" aria-live="polite" className="ds-backfill__estimate">
          {estimate ? <p className={cx(estimating && 'ds-backfill__muted')}>{estimate}</p> : null}
          {rangeText ? <p className="ds-backfill__muted">{rangeText}</p> : null}
        </div>
        {problem ? (
          <p role="alert" className="ds-backfill__problem">
            <Icon name="alert" size={12} /> {problem}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
