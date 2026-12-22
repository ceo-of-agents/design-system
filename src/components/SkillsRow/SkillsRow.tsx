import { Children, createContext, forwardRef, useCallback, useContext, useId, useState, isValidElement } from 'react';
import type { FocusEvent, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import type { ChipTone } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { Skeleton } from '../Skeleton/Skeleton';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx, mergeRefs } from '../_internal/refs';
import { useListMotion } from '../DepartmentRow/useListMotion';
import { CopyFoldContext } from './SkillsCopyLine';

/** Copy lines shown before the rest fold behind the toggle. */
const SHOWN_COPIES = 3;

/** `select`: the list selects a skill (listbox, options). `open`: each row only opens something (a list of button rows). */
export type SkillsListMode = 'select' | 'open';

interface SkillsListState {
  mode: SkillsListMode;
  activeId: string | null;
  setActiveId: (id: string) => void;
}
const SkillsListContext = createContext<SkillsListState>({ mode: 'open', activeId: null, setActiveId: () => {} });

export interface SkillsListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onSelect'> {
  /** Names the list (for example "Skills"). */
  label: string;
  /**
   * `select` (default) is a listbox: one tab stop, Up and Down, Home and End move, Enter (or Space) opens the detail.
   * `open` is a plain list of button rows, each one tab stop.
   */
  mode?: SkillsListMode;
  /** Loading: sets `aria-busy` and the list is a plain list, not a listbox (it has no options yet). Fill it with `SkillsRowSkeleton` rows. */
  loading?: boolean;
  /** The rows show the result of a filter: they appear and go at once (no enter, exit or glide) while the person types. Rows added to an unfiltered list enter; the rows there at mount never do. */
  filtered?: boolean;
}

/** The list of skills rows, in either mode. */
export const SkillsList = forwardRef<HTMLUListElement, SkillsListProps>(function SkillsList(
  { label, mode = 'select', loading = false, filtered = false, className, onKeyDown, onFocus, children, ...rest },
  ref,
) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const motion = useListMotion<HTMLUListElement>(children, { filtered });
  const listbox = mode === 'select' && !loading;
  const options = (list: HTMLElement) => Array.from(list.querySelectorAll<HTMLElement>('[role="option"]')).filter((o) => !o.closest('[inert]'));

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLUListElement>) => {
      onFocus?.(event);
      if (mode !== 'select' || event.target !== event.currentTarget) return;
      const all = options(event.currentTarget);
      const current = all.find((o) => o.id === activeId) ?? all.find((o) => o.getAttribute('aria-selected') === 'true') ?? all[0];
      if (current) setActiveId(current.id);
    },
    [activeId, mode, onFocus],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || mode !== 'select') return;
    const all = options(event.currentTarget);
    if (all.length === 0) return;
    const index = all.findIndex((o) => o.id === activeId);
    let next = -1;
    if (event.key === 'ArrowDown') next = Math.min(all.length - 1, index + 1);
    else if (event.key === 'ArrowUp') next = Math.max(0, index < 0 ? 0 : index - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = all.length - 1;
    else if ((event.key === 'Enter' || event.key === ' ') && index >= 0) {
      event.preventDefault();
      all[index]?.click();
      return;
    }
    if (next < 0) return;
    event.preventDefault();
    const target = all[next];
    if (target) {
      setActiveId(target.id);
      target.scrollIntoView?.({ block: 'nearest' });
    }
  };

  return (
    <SkillsListContext.Provider value={{ mode, activeId, setActiveId }}>
      <ul
        {...rest}
        ref={mergeRefs(ref, motion.ref)}
        role={listbox ? 'listbox' : undefined}
        tabIndex={listbox ? 0 : undefined}
        aria-label={label}
        aria-activedescendant={listbox && activeId ? activeId : undefined}
        aria-busy={loading || undefined}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        className={cx('ds-skills-list', className)}
      >
        {motion.children}
      </ul>
    </SkillsListContext.Provider>
  );
});

export interface SkillsRowChip {
  /** The chip text: a status ("Ready", "Needs attention", "Error"), "Fork" or "Script". Words, never colour alone. */
  label: string;
  /** `success` (ok), `warning` (attention), `danger` (error) or `neutral` (text). Default `neutral`. */
  tone?: ChipTone;
  /** Optional 12 px icon before the text. */
  icon?: IconName;
}

