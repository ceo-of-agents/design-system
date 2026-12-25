import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Chip } from '../Chip/Chip';
import type { DispatchState } from '../DispatchIndicator/DispatchIndicator';
import { useListMotion } from '../DepartmentRow/useListMotion';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { StatusMark } from '../StatusMark/StatusMark';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx, mergeRefs } from '../_internal/refs';
import { useFitCut } from './useFitCut';

/** What kind of work a line is. The app decides it; `other` is any kind that has its own name. */
export type ProcessKind = 'worker' | 'reader' | 'scheduled' | 'observer' | 'other';

/** The icon of each kind. These icons say a kind of work: never use them for an action. */
export const processIcons: Record<ProcessKind, IconName> = {
  worker: 'pencil',
  reader: 'glasses',
  scheduled: 'clock',
  observer: 'hat-glasses',
  other: 'briefcase',
};

export interface ProcessLineProps {
  /** The icon before the title. None: no icon (a department's own run). */
  kind?: ProcessKind;
  /** The kind in words ("Worker"): in the tooltip, in the button's name and, without a button, as text for screen readers. */
  kindLabel?: string;
  /** Visible words before the model, for the kind `other`. */
  agentName?: string;
  /** What is being done: up to two lines, then an ellipsis. */
  title: string;
  /** Mark and word, for a first level line only. */
  state?: { tone: DispatchState; label: string };
  /** The model family ("Sonnet"). */
  model?: string;
  /** The model with its version ("Sonnet 5.6"): the tooltip, and `showKind="full"`. */
  fullModel?: string;
  /** Elapsed or ended time. It is not part of the button's name. */
  time?: string;
  /** What it is doing now, as a whole sentence ("Now: running the tests"). In the tooltip; drawn in a wide side panel. */
  now?: string;
  /** A warning under the line ("May be stuck: 14 min quiet"). */
  hint?: string;
  /** Extra words at the end of the tooltip. */
  tooltip?: ReactNode;
  /** Title colour: `run` primary (default), `helper` secondary. */
  level?: 'run' | 'helper';
  /**
   * The kind is written first on the second line, with the model in this form. For places where the line has no tooltip of
   * its own (the running work sheet, a tooltip): no tooltip, the title is never cut and the time is read.
   */
  showKind?: 'family' | 'full';
  /** With it, the title and the line under it are one button. */
  onOpen?: () => void;
  /** Name of the button. Default: title, state, agent name, model, kind, helpers. */
  ariaLabel?: string;
  /** How many helpers it has ("2 helpers"), for the button's name. */
  helpersCount?: string;
  className?: string;
}

interface LineProps extends ProcessLineProps {
  /** `now` stays in the tooltip only: the helpers under the line say it. */
  noNowLine?: boolean;
  buttonClassName?: string;
  titleClassName?: string;
}

const words = (...parts: Array<string | undefined>) => parts.filter(Boolean).join(', ');

/** The line itself, with the hooks its list needs. Not exported from the package. */
export function Line({
  kind, kindLabel, agentName, title, state, model, fullModel, time, now, hint, tooltip, level = 'run', showKind, onOpen, ariaLabel,
  helpersCount, className, noNowLine, buttonClassName, titleClassName,
}: LineProps) {
  const whoRef = useFitCut<HTMLSpanElement>();
  // For `other` the agent name is the kind in words: it is not said twice.
  const kindIsName = kind === 'other' && Boolean(agentName);
  const who = words(showKind && !kindIsName ? kindLabel : undefined, agentName, showKind === 'full' ? (fullModel ?? model) : model);
  // A line without a button has no accessible name of its own: the kind is read before the title.
  const spokenKind = !onOpen && !showKind && !kindIsName && kindLabel !== title ? kindLabel : undefined;
  const details = words(state?.label, agentName, model, kindIsName || kindLabel === title ? undefined : kindLabel, helpersCount);
  const name = ariaLabel ?? (details ? `${title}${/[.!?…]$/.test(title) ? '' : '.'} ${details}` : title);
  const body = (
    <>
      <span className={cx('ds-process__title', titleClassName)}>
        {spokenKind ? <span className="ds-visually-hidden">{`${spokenKind}: `}</span> : null}
        {title}
      </span>
      {state || who || time ? (
        <span className="ds-process__meta">
          {state ? (
            <StatusMark tone={state.tone} className="ds-process__state">
              {state.label}
            </StatusMark>
          ) : null}
          {who ? <span ref={whoRef} className="ds-process__who">{state ? `, ${who}` : who}</span> : null}
          {time ? (
            <span className="ds-process__time" aria-hidden={showKind ? undefined : true}>
              {state || who ? `, ${time}` : time}
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  );
  const line = (
    <span
      className={cx('ds-process', `ds-process--${level}`, !kind && 'ds-process--no-icon', showKind && 'ds-process--show-kind', className)}
      data-kind={kind}
    >
      {kind ? (
        <span className="ds-process__icon" aria-hidden="true">
          <Icon name={processIcons[kind]} size={16} />
        </span>
      ) : null}
      <span className="ds-process__main">
        {onOpen ? (
          <button type="button" className={cx('ds-process__press', 'ds-process__button', buttonClassName)} aria-label={name} onClick={onOpen}>
            {body}
          </button>
        ) : (
          <span className="ds-process__press">{body}</span>
        )}
        {now && !noNowLine ? <span className="ds-process__now">{now}</span> : null}
        {hint ? (
          <Chip tone="warning" icon="alert" className="ds-process__hint">
            {hint}
          </Chip>
        ) : null}
      </span>
    </span>
  );
  if (showKind) return line;
  const kindAndModel = words(kindLabel, fullModel ?? model);
  return (
    <Tooltip
      className="ds-process-anchor"
      content={
        <>
          <span className="ds-process__tip-line">{title}</span>
          {kindAndModel ? <span className="ds-process__tip-line">{kindAndModel}</span> : null}
          {now ? <span className="ds-process__tip-line">{now}</span> : null}
          {tooltip ? <span className="ds-process__tip-line">{tooltip}</span> : null}
        </>
      }
    >
      {line}
    </Tooltip>
  );
}

/**
 * One line of running work: the icon of its kind, what is being done (up to two lines) and, under it, state or model and time.
 * The same shape for runs, helpers and scheduled trials. One tooltip for the whole line.
 */
export function ProcessLine(props: ProcessLineProps) {
  return <Line {...props} />;
}

export interface ProcessLineItem extends ProcessLineProps {
  id: string;
}

export interface ProcessLineListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  /** Names the list ("Helpers of Sam"). */
  label: string;
  /** Lines, oldest first. Nothing is drawn when there are none. */
  items: ProcessLineItem[];
  /** For every line: see `ProcessLine`. */
  showKind?: 'family' | 'full';
}

/** A list of helper lines, 8 px apart, with the line motion. */
export const ProcessLineList = forwardRef<HTMLUListElement, ProcessLineListProps>(function ProcessLineList(
  { label, items, showKind, className, ...rest },
  ref,
) {
  const motion = useListMotion<HTMLUListElement>(
    items.map(({ id, ...item }) => (
      <li key={id} className="ds-process-list__item">
        <Line level="helper" showKind={showKind} {...item} />
      </li>
    )),
  );
  if (items.length === 0) return null;
  return (
    <ul {...rest} ref={mergeRefs(ref, motion.ref)} aria-label={label} className={cx('ds-process-list', className)}>
      {motion.children}
    </ul>
  );
});
