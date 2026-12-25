import { Fragment, forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { processIcons } from '../ProcessLine/ProcessLine';
import type { ProcessKind } from '../ProcessLine/ProcessLine';
import { OrgNodeTasks } from '../OrgNodeTasks/OrgNodeTasks';
import type { OrgNodeAllTasks, OrgNodeTask } from '../OrgNodeTasks/OrgNodeTasks';
import { RoleActions, RoleActionsInDisabledContext } from '../RoleActions/RoleActions';
import type { RoleAction } from '../RoleActions/RoleActions';
import { Skeleton } from '../Skeleton/Skeleton';
import { Spinner } from '../Spinner/Spinner';
import { StatusMark } from '../StatusMark/StatusMark';
import { Switch } from '../Switch/Switch';
import { Tooltip } from '../Tooltip/Tooltip';
import { durationMs, spacePx, usePrefersReducedMotion, useUnmountTimers } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';
import { layoutSkills } from './orgSkillLayout';
import type { SkillLinkPath, SkillNodeBox, SkillSlot } from './orgSkillLayout';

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

/** What a skill pill flags: it needs a check, needs tools or plugin files, its original changed, or this org adapted it. */
export type OrgSkillMarkerKind = 'needs-check' | 'needs-tools' | 'changed' | 'adapted';

export interface OrgSkillMarker {
  kind: OrgSkillMarkerKind;
  /** The words of the marker ("Needs a check"). They are in the pill's tooltip and accessible description. */
  label: string;
}

export interface OrgSkillPill {
  id: string;
  /** The skill name. */
  name: string;
  /** Plugin name, shown first in secondary text. */
  plugin?: string;
  /** Markers drawn at the end of the pill, each a 12 px icon (the "changed" marker is a neutral dot). */
  markers?: OrgSkillMarker[];
  /**
   * Set when the chief of staff uses the skill ("Used by {name}"; read by screen readers after the marker words). The chief
   * of staff counts as a user (it lights with the skill and is named in the tooltip). A skill only it uses sits in a short row
   * right of its node, linked to it; a shared skill has no link from the chief of staff.
   */
  usedByCosLabel?: string;
  /** Ids of the other roles that use the skill; a dashed link joins the pill to each. The role whose `skills` holds the pill is always linked. */
  alsoUsedBy?: string[];
  /** First line of the tooltip of a plugin skill ("{skill} from {plugin}"). */
  pluginLine?: string;
  /** Tooltip body; by default the marker words. A second line lists every role that uses the skill ("Used by Sam, Lee and Robin"). */
  tooltip?: ReactNode;
}

export interface OrgNodeSkills {
  /** How many skills ("3 skills" or "No skills"). Only part of the node's accessible name; the app also puts it in the node's tooltip. */
  countLabel?: string;
  /** @deprecated There is no count button any more. Ignored. */
  ariaLabel?: string;
  /** @deprecated There is no count button any more; say what needs a look with `OrgNodeData.skillProblem`. Ignored. */
  marker?: OrgSkillMarkerKind;
  /** @deprecated There is no count button any more; use `OrgNodeData.actions.skills`. Ignored. */
  onOpen?: () => void;
  /** Pills, drawn only while the chart's "Show skills" is on. */
  pills?: OrgSkillPill[];
  /** Label of the "+{n}" pill when a role has more skills than the pills shown. */
  moreLabel?: string;
}

export interface OrgNodeWorkers {
  /** The model, plain muted text before the helper icons. */
  model?: string;
  /** Agent file names, one helper each, in the order drawn. */
  names: string[];
  /** Kind of each agent, by agent file name, with the kind in words. A name with no entry counts as `other`. */
  kinds?: Record<string, { kind: ProcessKind; label: string }>;
  /** First sentence of each agent's description, by agent file name: its line in the row's tooltip. */
  descriptions?: Record<string, string>;
  /** @deprecated Every helper that fits is drawn. Ignored. */
  maxChips?: number;
}

/** Order of the helper kinds in the legend. */
const LEGEND_KINDS: readonly ProcessKind[] = ['worker', 'reader', 'scheduled', 'observer', 'other'];

export interface OrgHelpersLegend {
  /** The line about helpers, without a sample. */
  text: ReactNode;
  /** A line for each kind among the helpers of the chief of staff and the departments, those folded into "+{n}" too, with its icon as the sample. */
  kinds?: Partial<Record<ProcessKind, ReactNode>>;
}

export interface OrgNodeData {
  id: string;
  kind: 'ceo' | 'cos' | 'department';
  name: string;
  /** Role line; leave empty when it repeats the name. */
  role?: string;
  /** Model after the role, on the same line. */
  model?: string;
  avatar?: Omit<AvatarFaceProps, 'name'>;
  status?: OrgNodeStatus;
  /** The agent file is missing: the node is inert. */
  inert?: boolean;
  workers?: OrgNodeWorkers;
  skills?: OrgNodeSkills;
  /** Tooltip body of the node (lines). */
  tooltip?: ReactNode;
  /** Items of the "More about {name}" menu. With items, the menu also opens on a right click and on the Menu key or Shift+F10 while the node has focus. */
  menu?: MenuEntry[];
  /** With `avatarLabel`: the node's avatar becomes a button that calls this (it does not activate the node). */
  onAvatarClick?: () => void;
  /** Accessible name of the avatar button ("Open Sam's look"). */
  avatarLabel?: string;
  /** The look file of this role has a problem ("The look could not be read"): a warning line under the name, and the words join the node's accessible name. */
  lookProblem?: string;
  /** `label` ("2 scheduled") is only part of the node's accessible name. Nothing is drawn; the clock is `actions.schedule`. */
  scheduled?: {
    label: string;
    /** @deprecated There is no scheduled line any more. Ignored. */
    onClick?: () => void;
  };
  /**
   * The icon buttons under the node's last text line. Never drawn on the CEO node; `chat` is not drawn on an `inert` node.
   * They are tab stops only on the node that holds the chart's tab stop.
   */
  actions?: { schedule?: RoleAction; skills?: RoleAction; chat?: RoleAction };
  /** A skill needs a check or tools ("1 skill needs a check"): a warning line after the status, wrapped and never cut. */
  skillProblem?: string;
  /** Every task of this role that is on, in order. The first three are drawn under the node. Never on the CEO node. */
  tasks?: OrgNodeTask[];
  /** The "Show all" item, drawn with more than three tasks. */
  allTasks?: OrgNodeAllTasks;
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
  /** @deprecated The helpers have one tooltip for the whole row. Ignored. */
  workersMoreLabel?: (count: number, names: string[]) => string;
  /** Skills layer: this node is part of the lit set. */
  lit?: boolean;
  /** Skills layer: another set is lit; the node's text and border go muted (never opacity). */
  dimmed?: boolean;
  /** The node was added just now: it pops in once (base, pop). `OrgChart` sets it; under reduced motion it is a one-frame fade. */
  entering?: boolean;
  /** The node was removed just now: it fades out (fast, exit) and ignores input. `OrgChart` sets it. */
  leaving?: boolean;
  /** Draw no tasks. `OrgChart` sets it while the skills are shown. */
  hideTasks?: boolean;
  /** One of the node's tasks took focus. */
  onTaskFocus?: () => void;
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
          <Icon name="transfer" size={12} />
          {status.text}
        </span>
      );
    default:
      return <span className={cx('ds-org-node__status-line', `ds-org-node__status-line--${status.kind}`)}>{status.text}</span>;
  }
}

