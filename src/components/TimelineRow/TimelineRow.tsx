import { forwardRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { PanelSection } from '../PanelSection/PanelSection';
import type { PanelSectionProps } from '../PanelSection/PanelSection';
import { cx } from '../_internal/refs';
import { useListMotion } from '../DepartmentRow/useListMotion';

export interface TimelineProps extends HTMLAttributes<HTMLDivElement> {
  /** A polite status read after a search, for example "3 topics found". Not drawn on screen. Leave it empty when there is nothing to announce. */
  status?: string;
  /** The period rows. */
  children: ReactNode;
}

/** The timeline list: period rows with their topics, and the polite status region for search results. */
export const Timeline = forwardRef<HTMLDivElement, TimelineProps>(function Timeline({ status, className, children, ...rest }, ref) {
  return (
    <div {...rest} ref={ref} className={cx('ds-timeline', className)}>
      <div role="status" className="ds-visually-hidden">
        {status}
      </div>
      {children}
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

/** A topic row: a button that moves the thread to that topic. It is a list item of its period. */
export const TimelineTopic = forwardRef<HTMLButtonElement, TimelineTopicProps>(function TimelineTopic(
  { title, summary, asOf, here = false, highlight, flash = false, dateRange, type = 'button', className, ...rest },
  ref,
) {
  const found = Boolean(highlight) && `${title} ${summary ?? ''}`.toLowerCase().includes((highlight as string).toLowerCase());
  return (
    <li className="ds-timeline-topics__item">
      <button
        {...rest}
        ref={ref}
        type={type}
        aria-current={here ? 'location' : undefined}
        className={cx('ds-timeline-topic', here && 'is-here', found && 'is-found', flash && 'is-flash', className)}
      >
        <span className="ds-timeline-topic__title">{marked(title, highlight)}</span>
        {dateRange ? <span className="ds-timeline-topic__range">{dateRange}</span> : null}
        {summary ? <span className="ds-timeline-topic__summary">{marked(summary, highlight)}</span> : null}
        {asOf ? <span className="ds-timeline-topic__asof">{asOf}</span> : null}
      </button>
    </li>
  );
});
