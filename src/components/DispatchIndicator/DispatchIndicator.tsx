import { forwardRef, useId, useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Line, ProcessLineList } from '../ProcessLine/ProcessLine';
import type { ProcessKind, ProcessLineItem } from '../ProcessLine/ProcessLine';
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
  /** What the task is: the title of the line. */
  description: string;
  /** Elapsed or ended time ("2 min"). Leave it out when unknown. */
  time?: string;
  /** Extra words in the tooltip; for Unknown, say the app lost track and what to do. */
  tooltip?: ReactNode;
  /** The icon before the title. Leave it out for a department's own run. */
  kind?: ProcessKind;
  kindLabel?: string;
  agentName?: string;
  model?: string;
  fullModel?: string;
  /** What it is doing now, as a whole sentence. Not drawn in a line with `helpers`. */
  now?: string;
  /** A warning under the line. */
  hint?: string;
  /** Name of the button (default: see `ProcessLine`). */
  ariaLabel?: string;
  /** The helpers under this run. They are lines, not buttons. */
  helpers?: ProcessLineItem[];
  /** Names the list of helpers. */
  helpersLabel?: string;
  /** How many helpers ("2 helpers"), for the button's name. */
  helpersCount?: string;
  /** More lines that belong to this task, drawn after the hint and the helpers: they come and go with it. */
  detail?: ReactNode;
}

export interface DispatchListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  /** Names the list ("Tasks dispatched to Sam"). */
  label: string;
  /** Rows, oldest first. Nothing is drawn when there are none. */
  items: DispatchItem[];
  /** Called with the item when its button is pressed (opens the running work sheet). */
  onOpen?: (item: DispatchItem) => void;
  /** Takes the focus when the row that had it goes and there is no other row (and no block head) to take it. */
  fallbackFocus?: RefObject<HTMLElement | null>;
}

function Row({ item, onOpen }: { item: DispatchItem; onOpen?: (item: DispatchItem) => void }) {
  const helpers = item.helpers?.length ? item.helpers : null;
  // One wrapper that is always there, so helpers and detail come and go with the line motion and the row keeps its place.
  const more = useListMotion<HTMLDivElement>([
    helpers ? <ProcessLineList key="helpers" label={item.helpersLabel ?? ''} items={helpers} /> : null,
    item.detail ? <div key="detail" className="ds-dispatch-row__detail">{item.detail}</div> : null,
  ]);
  return (
    <li
      data-row={item.id}
      className={cx('ds-dispatch-row', `ds-dispatch-row--${item.state}`, !item.kind && 'ds-dispatch-row--no-icon', item.detail ? 'ds-dispatch-row--detail' : null)}
    >
      <Line
        kind={item.kind}
        kindLabel={item.kindLabel}
        agentName={item.agentName}
        title={item.description}
        state={{ tone: item.state, label: item.stateLabel }}
        model={item.model}
        fullModel={item.fullModel}
        time={item.time}
        now={item.now}
        noNowLine={Boolean(helpers)}
        hint={item.hint}
        tooltip={item.tooltip}
        ariaLabel={item.ariaLabel}
        helpersCount={item.helpersCount}
        onOpen={() => onOpen?.(item)}
        buttonClassName="ds-dispatch-row__button"
        titleClassName="ds-dispatch-row__text"
      />
      <div ref={more.ref} className="ds-dispatch-row__more">
        {more.children}
      </div>
    </li>
  );
}

const rowsOf = (list: HTMLElement | null) => Array.from(list?.children ?? []) as HTMLElement[];

/**
 * The dispatch rows under a department row: one `ProcessLine` each, with state and time under the task, and its helpers.
 * When the row whose button has the focus goes, the focus moves to the next row, else the previous one, else `fallbackFocus`.
 */
