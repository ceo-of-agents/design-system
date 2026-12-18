import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { Counter, Dot } from '../Badge/Badge';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';
import { Avatar } from './Avatar';

export interface OrgTileProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'aria-current'> {
  /** The organisation's name: gives the initials. */
  name: string;
  /**
   * Accessible name of the button. Put the waiting count in it, for example "Harbor Studio, 4 waiting on you".
   * Defaults to `name`.
   */
  label?: string;
  /** Picture URL. Initials are drawn when it is missing or fails. */
  src?: string;
  /** Overrides the initials drawn from `name`: one or two letters, as typed. */
  initials?: string;
  /** The organisation that is open: soft selected fill and the violet marker bar, never a ring (a ring means keyboard focus). */
  active?: boolean;
  /** The add tile: a plus on the soft fill. */
  add?: boolean;
  /** Waiting count, drawn as a ringed badge at the top right. Zero draws nothing. */
  count?: number;
  /** An agent is working here: a ringed live dot at the bottom right. */
  busy?: boolean;
}

/** A tile in the organisation rail. A button; the count belongs in `label`. */
export const OrgTile = forwardRef<HTMLButtonElement, OrgTileProps>(function OrgTile(
  { name, label, src, initials, active = false, add = false, count = 0, busy = false, type = 'button', className, ...rest },
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      aria-label={label ?? name}
      aria-current={active ? 'true' : undefined}
      className={cx('ds-org-tile', active && 'ds-org-tile--active', add && 'ds-org-tile--add', className)}
    >
      <span className="ds-org-tile__tile">
        {add ? (
          <span className="ds-org-tile__plus" aria-hidden="true">
            <Icon name="plus" size={16} />
          </span>
        ) : (
          <Avatar kind="org" size={40} name={name} src={src} initials={initials} decorative />
        )}
        {count > 0 ? <Counter count={count} ring className="ds-org-tile__badge" /> : null}
        {busy ? <Dot ring live className="ds-org-tile__busy" /> : null}
      </span>
    </button>
  );
});
