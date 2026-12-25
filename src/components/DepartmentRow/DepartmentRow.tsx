import { forwardRef } from 'react';
import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Dot } from '../Badge/Badge';
import { RoleActions } from '../RoleActions/RoleActions';
import { cx, mergeRefs } from '../_internal/refs';
import { useListMotion } from './useListMotion';
import { TruncationTooltip } from '../_internal/truncation';

export interface DepartmentListProps extends HTMLAttributes<HTMLUListElement> {
  /** Names the list (for example "Departments"). Required: the list has no visible heading of its own. */
  label: string;
  /** The rows show the result of a filter: they appear and go at once (no enter, exit or glide) while the person types. */
  filtered?: boolean;
  /** `DepartmentRow` items. */
  children: ReactNode;
}

/** A plain `<ul>` of department rows. Rows there at mount just appear; rows added later enter, rows removed leave with an exit and a closing gap, and glide when they change place (`useListMotion`). */
export const DepartmentList = forwardRef<HTMLUListElement, DepartmentListProps>(function DepartmentList(
  { label, filtered = false, className, children, ...rest },
  ref,
) {
  const motion = useListMotion<HTMLUListElement>(children, { filtered });
  return (
    <ul {...rest} ref={mergeRefs(ref, motion.ref)} aria-label={label} className={cx('ds-dept-list', className)}>
      {motion.children}
    </ul>
  );
});

export interface DepartmentRowProps extends Omit<HTMLAttributes<HTMLLIElement>, 'children'> {
  /** The department's name. Shown strong, before the role. */
  name: string;
  /** The role, shown muted in parentheses after the name: "Name (Role)". */
  role: string;
  /** Avatar look, icon and picture for the 28 px department avatar. */
  avatar?: Omit<AvatarFaceProps, 'name' | 'kind'>;
  /** An agent is working in this department: a breathing teal Dot at the right edge. */
  working?: boolean;
  /** Accessible name of the working Dot (for example "Working"). The Dot is hidden from assistive technology without it. */
  workingLabel?: string;
  /** Accessible name and tooltip of the clock button (for example "Scheduled: Sam"). With `onSchedule`, shows it. */
  scheduleLabel?: string;
  /** Called when the clock button is activated. */
  onSchedule?: () => void;
  /** Accessible name and tooltip of the skills button (for example "Skills: Sam"). With `onSkills`, shows it. */
  skillsLabel?: string;
  /** Called when the skills button is activated. */
  onSkills?: () => void;
  /** Accessible name and tooltip of the chat icon button (for example "Chat: Sam"). No visible word. With `onChat`, shows it. */
  chatLabel?: string;
  /** Called when the chat button is activated. */
  onChat?: () => void;
  /** @deprecated The actions are always visible. Ignored. */
  actionsAlwaysVisible?: boolean;
  /** Set: the avatar is a button named "Change look: {name}" that calls this (and does not trigger the row's own click). */
  onLookClick?: () => void;
  /** Accessible name of the look button. Default "Change look: {name}". Used with `onLookClick`. */
  lookLabel?: string;
  /** Disabled: no actions, muted text. */
  disabled?: boolean;
}

/**
 * One department in a list: avatar, "Name (Role)" and a working Dot before the name. The actions (`RoleActions`: scheduled,
 * skills, chat) are icon buttons at the end of the row, always visible. The row is not a tab stop; its buttons are.
 * The full "Name (Role)" shows in a tooltip while the text is truncated.
 */
export const DepartmentRow = forwardRef<HTMLLIElement, DepartmentRowProps>(function DepartmentRow(
  {
    name,
    role,
    avatar,
    working = false,
    workingLabel,
    scheduleLabel,
    onSchedule,
    skillsLabel,
    onSkills,
    chatLabel,
    onChat,
    onLookClick,
    lookLabel,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  // `actionsAlwaysVisible` is deprecated and ignored: it is taken out of `rest` to keep it off the DOM.
  delete (rest as { actionsAlwaysVisible?: boolean }).actionsAlwaysVisible;
  const action = (label: string | undefined, onClick: (() => void) | undefined) => (!disabled && label && onClick ? { label, onClick } : undefined);
  return (
    <li
      {...rest}
      ref={ref}
      aria-disabled={disabled || undefined}
      className={cx('ds-dept-row', working && 'ds-dept-row--working', disabled && 'ds-dept-row--disabled', className)}
    >
      <Avatar
        kind="department"
        size={28}
        name={name}
        decorative
        {...avatar}
        {...(onLookClick && !disabled
          ? {
              onClick: (event: MouseEvent<HTMLElement>) => {
                event.stopPropagation();
                onLookClick();
              },
              label: lookLabel ?? `Change look: ${name}`,
            }
          : {})}
      />
      {working ? <Dot live label={workingLabel} className="ds-dept-row__state" /> : null}
      <TruncationTooltip content={`${name} (${role})`} watch={`${name}${role}`}>
        <span className="ds-dept-row__label">
          <span className="ds-dept-row__name">{name}</span> <span className="ds-dept-row__role">({role})</span>
        </span>
      </TruncationTooltip>
      <RoleActions
        className="ds-dept-row__actions"
        surface="soft"
        schedule={action(scheduleLabel, onSchedule)}
        skills={action(skillsLabel, onSkills)}
        chat={action(chatLabel, onChat)}
      />
    </li>
  );
});