export const DispatchList = forwardRef<HTMLUListElement, DispatchListProps>(function DispatchList(
  { label, items, onOpen, fallbackFocus, className, ...rest },
  ref,
) {
  const list = useRef<HTMLUListElement | null>(null);
  const ids = items.map((item) => item.id);
  const shown = useRef(ids);
  const lost = useRef<string | null>(null);
  // Read while the DOM still shows the previous rows: a row removed at once takes the focus with it.
  const focused = rowsOf(list.current).find((row) => row.contains(document.activeElement))?.dataset.row;
  if (focused !== undefined && !ids.includes(focused)) lost.current = focused;

  // Before the line motion below: a leaving row turns inert and must not keep the focus.
  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = ids;
    const id = lost.current;
    lost.current = null;
    if (id === null) return;
    const at = before.indexOf(id);
    const next = [...before.slice(at + 1), ...before.slice(0, at).reverse()].find((other) => ids.includes(other));
    const button = rowsOf(list.current).find((row) => row.dataset.row === next)?.querySelector('button');
    const target = button ?? fallbackFocus?.current;
    if (target) target.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  });
  // The whole list goes (its owner stopped drawing it) with the focus inside.
  const fallback = useRef(fallbackFocus);
  fallback.current = fallbackFocus;
  useLayoutEffect(
    () => () => {
      if (list.current?.contains(document.activeElement)) fallback.current?.current?.focus();
    },
    [],
  );

  const motion = useListMotion<HTMLUListElement>(items.map((item) => <Row key={item.id} item={item} onOpen={onOpen} />));
  if (items.length === 0) return null;
  return (
    <ul {...rest} ref={mergeRefs(ref, motion.ref, list)} aria-label={label} className={cx('ds-dispatch-list', className)}>
      {motion.children}
    </ul>
  );
});

export interface HelpersBlockProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Names the section ("Helpers of Robin"). */
  label: string;
  /** The head line ("Robin: 2 at work"). It is a polite status. */
  head: string;
  /** @deprecated The head has no mark any more. Ignored. */
  working?: boolean;
  items: DispatchItem[];
  onOpen?: (item: DispatchItem) => void;
  /** Label of the list inside ("Helpers"). */
  listLabel: string;
  /** `false`: the block closes its height and the gap around it while it fades, keeping what it last showed, then renders
      nothing. Turning it `true` opens it the same way. Keep the component mounted and drive this prop. Default `true`. */
  open?: boolean;
  /** Takes the focus when the block closes while the focus is inside it. */
  fallbackFocus?: RefObject<HTMLElement | null>;
}

/** The Helpers block of the side panel: a status head and the same dispatch rows. Hide it a short time after the helpers end. */
export const HelpersBlock = forwardRef<HTMLElement, HelpersBlockProps>(function HelpersBlock(
  { label, head, items, onOpen, listLabel, open = true, fallbackFocus, className, ...rest },
  ref,
) {
  // `working` is deprecated and ignored: it is only kept off the DOM.
  delete (rest as { working?: boolean }).working;
  const section = useRef<HTMLElement | null>(null);
  const headRef = useRef<HTMLParagraphElement>(null);
  // Before the block motion below: the closing block turns inert.
  useLayoutEffect(() => {
    if (!open && section.current?.contains(document.activeElement)) fallbackFocus?.current?.focus();
  }, [open, fallbackFocus]);
  const block = useBlockMotion<HTMLElement>(open);
  // While it closes, the block shows what it showed last: the caller has nothing left to say.
  const last = useRef({ head, items });
  if (open) last.current = { head, items };
  if (!block.mounted) return null;
  const shown = last.current;
  return (
    <section {...rest} ref={mergeRefs(ref, block.ref, section)} aria-label={label} className={cx('ds-helpers', className)}>
      <p ref={headRef} role="status" tabIndex={-1} className="ds-helpers__head">
        <span>{shown.head}</span>
      </p>
      <DispatchList label={listLabel} items={shown.items} onOpen={onOpen} fallbackFocus={headRef} />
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
