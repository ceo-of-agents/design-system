import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarProps } from '../Avatar/Avatar';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { Skeleton } from '../Skeleton/Skeleton';
import { Spinner } from '../Spinner/Spinner';
import { StatusMark } from '../StatusMark/StatusMark';
import { Switch } from '../Switch/Switch';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

/** The one status line under a node's name. Colour is never the only signal: every status has words. */
export type OrgNodeStatus =
  | { kind: 'waiting'; text: string }
  | { kind: 'idle'; text: string }
  | { kind: 'missing'; text: string }
  | { kind: 'handing'; text: string }
  | { kind: 'handoff'; text: string }
  | { kind: 'working'; text: string }
  | { kind: 'open'; text: string }
  | { kind: 'dispatch'; text: string };

export interface OrgSkillPill {
  id: string;
  /** The skill name. */
  name: string;
  /** Plugin name, shown first in secondary text. */
  plugin?: string;
}

export interface OrgNodeSkills {
  /** Label of the count button ("3 skills" or "No skills"). */
  countLabel: string;
  /** Accessible name of the count button ("3 for Sam. Open skills."). */
  ariaLabel: string;
  onOpen?: () => void;
  /** Pills, drawn only while the chart's "Show skills" is on. */
  pills?: OrgSkillPill[];
  /** Label of the "+{n}" pill when a role has more skills than the pills shown. */
  moreLabel?: string;
}

export interface OrgNodeWorkers {
  /** The model, plain muted text before the chips. */
  model?: string;
  /** Agent file names, one chip each. */
  names: string[];
  /** Chips shown before the rest fold into a "+{n}" chip. Default and highest value 2. */
  maxChips?: number;
}

export interface OrgNodeData {
  id: string;
  kind: 'ceo' | 'cos' | 'department';
  name: string;
  /** Role line; leave empty when it repeats the name. */
  role?: string;
  /** Model after the role, on the same line. */
  model?: string;
  avatar?: Pick<AvatarProps, 'look' | 'icon' | 'src' | 'color' | 'initials'>;
  status?: OrgNodeStatus;
  /** The agent file is missing: the node is inert. */
  inert?: boolean;
  workers?: OrgNodeWorkers;
  skills?: OrgNodeSkills;
  /** Tooltip body of the node (lines). */
  tooltip?: ReactNode;
  /** Items of the "More about {name}" menu. */
  menu?: MenuEntry[];
}

export interface OrgChartNodeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'id'> {
  node: OrgNodeData;
  /** 1 (CEO), 2 (chief of staff), 3 (departments). */
  level: 1 | 2 | 3;
  posInSet?: number;
  setSize?: number;
  /** Roving tab stop. */
  tabStop?: boolean;
  /** Label of the helpers part of the accessible name ("Helpers"). */
  helpersLabel: string;
  /** Accessible name of the node menu button ("More about Sam"). */
  menuButtonLabel: string;
  /** Accessible name of the node menu. */
  menuLabel: string;
  /** Called on Enter, Space or click, unless the node is inert. */
  onActivate?: () => void;
}

function statusMark(status: OrgNodeStatus): ReactNode {
  switch (status.kind) {
    case 'missing':
      return <StatusMark tone="action">{status.text}</StatusMark>;
    case 'working':
    case 'dispatch':
      return <StatusMark tone="working">{status.text}</StatusMark>;
    case 'handing':
      return (
        <span className="ds-org-node__status-line">
          <Spinner size={12} delay={0} />
          {status.text}
        </span>
      );
    case 'handoff':
      return (
        <span className="ds-org-node__status-line">
          <Icon name="reply" size={12} />
          {status.text}
        </span>
      );
    default:
      return <span className={cx('ds-org-node__status-line', `ds-org-node__status-line--${status.kind}`)}>{status.text}</span>;
  }
}

