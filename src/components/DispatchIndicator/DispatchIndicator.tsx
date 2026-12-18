import { forwardRef, useId, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Dot } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';
import { trapTab, useFocusTrap, useInertBackground } from '../_internal/focus-trap';
import { usePresence } from '../_internal/motion';

export type DispatchState = 'working' | 'done' | 'failed' | 'stopped' | 'unknown';

export interface DispatchItem {
  id: string;
  state: DispatchState;
  /** The word for the state ("Working", "Done", "Failed", "Stopped", "Unknown"). */
  stateLabel: string;
  /** What the task is. */
  description: string;
  /** Elapsed or ended time ("2 min"). */
  time: string;
  /** Tooltip words; for Unknown, say the app lost track and what to do. */
  tooltip?: ReactNode;
}

/** The dispatch mark: working is the teal Dot (breathing), done a check, failed an alert, stopped a square, unknown a question mark. Always beside its word. */
export function DispatchMark({ state, className }: { state: DispatchState; className?: string }) {
  if (state === 'working') return <Dot className={cx('ds-dispatch-mark', className)} />;
  return (
    <span aria-hidden="true" className={cx('ds-dispatch-mark', `ds-dispatch-mark--${state}`, className)}>
      {state === 'done' ? <Icon name="check" size={12} /> : null}
      {state === 'failed' ? <Icon name="alert" size={12} /> : null}
      {state === 'unknown' ? '?' : null}
    </span>
  );
}

export interface DispatchListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  /** Names the list ("Tasks dispatched to Sam"). */
  label: string;
  /** Rows, oldest first. Nothing is drawn when there are none. */
  items: DispatchItem[];
  /** Called with the item when its button is pressed (opens the running work sheet). */
  onOpen?: (item: DispatchItem) => void;
}

/** The dispatch rows under a department row: mark, then one text button "{state}: {description}, {time}". */
export const DispatchList = forwardRef<HTMLUListElement, DispatchListProps>(function DispatchList(
  { label, items, onOpen, className, ...rest },
  ref,
) {
  if (items.length === 0) return null;
  return (
    <ul {...rest} ref={ref} aria-label={label} className={cx('ds-dispatch-list', className)}>
      {items.map((item) => {
        const button = (
          <button type="button" className="ds-dispatch-row__button" onClick={() => onOpen?.(item)}>
            <span className="ds-dispatch-row__text">{`${item.stateLabel}: ${item.description}`}</span>
            <span className="ds-dispatch-row__time">{`, ${item.time}`}</span>
          </button>
        );
        return (
          <li key={item.id} className={cx('ds-dispatch-row', `ds-dispatch-row--${item.state}`)}>
            <DispatchMark state={item.state} />
            {item.tooltip ? <Tooltip content={item.tooltip}>{button}</Tooltip> : button}
          </li>
        );
      })}
    </ul>
  );
});

export interface HelpersBlockProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Names the section ("Helpers of Robin"). */
  label: string;
  /** The head line ("Robin: 2 helpers working"). It is a polite status. */
  head: string;
  /** Whether any helper still works (the mark is the Dot, else a check). */
  working?: boolean;
  items: DispatchItem[];
  onOpen?: (item: DispatchItem) => void;
  /** Label of the list inside ("Helpers"). */
  listLabel: string;
}

/** The Helpers block of the side panel: a status head and the same dispatch rows. Hide it a short time after the helpers end. */
export const HelpersBlock = forwardRef<HTMLElement, HelpersBlockProps>(function HelpersBlock(
  { label, head, working = true, items, onOpen, listLabel, className, ...rest },
  ref,
) {
  return (
    <section {...rest} ref={ref} aria-label={label} className={cx('ds-helpers', className)}>
      <p role="status" className="ds-helpers__head">
        <DispatchMark state={working ? 'working' : 'done'} />
        <span>{head}</span>
      </p>
      <DispatchList label={listLabel} items={items} onOpen={onOpen} />
    </section>
  );
});

export interface RunningWorkSheetProps {
  open: boolean;
  onClose: () => void;
  /** Dialog label and heading ("Running work"). */
  title: string;
  /** Label of the Back button ("Back"). */
  backLabel: string;
  /** Heading and text of the task section. */
  taskHeading: string;
  /** The task description, or the empty sentence ("No description was given for this task."). */
  task: string;
  /** Heading and text of the "Now" section; pass them only while running. */
  nowHeading?: string;
  now?: string;
  /** The facts list: Who, State, Elapsed. Leave Elapsed out when not known. */
  facts: Array<{ term: string; value: ReactNode }>;
  /** Draw in place without trap or portal, for documentation. */
  inline?: boolean;
  fallbackFocus?: RefObject<HTMLElement | null>;
}

/** The running work sheet: a full-window modal sheet with a task, what is happening now and a facts list. */
export function RunningWorkSheet({ open, ...props }: RunningWorkSheetProps) {
  const { mounted, leaving } = usePresence(open);
  if (!mounted) return null;
  return <Sheet {...props} leaving={leaving} />;
}

function Sheet({
  onClose, title, backLabel, taskHeading, task, nowHeading, now, facts, inline = false, fallbackFocus, leaving,
}: Omit<RunningWorkSheetProps, 'open'> & { leaving: boolean }) {
  const titleId = useId();
  const layer = useRef<HTMLDivElement | null>(null);
  const sheet = useRef<HTMLDivElement | null>(null);
  useInertBackground(layer, !inline && !leaving);
  useFocusTrap(sheet, { active: !inline && !leaving, fallbackFocus });
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    } else if (event.key === 'Tab' && !inline && sheet.current) trapTab(event, sheet.current);
  };
  const tree = (
    <div
      ref={layer}
      className={cx('ds-work-sheet-layer', inline && 'ds-work-sheet-layer--inline', leaving && 'is-leaving')}
      {...(leaving ? { inert: '' } : {})}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={sheet}
        role="dialog"
        aria-modal={inline ? undefined : true}
        aria-labelledby={titleId}
        tabIndex={-1}
        className="ds-work-sheet"
        onKeyDown={onKeyDown}
      >
        <div className="ds-work-sheet__head">
          <Button variant="ghost" size="sm" leadingIcon={<Icon name="back" size={16} />} onClick={onClose}>
            {backLabel}
          </Button>
          <h2 id={titleId} className="ds-work-sheet__title">
            {title}
          </h2>
        </div>
        <div className="ds-work-sheet__body">
          <section>
            <h3 className="ds-work-sheet__h">{taskHeading}</h3>
            <p>{task}</p>
          </section>
          {nowHeading && now ? (
            <section>
              <h3 className="ds-work-sheet__h">{nowHeading}</h3>
              <p>{now}</p>
            </section>
          ) : null}
          <dl className="ds-work-sheet__facts">
            {facts.map((f) => (
              <div key={f.term} className="ds-work-sheet__fact">
                <dt>{f.term}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
  return inline ? tree : createPortal(tree, document.body);
}
