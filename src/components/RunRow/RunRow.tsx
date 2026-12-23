import { forwardRef, useId } from 'react';
import type { LiHTMLAttributes, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { StatusMark } from '../StatusMark/StatusMark';
import type { StatusTone } from '../StatusMark/StatusMark';
import { useOpenState } from '../_internal/controllable';
import { OutLink } from '../_internal/out-link';
import type { OutLinkData } from '../_internal/out-link';
import { PlainText } from '../_internal/plain-text';
import { cx } from '../_internal/refs';

export type RunLink = OutLinkData;

export interface RunSection {
  id: string;
  /** "Read", "Changed", "Unsure about". */
  label: string;
  items: { id: string; text: string; href?: string }[];
  /** Keeps a section with no items on screen, with these words ("Nothing"). Without it an empty section is not drawn. */
  emptyLabel?: string;
}

interface OpenedRun {
  /** Names the opened region ("What the run reported"). */
  heading: string;
  /** Heading level of `heading`. Default 4. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** One line beside the status, also while closed. */
  summary?: string;
  links?: RunLink[];
  /** The quiet last line ("Recorded in the org ..."), with its link. */
  recorded?: { text: string; link?: RunLink };
}

export type RunDetail =
  /** A report in the expected form. */
  | (OpenedRun & { kind: 'report'; sections: RunSection[] })
  /**
   * A final message in another form, quoted as plain text and never parsed. It has no summary line while closed: the row
   * shows only day, time and result.
   */
  | (OpenedRun & { kind: 'quote'; text: string; summary?: never })
  /** A row that does not open: no report, a report that cannot be read, or a run that is not confirmed. */
  | { kind: 'closed'; note?: string; link?: RunLink };

export interface RunRowProps extends Omit<LiHTMLAttributes<HTMLLIElement>, 'children'> {
  /** Day and time ("Today, 08:30"). */
  when: string;
  status: { tone: StatusTone; label: string };
  run: RunDetail;
  /** Said after every link that opens outside the app ("opens in the browser"). */
  externalHint?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function Sections({ sections, externalHint }: { sections: RunSection[]; externalHint?: string }) {
  const shown = sections.filter((section) => section.items.length > 0 || section.emptyLabel);
  if (shown.length === 0) return null;
  return (
    <dl className="ds-run__sections">
      {shown.map((section) => (
        <div key={section.id} className="ds-run__section">
          <dt>{section.label}</dt>
          <dd>
            {section.items.length === 0 ? (
              section.emptyLabel
            ) : (
              <ul>
                {section.items.map((item) => (
                  <li key={item.id}>{item.href ? <OutLink label={item.text} href={item.href} externalHint={externalHint} /> : item.text}</li>
                ))}
              </ul>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** One run in a list: day and time and the result in words, and, when there is something to read, a row that opens. */
export const RunRow = forwardRef<HTMLLIElement, RunRowProps>(function RunRow(
  { when, status, run, externalHint, open, defaultOpen = false, onOpenChange, className, ...rest },
  ref,
) {
  const base = useId();
  const [expanded, setExpanded] = useOpenState(open, defaultOpen, onOpenChange);
  const mark: ReactNode = <StatusMark tone={status.tone} className="ds-run__status">{status.label}</StatusMark>;

  if (run.kind === 'closed') {
    return (
      <li {...rest} ref={ref} className={cx('ds-run', className)}>
        <div className="ds-run__head">
          <span className="ds-run__chevron" aria-hidden="true" />
          <span className="ds-run__when">{when}</span>
          {mark}
          {run.note || run.link ? (
            <div className="ds-run__summary">
              {run.note ? <span>{run.note}</span> : null}
              {run.link ? <OutLink {...run.link} externalHint={externalHint} /> : null}
            </div>
          ) : null}
        </div>
      </li>
    );
  }

  const { heading, headingLevel = 4, summary, links = [], recorded } = run;
  const Heading = `h${headingLevel}` as const;
  const bodyId = `${base}-body`;
  const whenId = `${base}-when`;
  const headingId = `${base}-heading`;
  return (
    <li {...rest} ref={ref} className={cx('ds-run', expanded && 'is-open', className)}>
      <button type="button" className="ds-run__head ds-run__toggle" aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(!expanded)}>
        <span className="ds-run__chevron" aria-hidden="true">
          <Icon name="chevron-down" size={16} />
        </span>
        <span id={whenId} className="ds-run__when">
          {when}
        </span>{' '}
        {mark}{' '}
        {summary ? <span className="ds-run__summary">{summary}</span> : null}
      </button>
      <div className="ds-run__fold" id={bodyId} {...(expanded ? {} : { inert: '' })}>
        <div className="ds-run__clip">
          <div className="ds-run__body" role="group" aria-labelledby={`${whenId} ${headingId}`}>
            <Heading id={headingId} className="ds-run__heading">
              {heading}
            </Heading>
            {run.kind === 'report' ? (
              <Sections sections={run.sections} externalHint={externalHint} />
            ) : (
              <blockquote className="ds-run__quote">
                <PlainText text={run.text} />
              </blockquote>
            )}
            {links.length > 0 ? (
              <div className="ds-run__links">
                {links.map((link) => (
                  <OutLink key={link.label} {...link} externalHint={externalHint} />
                ))}
              </div>
            ) : null}
            {recorded ? (
              <p className="ds-run__recorded">
                <span>{recorded.text}</span>
                {recorded.link ? <OutLink {...recorded.link} externalHint={externalHint} /> : null}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
});
