import { forwardRef } from 'react';
import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Dot } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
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
  /** Accessible name of the skills button (for example "Sam's skills"). With `onSkills`, shows the skills button. */
  skillsLabel?: string;
  /** Called when the skills button is activated. */
  onSkills?: () => void;
  /** Visible label of the chat button (a verb, for example "Chat"). With `onChat`, shows the chat button. */
  chatLabel?: string;
  /** Called when the chat button is activated. */
  onChat?: () => void;
  /** Always show the actions (not only on hover or focus), in the row's flow. Use it where every control must stay visible, such as the side panel list. Default false. */
  actionsAlwaysVisible?: boolean;
  /** Set: the avatar is a button named "Change look: {name}" that calls this (and does not trigger the row's own click). */
  onLookClick?: () => void;
  /** Accessible name of the look button. Default "Change look: {name}". Used with `onLookClick`. */
  lookLabel?: string;
  /** Disabled: no actions, muted text. */
  disabled?: boolean;
}

/**
 * One department in a list: avatar, "Name (Role)" and a working Dot before the name. The actions appear on hover and while focus is
 * inside the row, over a soft plate, so the name never truncates at rest. The row is not a tab stop; its buttons are.
 * The full "Name (Role)" shows in a tooltip while the text is truncated.
 */
export const DepartmentRow = forwardRef<HTMLLIElement, DepartmentRowProps>(function DepartmentRow(
  {
    name,
    role,
    avatar,
    working = false,
    workingLabel,
    skillsLabel,
    onSkills,
    chatLabel,
    onChat,
    actionsAlwaysVisible = false,
    onLookClick,
    lookLabel,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const showSkills = !disabled && Boolean(onSkills && skillsLabel);
  const showChat = !disabled && Boolean(onChat && chatLabel);
  return (
    <li
      {...rest}
      ref={ref}
      aria-disabled={disabled || undefined}
      className={cx('ds-dept-row', working && 'ds-dept-row--working', disabled && 'ds-dept-row--disabled', actionsAlwaysVisible && 'ds-dept-row--actions-visible', className)}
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
      {showSkills || showChat ? (
        <span className="ds-dept-row__actions">
          {showSkills ? (
            <IconButton size="sm" label={skillsLabel!} onClick={onSkills}>
              <Icon name="skills" />
            </IconButton>
          ) : null}
          {showChat ? (
            <Button variant="quiet" size="sm" onClick={onChat}>
              {chatLabel}
            </Button>
          ) : null}
        </span>
      ) : null}
    </li>
  );
});
