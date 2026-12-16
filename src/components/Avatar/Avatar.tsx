import { forwardRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Dot } from '../Badge/Badge';
import { cx } from '../_internal/refs';

export type AvatarKind = 'person' | 'department' | 'org';
export type AvatarSize = 20 | 24 | 28 | 40 | 96;

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** `person` is a circle, `department` a rounded square, `org` the organisation tile. */
  kind?: AvatarKind;
  /** Diameter in px: 20, 24, 28, 40 or 96. Default 24. */
  size?: AvatarSize;
  /** Full name. Gives the avatar its accessible name and, without `initials`, the initials. */
  name: string;
  /** Picture URL. When it is missing or fails to load, the initials are drawn. */
  src?: string;
  /** Overrides the initials drawn from `name`. */
  initials?: string;
  /** `ink` fills a person with the primary ink (the chief of staff, never violet or teal). Default is the soft neutral. */
  tone?: 'soft' | 'ink';
  /** Shows the live busy dot on the corner. */
  busy?: boolean;
  /** Text for assistive technology when `busy` (for example "Working"). */
  busyText?: string;
}

function deriveInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = words[0]![0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]![0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** A person, department or organisation. Image or initials, never a colour of its own. */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { kind = 'person', size = 24, name, src, initials, tone = 'soft', busy = false, busyText, className, ...rest },
  ref,
) {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = Boolean(src) && failed !== src;
  return (
    <span
      {...rest}
      ref={ref}
      role="img"
      aria-label={name}
      className={cx(
        'ds-avatar',
        `ds-avatar--${kind}`,
        `ds-avatar--${size}`,
        kind === 'person' && tone === 'ink' && 'ds-avatar--ink',
        className,
      )}
    >
      <span className="ds-avatar__face" aria-hidden="true">
        {showImage ? (
          <img className="ds-avatar__image" src={src} alt="" onError={() => setFailed(src ?? null)} />
        ) : (
          initials ?? deriveInitials(name)
        )}
      </span>
      {busy ? <Dot variant="live" ring size={size >= 40 ? 'md' : 'sm'} hiddenText={busyText} className="ds-avatar__busy" /> : null}
    </span>
  );
});
