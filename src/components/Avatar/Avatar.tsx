import { forwardRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { tokens } from '../../generated/tokens';
import type { LookName } from '../../looks';
import { contrastRatio } from '../../utils/contrast';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { cx } from '../_internal/refs';

/**
 * `person` is the CEO's circle, `cos` the chief of staff's circle, `department` a rounded square with a look,
 * `org` the organisation tile.
 */
export type AvatarKind = 'person' | 'cos' | 'department' | 'org';
export type AvatarSize = 16 | 20 | 24 | 28 | 40 | 96;

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'color'> {
  /** Which avatar to draw. Default `person`. */
  kind?: AvatarKind;
  /** Side in px: 16, 20, 24, 28, 40 or 96. Default 24. 16 is the chief of staff badge: one initial or the look icon, never a picture. */
  size?: AvatarSize;
  /** Full name. Names the avatar for assistive technology and, without `initials`, gives the initials. */
  name: string;
  /** Picture URL. A picture wins over an icon, and an icon over initials. When it fails to load, the next one is drawn. */
  src?: string;
  /** Overrides the initials drawn from `name`: one or two letters, as typed. Initials taken from `name` keep its case. */
  initials?: string;
  /** Department only: one of the ten looks. Default `neutral`. Violet and teal never fill an avatar. */
  look?: LookName;
  /** Department only: a custom colour (#RGB or #RRGGBB) drawn as given. The glyph is ink or paper, whichever contrasts more. Overrides `look`. */
  color?: string;
  /** Department only: an icon instead of initials: 12 px up to size 24, 16 at 28 and 40, 40 at 96. */
  icon?: IconName;
  /** Hides the avatar from assistive technology, for use beside a visible name. */
  decorative?: boolean;
}

function deriveInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = words[0]![0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]![0] ?? '') : '';
  return first + last;
}

const hexColour = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const ink = tokens.color.look.custom['glyph-ink'];
const paper = tokens.color.look.custom['glyph-paper'];

/** Ink or paper glyph for a custom tile: the higher WCAG contrast wins, ink wins ties. */
export function customGlyph(background: string): 'ink' | 'paper' {
  return contrastRatio(ink.value, background) >= contrastRatio(paper.value, background) ? 'ink' : 'paper';
}

/** A person, a department or an organisation tile. A picture, an icon or initials, on a token fill. */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { kind = 'person', size = 24, name, src, initials, look = 'neutral', color, icon, decorative = false, className, style, ...rest },
  ref,
) {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = Boolean(src) && failed !== src && size !== 16;
  const isDepartment = kind === 'department';
  const custom = isDepartment && color !== undefined && hexColour.test(color) ? color : undefined;
  const customStyle: CSSProperties | undefined = custom
    ? {
        background: custom,
        color: customGlyph(custom) === 'ink' ? ink.var : paper.var,
      }
    : undefined;
  const showIcon = isDepartment && icon !== undefined;

  return (
    <span
      {...rest}
      ref={ref}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? true : undefined}
      style={customStyle ? { ...customStyle, ...style } : style}
      className={cx(
        'ds-avatar',
        `ds-avatar--${kind}`,
        `ds-avatar--${size}`,
        isDepartment && (custom ? 'ds-avatar--custom' : `ds-avatar--look-${look}`),
        className,
      )}
    >
      <span className="ds-avatar__face" aria-hidden="true">
        {showImage ? (
          <img className="ds-avatar__image" src={src} alt="" onError={() => setFailed(src ?? null)} />
        ) : showIcon ? (
          size === 96 ? <Icon name={icon} size={20} className="ds-avatar__icon--96" /> : <Icon name={icon} size={size <= 24 ? 12 : 16} />
        ) : (
          size === 16 ? Array.from(initials ?? deriveInitials(name))[0] ?? '' : (initials ?? deriveInitials(name))
        )}
      </span>
    </span>
  );
});
