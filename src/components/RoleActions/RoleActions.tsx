import { createContext, forwardRef, useContext } from 'react';
import type { HTMLAttributes, KeyboardEvent, MouseEvent } from 'react';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

export interface RoleAction {
  /** Accessible name and tooltip of the button ("Chat: Sam"). */
  label: string;
  onClick: () => void;
}

export interface RoleActionsProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The clock button. Leave out an action to draw no button for it. */
  schedule?: RoleAction;
  /** The skills button. */
  skills?: RoleAction;
  /** The chat button. */
  chat?: RoleAction;
  /** Whether the buttons are in the Tab order. Default true; false gives every button `tabIndex` -1. */
  tabStop?: boolean;
  /** `soft`: on a row whose hover is already the soft background, so hover and focus use the stronger soft fill. */
  surface?: 'page' | 'soft';
  /** Icons in the muted text colour. */
  muted?: boolean;
}

/** Set by a parent that is `aria-disabled` although these buttons still work (an org node with no agent file). Internal. */
export const RoleActionsInDisabledContext = createContext(false);

const stop = (event: KeyboardEvent<HTMLButtonElement>) => {
  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
};

/**
 * The three things to do with a role, as icon buttons of 24 px, always in the order scheduled, skills, chat. A press never
 * reaches the parent, so it cannot also activate the row or the node that holds it.
 */
export const RoleActions = forwardRef<HTMLSpanElement, RoleActionsProps>(function RoleActions(
  { schedule, skills, chat, tabStop = true, surface = 'page', muted = false, className, ...rest },
  ref,
) {
  const inDisabled = useContext(RoleActionsInDisabledContext);
  const actions: Array<[IconName, RoleAction | undefined]> = [
    ['clock', schedule],
    ['skills', skills],
    ['chat', chat],
  ];
  if (!schedule && !skills && !chat) return null;
  return (
    <span {...rest} ref={ref} className={cx('ds-role-actions', surface === 'soft' && 'ds-role-actions--soft', muted && 'ds-role-actions--muted', className)}>
      {actions.map(([icon, action]) =>
        action ? (
          <Tooltip key={icon} content={action.label} placement="bottom">
            <IconButton
              size="xs"
              label={action.label}
              tabIndex={tabStop ? 0 : -1}
              aria-disabled={inDisabled ? false : undefined}
              onKeyDown={stop}
              onClick={(event: MouseEvent<HTMLButtonElement>) => {
                event.stopPropagation();
                action.onClick();
              }}
            >
              <Icon name={icon} size={16} />
            </IconButton>
          </Tooltip>
        ) : null,
      )}
    </span>
  );
});
