import { forwardRef, useId, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { StatusMark } from '../StatusMark/StatusMark';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx, mergeRefs } from '../_internal/refs';
import { useBlockMotion, useListMotion } from '../DepartmentRow/useListMotion';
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
  /** Elapsed or ended time ("2 min"). Leave it out when unknown: the row then ends without ", ". */
  time?: string;
  /** Tooltip words; for Unknown, say the app lost track and what to do. */
  tooltip?: ReactNode;
  /** Lines that belong to this task (its helpers, a note), under the row and inside it: they come and go with it, and the
      tasks stay one list. */
  detail?: ReactNode;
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
  const rows = items.map((item) => {
    const lead = [item.stateLabel, item.description].filter(Boolean).join(': ');
    const full = [lead, item.time].filter(Boolean).join(', ');
    const button = (
      <button type="button" className="ds-dispatch-row__button" onClick={() => onOpen?.(item)}>
        <span className="ds-dispatch-row__text">{lead}</span>
        {item.time ? <span className="ds-dispatch-row__time">{`, ${item.time}`}</span> : null}
      </button>
    );
    // The full line is always in the Tooltip (hover and focus), because the text cell is one line cut with an ellipsis.
    const tip = item.tooltip ? (
      <>
        <span className="ds-dispatch-row__tip-line">{full}</span>
        <span className="ds-dispatch-row__tip-line">{item.tooltip}</span>
      </>
    ) : (
      full
    );
    return (
      <li key={item.id} className={cx('ds-dispatch-row', `ds-dispatch-row--${item.state}`, item.detail ? 'ds-dispatch-row--detail' : null)}>
        <StatusMark tone={item.state} />
        <Tooltip content={tip} className="ds-dispatch-row__anchor">
          {button}
        </Tooltip>
        {item.detail ? <div className="ds-dispatch-row__detail">{item.detail}</div> : null}
      </li>
    );
  });
  const motion = useListMotion<HTMLUListElement>(rows);
  if (items.length === 0) return null;
  return (
    <ul {...rest} ref={mergeRefs(ref, motion.ref)} aria-label={label} className={cx('ds-dispatch-list', className)}>
      {motion.children}
    </ul>
  );
});

export interface HelpersBlockProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Names the section ("Helpers of Robin"). */
  label: string;
  /** The head line ("Robin: 2 helpers working"). It is a polite status. */
  head: string;
  /** Whether any helper still works (the mark is Working, else Done). */
  working?: boolean;
  items: DispatchItem[];
  onOpen?: (item: DispatchItem) => void;
  /** Label of the list inside ("Helpers"). */
  listLabel: string;
  /** `false`: the block closes its height and the gap around it while it fades, keeping what it last showed, then renders
      nothing. Turning it `true` opens it the same way. Keep the component mounted and drive this prop. Default `true`. */
  open?: boolean;
}

/** The Helpers block of the side panel: a status head and the same dispatch rows. Hide it a short time after the helpers end. */
export const HelpersBlock = forwardRef<HTMLElement, HelpersBlockProps>(function HelpersBlock(
  { label, head, working = true, items, onOpen, listLabel, open = true, className, ...rest },
  ref,
) {
  const block = useBlockMotion<HTMLElement>(open);
  // While it closes, the block shows what it showed last: the caller has nothing left to say.
  const last = useRef({ head, working, items });
  if (open) last.current = { head, working, items };
  if (!block.mounted) return null;
  const shown = last.current;
  return (
    <section {...rest} ref={mergeRefs(ref, block.ref)} aria-label={label} className={cx('ds-helpers', className)}>
      <p role="status" className="ds-helpers__head">
        <StatusMark tone={shown.working ? 'working' : 'done'} />
        <span>{shown.head}</span>
      </p>
      <DispatchList label={listLabel} items={shown.items} onOpen={onOpen} />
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
  /** Stable `data-testid` of the dialog; the parts get `{testId}-task`, `-now`, `-facts` and `-close`. Nothing is added while unset. */
  testId?: string;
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
  onClose, title, backLabel, taskHeading, task, nowHeading, now, facts, testId, inline = false, fallbackFocus, leaving,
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
        data-testid={testId}
        onKeyDown={onKeyDown}
      >
        <div className="ds-work-sheet__head">
          <Button variant="ghost" size="sm" leadingIcon={<Icon name="back" size={16} />} onClick={onClose} data-testid={testId ? `${testId}-close` : undefined}>
            {backLabel}
          </Button>
          <h2 id={titleId} className="ds-work-sheet__title">
            {title}
          </h2>
        </div>
        <div className="ds-work-sheet__body">
          <section data-testid={testId ? `${testId}-task` : undefined}>
            <h3 className="ds-work-sheet__h">{taskHeading}</h3>
            <p>{task}</p>
          </section>
          {nowHeading && now ? (
            <section data-testid={testId ? `${testId}-now` : undefined}>
              <h3 className="ds-work-sheet__h">{nowHeading}</h3>
              <p>{now}</p>
            </section>
          ) : null}
          <dl className="ds-work-sheet__facts" data-testid={testId ? `${testId}-facts` : undefined}>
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