export function orgNodeName(node: OrgNodeData, helpersLabel: string): string {
  const head = [node.name, node.role, node.model, node.status?.text].filter(Boolean).join(', ');
  const w = node.workers;
  const helpers = w && w.names.length > 0 ? ` ${helpersLabel}: ${w.names.join(', ')}${w.model ? `, ${w.model}` : ''}.` : '';
  return `${head}.${helpers}`;
}

/** Most worker chips a node shows; the rest fold into "+{n}". */
export const ORG_MAX_CHIPS = 2;
/** Narrowest a worker chip may shrink to, in px. Keep equal to `min-width` of `.ds-org-node__chip`. */
export const ORG_CHIP_MIN = 48;
/** Width assumed for the "+{n}" chip when it is not drawn yet. */
const ORG_MORE_ESTIMATE = 28;

export interface OrgChipFitInput {
  /** Width of the worker row. */
  available: number;
  /** Natural (unshrunk) width of each of the first chips, in order. */
  naturals: number[];
  /** Width of the model label (it never shrinks); 0 when there is none. */
  modelWidth: number;
  /** Width of the "+{n}" chip (it never shrinks). */
  moreWidth: number;
  gap: number;
  /** All workers of the node, shown or not. */
  total: number;
}

/**
 * How many worker chips (1 or 2) fit the row. Two chips are kept only when both can shrink to share the space left by
 * the model label and the "+{n}" chip and still stay at least 48 px wide (a chip already narrower stays as it is).
 * Otherwise the second folds into "+{n}". One chip is always shown.
 */
export function orgChipFit({ available, naturals, modelWidth, moreWidth, gap, total }: OrgChipFitInput): number {
  for (let k = Math.min(ORG_MAX_CHIPS, naturals.length, total); k > 1; k -= 1) {
    const chips = naturals.slice(0, k);
    const fixed = (modelWidth > 0 ? modelWidth + gap : 0) + (total > k ? moreWidth + gap : 0) + gap * (k - 1);
    const space = available - fixed;
    const sum = chips.reduce((a, b) => a + b, 0);
    if (sum <= space) return k;
    // Flex shrink takes from each chip in proportion to its natural width.
    if (chips.every((n) => (n * space) / sum >= Math.min(ORG_CHIP_MIN, n))) return k;
  }
  return Math.min(1, total);
}

