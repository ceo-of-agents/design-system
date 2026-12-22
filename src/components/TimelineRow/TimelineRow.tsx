import { createContext, forwardRef, useContext, useId, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { PanelSection } from '../PanelSection/PanelSection';
import type { PanelSectionProps } from '../PanelSection/PanelSection';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Tooltip } from '../Tooltip/Tooltip';
import { useReasonAnnouncer } from '../_internal/reason';
import { cx, mergeRefs } from '../_internal/refs';
import { useTimelineKeys } from './useTimelineKeys';
import { useListMotion } from '../DepartmentRow/useListMotion';

export interface TimelineProps extends HTMLAttributes<HTMLDivElement> {
  /** A polite status read after a search, for example "3 topics found". Not drawn on screen. Leave it empty when there is nothing to announce. */
  status?: string;
  /** The period rows. */
  children: ReactNode;
}

const InTimeline = createContext(false);

/**
 * The timeline list: period rows with their topics, and the polite status region for search results. When its topics
 * have actions it is one Tab stop, walked with the arrow keys.
 */
export const Timeline = forwardRef<HTMLDivElement, TimelineProps>(function Timeline({ status, className, children, onFocus, onKeyDown, ...rest }, ref) {
  const root = useRef<HTMLDivElement>(null);
  const keys = useTimelineKeys(root);
  return (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      className={cx('ds-timeline', className)}
      onFocus={(event) => {
        onFocus?.(event);
        keys.onFocus(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        keys.onKeyDown(event);
      }}
    >
      <div role="status" className="ds-visually-hidden">
        {status}
      </div>
      <InTimeline.Provider value>{children}</InTimeline.Provider>
    </div>
  );
});

export interface TimelinePeriodProps extends Omit<PanelSectionProps, 'compact' | 'countKind' | 'countLabel' | 'actions'> {
  /** The meta after the title, range and count in words ("14 to 20 Dec, 3 topics"), in caption type and muted. When set, the bare `count` is not drawn. */
  meta?: string;
  /** A week row under its month: indented by one step. Leave it off for a month or any top-level period. */
  nested?: boolean;
  /** One line shown under the title only while the period is closed ("3 topics, mostly pricing"). Open, it goes: the topics say it. */
  closedSummary?: string;
  /** The topics show the result of a filter or a search: they appear and go at once (no enter, exit or glide) while the person types. */
  filtered?: boolean;
  /** The topics of this period (`TimelineTopic`). */
  children: ReactNode;
}

/** A period row: a compact Panel section header (chevron, label, count) with its topics in a list. */
export const TimelinePeriod = forwardRef<HTMLElement, TimelinePeriodProps>(function TimelinePeriod({ meta, nested = false, closedSummary, filtered = false, title, count, open, defaultOpen = true, onOpenChange, className, children, ...rest }, ref) {
  const motion = useListMotion<HTMLUListElement>(children, { filtered });
  const [inner, setInner] = useState(defaultOpen);
  const expanded = open ?? inner;
  return (
    <PanelSection
      {...rest}
      ref={ref}
      compact
      open={expanded}
      onOpenChange={(next) => {
        setInner(next);
        onOpenChange?.(next);
      }}
      title={
        meta || (closedSummary && !expanded) ? (
          <>
            {title} {meta ? <span className="ds-timeline-period__meta">{meta}</span> : null}
            {closedSummary && !expanded ? <span className="ds-timeline-period__summary">{closedSummary}</span> : null}
          </>
        ) : (
          title
        )
      }
      count={meta ? undefined : count}
      className={cx('ds-timeline-period', nested && 'ds-timeline-period--nested', className)}
    >
      <ul ref={motion.ref} className="ds-timeline-topics">
        {motion.children}
      </ul>
    </PanelSection>
  );
});

export interface TimelineTopicActions {
  /** Opens the topic's details. */
  onDetails: () => void;
  /** Accessible name of the details button ("Read the details: {title}"). */
  detailsLabel: string;
  /** Tooltip of the details button ("Read the details"). */
  detailsTooltip: string;
  /** Accessible name of the chat button ("Go to chat: {title}"). Pressing it calls the row's `onClick`. */
  goToChatLabel: string;
  /** Tooltip of the chat button and of the main area ("Go to chat"). */
  goToChatTooltip: string;
}

export interface TimelineTopicProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'children' | 'aria-current'> {
  /** The topic title. */
  title: string;
  /** One or two lines of summary. */
  summary?: string;
  /** The stale note, in full (for example "As of 3 Dec"). */
  asOf?: string;
  /** The topic in view: soft fill, a heavier label and `aria-current="location"`. */
  here?: boolean;
  /** The text a search matched. It is set in the heavier weight on the soft fill, in the title and the summary, and the row counts as found when the text is in it. */
  highlight?: string;
  /** Flashes the row once (the "found" flash) when the panel opens on this topic. Set it for that moment only; a one-frame highlight under reduced motion. */
  flash?: boolean;
  /** The topic's dates in caption type under the title ("14 to 20 Dec"). */
  dateRange?: string;
  /** Two buttons at the end of the title line, always visible: read the details, go to chat. The main area takes the chat tooltip. */
  actions?: TimelineTopicActions;
  /**
   * The topic has no messages in this chat: the reason, shown under the summary ("Not in this chat"). The main area and
   * the chat button stay focusable with `aria-disabled` and announce it when pressed; `onClick` is not called. The
   * details button still works.
   */
  unavailableReason?: string;
}

function marked(text: string, query: string | undefined): ReactNode {
  if (!query) return text;
  const lower = text.toLowerCase();
  const needle = query.toLowerCase();
  const out: ReactNode[] = [];
  let from = 0;
  for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, from)) {
    if (at > from) out.push(text.slice(from, at));
    out.push(
      <mark key={at} className="ds-timeline-topic__match">
        {text.slice(at, at + needle.length)}
      </mark>,
    );
    from = at + needle.length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out.length > 0 ? out : text;
}

