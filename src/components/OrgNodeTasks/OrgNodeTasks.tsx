import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FocusEvent, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { StatusMark } from '../StatusMark/StatusMark';
import { Tooltip } from '../Tooltip/Tooltip';
import { durationMs, usePrefersReducedMotion } from '../_internal/motion';
import { cx } from '../_internal/refs';
import { useIsTruncated } from '../_internal/truncation';

export interface OrgNodeTask {
  id: string;
  /** The task name: one line, cut with an ellipsis. */
  name: string;
  /** The second line: the next run or how often. It wraps and is never cut. */
  when?: string;
  /** Takes the place of `when` on the second line, as a status mark. */
  problem?: { tone: 'failed' | 'action'; label: string };
  /** Accessible name of the item. */
  ariaLabel: string;
  /** Tooltip body. Without it the tooltip is the full name, and only while the name is cut. */
  tooltip?: ReactNode;
  /** Called on Enter, Space or click. */
  onOpen: () => void;
}

export interface OrgNodeAllTasks {
  /** Visible words ("Show all 5"). */
  label: string;
  /** Accessible name; it should start with `label`. */
  ariaLabel: string;
  onOpen: () => void;
}

/** Most tasks drawn under a node; with more, the last item is "Show all". */
export const ORG_MAX_TASKS = 3;

export interface OrgNodeTasksProps {
  /** Every task of the owner, already in order. The first `ORG_MAX_TASKS` are drawn. */
  tasks: OrgNodeTask[];
  /** The "Show all" item, drawn only when there are more than `ORG_MAX_TASKS` tasks. */
  allTasks?: OrgNodeAllTasks;
  /** Id of the owning node. */
  ownerId: string;
  /** `aria-level` of the items: the owner's level plus 1. */
  level: number;
  /** The owner is being removed: the block fades with it and ignores input. */
  leaving?: boolean;
  /** An item took focus. */
  onItemFocus?: () => void;
  /** The focused item went away: move focus to the owner. */
  onFocusLost?: () => void;
  className?: string;
}

type Entry = { key: string; task?: OrgNodeTask; all?: OrgNodeAllTasks };

const ALL_KEY = '\u0000all';

interface ItemProps {
  task: OrgNodeTask;
  aria: Record<string, unknown>;
  state?: string;
}

function TaskItem({ task, aria, state }: ItemProps) {
  const [name, setName] = useState<HTMLSpanElement | null>(null);
  const cut = useIsTruncated(name, task.name);
  return (
    <Tooltip content={task.tooltip ?? task.name} placement="bottom" forceOpen={!task.tooltip && !cut ? false : undefined} className="ds-org-task__anchor">
      <button {...aria} type="button" role="treeitem" tabIndex={-1} aria-label={task.ariaLabel} className={cx('ds-org-task', state)} onClick={task.onOpen}>
        <span className="ds-org-task__clock">
          <Icon name="clock" size={12} />
        </span>
        <span ref={setName} className="ds-org-task__name">{task.name}</span>
        {task.problem ? (
          <span className="ds-org-task__line">
            <StatusMark tone={task.problem.tone}>{task.problem.label}</StatusMark>
          </span>
        ) : task.when ? (
          <span className="ds-org-task__line">{task.when}</span>
        ) : null}
      </button>
    </Tooltip>
  );
}

/**
 * The tasks under a node of the org chart: tree items one level below their owner, none of them a tab stop (the chart moves
 * between them with the arrow keys). A task that arrives after the first render fades in; one that goes fades out in place,
 * inert, and is then dropped. No height animation.
 */