export interface SkillsRowOrg {
  /** The organisation's name. */
  name: string;
  /** Picture URL; initials are drawn without it. */
  src?: string;
  /** Overrides the letter on the 20 px tile. Default is the first letter of `name`: two letters do not fit a 20 px tile that is partly covered by the next one. */
  initials?: string;
}

export interface SkillsRowProps extends Omit<HTMLAttributes<HTMLLIElement>, 'onSelect' | 'children'> {
  /** The skill name, in `ui-strong`. */
  name: string;
  /** One line about what the skill does. Truncated with an ellipsis. */
  description: string;
  /** Status, fork and script chips. */
  chips?: SkillsRowChip[];
  /** Organisations that use the skill, drawn as stacked 20 px tiles. */
  orgs?: SkillsRowOrg[];
  /** Text for assistive technology that names the stacked tiles (for example "Used in Harbor Studio and Northwind"). The tiles themselves are decorative. */
  orgsLabel?: string;
  /**
   * Text of the quiet "Connect…" button. Without it there is no button. Only drawn in `open` mode: a listbox may
   * only hold options, so in `select` mode the button belongs to the detail that Enter opens.
   */
  connectLabel?: string;
  /** Called by the connect button. */
  onConnect?: () => void;
  /** Disables the connect button. */
  connectDisabled?: boolean;
  /** Why the connect button is disabled. Shown in a Tooltip on hover and read as the button's description; only when `connectDisabled` is set. */
  connectDisabledReason?: string;
  /** Puts the connect button in its loading state. */
  connectBusy?: boolean;
  /** Accessible name of the connect button when its text alone is not enough ("Connect Weekly report"). */
  connectAriaLabel?: string;
  /** Custom content at the start of the aside, in both modes (for example the avatars of the roles that use the skill). */
  aside?: ReactNode;
  /** Muted small text in the aside, on one line ("Not connected"). Drawn only when `aside` is not set. */
  notConnectedText?: string;
  /** The skill whose detail is open: `bg.selected` plus a heavier name. */
  selected?: boolean;
  /** Called when the row is clicked, or when Enter is pressed on it in `select` mode. */
  onSelect?: () => void;
  /** The id of the option or button row. Default is generated. */
  rowId?: string;
  /**
   * `SkillsCopyLine` items drawn under the row, as a nested list. Three show; the rest open with a toggle.
   * Only drawn in `open` mode, like the connect button: a listbox may only hold options.
   */
  copies?: ReactNode;
  /** Accessible name of the nested list ("Copies of Weekly report"). Set it whenever there are `copies`. */
  copiesLabel?: string;
  /** Text of the toggle while closed, from the number of hidden lines ("Show 2 more copies"). Without it every line shows. */
  moreCopiesLabel?: (hidden: number) => string;
  /** Text of the toggle while open ("Show fewer"). */
  fewerCopiesLabel?: string;
  /** Controls whether all the copies show. Leave it out to let the row keep the state. */
  copiesExpanded?: boolean;
  /** Initial state when not controlled. Default `false`. */
  defaultCopiesExpanded?: boolean;
  /** Called with the next state when the toggle is pressed. */
  onCopiesExpandedChange?: (expanded: boolean) => void;
}