/** A topic row: a button that moves the thread to that topic, with optional details and chat buttons beside it. It is a list item of its period. */
export const TimelineTopic = forwardRef<HTMLButtonElement, TimelineTopicProps>(function TimelineTopic(
  { title, summary, asOf, here = false, highlight, flash = false, dateRange, actions, unavailableReason, type = 'button', className, onClick, ...rest },
  ref,
) {
  const found = Boolean(highlight) && `${title} ${summary ?? ''}`.toLowerCase().includes((highlight as string).toLowerCase());
  const id = useId();
  const inList = useContext(InTimeline);
  const unavailable = Boolean(unavailableReason);
  const { announce, region } = useReasonAnnouncer(unavailableReason);
  const press: typeof onClick = unavailable ? () => announce() : onClick;
  // With buttons beside it the row is named by its title alone; the rest describes it.
  const named = Boolean(actions || unavailable) && rest['aria-label'] === undefined;
  const described = unavailable ? `${id}-reason` : [dateRange && `${id}-range`, summary && `${id}-summary`, asOf && `${id}-asof`].filter(Boolean).join(' ');
  const main = (
    <button
      {...rest}
      ref={ref}
      type={type}
      onClick={press}
      aria-current={here ? 'location' : undefined}
      aria-disabled={unavailable ? true : rest['aria-disabled']}
      aria-labelledby={named ? `${id}-title` : rest['aria-labelledby']}
      aria-describedby={named ? described || undefined : rest['aria-describedby']}
      className={cx('ds-timeline-topic', here && 'is-here', found && 'is-found', flash && 'is-flash', unavailable && 'is-unavailable', className)}
    >
      <span id={`${id}-title`} className="ds-timeline-topic__title">{marked(title, highlight)}</span>
      {dateRange ? <span id={`${id}-range`} className="ds-timeline-topic__range">{dateRange}</span> : null}
      {summary ? <span id={`${id}-summary`} className="ds-timeline-topic__summary">{marked(summary, highlight)}</span> : null}
      {asOf ? <span id={`${id}-asof`} className="ds-timeline-topic__asof">{asOf}</span> : null}
      {unavailable ? <span id={`${id}-reason`} className="ds-timeline-topic__reason">{unavailableReason}</span> : null}
    </button>
  );
  return (
    <li className={cx('ds-timeline-topics__item', actions && 'ds-timeline-topics__item--actions')}>
      {actions ? (
        <>
          <Tooltip content={unavailableReason ?? actions.goToChatTooltip} className="ds-timeline-topic__tip">
            {main}
          </Tooltip>
          <span className="ds-timeline-topic-actions">
            <Tooltip content={actions.detailsTooltip}>
              <IconButton size="sm" label={actions.detailsLabel} tabIndex={inList ? -1 : undefined} onClick={actions.onDetails}>
                <Icon name="expand" size={16} />
              </IconButton>
            </Tooltip>
            <Tooltip content={unavailableReason ?? actions.goToChatTooltip}>
              <IconButton
                size="sm"
                label={actions.goToChatLabel}
                tabIndex={inList ? -1 : undefined}
                aria-disabled={unavailable ? true : undefined}
                aria-describedby={unavailable ? `${id}-reason` : undefined}
                onClick={press}
              >
                <Icon name="chat" size={16} />
              </IconButton>
            </Tooltip>
          </span>
        </>
      ) : (
        main
      )}
      {region}
    </li>
  );
});