/** One node of the org chart: a raised card that is a tree item. Not a button, so it holds a menu button. */
export const OrgChartNode = forwardRef<HTMLDivElement, OrgChartNodeProps>(function OrgChartNode(
  { node, level, posInSet, setSize, tabStop = false, helpersLabel, menuButtonLabel, menuLabel, onActivate, className, onKeyDown, onClick, ...rest },
  ref,
) {
  const names = node.workers?.names ?? [];
  const max = Math.min(node.workers?.maxChips ?? ORG_MAX_CHIPS, ORG_MAX_CHIPS, names.length);
  const workersKey = `${node.workers?.model ?? ''}|${max}|${names.join('\u0000')}`;
  const [fitState, setFitState] = useState({ key: workersKey, count: max });
  // A new list of workers starts again from the most chips allowed, then the measurement below folds what does not fit.
  const count = fitState.key === workersKey ? Math.min(fitState.count, max) : max;
  const shown = names.slice(0, count);
  const folded = names.slice(count);
  const workersRow = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const row = workersRow.current;
    if (!row || count !== max || max < 2) return;
    const rowWidth = row.clientWidth;
    if (rowWidth <= 0) return; // not laid out (no layout engine): keep every chip
    const texts = Array.from(row.querySelectorAll<HTMLElement>('.ds-org-node__chip-text'));
    const naturals = texts.map((t) => t.scrollWidth + (t.parentElement?.offsetWidth ?? 0) - t.offsetWidth);
    const plus = row.querySelector<HTMLElement>('.ds-org-node__more');
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const fit = orgChipFit({
      available: rowWidth,
      naturals,
      modelWidth: row.querySelector<HTMLElement>('.ds-org-node__worker-model')?.offsetWidth ?? 0,
      moreWidth: plus?.offsetWidth ?? ORG_MORE_ESTIMATE,
      gap,
      total: names.length,
    });
    if (fit < count) setFitState({ key: workersKey, count: fit });
  }, [workersKey, count, max, names.length]);
  const body = (
    <div
      {...rest}
      ref={ref}
      role="treeitem"
      tabIndex={tabStop ? 0 : -1}
      aria-level={level}
      aria-posinset={posInSet}
      aria-setsize={setSize}
      aria-disabled={node.inert || undefined}
      aria-label={orgNodeName(node, helpersLabel)}
      aria-description={node.skills?.countLabel}
      data-node-id={node.id}
      className={cx('ds-org-node', node.inert && 'is-inert', node.skills && 'has-skills', className)}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        if ((event.key === 'Enter' || event.key === ' ') && !node.inert) {
          event.preventDefault();
          onActivate?.();
        }
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !node.inert) onActivate?.();
      }}
    >
      <Avatar
        kind={node.kind === 'ceo' ? 'person' : node.kind === 'cos' ? 'cos' : 'department'}
        size={28}
        name={node.name}
        decorative
        {...node.avatar}
      />
      <div className="ds-org-node__text">
        <span className="ds-org-node__name">{node.name}</span>
        {node.role || node.model ? (
          <span className="ds-org-node__role">{[node.role, node.model].filter(Boolean).join(', ')}</span>
        ) : null}
        {node.status ? <span className="ds-org-node__status">{statusMark(node.status)}</span> : null}
      </div>
      {node.skills ? (
        <span className="ds-org-node__skills" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <Button variant="ghost" size="sm" aria-label={node.skills.ariaLabel} onClick={node.skills.onOpen}>
            {node.skills.countLabel}
          </Button>
        </span>
      ) : null}
      {node.menu && node.menu.length > 0 ? (
        <span className="ds-org-node__menu" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <Menu
            items={node.menu}
            label={menuLabel}
            align="end"
            trigger={
              <IconButton size="xs" label={menuButtonLabel} tabIndex={-1} aria-haspopup="menu">
                <Icon name="more" />
              </IconButton>
            }
          />
        </span>
      ) : null}
    </div>
  );
  return (
    <div className="ds-org-node-wrap">
      {node.tooltip ? <Tooltip content={node.tooltip} placement="bottom">{body}</Tooltip> : body}
      {node.workers ? (
        <div ref={workersRow} role="group" aria-label={helpersLabel} className="ds-org-node__workers">
          {node.workers.model ? <span className="ds-org-node__worker-model">{node.workers.model}</span> : null}
          {shown.map((name) => (
            <Chip key={name} tone="outline" compact title={name} className="ds-org-node__chip">
              <span className="ds-org-node__chip-text">{name}</span>
            </Chip>
          ))}
          {folded.length > 0 ? (
            <Chip
              tone="outline"
              compact
              role="group"
              aria-label={`+${folded.length} more: ${folded.join(', ')}`}
              title={folded.join(', ')}
              className="ds-org-node__more"
            >{`+${folded.length}`}</Chip>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});

/** Columns that fit a canvas of the given width: floor((W + 16) / 216) with W the width minus 48, at least 1. */
export function orgColumns(canvasWidth: number): number {
  const w = canvasWidth - 48;
  return Math.max(1, Math.floor((w + 16) / 216));
}

/** Spreads n departments over the fewest rows, filled left to right and balanced (7 in 4 columns: 4 and 3). */
export function orgRows<T>(items: T[], columns: number): T[][] {
  if (items.length === 0) return [];
  const rows = Math.ceil(items.length / columns);
  const size = Math.ceil(items.length / rows);
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export interface OrgLegendItem {
  id: string;
  /** A small sample (line, icon, dashed pill, badge). Leave out for the last "Read from" row. */
  sample?: ReactNode;
  text: ReactNode;
}

export interface OrgChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Names the tree ("Org chart"). */
  label: string;
  ceo: OrgNodeData;
  cos: OrgNodeData;
  departments: OrgNodeData[];
  /** `loading` draws three node blocks, `error` the danger banner and no chart. */
  state?: 'ready' | 'loading' | 'error';
  /** Label of the loading skeleton group. */
  loadingLabel?: string;
  /** Error text: title, reason line, action. */
  error?: { title: string; reason?: string; actionLabel: string; onAction?: () => void; actionBusy?: boolean };
  /** Stale error: the chart stays and the banner reads above it. */
  staleError?: string;
  /** Fixed column count; by default it follows the canvas width. */
  columns?: number;
  /** "Back to chat". */
  backLabel: string;
  onBack?: () => void;
  /** "Show skills" switch; omit `skillsSwitchLabel` when the org's skills are not available. */
  skillsSwitchLabel?: string;
  showSkills?: boolean;
  onShowSkillsChange?: (on: boolean) => void;
  /** Polite status after the switch changes ("Skills shown: 12"). */
  skillsStatus?: string;
  /** Empty state under the chief of staff. */
  emptyTitle: string;
  emptyText: string;
  helpersLabel: string;
  /** Builds the "More about {name}" label. */
  menuButtonLabel: (name: string) => string;
  menuLabel: (name: string) => string;
  /** Called when a node is activated (Enter, Space, click). */
  onActivate?: (node: OrgNodeData) => void;
  /** Called on Esc. */
  onEscape?: () => void;
  legend?: OrgLegendItem[];
  /** Polite live region text ("Org chart updated: Sam added."). */
  liveMessage?: string;
}

/**
 * The org chart view: back button, optional skills switch, a tree of the CEO, the chief of staff and the departments on a
 * balanced grid, a legend and a polite live region. One roving tab stop, starting on the chief of staff.
 */
export const OrgChart = forwardRef<HTMLDivElement, OrgChartProps>(function OrgChart(
  {
    label, ceo, cos, departments, state = 'ready', loadingLabel, error, staleError, columns, backLabel, onBack, skillsSwitchLabel,
    showSkills = false, onShowSkillsChange, skillsStatus, emptyTitle, emptyText, helpersLabel, menuButtonLabel, menuLabel,
    onActivate, onEscape, legend, liveMessage, className, ...rest
  },
  ref,
) {
  const canvas = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => setWidth(entries[0]?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, [state]);
  const cols = columns ?? (width > 0 ? orgColumns(width) : 3);
  const rows = orgRows(departments, cols);
  const [stop, setStop] = useState(cos.id);
  const focusNode = (id: string) => {
    setStop(id);
    canvas.current?.querySelector<HTMLElement>(`[data-node-id="${id}"]`)?.focus();
  };

  const onTreeKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      onEscape?.();
      return;
    }
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-node-id]');
    if (!current || event.target !== current) return;
    const id = current.dataset.nodeId as string;
    const di = departments.findIndex((d) => d.id === id);
    let next: string | undefined;
    if (event.key === 'Home') next = ceo.id;
    else if (event.key === 'End') next = departments.length > 0 ? departments[departments.length - 1]!.id : cos.id;
    else if (event.key === 'ArrowUp') next = id === ceo.id ? undefined : id === cos.id ? ceo.id : cos.id;
    else if (event.key === 'ArrowDown') next = id === ceo.id ? cos.id : id === cos.id ? departments[0]?.id : undefined;
    else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && di >= 0) {
      const step = event.key === 'ArrowRight' ? 1 : -1;
      next = departments[(di + step + departments.length) % departments.length]!.id;
    }
    if (next) {
      event.preventDefault();
      focusNode(next);
    }
  };

  const nodeProps = (node: OrgNodeData, level: 1 | 2 | 3, pos?: number) => ({
    node,
    level,
    posInSet: pos,
    setSize: level === 3 ? departments.length : undefined,
    tabStop: stop === node.id,
    helpersLabel,
    menuButtonLabel: menuButtonLabel(node.name),
    menuLabel: menuLabel(node.name),
    onFocus: () => setStop(node.id),
    onActivate: () => onActivate?.(node),
  });

  const skillsOn = showSkills && skillsSwitchLabel;
  return (
    <div {...rest} ref={ref} className={cx('ds-org-chart', className)}>
      <div className="ds-org-chart__top">
        <Button variant="quiet" size="sm" onClick={onBack}>
          <Icon name="back" size={16} />
          {backLabel}
        </Button>
        {skillsSwitchLabel ? (
          <Switch checked={showSkills} onCheckedChange={onShowSkillsChange} label={skillsSwitchLabel} />
        ) : null}
      </div>
      {skillsSwitchLabel ? (
        <span role="status" aria-live="polite" className="ds-visually-hidden">
          {skillsStatus ?? ''}
        </span>
      ) : null}

      {state === 'error' && error ? (
        <Banner
          tone="danger"
          role="alert"
          actionLabel={error.actionLabel}
          onAction={error.onAction}
          actionBusy={error.actionBusy}
        >
          {error.title}
          {error.reason ? <span className="ds-org-chart__reason">{error.reason}</span> : null}
        </Banner>
      ) : null}
      {state === 'ready' && staleError ? (
        <Banner tone="danger" role="alert">
          {staleError}
        </Banner>
      ) : null}

      {state === 'loading' ? (
        <div className="ds-org-chart__loading" role="status" aria-label={loadingLabel}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="block" width="var(--size-node-width)" height="var(--size-node-min-height)" />
          ))}
        </div>
      ) : null}

      {state === 'ready' ? (
        <div
          ref={canvas}
          role="tree"
          aria-label={label}
          className={cx('ds-org-chart__canvas', skillsOn && 'has-pills')}
          onKeyDown={onTreeKey}
        >
          <div role="group" className="ds-org-chart__tier">
            <OrgChartNode {...nodeProps(ceo, 1)} />
          </div>
          <span className="ds-org-chart__edge" aria-hidden="true" />
          <div role="group" className="ds-org-chart__tier">
            <OrgChartNode {...nodeProps(cos, 2)} />
          </div>
          {departments.length === 0 ? (
            <>
              <span className="ds-org-chart__edge" aria-hidden="true" />
              <div className="ds-org-chart__empty">
                <strong>{emptyTitle}</strong>
                <span>{emptyText}</span>
              </div>
            </>
          ) : (
            rows.map((row, r) => (
              <div key={r} className="ds-org-chart__row-block">
                <span className="ds-org-chart__edge" aria-hidden="true" />
                <div role="group" className="ds-org-chart__row">
                  <span className="ds-org-chart__bus" aria-hidden="true" />
                  {row.map((node, c) => (
                    <div key={node.id} className="ds-org-chart__cell">
                      <OrgChartNode {...nodeProps(node, 3, r * rows[0]!.length + c + 1)} />
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      ) : null}
      {skillsOn ? (
        <div role="group" aria-label={skillsSwitchLabel} className="ds-org-chart__pills">
          {[cos, ...departments].flatMap((n) =>
            (n.skills?.pills ?? []).map((p) => (
              <button key={`${n.id}-${p.id}`} type="button" className="ds-org-pill">
                {p.plugin ? <span className="ds-org-pill__plugin">{p.plugin} </span> : null}
                {p.name}
              </button>
            )),
          )}
        </div>
      ) : null}

      {state === 'ready' && legend && legend.length > 0 ? (
        <ul className="ds-org-chart__legend">
          {legend.map((item) => (
            <li key={item.id}>
              {item.sample ? <span className="ds-org-chart__sample" aria-hidden="true">{item.sample}</span> : null}
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div role="status" aria-live="polite" className="ds-visually-hidden">
        {liveMessage ?? ''}
      </div>
    </div>
  );
});
