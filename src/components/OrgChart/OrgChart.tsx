import { Fragment, forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
import { durationMs, spacePx, usePrefersReducedMotion } from '../_internal/motion';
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
   * The words for the chief of staff badge ("Used by {name}"; read by screen readers after the marker words). The badge
   * ends every pill the chief of staff uses, its own included; there is no link from the chief of staff.
   */
  usedByCosLabel?: string;
  /** Ids of the other roles that use the skill; a dashed link is drawn from each when the pill is lit. The role whose `skills` holds the pill is always linked. */
  alsoUsedBy?: string[];
  /** First line of the tooltip of a plugin skill ("{skill} from {plugin}"). */
  pluginLine?: string;
  /** Tooltip body; by default the marker words. A second line lists every role that uses the skill ("Used by Sam, Lee and Robin"). */
  tooltip?: ReactNode;
}

export interface OrgNodeSkills {
  /** Label of the count button ("3 skills" or "No skills"). Leave it out to draw no count line (for example when skills are off): the pills and the "+n" pill still draw. */
  countLabel?: string;
  /** Accessible name of the count button ("3 for Sam, one needs a check. Open skills."). The note lives here, not in the visible label. */
  ariaLabel?: string;
  /** The most urgent marker among the role's skills: its 12 px icon follows the count label. Words belong in `ariaLabel`. */
  marker?: OrgSkillMarkerKind;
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
  /** First sentence of each agent's description, by agent file name: the chip's tooltip (default: the name). */
  descriptions?: Record<string, string>;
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
  avatar?: Pick<AvatarProps, 'look' | 'icon' | 'src' | 'color' | 'initials' | 'iconNode'>;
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
  /** Tooltip of the "+{n}" chip, listing the folded worker names ("+2 more: gamma-checker, delta-writer"). */
  workersMoreLabel: (count: number, names: string[]) => string;
  /** Skills layer: this node is part of the lit set. */
  lit?: boolean;
  /** Skills layer: another set is lit; the node's text and border go muted (never opacity). */
  dimmed?: boolean;
  /** The node was added just now: it pops in once (base, pop). `OrgChart` sets it; under reduced motion it is a one-frame fade. */
  entering?: boolean;
  /** The node was removed just now: it fades out (fast, exit) and ignores input. `OrgChart` sets it. */
  leaving?: boolean;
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

export function orgNodeName(node: OrgNodeData, helpersLabel: string): string {
  const head = [node.name, node.role, node.model, node.status?.text, node.lookProblem].filter(Boolean).join(', ');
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
  { node, level, posInSet, setSize, tabStop = false, helpersLabel, menuButtonLabel, menuLabel, workersMoreLabel, lit = false, dimmed = false, entering = false, leaving = false, onActivate, className, onKeyDown, onClick, onContextMenu, ...rest },
  ref,
) {
  const [menuOpen, setMenuOpen] = useState(false);
  const hasMenu = Boolean(node.menu && node.menu.length > 0);
  const hasCount = Boolean(node.skills?.countLabel);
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
      className={cx('ds-org-node', node.inert && 'is-inert', hasCount && 'has-skills', node.workers && 'has-workers', lit && 'is-lit', dimmed && 'is-dimmed', entering && 'ds-pop', leaving && 'is-leaving', className)}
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
      <div className="ds-org-node__text">
        <span className="ds-org-node__name">{node.name}</span>
        {node.role || node.model ? (
          <span className="ds-org-node__role">{[node.role, node.model].filter(Boolean).join(', ')}</span>
        ) : null}
        {node.status ? <span className="ds-org-node__status">{statusMark(node.status)}</span> : null}
        {node.lookProblem ? (
          <span className="ds-org-node__look-problem">
            <Icon name="alert" size={12} />
            <span className="ds-org-node__look-problem-text">{node.lookProblem}</span>
          </span>
        ) : null}
      </div>
      {node.skills && hasCount ? (
        <span className="ds-org-node__skills" data-skills-for={node.id} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <Button variant="ghost" size="sm" aria-label={node.skills.ariaLabel} onClick={node.skills.onOpen}>
            {node.skills.countLabel}
            {node.skills.marker ? (
              <span className={cx('ds-org-pill__marker', `ds-org-pill__marker--${node.skills.marker}`)} aria-hidden="true">
                {node.skills.marker === 'changed' ? <span className="ds-org-pill__dot" /> : <Icon name={markerIcons[node.skills.marker]} size={12} />}
              </span>
            ) : null}
          </Button>
        </span>
      ) : null}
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
    <div className={cx('ds-org-node-wrap', hasCount && 'has-skills')}>
      {node.tooltip ? <Tooltip content={node.tooltip} placement="bottom">{body}</Tooltip> : body}
      {node.workers ? (
        // The row is visual only: the node's accessible name already lists the helpers and their model.
        <div ref={workersRow} aria-hidden="true" data-workers-for={node.id} className="ds-org-node__workers">
          {node.workers.model ? <span className="ds-org-node__worker-model">{node.workers.model}</span> : null}
          {shown.map((name) => (
            <Tooltip key={name} placement="bottom" content={node.workers?.descriptions?.[name] ?? name} className="ds-org-node__chip-anchor">
              <Chip tone="outline" compact className="ds-org-node__chip">
                <span className="ds-org-node__chip-text">{name}</span>
              </Chip>
            </Tooltip>
          ))}
          {folded.length > 0 ? (
            <Tooltip placement="bottom" content={workersMoreLabel(folded.length, folded)} className="ds-org-node__more-anchor">
              <Chip tone="outline" compact className="ds-org-node__more">{`+${folded.length}`}</Chip>
            </Tooltip>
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

/** Legend sample: a short solid line, as the edges of the chart. */
export function OrgLineSample() {
  return <span className="ds-org-chart__sample-line" />;
}

/** Legend sample: a small dashed capsule, as the "+{n}" skill pills. */
export function OrgDashedPillSample() {
  return <span className="ds-org-chart__sample-pill" />;
}

/** Legend sample: the chief of staff badge that ends a skill pill the chief of staff also uses. */
export function OrgCosBadge({ avatar, name = '' }: { avatar?: OrgNodeData['avatar']; name?: string }) {
  return (
    <span className="ds-org-pill__badge">
      <Avatar kind="cos" size={16} name={name} decorative {...avatar} />
    </span>
  );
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
  /** The skill this pill is a copy of; every copy of a skill shares it. */
  skillKey: string;
  lit: boolean;
  dimmed: boolean;
  tabStop: boolean;
  /** The chief of staff uses the skill (owns it or shares it): the pill ends in the badge. */
  usedByCos: boolean;
  /** The tooltip line that lists every role that uses the skill, each once, chief of staff last ("Used by Sam, Lee and Robin"). */
  roleNames?: string;
  badgeAvatar?: OrgNodeData['avatar'];
  badgeName?: string;
  onEnter: () => void;
  onLeave: () => void;
  onOpen?: () => void;
  /** Set: the pill opens the Menu "Actions for {name}" on right click, the Menu key and Shift+F10. */
  onMenu?: (action: OrgSkillMenuAction) => void;
  menuLabels: OrgSkillMenuLabels;
  ownerName: string;
}

/** One skill pill: an outlined capsule with the plugin name, the skill name, markers and the chief of staff badge. */
function OrgPillView({ pill, dataKey, skillKey, lit, dimmed, tabStop, usedByCos, roleNames, badgeAvatar, badgeName, onEnter, onLeave, onOpen, onMenu, menuLabels, ownerName }: OrgPillViewProps) {
  const words = [...(pill.markers ?? []).map((m) => m.label), pill.usedByCosLabel].filter(Boolean).join('. ');
  const button = (
    <button
      type="button"
      data-pill-id={dataKey}
      data-skill-id={skillKey}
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
      {usedByCos ? <OrgCosBadge avatar={badgeAvatar} name={badgeName} /> : null}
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

/** One drawn pill: the owner's pill, or a copy of it in the band of another row that has a user of the skill. */
interface PillEntry {
  pill: OrgSkillPill;
  owner: OrgNodeData;
  /** Key of the owner's pill; every copy of the skill shares it. */
  base: string;
  key: string;
  band: number;
  copy: boolean;
  /** Every role that uses the skill, in all rows. */
  all: string[];
  /** The roles of this pill's own row that use it, the chief of staff left out: a link runs from each when the pill is lit. */
  users: string[];
  /** The skill has a pill in more than one band. */
  shared: boolean;
  /** The chief of staff uses the skill: the pill carries its badge. */
  usedByCos: boolean;
}

interface OrgLink {
  d: string;
  kind: 'stub' | 'skill';
  /** Skill links only: the pill and the role they join. Drawn only while both are lit. */
  pill?: string;
  user?: string;
}

/** Splits pills in reading order into two clusters whose widths are closest; the first has at least one pill when two or more. */
export function orgSplitByWidth(widths: number[], gap: number): number {
  if (widths.length < 2) return widths.length;
  const total = widths.reduce((s, w) => s + w, 0) + gap * (widths.length - 1);
  let best = Math.ceil(widths.length / 2);
  let bestDiff = Infinity;
  let left = 0;
  for (let i = 1; i < widths.length; i += 1) {
    left += widths[i - 1]! + (i > 1 ? gap : 0);
    const diff = Math.abs(left - (total - left - gap));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return best;
}

/** Dash pattern of the worker stubs and the skill links: 4 on, 3 off. */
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
  /** The chief of staff badge ends a pill of the chief of staff's own only when another role shares the skill (default: it ends every pill the chief of staff uses). */
  cosBadgeOnSharedOnly?: boolean;
  /** Called on Esc. */
  onEscape?: () => void;
  legend?: OrgLegendItem[];
  /** Polite live region text ("Org chart updated: Sam added."). */
  liveMessage?: string;
  /** Tooltip of a "+{n}" worker chip, listing the folded names ("+2 more: a, b"). */
  workersMoreLabel: (count: number, names: string[]) => string;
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
    onActivate, onEscape, legend, liveMessage, workersMoreLabel, highlight, moreSkillsLabel, onSkillOpen, onSkillMenu, skillMenuLabels, onMoreSkillsOpen, onSkillHighlight, cosBadgeOnSharedOnly = false, looksNote, className, ...rest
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
  // Added and removed departments: a new node pops in and its edge draws on after it; a removed node stays for its exit (fast).
  const knownIds = useRef<Set<string> | null>(null);
  const previousDepartments = useRef<OrgNodeData[]>(departments);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const [ghosts, setGhosts] = useState<Array<{ node: OrgNodeData; index: number }>>([]);
  const reducedMotion = usePrefersReducedMotion();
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
      setTimeout(() => setFresh((prev) => new Set([...prev].filter((id) => !added.includes(id)))), durationMs('base') + durationMs('fold'));
    }
    if (removed.length > 0 && !reducedMotion) {
      setGhosts((g) => [...g, ...removed]);
      setTimeout(() => setGhosts((g) => g.filter((x) => !removed.some((r) => r.node.id === x.node.id))), durationMs('fast'));
    }
    // A node removed and added again later counts as new.
    removed.forEach((r) => known.delete(r.node.id));
  }, [departments, reducedMotion]);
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

  const skillsOn = Boolean(showSkills && skillsSwitchLabel);
  const roles = [cos, ...departments];
  // Each row of departments has its own pill band under it; the chief of staff's pills sit in the first band.
  const bandCount = Math.max(rows.length, 1);
  const rowOf = new Map<string, number>([[cos.id, 0]]);
  rows.forEach((row, r) => row.forEach((n) => rowOf.set(n.id, r)));
  const roleName = new Map(roles.map((n) => [n.id, n.name]));
  // "Used by Sam, Lee and Robin": each name once, the chief of staff last.
  const usedByLine = (ids: string[]) => {
    const names = Array.from(new Set([...ids.filter((u) => u !== cos.id), ...ids.filter((u) => u === cos.id)].map((u) => roleName.get(u)).filter((x): x is string => Boolean(x))));
    if (names.length === 0) return undefined;
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return `Used by ${list}`;
  };
  // One entry per pill drawn: the owner's pill in the owner's band, and one copy in each other band that has a user.
  const pillRows: PillEntry[] = roles.flatMap((n) =>
    (n.skills?.pills ?? []).flatMap((p) => {
      // The chief of staff's badge says it uses the skill, so it counts as a user (lit with the set, never linked).
      const all = Array.from(new Set([n.id, ...(p.alsoUsedBy ?? []), ...(p.usedByCosLabel ? [cos.id] : [])]));
      const ownerBand = rowOf.get(n.id) ?? 0;
      const bands = Array.from(new Set([ownerBand, ...all.map((u) => rowOf.get(u) ?? 0)])).sort((a, b) => a - b);
      const base = `${n.id}-${p.id}`;
      return bands.map((band) => ({
        pill: p,
        owner: n,
        base,
        key: band === ownerBand ? base : `${base}@${band}`,
        band,
        copy: band !== ownerBand,
        all,
        users: all.filter((u) => u !== cos.id && (rowOf.get(u) ?? 0) === band),
        shared: bands.length > 1,
        usedByCos: cosBadgeOnSharedOnly && n.id === cos.id ? all.some((u) => u !== cos.id) : all.includes(cos.id) || Boolean(p.usedByCosLabel),
      }));
    }),
  );
  // Hover or focus on a pill, a node or a count label lights its set and draws the links of that set only.
  const [hover, setHover] = useState<{ base?: string; nodeId?: string } | null>(null);
  // The related set of a lit role (its pills) or a lit pill (the roles that use it). Everything else is dimmed.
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
  // Hover or focus on a pill lights every copy of the skill and every role that uses it; on a role (node or count label), the role
  // and its pills. Every pill lights, shared or not. No dimming.
  if (skillsOn && hover?.base) {
    pillRows.filter((r) => r.base === hover.base).forEach((r) => {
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
  const [links, setLinks] = useState<OrgLink[]>([]);
  // Measured heights of the pill bands and where each one starts; the canvas holds a spacer of the band's height per band.
  // `widths` holds the measured width of each pill, by key: a band splits its two clusters by width, not by count.
  const [bandBox, setBandBox] = useState<{ heights: number[]; tops: number[]; widths: Record<string, number> }>({ heights: [], tops: [], widths: {} });
  const [pillStop, setPillStop] = useState<string | null>(null);
  const moreKeys = onMoreSkillsOpen ? [...roles.filter((n) => n.skills?.moreLabel).map((n) => `${n.id}-more`), ...(moreSkillsLabel ? ['more-skills'] : [])] : [];
  const stopKey = pillRows.some((r) => r.key === pillStop) || (pillStop !== null && moreKeys.includes(pillStop)) ? pillStop : (pillRows[0]?.key ?? moreKeys[0] ?? null);
  // Stubs and skill links are SVG drawn over the stage from the measured boxes; they follow the layout.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const next: OrgLink[] = [];
      if (box.width > 0) {
        const rel = (e: Element) => {
          const r = e.getBoundingClientRect();
          return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top };
        };
        const inset = spacePx('8');
        for (const n of roles) {
          const nodeEl = el.querySelector(`[data-node-id="${n.id}"]`);
          const rowEl = el.querySelector(`[data-workers-for="${n.id}"]`);
          if (!nodeEl || !rowEl) continue;
          const a = rel(nodeEl);
          const b = rel(rowEl);
          const y1 = (a.top + a.bottom) / 2;
          const y2 = (b.top + b.bottom) / 2;
          next.push({ d: `M${a.left} ${y1}h${-inset}V${y2}H${b.left}`, kind: 'stub' });
        }
        if (skillsOn) {
          // Every possible link is measured; only the lit set is drawn. The chief of staff has none (its badge carries it).
          for (const r of pillRows) {
            const pillEl = el.querySelector(`[data-pill-id="${r.key}"]`);
            if (!pillEl) continue;
            const p = rel(pillEl);
            for (const u of r.users) {
              const from = el.querySelector(`[data-skills-for="${u}"]`) ?? el.querySelector(`[data-node-id="${u}"]`);
              if (!from) continue;
              const f = rel(from);
              const x1 = (f.left + f.right) / 2;
              const x2 = (p.left + p.right) / 2;
              const mid = (f.bottom + p.top) / 2;
              next.push({ d: `M${x1} ${f.bottom}C${x1} ${mid} ${x2} ${mid} ${x2} ${p.top}`, kind: 'skill', pill: r.key, user: u });
            }
          }
        }
      }
      setLinks((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      const heights: number[] = [];
      const tops: number[] = [];
      const widths: Record<string, number> = {};
      if (box.width > 0 && skillsOn) {
        for (let b = 0; b < bandCount; b += 1) {
          heights.push(el.querySelector(`[data-band="${b}"]`)?.getBoundingClientRect().height ?? 0);
          const space = el.querySelector(`[data-band-space="${b}"]`)?.getBoundingClientRect();
          tops.push(space ? space.top - box.top + spacePx('24') : 0);
        }
        el.querySelectorAll<HTMLElement>('[data-pill-id], [data-more-key]').forEach((p) => {
          widths[p.dataset.pillId ?? p.dataset.moreKey ?? ''] = Math.round(p.getBoundingClientRect().width);
        });
      }
      const boxes = { heights, tops, widths };
      setBandBox((prev) => (JSON.stringify(prev) === JSON.stringify(boxes) ? prev : boxes));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll('[data-band]').forEach((band) => ro.observe(band));
    return () => ro.disconnect();
  });

  const pillKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-pill-id]');
    if (!current || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    const all = Array.from(pillGroup.current?.querySelectorAll<HTMLElement>('[data-pill-id]') ?? []);
    const i = all.indexOf(current);
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowLeft') next = all[Math.max(i - 1, 0)];
    else if (event.key === 'ArrowRight') next = all[Math.min(i + 1, all.length - 1)];
    else if (event.key === 'Home') next = all[0];
    else if (event.key === 'End') next = all[all.length - 1];
    else {
      // Up and Down: the nearest pill in x of the pill row above or below, in any band.
      const boxes = all.map((e) => e.getBoundingClientRect());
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

  const renderBand = (b: number) => {
    const lastBand = b === bandCount - 1;
    const own = (r: PillEntry) => (
      <OrgPillView
        key={r.key}
        pill={r.pill}
        dataKey={r.key}
        skillKey={r.base}
        lit={litPills.has(r.key)}
        dimmed={dimming && !litPills.has(r.key)}
        tabStop={stopKey === r.key}
        usedByCos={r.usedByCos}
        roleNames={r.shared || r.usedByCos ? usedByLine(r.all) : undefined}
        badgeAvatar={cos.avatar}
        badgeName={cos.name}
        onEnter={() => {
          setHover({ base: r.base });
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
    const items: { key: string; node: ReactNode }[] = [
      ...roles
        .filter((n) => (rowOf.get(n.id) ?? 0) === b)
        .flatMap((n) => [
          ...pillRows.filter((r) => r.band === b && !r.copy && r.owner.id === n.id).map((r) => ({ key: r.key, node: own(r) })),
          ...(n.skills?.moreLabel ? [{ key: `${n.id}-more`, node: more(`${n.id}-more`, n.skills.moreLabel, dimming && !litNodes.has(n.id), n) }] : []),
        ]),
      ...pillRows.filter((r) => r.band === b && r.copy).map((r) => ({ key: r.key, node: own(r) })),
      ...(lastBand && moreSkillsLabel ? [{ key: 'more-skills', node: more('more-skills', moreSkillsLabel, dimming, null) }] : []),
    ];
    const style = { top: bandBox.tops[b] ?? 0 };
    if (lastBand) {
      return (
        <div key={b} data-band={b} className="ds-org-chart__band" style={style}>
          {items.map((i) => i.node)}
        </div>
      );
    }
    // A band with rows below keeps a clear lane in the middle for the trunk: two clusters, one each side of it. The split is by
    // width (reading order, the cut that leaves the two widths closest), so the band looks centred on the trunk.
    const measured = items.every((i) => (bandBox.widths[i.key] ?? 0) > 0);
    const half = measured ? orgSplitByWidth(items.map((i) => bandBox.widths[i.key]!), spacePx('8')) : Math.ceil(items.length / 2);
    return (
      <div key={b} data-band={b} className="ds-org-chart__band ds-org-chart__band--lane" style={style}>
        <div className="ds-org-chart__cluster ds-org-chart__cluster--start" data-split={half}>{items.slice(0, half).map((i) => i.node)}</div>
        <div className="ds-org-chart__cluster">{items.slice(half).map((i) => i.node)}</div>
      </div>
    );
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
    workersMoreLabel,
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
  });
  const isRole = (id: string) => roles.some((n) => n.id === id);

  // Room in the canvas for a band: space.24 below the row's lowest count label, then the band. The trunk runs through it.
  const bandSpace = (b: number, last: boolean) => (
    <span
      key={`space-${b}`}
      aria-hidden="true"
      data-band-space={b}
      className={cx('ds-org-chart__band-space', !last && 'has-trunk')}
      style={{ height: spacePx('24') + (bandBox.heights[b] ?? 0) }}
    />
  );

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
            {links
              .filter((l) => l.kind === 'stub' || (litPills.has(l.pill!) && litNodes.has(l.user!)))
              .map((l) => (
                <path key={l.kind === 'stub' ? `stub-${l.d}` : `${l.pill}-${l.user}`} d={l.d} strokeDasharray={LINK_DASH} className={cx('ds-org-chart__link', `ds-org-chart__link--${l.kind}`)} />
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
              {Array.from({ length: bandCount }, (_, b) => renderBand(b))}
            </div>
          ) : null}
        </div>
      ) : null}
      {state === 'ready' && looksNote ? (
        <Banner tone={looksNote.tone} role="status" actionLabel={looksNote.actionLabel} onAction={looksNote.onAction}>
          {looksNote.text}
        </Banner>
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