/** One skill: name over a one-line description, chips, stacked org tiles, a connect button and, under it, its copies. Used inside `SkillsList`. */
export const SkillsRow = forwardRef<HTMLLIElement, SkillsRowProps>(function SkillsRow(
  { name, description, chips, orgs, orgsLabel, connectLabel, onConnect, connectDisabled, connectDisabledReason, connectBusy, connectAriaLabel, aside, notConnectedText, selected = false, onSelect, rowId, copies, copiesLabel, moreCopiesLabel, fewerCopiesLabel, copiesExpanded, defaultCopiesExpanded = false, onCopiesExpandedChange, className, ...rest },
  ref,
) {
  const generated = useId();
  const id = rowId ?? generated;
  const { mode, activeId, setActiveId } = useContext(SkillsListContext);
  const text = (
    <>
      <span className="ds-skills-row__text">
        <span className="ds-skills-row__name">{name}</span>
        <span className="ds-skills-row__desc">{description}</span>
      </span>
      {chips && chips.length > 0 ? (
        <span className="ds-skills-row__chips">
          {chips.map((chip) => (
            <Chip key={chip.label} tone={chip.tone} icon={chip.icon}>
              {chip.label}
            </Chip>
          ))}
        </span>
      ) : null}
      {orgs && orgs.length > 0 ? (
        <>
          <span aria-hidden="true" className="ds-skills-row__orgs">
            {orgs.map((org) => (
              <Avatar key={org.name} kind="org" size={20} name={org.name} src={org.src} initials={org.initials ?? Array.from(org.name.trim())[0]} decorative className="ds-skills-row__org" />
            ))}
          </span>
          {orgsLabel ? <span className="ds-visually-hidden">{orgsLabel}</span> : null}
        </>
      ) : null}
    </>
  );
  const lines = mode === 'open' ? Children.toArray(copies) : [];
  const [ownExpanded, setOwnExpanded] = useState(defaultCopiesExpanded);
  const expanded = copiesExpanded ?? ownExpanded;
  const hidden = moreCopiesLabel ? Math.max(0, lines.length - SHOWN_COPIES) : 0;
  const grouped = lines.length > 0;
  const copiesId = `${id}-copies`;
  const toggle = () => {
    setOwnExpanded(!expanded);
    onCopiesExpandedChange?.(!expanded);
  };
  const choose = () => {
    setActiveId(id);
    onSelect?.();
  };

  const head = (
    <>
      {mode === 'select' ? (
        <div id={id} role="option" aria-selected={selected} onClick={choose} className="ds-skills-row__main">
          {text}
        </div>
      ) : (
        <button id={id} type="button" aria-current={selected ? 'true' : undefined} onClick={choose} className="ds-skills-row__main">
          {text}
        </button>
      )}
      {aside || notConnectedText || (connectLabel && mode === 'open') ? (
        <span className="ds-skills-row__aside">
          {aside ?? (notConnectedText ? <span className="ds-skills-row__not-connected">{notConnectedText}</span> : null)}
          {connectLabel && mode === 'open' ? (
            connectDisabled && connectDisabledReason ? (
              <Tooltip content={connectDisabledReason} placement="top" describes>
                <Button size="sm" disabled loading={connectBusy} aria-label={connectAriaLabel} onClick={onConnect}>
                  {connectLabel}
                </Button>
              </Tooltip>
            ) : (
              <Button size="sm" disabled={connectDisabled} loading={connectBusy} aria-label={connectAriaLabel} onClick={onConnect}>
                {connectLabel}
              </Button>
            )
          ) : null}
        </span>
      ) : null}
    </>
  );

  return (
    <li
      {...rest}
      ref={ref}
      role={mode === 'select' ? 'presentation' : undefined}
      className={cx(
        'ds-skills-row',
        selected && 'ds-skills-row--selected',
        grouped && 'ds-skills-row--grouped',
        mode === 'select' && activeId === id && 'ds-skills-row--active',
        className,
      )}
    >
      {grouped ? (
        <>
          <div className="ds-skills-row__head">{head}</div>
          <ul id={copiesId} aria-label={copiesLabel} className="ds-skills-row__copies">
            {lines.map((line, index) => (
              <CopyFoldContext.Provider key={isValidElement(line) ? line.key : index} value={hidden > 0 && !expanded && index >= SHOWN_COPIES}>
                {line}
              </CopyFoldContext.Provider>
            ))}
          </ul>
          {hidden > 0 ? (
            <button type="button" aria-expanded={expanded} aria-controls={copiesId} onClick={toggle} className="ds-disclosure__summary ds-skills-row__toggle">
              <Icon name="chevron-down" size={16} className="ds-disclosure__chevron" />
              <span>{expanded ? fewerCopiesLabel : moreCopiesLabel?.(hidden)}</span>
            </button>
          ) : null}
        </>
      ) : (
        head
      )}
    </li>
  );
});

/** A placeholder row with the same height as a skills row. Its lines shimmer (Skeleton). Put it in a `SkillsList` with `loading`. */
export const SkillsRowSkeleton = forwardRef<HTMLLIElement, HTMLAttributes<HTMLLIElement>>(function SkillsRowSkeleton(
  { className, ...rest },
  ref,
) {
  return (
    <li {...rest} ref={ref} role="presentation" aria-hidden="true" className={cx('ds-skills-row', 'ds-skills-row--skeleton', className)}>
      <div className="ds-skills-row__main">
        <span className="ds-skills-row__text">
          <span className="ds-skills-row__name ds-skills-row__ph">
            <Skeleton variant="title" width="30%" />
          </span>
          <span className="ds-skills-row__desc ds-skills-row__ph">
            <Skeleton variant="line" width="70%" />
          </span>
        </span>
      </div>
    </li>
  );
});