export function OrgNodeTasks({ tasks, allTasks, ownerId, level, leaving = false, onItemFocus, onFocusLost, className }: OrgNodeTasksProps) {
  const reducedMotion = usePrefersReducedMotion();
  const entries: Entry[] = [
    ...tasks.slice(0, ORG_MAX_TASKS).map((task) => ({ key: task.id, task })),
    ...(allTasks && tasks.length > ORG_MAX_TASKS ? [{ key: ALL_KEY, all: allTasks }] : []),
  ];
  const root = useRef<HTMLDivElement | null>(null);
  const latest = useRef(entries);
  latest.current = entries;
  const previous = useRef(entries);
  // What is drawn, in order: a change of this is what arrives, leaves or moves.
  const drawn = entries.map((e) => e.key).join('\u0001');
  const focused = useRef<string | null>(null);
  const lost = useRef(onFocusLost);
  lost.current = onFocusLost;
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const [ghosts, setGhosts] = useState<Array<{ entry: Entry; index: number }>>([]);

  useLayoutEffect(() => {
    const entries = latest.current;
    const before = previous.current;
    const live = new Set(entries.map((e) => e.key));
    const known = new Set(before.map((e) => e.key));
    const added = entries.filter((e) => !known.has(e.key)).map((e) => e.key);
    const removed = before.map((entry, index) => ({ entry, index })).filter((r) => !live.has(r.entry.key));
    const later = (fn: () => void) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        fn();
      }, durationMs('fast'));
      timers.current.add(timer);
    };
    if (!reducedMotion && added.length > 0) {
      setFresh((prev) => new Set([...prev, ...added]));
      later(() => setFresh((prev) => new Set([...prev].filter((k) => !added.includes(k)))));
    }
    if (!reducedMotion && removed.length > 0) {
      setGhosts((g) => [...g.filter((x) => !removed.some((r) => r.entry.key === x.entry.key)), ...removed]);
      later(() => setGhosts((g) => g.filter((x) => !removed.includes(x))));
    }
    const at = focused.current;
    if (at === null) return;
    if (!live.has(at)) {
      focused.current = null;
      lost.current?.();
    } else if (document.activeElement === document.body) {
      // A change of order moved the focused item in the DOM.
      Array.from(root.current?.querySelectorAll<HTMLElement>('[data-task-key]') ?? []).find((e) => e.dataset.taskKey === at)?.focus();
    }
  }, [drawn, reducedMotion]);
  // After the diff above: keep the latest tasks, so one that leaves fades out with its last words.
  useLayoutEffect(() => {
    previous.current = latest.current;
  });

  // The whole block goes (skills shown) with an item focused.
  useLayoutEffect(
    () => () => {
      if (focused.current !== null) lost.current?.();
      focused.current = null;
    },
    [],
  );
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const shown: Array<{ entry: Entry; gone: boolean }> = entries.map((entry) => ({ entry, gone: false }));
  ghosts
    .filter((g) => !entries.some((e) => e.key === g.entry.key))
    .sort((a, b) => a.index - b.index)
    .forEach((g) => shown.splice(Math.min(g.index, shown.length), 0, { entry: g.entry, gone: true }));
  if (shown.length === 0) return null;

  let position = 0;
  return (
    <div ref={root} role="group" className={cx('ds-org-tasks', leaving && 'is-leaving', className)} {...(leaving ? { inert: '' } : {})}>
      {shown.map(({ entry, gone }) => {
        if (!gone) position += 1;
        const state = gone ? 'is-leaving' : fresh.has(entry.key) ? 'is-new' : undefined;
        const aria: Record<string, unknown> = {
          'data-task-key': entry.key,
          'data-task-owner': ownerId,
          'aria-level': level,
          'aria-posinset': gone ? undefined : position,
          'aria-setsize': gone ? undefined : entries.length,
          'aria-hidden': gone || undefined,
          inert: gone ? '' : undefined,
          onFocus: () => {
            focused.current = entry.key;
            onItemFocus?.();
          },
          onBlur: (event: FocusEvent<HTMLButtonElement>) => {
            // Still the active element: the window was deactivated. Inert: it is on its way out, the effect above decides.
            if (document.activeElement === event.currentTarget || event.currentTarget.closest('[inert]')) return;
            focused.current = null;
          },
        };
        return entry.task ? (
          <TaskItem key={entry.key} task={entry.task} aria={aria} state={state} />
        ) : (
          <button key={entry.key} {...aria} type="button" role="treeitem" tabIndex={-1} aria-label={entry.all!.ariaLabel} className={cx('ds-org-task', 'ds-org-task--all', state)} onClick={entry.all!.onOpen}>
            {entry.all!.label}
          </button>
        );
      })}
    </div>
  );
}
