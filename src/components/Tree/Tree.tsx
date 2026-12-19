import { useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarProps } from '../Avatar/Avatar';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { staggerStyle } from '../_internal/motion';
import { cx } from '../_internal/refs';

export interface FileTreeNode {
  id: string;
  name: string;
  /** A folder owns the disclosure; its `children` sit in a `role="group"`. */
  folder?: boolean;
  /** A folder is open. */
  open?: boolean;
  /** The file in view (`aria-selected`). */
  selected?: boolean;
  /** A script: it carries the Chip and the code icon. */
  script?: boolean;
  children?: FileTreeNode[];
}

export interface FileTreeProps {
  /** Names the tree ("Files"). */
  label: string;
  nodes: FileTreeNode[];
  /** The text of the script Chip ("Script"). */
  scriptLabel?: string;
  /** Enter or Space on a folder. */
  onToggle?: (id: string) => void;
  /** Enter or Space on a file. */
  onSelect?: (id: string) => void;
}

function FileNodes({ nodes, depth, scriptLabel, onToggle, onSelect }: Omit<FileTreeProps, 'label'> & { depth: number }) {
  return (
    <>
      {nodes.map((node) => (
        <li
          key={node.id}
          role="treeitem"
          aria-expanded={node.folder ? Boolean(node.open) : undefined}
          aria-selected={node.folder ? undefined : Boolean(node.selected)}
          className="ds-tree__item ds-enter"
        >
          <button
            type="button"
            className={cx('ds-tree__row', node.selected && 'is-selected')}
            style={{ paddingInlineStart: `calc(var(--space-8) + var(--space-16) * ${depth})` }}
            onClick={() => (node.folder ? onToggle?.(node.id) : onSelect?.(node.id))}
          >
            {node.folder ? <Icon name={node.open ? 'chevron-down' : 'chevron-right'} size={16} className="ds-tree__icon" /> : <span className="ds-tree__slot" aria-hidden="true" />}
            {node.script ? <Icon name="terminal" size={16} className="ds-tree__icon" /> : null}
            <Tooltip content={node.name} placement="bottom" className="ds-tree__name-anchor">
              <span className="ds-tree__name">{node.name}</span>
            </Tooltip>
            {node.script && scriptLabel ? <Chip>{scriptLabel}</Chip> : null}
          </button>
          {node.folder && node.open && node.children && node.children.length > 0 ? (
            <ul role="group" className="ds-tree__group">
              <FileNodes nodes={node.children} depth={depth + 1} scriptLabel={scriptLabel} onToggle={onToggle} onSelect={onSelect} />
            </ul>
          ) : null}
        </li>
      ))}
    </>
  );
}

/** The file tree of a skill. Every row is a button in the tab order (no arrow-key map): Enter or Space opens a folder or selects a file. */
export function FileTree({ label, nodes, scriptLabel, onToggle, onSelect }: FileTreeProps) {
  return (
    <ul role="tree" aria-label={label} className="ds-tree ds-tree--files">
      <FileNodes nodes={nodes} depth={0} scriptLabel={scriptLabel} onToggle={onToggle} onSelect={onSelect} />
    </ul>
  );
}

export type TriState = boolean | 'mixed';

export interface TriStateNote {
  text: string;
  /** `muted` (default) is plain text; `warning` is words in the warning colour; `outline` is a capsule. */
  tone?: 'muted' | 'warning' | 'outline';
}

export interface TriStateRole {
  id: string;
  name: string;
  checked: boolean;
  /** The role cannot take the skill ("Full (32 of 32)", "Needs tools"). Say why in `notes`. */
  disabled?: boolean;
  /** The role's avatar look. */
  avatar?: Pick<AvatarProps, 'look' | 'icon' | 'iconNode' | 'color' | 'kind'>;
  notes?: TriStateNote[];
}

export interface TriStateOrg {
  id: string;
  name: string;
  src?: string;
  /** `mixed` when some of its roles are checked. */
  checked: TriState;
  open?: boolean;
  /** A closed org cannot take the skill. */
  disabled?: boolean;
  notes?: TriStateNote[];
  roles: TriStateRole[];
}

export interface TriStateTreeProps {
  /** Names the tree. */
  label: string;
  orgs: TriStateOrg[];
  /** The disclosure button's name, for example `(org) => "Roles in " + org`. */
  disclosureLabel: (orgName: string) => string;
  /** Space, Enter or a click on a row: an org row toggles its roles as a group. */
  onToggle?: (id: string, orgId?: string) => void;
  /** The disclosure button, Left and Right. */
  onOpenChange?: (orgId: string, open: boolean) => void;
}

interface FlatRow {
  key: string;
  id: string;
  orgId?: string;
  level: 1 | 2;
  disabled: boolean;
  open?: boolean;
  hasRoles: boolean;
}

function Notes({ notes }: { notes?: TriStateNote[] }) {
  if (!notes || notes.length === 0) return null;
  return (
    <span className="ds-tree__notes">
      {notes.map((note) => (
        <span key={note.text} className={cx('ds-tree__note', note.tone === 'warning' && 'is-warning', note.tone === 'outline' && 'is-outline')}>
          {note.text}
        </span>
      ))}
    </span>
  );
}