/** The node's accessible name: every text the node draws, in the order it is drawn, then the scheduled label, the skill count and the helpers. */
export function orgNodeName(node: OrgNodeData, helpersLabel: string): string {
  const head = [node.name, node.role, node.model, node.status?.text, node.lookProblem, node.skillProblem, node.scheduled?.label, node.skills?.countLabel].filter(Boolean).join(', ');
  const w = node.workers;
  const helpers = w && w.names.length > 0 ? ` ${helpersLabel}: ${w.names.join(', ')}${w.model ? `, ${w.model}` : ''}.` : '';
  return `${head}.${helpers}`;
}

/** Narrowest the helper with a name may shrink to, in px. Keep equal to `min-width` of `.ds-org-node__helper--other`. */
export const ORG_CHIP_MIN = 48;
/** Width assumed for the "+{n}" text when it is not drawn yet. */
const ORG_MORE_ESTIMATE = 20;

export interface OrgChipFitInput {
  /** Width of the helper row. */
  available: number;
  /** Natural (unshrunk) width of each helper, in order: an icon, or an icon and a name. */
  naturals: number[];
  /** Width of the model label (it never shrinks); 0 when there is none. */
  modelWidth: number;
  /** Width of the "+{n}" text (it never shrinks). */
  moreWidth: number;
  gap: number;
  /** All helpers of the node, shown or not. */
  total: number;
}

/**
 * How many helpers fit the row, in order. A helper with a name may shrink to 48 px (one already narrower stays as it is);
 * the model label and "+{n}" never shrink. One helper is always shown.
 */
export function orgChipFit({ available, naturals, modelWidth, moreWidth, gap, total }: OrgChipFitInput): number {
  for (let k = Math.min(naturals.length, total); k > 1; k -= 1) {
    const fixed = (modelWidth > 0 ? modelWidth + gap : 0) + (total > k ? moreWidth + gap : 0) + gap * (k - 1);
    const least = naturals.slice(0, k).reduce((sum, n) => sum + Math.min(ORG_CHIP_MIN, n), 0);
    if (fixed + least <= available) return k;
  }
  return Math.min(1, total);
}

/** The kind of a helper, with the kind in words. A name with no entry is `other`, under its own name. */
const helperKind = (workers: OrgNodeWorkers, name: string) => workers.kinds?.[name] ?? { kind: 'other' as const, label: name };

/**
 * The caption under a node: the model, one icon per helper (a name too for `other`) and "+{n}" for what does not fit, with
 * one tooltip for the whole row. It is visual only: the node's accessible name already lists the helpers and their model.
 */
function OrgWorkers({ workers }: { workers: OrgNodeWorkers }) {
  const { model, names, descriptions } = workers;
  const helpers = names.map((name) => ({ name, ...helperKind(workers, name) }));
  const total = helpers.length;
  const key = `${model ?? ''}|${helpers.map((h) => `${h.name} ${h.kind}`).join('\u0000')}`;
  const [fitState, setFitState] = useState({ key, count: total });
  // A new list of helpers starts again from all of them, then the measurement below folds what does not fit.
  const count = fitState.key === key ? fitState.count : total;
  const row = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el || count !== total || total < 2) return;
    const width = el.clientWidth;
    if (width <= 0) return; // not laid out (no layout engine): keep every helper
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const naturals = Array.from(el.querySelectorAll<HTMLElement>('.ds-org-node__helper'), (item) => {
      const text = item.querySelector<HTMLElement>('.ds-org-node__helper-text');
      // Cut text reports its full width in `scrollWidth`.
      return text ? Math.max(ORG_CHIP_MIN, item.offsetWidth - text.offsetWidth + text.scrollWidth) : item.offsetWidth;
    });
    const fit = orgChipFit({
      available: width,
      naturals,
      modelWidth: el.querySelector<HTMLElement>('.ds-org-node__worker-model')?.offsetWidth ?? 0,
      moreWidth: el.querySelector<HTMLElement>('.ds-org-node__more')?.offsetWidth ?? ORG_MORE_ESTIMATE,
      gap,
      total,
    });
    if (fit < count) setFitState({ key, count: fit });
  }, [key, count, total]);
  const tip = helpers.map((h) => {
    const who = h.kind === 'other' ? h.name : h.label;
    const description = descriptions?.[h.name];
    return (
      <span key={h.name} className="ds-org-node__tip-line">
        {description ? `${who}: ${description}` : who}
      </span>
    );
  });
  const content = (
    <span ref={row} className="ds-org-node__workers-row">
      {model ? <span className="ds-org-node__worker-model">{model}</span> : null}
      {helpers.slice(0, count).map((h) => (
        <span key={h.name} className={cx('ds-org-node__helper', h.kind === 'other' && 'ds-org-node__helper--other')}>
          <Icon name={processIcons[h.kind]} size={16} />
          {h.kind === 'other' ? <span className="ds-org-node__helper-text">{h.name}</span> : null}
        </span>
      ))}
      {count < total ? <span className="ds-org-node__more">{`+${total - count}`}</span> : null}
    </span>
  );
  return (
    <div aria-hidden="true" className="ds-org-node__workers">
      {total > 0 ? (
        <Tooltip placement="bottom" content={<>{tip}</>}>
          {content}
        </Tooltip>
      ) : (
        content
      )}
    </div>
  );
}

