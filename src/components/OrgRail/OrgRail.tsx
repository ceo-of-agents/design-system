import { forwardRef, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { OrgTile } from '../Avatar/OrgTile';
import type { OrgTileProps } from '../Avatar/OrgTile';
import { Dot } from '../Badge/Badge';
import { Divider } from '../Divider/Divider';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Logo } from '../Logo/Logo';
import { Menu } from '../Menu/Menu';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx, mergeRefs } from '../_internal/refs';
import { useListMotion } from '../DepartmentRow/useListMotion';

export interface RailOrg {
  /** Stable key. */
  id: string;
  /** The org's name, from the person. It gives the initials. */
  name: string;
  /** Picture URL. Initials fill the tile when it is missing or fails to load. */
  src?: string;
  /** Overrides the initials drawn from the name. */
  initials?: string;
  /** The open org: marker bar and soft fill. */
  active?: boolean;
  /** Items waiting on the person: the violet count badge. */
  waiting?: number;
  /** Tasks working: the live dot breathes at the tile's bottom right corner. */
  working?: number;
  /** Open permission or question cards: the neutral "?" square replaces the working dot. */
  needsInput?: number;
  /** The org's folder is gone: disabled look, `aria-disabled`, no selection. */
  unavailable?: boolean;
  /** The org has its own icon: its menu offers "Remove icon". */
  hasIcon?: boolean;
}

/** Visible text and names. Defaults are the product's English copy; every piece can be replaced. */
export interface OrgRailCopy {
  title: string;
  waiting: (count: number) => string;
  working: (count: number) => string;
  needsInput: (count: number) => string;
  unavailable: string;
  addOrg: string;
  createOrg: string;
  createOrgHint: string;
  openOrg: string;
  openOrgHint: string;
  contextMenu: (name: string) => string;
  setIcon: string;
  removeIcon: string;
  skills: string;
  skillsNeedYou: (count: number) => string;
  settings: string;
  about: string;
  aboutTooltip: string;
  appName: string;
}

export const orgRailCopy: OrgRailCopy = {
  title: 'My orgs',
  waiting: (count) => `${count} waiting on you`,
  working: (count) => (count === 1 ? '1 task working' : `${count} tasks working`),
  needsInput: (count) => `Needs your input: ${count} ${count === 1 ? 'item' : 'items'}`,
  unavailable: 'folder not available',
  addOrg: 'Add an org',
  createOrg: 'Create a new org',
  createOrgHint: 'Answer a few questions and the app builds it for you.',
  openOrg: 'Open an existing org',
  openOrgHint: 'Pick the folder of a company you already made.',
  contextMenu: (name) => `${name}: icon`,
  setIcon: 'Set icon…',
  removeIcon: 'Remove icon',
  skills: 'Skills',
  skillsNeedYou: (count) => (count === 1 ? 'Skills: 1 needs you' : `Skills: ${count} need you`),
  settings: 'Settings',
  about: 'ceo-of-agents, about this app',
  aboutTooltip: 'About ceo-of-agents',
  appName: 'ceo-of-agents',
};

export interface OrgRailProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The orgs, top to bottom. No drag reorder. */
  orgs: RailOrg[];
  /** Called when an available org is chosen. */
  onSelectOrg?: (id: string) => void;
  /** Called by "Create a new org". */
  onCreateOrg?: () => void;
  /** Called by "Open an existing org". */
  onOpenOrg?: () => void;
  /** Called by "Set icon…". */
  onSetIcon?: (id: string) => void;
  /** Keep the top of the rail clear of the macOS window buttons in a frameless window (default false; leave it off on Windows). The rail is always a window drag region, with its controls excluded. */
  windowButtonsInset?: boolean;
  /** Called by "Remove icon". */
  onRemoveIcon?: (id: string) => void;
  /** The Skills view is open: selected look and `aria-pressed`. */
  skillsOpen?: boolean;
  /** Skills that need the person: the attention dot and the count in the name. */
  skillsAttention?: number;
  onToggleSkills?: () => void;
  onOpenSettings?: () => void;
  onOpenAbout?: () => void;
  /** No org is open: the Settings and About buttons are disabled. */
  noOrgOpen?: boolean;
  copy?: Partial<OrgRailCopy>;
}