function Box({ state }: { state: TriState }) {
  return (
    <span aria-hidden="true" className={cx('ds-tree__box', state !== false && 'is-on')}>
      {state === true ? <Icon name="check" size={12} /> : null}
      {state === 'mixed' ? <span className="ds-tree__dash" /> : null}
    </span>
  );
}

/** The Connect dialog's tri-state tree: one tab stop, roving focus, `aria-checked` true, false or mixed. */
export function TriStateTree({ label, orgs, disclosureLabel, onToggle, onOpenChange }: TriStateTreeProps) {
  const rows: FlatRow[] = orgs.flatMap((org) => [
    { key: org.id, id: org.id, level: 1 as const, disabled: Boolean(org.disabled), open: Boolean(org.open), hasRoles: org.roles.length > 0 },
    ...(org.open ? org.roles.map((role) => ({ key: `${org.id}/${role.id}`, id: role.id, orgId: org.id, level: 2 as const, disabled: Boolean(org.disabled || role.disabled), hasRoles: false })) : []),
  ]);
  const [current, setCurrent] = useState(rows[0]?.key);
  const tabbable = rows.some((row) => row.key === current) ? current : rows[0]?.key;

  const move = (key: string | undefined) => {
    if (!key) return;
    setCurrent(key);
    document.getElementById(`ds-tree-${key}`)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = rows.findIndex((row) => row.key === tabbable);
    const row = rows[index];
    if (!row) return;
    let handled = true;
    if (event.key === 'ArrowDown') move(rows[Math.min(rows.length - 1, index + 1)]?.key);
    else if (event.key === 'ArrowUp') move(rows[Math.max(0, index - 1)]?.key);
    else if (event.key === 'Home') move(rows[0]?.key);
    else if (event.key === 'End') move(rows[rows.length - 1]?.key);
    else if (event.key === ' ' || event.key === 'Enter') {
      if (!row.disabled) onToggle?.(row.id, row.orgId);
    } else if (event.key === 'ArrowRight' && row.level === 1 && row.hasRoles) {
      if (!row.open) onOpenChange?.(row.id, true);
      else move(rows[index + 1]?.key);
    } else if (event.key === 'ArrowLeft') {
      if (row.level === 1 && row.open) onOpenChange?.(row.id, false);
      else if (row.level === 2) move(row.orgId);
    } else handled = false;
    if (handled) event.preventDefault();
  };

  const body: ReactNode = orgs.map((org, orgIndex) => (
    <div key={org.id} className="ds-tree__org">
      <div
        id={`ds-tree-${org.id}`}
        role="treeitem"
        aria-level={1}
        aria-posinset={orgIndex + 1}
        aria-setsize={orgs.length}
        aria-checked={org.checked === 'mixed' ? 'mixed' : org.checked}
        aria-expanded={org.roles.length > 0 ? Boolean(org.open) : undefined}
        aria-disabled={org.disabled || undefined}
        tabIndex={tabbable === org.id ? 0 : -1}
        className={cx('ds-tree__row', 'is-org')}
        onClick={() => !org.disabled && onToggle?.(org.id)}
        onFocus={() => setCurrent(org.id)}
      >
        {org.roles.length > 0 ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={disclosureLabel(org.name)}
            aria-expanded={Boolean(org.open)}
            className="ds-tree__disclose"
            onClick={(event) => {
              event.stopPropagation();
              onOpenChange?.(org.id, !org.open);
            }}
          >
            <Icon name={org.open ? 'chevron-down' : 'chevron-right'} size={16} />
          </button>
        ) : (
          <span className="ds-tree__disclose" aria-hidden="true" />
        )}
        <Box state={org.checked} />
        <Avatar kind="org" size={20} name={org.name} src={org.src} initials={Array.from(org.name.trim())[0]} decorative />
        <span className="ds-tree__name is-strong">{org.name}</span>
        <Notes notes={org.notes} />
      </div>
      {org.open
        ? org.roles.map((role, roleIndex) => {
            const key = `${org.id}/${role.id}`;
            const disabled = Boolean(org.disabled || role.disabled);
            return (
              <div
                key={key}
                id={`ds-tree-${key}`}
                role="treeitem"
                aria-level={2}
                aria-posinset={roleIndex + 1}
                aria-setsize={org.roles.length}
                aria-checked={role.checked}
                aria-disabled={disabled || undefined}
                tabIndex={tabbable === key ? 0 : -1}
                className={cx('ds-tree__row', 'is-role', 'ds-enter')}
                style={staggerStyle(roleIndex)}
                onClick={() => !disabled && onToggle?.(role.id, org.id)}
                onFocus={() => setCurrent(key)}
              >
                <span className="ds-tree__disclose" aria-hidden="true" />
                <Box state={role.checked} />
                <Avatar kind={role.avatar?.kind ?? 'department'} size={20} name={role.name} look={role.avatar?.look} icon={role.avatar?.icon} iconNode={role.avatar?.iconNode} color={role.avatar?.color} decorative />
                <span className="ds-tree__name">{role.name}</span>
                <Notes notes={role.notes} />
              </div>
            );
          })
        : null}
    </div>
  ));

  return (
    <div role="tree" aria-label={label} aria-multiselectable="true" className="ds-tree ds-tree--tri" onKeyDown={onKeyDown}>
      {body}
    </div>
  );
}