/** One node of the org chart: a raised card that is a tree item. Not a button, so it holds a menu button. */
export const OrgChartNode = forwardRef<HTMLDivElement, OrgChartNodeProps>(function OrgChartNode(
  { node, level, posInSet, setSize, tabStop = false, helpersLabel, menuButtonLabel, menuLabel, lit = false, dimmed = false, entering = false, leaving = false, hideTasks = false, onTaskFocus, onActivate, className, onKeyDown, onClick, onContextMenu, ...rest },
  ref,
) {
  // `workersMoreLabel` is deprecated and ignored: it is only kept off the DOM.
  delete (rest as { workersMoreLabel?: unknown }).workersMoreLabel;
  const [menuOpen, setMenuOpen] = useState(false);
  const hasMenu = Boolean(node.menu && node.menu.length > 0);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const actions = node.kind === 'ceo' ? undefined : node.actions;
  const body = (
    <div
      {...rest}
      ref={mergeRefs(ref, nodeRef)}
      role="treeitem"
      tabIndex={tabStop ? 0 : -1}
      aria-level={level}
      aria-posinset={posInSet}
      aria-setsize={setSize}
      aria-disabled={node.inert || undefined}
      aria-label={orgNodeName(node, helpersLabel)}
      data-node-id={node.id}
      className={cx('ds-org-node', node.inert && 'is-inert', node.workers && 'has-workers', lit && 'is-lit', dimmed && 'is-dimmed', entering && 'ds-pop', leaving && 'is-leaving', className)}
      {...(leaving ? { inert: '' } : {})}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        if (hasMenu && (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) {
          event.preventDefault();
          setMenuOpen(true);
          return;
        }
        if ((event.key === 'Enter' || event.key === ' ') && !node.inert) {
          event.preventDefault();
          onActivate?.();
        }
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !node.inert) onActivate?.();
      }}
      onContextMenu={(event) => {
        onContextMenu?.(event);
        if (event.defaultPrevented || !hasMenu || leaving) return;
        event.preventDefault();
        setMenuOpen(true);
      }}
    >
      <Avatar
        kind={node.kind === 'ceo' ? 'person' : node.kind === 'cos' ? 'cos' : 'department'}
        size={28}
        name={node.name}
        decorative
        {...node.avatar}
        onClick={node.onAvatarClick ? (event) => {
          event.stopPropagation();
          node.onAvatarClick?.();
        } : undefined}
        label={node.onAvatarClick ? node.avatarLabel : undefined}
      />
      {/* The spaces between the texts draw nothing in these flex boxes. They keep the words apart in the node's text content. */}
      <div className="ds-org-node__text">
        <span className="ds-org-node__name">{node.name}</span>
        {' '}
        {node.role || node.model ? (
          <span className="ds-org-node__role">{[node.role, node.model].filter(Boolean).join(', ')}</span>
        ) : null}
        {' '}
        {node.status ? <span className="ds-org-node__status">{statusMark(node.status)}</span> : null}
        {' '}
        {node.lookProblem ? (
          <span className="ds-org-node__look-problem">
            <Icon name="alert" size={12} />
            <span className="ds-org-node__look-problem-text">{node.lookProblem}</span>
          </span>
        ) : null}
        {' '}
        {node.skillProblem ? (
          <span className="ds-org-node__skill-problem">
            <span className="ds-org-node__skill-problem-icon">
              <Icon name="alert" size={12} />
            </span>
            <span className="ds-org-node__skill-problem-text">{node.skillProblem}</span>
          </span>
        ) : null}
        {actions ? (
          <RoleActionsInDisabledContext.Provider value={Boolean(node.inert)}>
            <RoleActions
              className="ds-org-node__actions"
              schedule={actions.schedule}
              skills={actions.skills}
              chat={node.inert ? undefined : actions.chat}
              tabStop={tabStop && !leaving}
              muted={dimmed}
            />
          </RoleActionsInDisabledContext.Provider>
        ) : null}
      </div>
      {' '}
      {node.menu && node.menu.length > 0 ? (
        <span className="ds-org-node__menu" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <Menu
            items={node.menu}
            label={menuLabel}
            align="end"
            open={menuOpen}
            onOpenChange={setMenuOpen}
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
      {node.workers ? <OrgWorkers workers={node.workers} /> : null}
      {node.kind !== 'ceo' && !hideTasks ? (
        <OrgNodeTasks
          tasks={node.tasks ?? []}
          allTasks={node.allTasks}
          ownerId={node.id}
          level={level + 1}
          leaving={leaving}
          onItemFocus={onTaskFocus}
          onFocusLost={() => nodeRef.current?.focus()}
        />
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

/** Legend sample: a short solid line, as the edges of the chart. */
export function OrgLineSample() {
  return <span className="ds-org-chart__sample-line" />;
}

/** Legend sample: a small dashed capsule, as the "+{n}" skill pills. */
export function OrgDashedPillSample() {
  return <span className="ds-org-chart__sample-pill" />;
}

/** What a skill pill menu item asks for. */
export type OrgSkillMenuAction = 'open' | 'open-role-skills' | 'check-first';

/** Visible text of the skill pill menu. Defaults are English. */
export interface OrgSkillMenuLabels {
  /** Accessible name of the menu ("Actions for {skill name}"). */
  menu: (skillName: string) => string;
  open: string;
  /** "Open {role}'s skills"; the argument is the owner's name. */
  openRoleSkills: (ownerName: string) => string;
  checkFirst: string;
}

const defaultSkillMenuLabels: OrgSkillMenuLabels = {
  menu: (name) => `Actions for ${name}`,
  open: 'Open',
  openRoleSkills: (owner) => `Open ${owner}'s skills`,
  checkFirst: 'Check first',
};

const markerIcons = { 'needs-check': 'alert', 'needs-tools': 'wrench', adapted: 'git-fork' } as const;

interface OrgPillViewProps {
  pill: OrgSkillPill;
  dataKey: string;
  lit: boolean;
  dimmed: boolean;
  tabStop: boolean;
  /** The tooltip line that lists every role that uses the skill, each once, chief of staff last ("Used by Sam, Lee and Robin"). */
  roleNames?: string;
  onEnter: () => void;
  onLeave: () => void;
  onOpen?: () => void;
  /** Set: the pill opens the Menu "Actions for {name}" on right click, the Menu key and Shift+F10. */
  onMenu?: (action: OrgSkillMenuAction) => void;
  menuLabels: OrgSkillMenuLabels;
  ownerName: string;
}

/** One skill pill: an outlined capsule with the plugin name, the skill name and markers. */
function OrgPillView({ pill, dataKey, lit, dimmed, tabStop, roleNames, onEnter, onLeave, onOpen, onMenu, menuLabels, ownerName }: OrgPillViewProps) {
  const words = [...(pill.markers ?? []).map((m) => m.label), pill.usedByCosLabel].filter(Boolean).join('. ');
  const button = (
    <button
      type="button"
      data-pill-id={dataKey}
      tabIndex={tabStop ? 0 : -1}
      aria-description={words || undefined}
      className={cx('ds-org-pill', lit && 'is-lit', dimmed && 'is-dimmed')}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      onClick={onOpen}
    >
      {pill.plugin ? <span className="ds-org-pill__plugin">{pill.plugin} </span> : null}
      <span className="ds-org-pill__name">{pill.name}</span>
      {(pill.markers ?? []).map((m) => (
        <span key={m.kind} className={cx('ds-org-pill__marker', `ds-org-pill__marker--${m.kind}`)} aria-hidden="true">
          {m.kind === 'changed' ? <span className="ds-org-pill__dot" /> : <Icon name={markerIcons[m.kind]} size={12} />}
        </span>
      ))}
    </button>
  );
  const status = (pill.markers ?? []).map((m) => m.label).join('. ');
  const tip = pill.tooltip ?? (status ? `${status}.` : null);
  const lines = [pill.plugin ? pill.pluginLine : null, tip, roleNames].filter((l): l is NonNullable<typeof l> => Boolean(l));
  const content =
    lines.length > 1 ? (
      <>
        {lines.map((l, i) => (
          <span key={i} className="ds-org-pill__tip-line">{l}</span>
        ))}
      </>
    ) : (
      (lines[0] ?? null)
    );
  const trigger = onMenu ? (
    <Menu
      contextMenu
      label={menuLabels.menu(pill.name)}
      trigger={button}
      items={[
        { id: 'open', label: menuLabels.open, onSelect: () => onMenu('open') },
        { id: 'open-role-skills', label: menuLabels.openRoleSkills(ownerName), onSelect: () => onMenu('open-role-skills') },
        { id: 'check-first', label: menuLabels.checkFirst, onSelect: () => onMenu('check-first') },
      ]}
    />
  ) : (
    button
  );
  return content ? <Tooltip content={content} placement="bottom">{trigger}</Tooltip> : trigger;
}

/**
 * How many distinct skills the pills show: copies of one skill (one per row of departments) count once.
 * Use it for the "Skills shown: {count}" announcement.
 */
export function orgSkillCount(roles: OrgNodeData[]): number {
  return new Set(roles.flatMap((n) => (n.skills?.pills ?? []).map((p) => p.id))).size;
}

/** One skill: drawn once, near its users. */
interface PillEntry {
  pill: OrgSkillPill;
  owner: OrgNodeData;
  /** Unique key of the skill: owner id and pill id. */
  key: string;
  /** Every role that uses the skill, the chief of staff included. */
  all: string[];
  /** The departments a link runs to (the chief of staff has a link only on a skill that only it uses). */
  users: string[];
}

/** Dash pattern of the skill links: 4 on, 3 off. */
const LINK_DASH = '4 3';

export interface OrgLooksNote {
  /** `warning` for problems; `neutral` when only the old look file was ignored. */
  tone: 'warning' | 'neutral';
  /** The sentences of the problems. */
  text: string;
  /** "Ask {cosName} to fix". Leave out for the neutral note. */
  actionLabel?: string;
  onAction?: () => void;
}

export interface OrgHighlight {
  /** Light this role and its pills. */
  nodeId?: string;
  /** Light this pill (by its `id`) and the roles that use it. */
  pillId?: string;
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
  /** Stale error: the chart stays and the banner reads above it. An object adds a fix action (for example "Try again") to the banner. */
  staleError?: string | { text: string; actionLabel: string; onAction?: () => void; actionBusy?: boolean };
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
  /** Hover or focus reached a skill pill (`target` set) or left it (`null`). Fires for every copy of the pill; use it to light the same skill elsewhere. */
  onSkillHighlight?: (target: { pill: OrgSkillPill; owner: OrgNodeData } | null) => void;
  /** @deprecated The chief of staff badge is gone: skills are drawn once near their users and linked. Ignored. */
  cosBadgeOnSharedOnly?: boolean;
  /** Called on Esc. */
  onEscape?: () => void;
  legend?: OrgLegendItem[];
  /** Legend text about the tasks, shown with a clock sample while at least one task is drawn. It goes after the last item that has a sample. */
  tasksLegend?: ReactNode;
  /** Polite live region text ("Org chart updated: Sam added."). */
  liveMessage?: string;
  /** @deprecated The helpers under a node have one tooltip for the whole row. Ignored. */
  workersMoreLabel?: (count: number, names: string[]) => string;
  /** The legend lines about helpers. They go after the last item with a sample, before the tasks line. */
  helpersLegend?: OrgHelpersLegend;
  /** Skills layer, static: light a role or a pill and its related set; the rest turns muted (text and borders, never opacity). */
  highlight?: OrgHighlight;
  /** Skills layer: the "+{n} more skills" pill (more skills in the org), drawn after the last pill. */
  moreSkillsLabel?: string;
  /** A skill pill was opened (click, Enter or Space). `owner` is the role whose `skills` holds the pill. */
  onSkillOpen?: (pill: OrgSkillPill, owner: OrgNodeData) => void;
  /** Set: right click, the Menu key or Shift+F10 on a pill opens the Menu "Actions for {skill name}" ("Open", "Open {role}'s skills", "Check first"); choosing an item calls this with the action. Escape closes it and returns focus to the pill. */
  onSkillMenu?: (pill: OrgSkillPill, owner: OrgNodeData, action: OrgSkillMenuAction) => void;
  /** Texts of the skill pill menu. Default: English ("Actions for {name}", "Open", "Open {role}'s skills", "Check first"). */
  skillMenuLabels?: Partial<OrgSkillMenuLabels>;
  /** A "+n" pill (`owner` is its role) or the "+n more skills" pill (`owner` is `null`) was opened. While set, they are buttons in the pills' keyboard group. */
  onMoreSkillsOpen?: (owner: OrgNodeData | null) => void;
  /** Under the chart: the looks file note (`role="status"`). */
  looksNote?: OrgLooksNote;
}

/**
 * The org chart view: back button, optional skills switch, a tree of the CEO, the chief of staff and the departments on a
 * balanced grid, a legend and a polite live region. One roving tab stop, starting on the chief of staff.
 */
export const OrgChart = forwardRef<HTMLDivElement, OrgChartProps>(function OrgChart(
  {
    label, ceo, cos, departments, state = 'ready', loadingLabel, error, staleError, columns, backLabel, onBack, skillsSwitchLabel,
    showSkills = false, onShowSkillsChange, skillsStatus, emptyTitle, emptyText, helpersLabel, menuButtonLabel, menuLabel,
    onActivate, onEscape, legend, liveMessage, helpersLegend, highlight, moreSkillsLabel, onSkillOpen, onSkillMenu, skillMenuLabels, onMoreSkillsOpen, onSkillHighlight, looksNote, tasksLegend, className, ...rest
  },
  ref,
) {
  // `cosBadgeOnSharedOnly` is deprecated and ignored: it stays in `rest` only to keep it off the DOM below.
  delete (rest as { cosBadgeOnSharedOnly?: boolean }).cosBadgeOnSharedOnly;
  delete (rest as { workersMoreLabel?: unknown }).workersMoreLabel;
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
  // Added and removed departments: a new node pops in and its edge draws on after it; a removed node stays for its exit (fast).
  const knownIds = useRef<Set<string> | null>(null);
  const previousDepartments = useRef<OrgNodeData[]>(departments);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const [ghosts, setGhosts] = useState<Array<{ node: OrgNodeData; index: number }>>([]);
  const reducedMotion = usePrefersReducedMotion();
  const later = useUnmountTimers();
  if (knownIds.current === null) knownIds.current = new Set(departments.map((d) => d.id));
  useLayoutEffect(() => {
    const known = knownIds.current!;
    const ids = new Set(departments.map((d) => d.id));
    const added = departments.filter((d) => !known.has(d.id)).map((d) => d.id);
    const removed = previousDepartments.current.map((node, index) => ({ node, index })).filter((r) => !ids.has(r.node.id));
    previousDepartments.current = departments;
    added.forEach((id) => known.add(id));
    if (added.length > 0) {
      setFresh((prev) => new Set([...prev, ...added]));
      later(() => setFresh((prev) => new Set([...prev].filter((id) => !added.includes(id)))), durationMs('base') + durationMs('fold'));
    }
    if (removed.length > 0 && !reducedMotion) {
      setGhosts((g) => [...g, ...removed]);
      later(() => setGhosts((g) => g.filter((x) => !removed.some((r) => r.node.id === x.node.id))), durationMs('fast'));
    }
    // A node removed and added again later counts as new.
    removed.forEach((r) => known.delete(r.node.id));
  }, [departments, reducedMotion, later]);
  const shownDepartments = [...departments];
  ghosts
    .filter((g) => !departments.some((d) => d.id === g.node.id))
    .forEach((g) => shownDepartments.splice(Math.min(g.index, shownDepartments.length), 0, g.node));
  const rows = orgRows(shownDepartments, cols);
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
    const target = event.target as HTMLElement;
    const items = (owner: string) =>
      Array.from(canvas.current?.querySelectorAll<HTMLElement>('[data-task-owner]:not(.is-leaving)') ?? []).filter((e) => e.dataset.taskOwner === owner);
    const first = departments[0]?.id;
    const last = departments.length > 0 ? departments[departments.length - 1]!.id : cos.id;
    const owner = target.dataset.taskOwner;
    if (owner !== undefined) {
      const list = items(owner);
      const i = list.indexOf(target);
      let item: HTMLElement | undefined;
      let node: string | undefined;
      if (event.key === 'ArrowUp') {
        item = list[i - 1];
        if (!item) node = owner;
      } else if (event.key === 'ArrowDown') {
        item = list[i + 1];
        if (!item && owner === cos.id) node = first;
      } else if (event.key === 'ArrowLeft') node = owner;
      else if (event.key === 'Home') node = ceo.id;
      else if (event.key === 'End') node = last;
      else if (event.key !== 'ArrowRight') return;
      event.preventDefault();
      if (item) item.focus();
      else if (node) focusNode(node);
      return;
    }
    const current = target.closest<HTMLElement>('[data-node-id]');
    if (!current || target !== current) return;
    const id = current.dataset.nodeId as string;
    const di = departments.findIndex((d) => d.id === id);
    let next: string | undefined;
    if (event.key === 'ArrowDown') {
      const task = items(id)[0];
      if (task) {
        event.preventDefault();
        task.focus();
        return;
      }
    }
    if (event.key === 'Home') next = ceo.id;
    else if (event.key === 'End') next = last;
    else if (event.key === 'ArrowUp') next = id === ceo.id ? undefined : id === cos.id ? ceo.id : cos.id;
    else if (event.key === 'ArrowDown') next = id === ceo.id ? cos.id : id === cos.id ? first : undefined;
    else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && di >= 0) {
      const step = event.key === 'ArrowRight' ? 1 : -1;
      next = departments[(di + step + departments.length) % departments.length]!.id;
    }
    if (next) {
      event.preventDefault();
      focusNode(next);
    }
  };

  const skillsOn = Boolean(showSkills && skillsSwitchLabel);
  const roles = [cos, ...departments];
  // Each row of departments has a band under it; a skill sits in the band under the lowest row that holds one of its users.
  const bandCount = Math.max(rows.length, 1);
  const rowOf = new Map<string, number>();
  rows.forEach((row, r) => row.forEach((n) => rowOf.set(n.id, r)));
  const roleName = new Map(roles.map((n) => [n.id, n.name]));
  // "Used by Sam, Lee and Robin": each name once, the chief of staff last.
  const usedByLine = (ids: string[]) => {
    const names = Array.from(new Set([...ids.filter((u) => u !== cos.id), ...ids.filter((u) => u === cos.id)].map((u) => roleName.get(u)).filter((x): x is string => Boolean(x))));
    if (names.length === 0) return undefined;
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return `Used by ${list}`;
  };
  // One entry per skill, drawn once.
  const pillRows: PillEntry[] = roles.flatMap((n) =>
    (n.skills?.pills ?? []).map((p) => {
      const all = Array.from(new Set([n.id, ...(p.alsoUsedBy ?? []), ...(p.usedByCosLabel ? [cos.id] : [])]));
      return { pill: p, owner: n, key: `${n.id}-${p.id}`, all, users: all.filter((u) => u !== cos.id && rowOf.has(u)) };
    }),
  );
  // Everything the layout places: the skills, the "+n" pills of a role and the "+n more skills" pill.
  const slotMeta: Array<Omit<SkillSlot, 'w' | 'h'>> = [
    ...pillRows.map((r) => ({
      key: r.key,
      zone: (r.users.length === 0 && r.all.includes(cos.id) ? 'cos' : 'band') as SkillSlot['zone'],
      band: Math.max(0, ...r.users.map((u) => rowOf.get(u) ?? 0)),
      users: r.users,
      withCos: r.users.length > 0 && r.all.includes(cos.id),
    })),
    ...roles
      .filter((n) => n.skills?.moreLabel)
      .map((n) => ({ key: `${n.id}-more`, zone: (n.id === cos.id ? 'cos' : 'band') as SkillSlot['zone'], band: rowOf.get(n.id) ?? 0, users: n.id === cos.id ? [] : [n.id] })),
    ...(moreSkillsLabel ? [{ key: 'more-skills', zone: 'band' as const, band: bandCount - 1, users: [] }] : []),
  ];
  // Hover or focus on a pill or a node lights its set and draws its links stronger.
  const [hover, setHover] = useState<{ base?: string; nodeId?: string } | null>(null);
  // The related set of a lit role (its pills) or a lit pill (the roles that use it). With `highlight`, everything else is dimmed.
  const dimming = Boolean(highlight && (highlight.nodeId || highlight.pillId));
  const litNodes = new Set<string>();
  const litPills = new Set<string>();
  if (highlight?.nodeId) {
    litNodes.add(highlight.nodeId);
    pillRows.filter((r) => r.all.includes(highlight.nodeId!)).forEach((r) => litPills.add(r.key));
  }
  if (highlight?.pillId) {
    pillRows.filter((r) => r.pill.id === highlight.pillId).forEach((r) => {
      litPills.add(r.key);
      r.all.forEach((u) => litNodes.add(u));
    });
  }
  // Hover or focus on a pill lights it and every role that uses it; on a role, the role and its pills. No dimming.
  if (skillsOn && hover?.base) {
    pillRows.filter((r) => r.key === hover.base).forEach((r) => {
      litPills.add(r.key);
      r.all.forEach((u) => litNodes.add(u));
    });
  }
  if (skillsOn && hover?.nodeId) {
    litNodes.add(hover.nodeId);
    pillRows.filter((r) => r.all.includes(hover.nodeId!)).forEach((r) => litPills.add(r.key));
  }

  const stage = useRef<HTMLDivElement | null>(null);
  const pillGroup = useRef<HTMLDivElement | null>(null);
  // Measured and computed from the boxes: the skill links, where each pill sits and how tall each band is.
  const [geo, setGeo] = useState<{ skillLinks: SkillLinkPath[]; heights: number[]; pos: Record<string, { x: number; y: number }> }>({ skillLinks: [], heights: [], pos: {} });
  const [pillStop, setPillStop] = useState<string | null>(null);
  const moreKeys = onMoreSkillsOpen ? [...roles.filter((n) => n.skills?.moreLabel).map((n) => `${n.id}-more`), ...(moreSkillsLabel ? ['more-skills'] : [])] : [];
  const stopKey = pillRows.some((r) => r.key === pillStop) || (pillStop !== null && moreKeys.includes(pillStop)) ? pillStop : (pillRows[0]?.key ?? moreKeys[0] ?? null);
  // Skill links are SVG drawn over the stage from the measured boxes; they follow the layout.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const measure = () => {
      const box = el.getBoundingClientRect();
      let skillLinks: SkillLinkPath[] = [];
      let heights: number[] = [];
      let pos: Record<string, { x: number; y: number }> = {};
      if (box.width > 0) {
        const rel = (e: Element) => {
          const r = e.getBoundingClientRect();
          return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top };
        };
        if (skillsOn) {
          const nodes: Record<string, SkillNodeBox> = {};
          rowOf.forEach((row, id) => {
            const nodeEl = el.querySelector(`[data-node-id="${id}"]`);
            const wrapEl = nodeEl?.closest('.ds-org-node-wrap');
            if (!nodeEl || !wrapEl) return;
            const n = rel(nodeEl);
            const w = rel(wrapEl);
            nodes[id] = { row, cx: (n.left + n.right) / 2, left: w.left, right: w.right, bottom: w.bottom, nodeBottom: n.bottom };
          });
          const cosEl = el.querySelector(`[data-node-id="${cos.id}"]`);
          const c = cosEl ? rel(cosEl) : null;
          const cosWrap = cosEl?.closest('.ds-org-node-wrap');
          const cw = cosWrap ? rel(cosWrap) : null;
          const cosNode: SkillNodeBox | undefined = c && cw ? { row: -1, cx: (c.left + c.right) / 2, left: cw.left, right: cw.right, bottom: cw.bottom, nodeBottom: c.bottom } : undefined;
          const bands = Array.from({ length: bandCount }, (_, b) => {
            const space = el.querySelector(`[data-band-space="${b}"]`);
            const r = space ? rel(space) : null;
            return { top: r ? r.top : 0, trunk: r && b < bandCount - 1 ? r.left : null };
          });
          const slots: SkillSlot[] = slotMeta.flatMap((m) => {
            const slotEl = el.querySelector(`[data-slot="${m.key}"]`);
            if (!slotEl) return [];
            const r = slotEl.getBoundingClientRect();
            return [{ ...m, w: Math.round(r.width), h: Math.round(r.height) }];
          });
          const out = layoutSkills({
            width: box.width,
            slots,
            nodes,
            cos: c ? { right: c.right, cy: (c.top + c.bottom) / 2 } : undefined,
            cosNode,
            bands,
            pillGap: spacePx('8'),
            rowGap: spacePx('12'),
            bandGap: spacePx('32'),
            busAbove: spacePx('16'),
            lane: spacePx('12'),
            cosGap: spacePx('24'),
            cosRowGap: spacePx('8'),
          });
          pos = out.pos;
          heights = out.heights;
          skillLinks = out.links;
        }
      }
      const next = { skillLinks, heights, pos };
      setGeo((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // Tasks that leave shrink the tree without always changing the size of the stage.
    if (canvas.current) ro.observe(canvas.current);
    el.querySelectorAll('[data-slot]').forEach((slot) => ro.observe(slot));
    return () => ro.disconnect();
  });

  const pillKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-pill-id]');
    if (!current || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    // Reading order is the order on screen: top to bottom, then left to right (the chief of staff's own skills come first).
    const found = Array.from(pillGroup.current?.querySelectorAll<HTMLElement>('[data-pill-id]') ?? []);
    const rects = new Map(found.map((e) => [e, e.getBoundingClientRect()]));
    const all = [...found].sort((a, b) => Math.round(rects.get(a)!.top) - Math.round(rects.get(b)!.top) || rects.get(a)!.left - rects.get(b)!.left);
    const i = all.indexOf(current);
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowLeft') next = all[Math.max(i - 1, 0)];
    else if (event.key === 'ArrowRight') next = all[Math.min(i + 1, all.length - 1)];
    else if (event.key === 'Home') next = all[0];
    else if (event.key === 'End') next = all[all.length - 1];
    else {
      // Up and Down: the nearest pill in x of the pill row above or below.
      const boxes = all.map((e) => rects.get(e)!);
      const mine = boxes[i]!;
      const tops = Array.from(new Set(boxes.map((b) => Math.round(b.top)))).sort((a, b) => a - b);
      const at = tops.indexOf(Math.round(mine.top)) + (event.key === 'ArrowDown' ? 1 : -1);
      const rowTop = tops[at];
      if (rowTop !== undefined) {
        const centre = (mine.left + mine.right) / 2;
        let best = Infinity;
        all.forEach((e, k) => {
          const b = boxes[k]!;
          const dist = Math.abs((b.left + b.right) / 2 - centre);
          if (Math.round(b.top) === rowTop && dist < best) {
            best = dist;
            next = e;
          }
        });
      }
    }
    event.preventDefault();
    if (next) {
      setPillStop(next.dataset.pillId ?? null);
      next.focus();
    }
  };

  const more = (key: string, text: ReactNode, off: boolean, owner: OrgNodeData | null) =>
    onMoreSkillsOpen ? (
      <button
        key={key}
        type="button"
        data-more-key={key}
        data-pill-id={key}
        tabIndex={stopKey === key ? 0 : -1}
        className={cx('ds-org-pill', 'ds-org-pill--more', 'is-button', off && 'is-dimmed')}
        onFocus={() => setPillStop(key)}
        onClick={() => onMoreSkillsOpen(owner)}
      >
        {text}
      </button>
    ) : (
      <span key={key} data-more-key={key} className={cx('ds-org-pill', 'ds-org-pill--more', off && 'is-dimmed')}>{text}</span>
    );
  const pillView = (r: PillEntry) => (
    <OrgPillView
      key={r.key}
      pill={r.pill}
      dataKey={r.key}
      lit={litPills.has(r.key)}
      dimmed={dimming && !litPills.has(r.key)}
      tabStop={stopKey === r.key}
      roleNames={r.all.length > 1 ? usedByLine(r.all) : undefined}
      onEnter={() => {
        setHover({ base: r.key });
        setPillStop(r.key);
        onSkillHighlight?.({ pill: r.pill, owner: r.owner });
      }}
      onLeave={() => {
        setHover(null);
        onSkillHighlight?.(null);
      }}
      onOpen={onSkillOpen ? () => onSkillOpen(r.pill, r.owner) : undefined}
      onMenu={onSkillMenu ? (action) => onSkillMenu(r.pill, r.owner, action) : undefined}
      menuLabels={{ ...defaultSkillMenuLabels, ...skillMenuLabels }}
      ownerName={r.owner.name}
    />
  );
  // Every pill once, in reading order of its band (the chief of staff's own first). Each sits at the spot the layout gave it.
  const slotNodes: { key: string; node: ReactNode }[] = [
    ...pillRows.map((r) => ({ key: r.key, node: pillView(r) })),
    ...roles
      .filter((n) => n.skills?.moreLabel)
      .map((n) => ({ key: `${n.id}-more`, node: more(`${n.id}-more`, n.skills!.moreLabel, dimming && !litNodes.has(n.id), n) })),
    ...(moreSkillsLabel ? [{ key: 'more-skills', node: more('more-skills', moreSkillsLabel, dimming, null) }] : []),
  ];

  const nodeProps = (node: OrgNodeData, level: 1 | 2 | 3, pos?: number) => ({
    node,
    level,
    posInSet: pos,
    setSize: level === 3 ? departments.length : undefined,
    tabStop: stop === node.id,
    helpersLabel,
    menuButtonLabel: menuButtonLabel(node.name),
    menuLabel: menuLabel(node.name),
    lit: litNodes.has(node.id),
    dimmed: dimming && !litNodes.has(node.id),
    onFocus: () => {
      setStop(node.id);
      if (isRole(node.id)) setHover({ nodeId: node.id });
    },
    onBlur: () => setHover(null),
    onMouseEnter: () => {
      if (isRole(node.id)) setHover({ nodeId: node.id });
    },
    onMouseLeave: () => setHover(null),
    onActivate: () => onActivate?.(node),
    hideTasks: skillsOn,
    onTaskFocus: () => setStop(node.id),
  });
  const isRole = (id: string) => roles.some((n) => n.id === id);

  // Room in the canvas for a band: space.32 below the lowest node of the row, then the band's rows. The trunk runs through it.
  const bandSpace = (b: number, last: boolean) => {
    const h = geo.heights[b] ?? 0;
    return (
      <span
        key={`space-${b}`}
        aria-hidden="true"
        data-band-space={b}
        className={cx('ds-org-chart__band-space', !last && 'has-trunk')}
        style={{ height: h > 0 ? spacePx('32') + h : 0 }}
      />
    );
  };

  // The legend lines about helpers and tasks go after the last item with a sample, so a sample-less "read from" row stays last.
  const added: OrgLegendItem[] = [];
  if (helpersLegend) {
    // Every kind among the helpers, those folded into "+{n}" too: the row's tooltip names them.
    const kinds = new Set([cos, ...shownDepartments].flatMap(({ workers }) => workers?.names.map((name) => helperKind(workers, name).kind) ?? []));
    added.push({ id: 'ds-org-helpers', text: helpersLegend.text });
    for (const kind of LEGEND_KINDS) {
      const text = helpersLegend.kinds?.[kind];
      if (text && kinds.has(kind)) added.push({ id: `ds-org-helpers-${kind}`, sample: <Icon name={processIcons[kind]} size={16} />, text });
    }
  }
  if (tasksLegend && !skillsOn && roles.some((n) => (n.tasks?.length ?? 0) > 0)) {
    added.push({ id: 'ds-org-tasks', sample: <Icon name="clock" size={12} />, text: tasksLegend });
  }
  const at = (legend ?? []).reduce((found, item, i) => (item.sample ? i + 1 : found), 0);
  const legendItems = [...(legend ?? []).slice(0, at), ...added, ...(legend ?? []).slice(at)];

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
        typeof staleError === 'string' ? (
          <Banner tone="danger" role="alert">
            {staleError}
          </Banner>
        ) : (
          <Banner tone="danger" role="alert" actionLabel={staleError.actionLabel} onAction={staleError.onAction} actionBusy={staleError.actionBusy}>
            {staleError.text}
          </Banner>
        )
      ) : null}

      {state === 'loading' ? (
        <div className="ds-org-chart__loading" role="status" aria-label={loadingLabel}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="block" width="var(--size-node-width)" height="var(--size-node-min-height)" />
          ))}
        </div>
      ) : null}

      {state === 'ready' ? (
        <div ref={stage} className="ds-org-chart__stage">
          <svg className="ds-org-chart__links" aria-hidden="true" focusable="false">
            {/* Skill links are always drawn; the lit ones (hover or focus on a pill or a node) go last, on top. */}
            {[...geo.skillLinks]
              .map((l) => ({ l, on: litPills.has(l.pill) && litNodes.has(l.user) }))
              .sort((x, y) => Number(x.on) - Number(y.on))
              .map(({ l, on }) => (
                <path key={l.id} d={l.d} strokeDasharray={LINK_DASH} data-link-pill={l.pill} data-link-user={l.user} className={cx('ds-org-chart__link', 'ds-org-chart__link--skill', on && 'is-lit')} />
              ))}
          </svg>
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
                {skillsOn ? bandSpace(0, true) : null}
              </>
            ) : (
              rows.map((row, r) => (
                <Fragment key={r}>
                  <div className="ds-org-chart__row-block">
                    <span className="ds-org-chart__edge" aria-hidden="true" />
                    <div role="group" className="ds-org-chart__row">
                      <span className="ds-org-chart__bus" aria-hidden="true" />
                      {row.map((node, c) => (
                        <div key={node.id} className={cx('ds-org-chart__cell', fresh.has(node.id) && !reducedMotion && 'is-new')}>
                          <OrgChartNode
                            {...nodeProps(node, 3, r * rows[0]!.length + c + 1)}
                            entering={fresh.has(node.id)}
                            leaving={!departments.some((d) => d.id === node.id)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  {skillsOn ? bandSpace(r, r === rows.length - 1) : null}
                </Fragment>
              ))
            )}
          </div>
          {skillsOn ? (
            <div ref={pillGroup} role="group" aria-label={skillsSwitchLabel} className="ds-org-chart__pills" onKeyDown={pillKeys}>
              {slotNodes.map((i) => (
                <div
                  key={i.key}
                  data-slot={i.key}
                  className="ds-org-chart__slot"
                  style={geo.pos[i.key] ? { left: geo.pos[i.key]!.x, top: geo.pos[i.key]!.y } : undefined}
                >
                  {i.node}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {state === 'ready' && looksNote ? (
        <Banner tone={looksNote.tone} role="status" actionLabel={looksNote.actionLabel} onAction={looksNote.onAction}>
          {looksNote.text}
        </Banner>
      ) : null}

      {state === 'ready' && legendItems.length > 0 ? (
        <ul className="ds-org-chart__legend">
          {legendItems.map((item) => (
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