/** The accessible name of an org tile: the name, then each state that applies, joined by full stops. */
export function orgTileName(org: RailOrg, copy: OrgRailCopy = orgRailCopy): string {
  const parts = [org.name];
  if (org.waiting) parts.push(copy.waiting(org.waiting));
  if (org.working) parts.push(copy.working(org.working));
  if (org.needsInput) parts.push(copy.needsInput(org.needsInput));
  if (org.unavailable) parts.push(`(${copy.unavailable})`);
  return parts.join('. ');
}

interface RailTileProps {
  org: RailOrg;
  copy: OrgRailCopy;
  onSelectOrg?: (id: string) => void;
}

/** The tile with its tooltip. Forwards the rest props and the ref to the button so a Menu can use it as its trigger. */
const RailTile = forwardRef<HTMLButtonElement, RailTileProps & Omit<OrgTileProps, 'name' | 'label'>>(function RailTile(
  { org, copy, onSelectOrg, ...rest },
  ref,
) {
  const lines = [
    org.unavailable ? `${org.name} (${copy.unavailable})` : org.name,
    org.needsInput ? copy.needsInput(org.needsInput) : org.waiting ? copy.waiting(org.waiting) : null,
    org.working ? copy.working(org.working) : null,
  ].filter(Boolean) as string[];
  return (
    <Tooltip
      placement="right"
      content={
        <span className="ds-org-rail__tip">
          {lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      }
    >
      <OrgTile
        {...rest}
        ref={ref}
        name={org.name}
        label={orgTileName(org, copy)}
        src={org.src}
        initials={org.initials}
        active={org.active}
        count={org.waiting}
        busy={Boolean(org.working) && !org.needsInput}
        aria-disabled={org.unavailable || undefined}
        className={cx(org.unavailable && 'ds-org-rail__tile--unavailable')}
        onClick={() => {
          if (!org.unavailable) onSelectOrg?.(org.id);
        }}
      />
    </Tooltip>
  );
});

/**
 * The org rail: the "My orgs" list, the add tile and the foot (Skills, divider, app identity, Settings). The list
 * scrolls under a fade; the title, add tile and foot stay. Tiles are buttons in tab order; the active one has
 * `aria-current`. The tile menu opens on right click, the Menu key and Shift+F10, and closes on a resize, a scroll
 * or the window losing focus.
 */
export const OrgRail = forwardRef<HTMLElement, OrgRailProps>(function OrgRail(
  {
    orgs,
    onSelectOrg,
    onCreateOrg,
    onOpenOrg,
    onSetIcon,
    onRemoveIcon,
    skillsOpen = false,
    skillsAttention = 0,
    onToggleSkills,
    onOpenSettings,
    onOpenAbout,
    noOrgOpen = false,
    windowButtonsInset = false,
    copy: copyProp,
    className,
    ...rest
  },
  ref,
) {
  const copy = { ...orgRailCopy, ...copyProp };
  const titleId = useId();
  const list = useRef<HTMLUListElement | null>(null);
  const [menuOf, setMenuOf] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const [fade, setFade] = useState({ top: false, bottom: false });
  const [settled, setSettled] = useState(false);
  const anyOpen = menuOf !== null || addOpen;
  const closeMenus = useCallback(() => {
    setMenuOf(null);
    setAddOpen(false);
  }, []);

  useEffect(() => {
    if (!anyOpen) return undefined;
    const node = list.current;
    window.addEventListener('resize', closeMenus);
    window.addEventListener('blur', closeMenus);
    node?.addEventListener('scroll', closeMenus);
    return () => {
      window.removeEventListener('resize', closeMenus);
      window.removeEventListener('blur', closeMenus);
      node?.removeEventListener('scroll', closeMenus);
    };
  }, [anyOpen, closeMenus]);

  // The edge fades are drawn only while the list overflows its box, and only on the side that hides content:
  // the top one once scrolled down, the bottom one while more is below. Measured on mount, resize, scroll and list changes.
  const measure = useCallback(() => {
    const node = list.current;
    if (!node) return;
    const over = node.scrollHeight > node.clientHeight;
    setOverflowing(over);
    const top = over && node.scrollTop > 0;
    const bottom = over && node.scrollTop + node.clientHeight < node.scrollHeight - 1;
    setFade((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }));
  }, []);
  useEffect(() => {
    measure();
    const node = list.current;
    if (!node) return undefined;
    node.addEventListener('scroll', measure, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => {
      node.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, [measure, orgs.length]);
  // The active marker may animate only after the first paint: it appears in place, then slides on a later change.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const rows = orgs.map((org) => (
    <li key={org.id} className="ds-org-rail__item">
      <Menu
        contextMenu
        label={copy.contextMenu(org.name)}
        open={menuOf === org.id}
        onOpenChange={(next) => setMenuOf(next ? org.id : null)}
        items={[
          { id: 'set-icon', label: copy.setIcon, onSelect: () => onSetIcon?.(org.id) },
          ...(org.hasIcon ? [{ id: 'remove-icon', label: copy.removeIcon, onSelect: () => onRemoveIcon?.(org.id) }] : []),
        ]}
        trigger={<RailTile org={org} copy={copy} onSelectOrg={onSelectOrg} />}
      />
      {org.needsInput ? (
        <span className="ds-org-rail__needs-input" aria-hidden="true">
          ?
        </span>
      ) : null}
    </li>
  ));
  const motion = useListMotion<HTMLUListElement>(rows);
  // The active marker is the list's ::before, placed by tile index times the tile pitch (all tokens, see OrgRail.css): no measuring, so it cannot go stale.
  const activeIndex = orgs.findIndex((org) => org.active);

  return (
    <nav {...rest} ref={ref} aria-labelledby={titleId} className={cx('ds-org-rail', windowButtonsInset && 'has-window-inset', className)}>
      <h2 id={titleId} className="ds-org-rail__title">
        {copy.title}
      </h2>
      <ul ref={mergeRefs(list, motion.ref)} role="list" aria-labelledby={titleId} className="ds-org-rail__orgs"
        data-overflowing={overflowing || undefined}
        data-fade-top={fade.top || undefined}
        data-fade-bottom={fade.bottom || undefined}
        data-settled={settled || undefined}
        data-has-active={activeIndex >= 0 || undefined}
        style={{ '--_active-index': Math.max(activeIndex, 0) } as CSSProperties}
      >
        {motion.children}
      </ul>
      <div className="ds-org-rail__add">
        <Menu
          label={copy.addOrg}
          open={addOpen}
          onOpenChange={setAddOpen}
          placement="right"
          items={[
            { id: 'create', label: copy.createOrg, description: copy.createOrgHint, icon: 'folder-plus', onSelect: onCreateOrg },
            { id: 'open', label: copy.openOrg, description: copy.openOrgHint, icon: 'folder-open', onSelect: onOpenOrg },
          ]}
          trigger={<AddTile label={copy.addOrg} />}
        />
      </div>
      <div className="ds-org-rail__foot">
        <span className="ds-org-rail__skills">
          <Tooltip placement="right" content={skillsAttention > 0 ? copy.skillsNeedYou(skillsAttention) : copy.skills}>
            <IconButton
              label={skillsAttention > 0 ? copy.skillsNeedYou(skillsAttention) : copy.skills}
              toggled={skillsOpen}
              className="ds-org-rail__skills-button"
              onClick={onToggleSkills}
            >
              <Icon name="skills" size={20} />
            </IconButton>
          </Tooltip>
          {skillsAttention > 0 ? <Dot ring className="ds-org-rail__attention" /> : null}
        </span>
        <Divider className="ds-org-rail__divider" />
        <Tooltip placement="right" content={copy.aboutTooltip}>
          <button type="button" aria-label={copy.about} disabled={noOrgOpen} className="ds-org-rail__identity" onClick={onOpenAbout}>
            <Logo size={32} />
            <span className="ds-visually-hidden">{copy.appName}</span>
          </button>
        </Tooltip>
        <Tooltip placement="right" content={copy.settings}>
          <IconButton label={copy.settings} disabled={noOrgOpen} onClick={onOpenSettings}>
            <Icon name="settings" size={20} />
          </IconButton>
        </Tooltip>
      </div>
    </nav>
  );
});

/**
 * The add tile. While its menu is open it shows `aria-expanded` and its tooltip stays closed. The tooltip is always
 * there: wrapping the button only at times would replace it, and focus returning from the menu would be lost.
 */
const AddTile = forwardRef<HTMLButtonElement, { label: string } & Omit<OrgTileProps, 'name' | 'label'>>(function AddTile(
  { label, ...rest },
  ref,
) {
  return (
    <Tooltip placement="right" content={label}>
      <OrgTile {...rest} ref={ref} add name={label} className="ds-org-rail__add-tile" />
    </Tooltip>
  );
});
